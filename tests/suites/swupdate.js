/* Updates and first visits: the saved-copy system (sw.js) must not download files it already has.
   Builds the site as it is released, serves it like the real host does (files may be kept for 4 hours), then:
   1. first visit: each app file is downloaded once, not twice;
   2. a release in which only one file changed: only that file crosses the network;
   3. offline afterwards: the app still opens, and uses the new file. */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
(async () => {
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const root = path.join(__dirname, '..', '..');
  execFileSync('node', ['tools/build.mjs'], { cwd: root, stdio: 'ignore' });
  const dist = path.join(root, 'dist');
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json'
  };
  let hits = {};
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x');
    let f = path.join(dist, decodeURIComponent(u.pathname));
    if (u.pathname === '/') f = path.join(dist, 'index.html');
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      s.writeHead(404);
      return s.end('no');
    }
    hits[u.pathname] = (hits[u.pathname] || 0) + 1;
    const b = fs.readFileSync(f);
    const tag = '"' + crypto.createHash('md5').update(b).digest('hex') + '"';
    if (q.headers['if-none-match'] === tag) {
      s.writeHead(304, { ETag: tag });
      return s.end();
    }
    s.writeHead(200, {
      'Content-Type': types[path.extname(f)] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=14400, must-revalidate',
      ETag: tag
    });
    s.end(b);
  });
  await new Promise((r) => srv.listen(0, r));
  const base = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch();
  const ctx = await b.newContext({ serviceWorkers: 'allow', viewport: { width: 1300, height: 900 } });
  const p = await ctx.newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  const appFiles = (h) =>
    Object.keys(h).filter((k) =>
      /^\/(js\/app-[\w-]+|sync|trades|config|testdata)\.js$|^\/styles\.css$/.test(k)
    );
  /* 1. first visit */
  await p.goto(base + '/?test=gas');
  await p
    .waitForFunction(
      () => (navigator.serviceWorker && navigator.serviceWorker.controller === null ? false : true),
      null,
      { timeout: 5000 }
    )
    .catch(() => {});
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(2500);
  const first = appFiles(hits);
  const twice = first.filter((k) => hits[k] > 1);
  ok('first visit: the app files were downloaded (' + first.length + ' of them)', first.length >= 40);
  ok('first visit: none of them was downloaded twice', twice.length === 0, twice.join(', '));
  const cached = await p.evaluate(async () => {
    const ks = await caches.keys();
    const c = await caches.open(ks[0]);
    return (await c.keys()).length;
  });
  ok('first visit: the app files are saved for offline use', cached >= 100, String(cached));
  /* 2. a release in which one file changed */
  const oldHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const m = oldHtml.match(/js\/app-remind\.js\?v=([\w-]+)/);
  const target = path.join(dist, 'js', 'app-remind.js');
  fs.appendFileSync(target, '\n/* a new release */\n');
  const newV = 'NEWREL' + Date.now().toString(36);
  fs.writeFileSync(
    path.join(dist, 'index.html'),
    oldHtml.replace('app-remind.js?v=' + m[1], 'app-remind.js?v=' + newV)
  );
  const swp = path.join(dist, 'sw.js');
  fs.writeFileSync(
    swp,
    fs.readFileSync(swp, 'utf8').replace(/CACHE="client-desk-[\w]+"/, 'CACHE="client-desk-' + newV + '"')
  );
  hits = {};
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
  });
  await p
    .waitForFunction(
      async () => (await caches.keys()).length === 1 && (await caches.keys())[0].indexOf('NEWREL') > -1,
      null,
      { timeout: 20000 }
    )
    .catch(() => {});
  await p.waitForTimeout(1500);
  const upd = appFiles(hits);
  ok(
    'update: only the file that changed was downloaded',
    upd.length === 1 && upd[0] === '/js/app-remind.js',
    JSON.stringify(upd)
  );
  const nonCode = Object.keys(hits).filter((k) => !/\.(js|css)$/.test(k));
  ok(
    'update: the update itself was small (pages and icons only, no big files)',
    nonCode.length < 25,
    nonCode.length + ' other files'
  );
  const ks = await p.evaluate(() => caches.keys());
  ok(
    'update: the old saved copy was cleared away',
    ks.length === 1 && ks[0].indexOf('NEWREL') > -1,
    JSON.stringify(ks)
  );
  /* 3. offline afterwards */
  await ctx.setOffline(true);
  await p.goto(base + '/?test=gas');
  await p.waitForTimeout(2500);
  const state = await p.evaluate(() => ({
    nav: !!document.querySelector('[data-v]'),
    remind: [...document.scripts].some((s) => /app-remind\.js\?v=NEWREL/.test(s.src))
  }));
  ok('offline: the app still opens', state.nav, JSON.stringify(state));
  ok('offline: it opens with the new release of the changed file', state.remind, JSON.stringify(state));
  ok('no script errors', er.length === 0, er.join('|'));
  await b.close();
  srv.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
