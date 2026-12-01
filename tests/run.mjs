// Runs every test in tests/suites (browser tests) and tests/server (server tests) and says which passed.
//   node tests/run.mjs                 all the fast tests
//   node tests/run.mjs --filter mort   only tests whose name contains "mort"
//   node tests/run.mjs --jobs 2        how many to run at once (default 3)
//   node tests/run.mjs --slow          also the slow ones
//   node tests/run.mjs --list          list the tests
// The tests open the site from this folder on http://localhost:8766 (started here if nothing is already there)
// with sample data only: nothing is sent anywhere and no real account is used.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = path.join(ROOT, 'tests');
const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const jobs = +opt('--jobs', 3);
const filter = opt('--filter', '');
const withSlow = argv.includes('--slow');
const PORT = 8766;

const manifest = JSON.parse(fs.readFileSync(path.join(T, 'tests.json'), 'utf8'));
let list = manifest.filter((t) => (withSlow || !t.slow) && t.name.includes(filter));
if (argv.includes('--list')) {
  for (const t of manifest) console.log(t.name.padEnd(14), t.slow ? 'slow' : 'fast', t.kind);
  process.exit(0);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.mp4': 'video/mp4'
};
function serve() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) return res.writeHead(403).end();
      try {
        if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      } catch (e) {
        if (fs.existsSync(f + '.html')) f += '.html';
      }
      fs.readFile(f, (err, buf) => {
        if (err) return res.writeHead(404).end('not found');
        res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(buf);
      });
    });
    s.on('error', () => resolve(null));
    s.listen(PORT, '127.0.0.1', () => resolve(s));
  });
}

/* did it pass? the tests print PASS/FAIL lines or "N failed of M" style summaries; a crash also fails it */
function verdict(out, code, timedOut) {
  const bad = [];
  if (timedOut) bad.push('timed out');
  for (const l of out.split('\n')) {
    let m;
    if (/^FAIL\b/.test(l) || /\bTimeoutError\b/.test(l) || /^\s*FAIL[: ]/.test(l)) bad.push(l.trim());
    else if ((m = l.match(/(\d+) failed of \d+/)) && +m[1] > 0) bad.push(l.trim());
    else if ((m = l.match(/\d+ checks?,? (\d+) failed/)) && +m[1] > 0) bad.push(l.trim());
    else if ((m = l.match(/^(\d+) trades? with /)) && +m[1] > 0) bad.push(l.trim());
  }
  const bm = out.match(/BAD:\n([^\n]+)/);
  if (bm && bm[1].trim()) bad.push('BAD: ' + bm[1].trim());
  if (code !== 0 && !bad.length) bad.push('the test stopped with an error (exit ' + code + ')\n' + out.split('\n').slice(-12).join('\n'));
  return bad;
}

function runOne(t, work) {
  return new Promise((resolve) => {
    const started = Date.now();
    const file = path.join(T, t.kind === 'server' ? 'server' : 'suites', t.file);
    const child = spawn(process.execPath, [file, ...(t.args || [])], {
      cwd: work,
      env: { ...process.env, REPO: ROOT, NODE_NO_WARNINGS: '1' }
    });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, (t.timeout || 300) * 1000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ t, bad: verdict(out, code, timedOut), out, secs: Math.round((Date.now() - started) / 1000) });
    });
  });
}

const server = await serve();
if (!server) {
  const ok = await fetch('http://localhost:' + PORT + '/index.html').then((r) => r.ok).catch(() => false);
  if (!ok) {
    console.error('Port ' + PORT + ' is in use by something else. Stop it and try again.');
    process.exit(2);
  }
}
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'msd-tests-'));
const results = [];
let next = 0;
async function worker(i) {
  while (next < list.length) {
    const t = list[next++];
    /* each test gets its own folder with a copy of the sample documents, so screenshots and files a test writes never land in the project */
    const work = path.join(base, t.name);
    fs.mkdirSync(work, { recursive: true });
    fs.cpSync(path.join(T, 'fixtures', 'docs'), path.join(work, 'docs'), { recursive: true });
    const r = await runOne(t, work);
    results.push(r);
    console.log((r.bad.length ? 'FAIL ' : 'PASS ') + t.name.padEnd(14) + r.secs + 's');
    if (r.bad.length) {
      console.log(r.bad.slice(0, 6).map((x) => '     ' + x.replace(/\n/g, '\n     ')).join('\n'));
      /* the end of what the test printed usually says which step it was on */
      console.log(r.out.split('\n').filter(Boolean).slice(-14).map((x) => '   | ' + x.slice(0, 220)).join('\n'));
    }
  }
}
await Promise.all(Array.from({ length: Math.max(1, jobs) }, (_, i) => worker(i)));
const failed = results.filter((r) => r.bad.length);
console.log('\n' + (results.length - failed.length) + ' of ' + results.length + ' tests passed' + (failed.length ? '. Failed: ' + failed.map((r) => r.t.name).join(', ') : '.'));
fs.rmSync(base, { recursive: true, force: true });
if (server) server.close();
process.exit(failed.length ? 1 : 0);
