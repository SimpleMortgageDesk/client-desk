import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { applyCsp, inlineScripts, scriptHash, MAX_LINE } from '../../tools/csp.mjs';
const R = [];
const t = (n, c, i) => {
  R.push(c);
  console.log(c ? 'PASS' : 'FAIL', n, c ? '' : i || '');
};
const root = new URL('../../', import.meta.url);
const pages = [];
for (const d of ['', 'for/', 'calculators/', 'admin/', 'site/']) {
  const dir = new URL(d, root);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir))
    if (f.endsWith('.html')) pages.push([d + f, readFileSync(new URL(d + f, root), 'utf8')]);
}
const hdr = readFileSync(new URL('_headers', root), 'utf8');
/* data blocks are never run, so they are never fingerprinted */
const demo =
  '<script type="application/ld+json">{"a":1}</script><script>var a=1</script><script src="x.js"></script><script type="module">import "x"</script><script></script>';
const found = inlineScripts(demo);
t(
  'only scripts that run are fingerprinted (a normal script and a module, not a JSON-LD data block, not a script file, not an empty one)',
  found.length === 2 && found[0] === 'var a=1' && /import/.test(found[1]),
  JSON.stringify(found)
);
const r = applyCsp(
  hdr,
  pages.map((p) => p[1])
);
t('the policy has at least one script fingerprint', r.hashes >= 1, r.hashes);
t(
  'the Content-Security-Policy line is short enough for Cloudflare to accept it (under ' +
    MAX_LINE +
    ' characters; over 2000 it is ignored and the site has no policy)',
  r.length > 0 && r.length <= MAX_LINE,
  r.length
);
const line = r.text.split('\n').find((l) => /Content-Security-Policy:/i.test(l)) || '';
const sc = (line.match(/script-src ([^;]*)/) || [])[1] || '';
t(
  'inline scripts are not allowed in general (no unsafe-inline in script-src)',
  !/unsafe-inline/.test(sc),
  sc.slice(0, 120)
);
let miss = [];
for (const [f, h] of pages) for (const s of inlineScripts(h)) if (!sc.includes(scriptHash(s))) miss.push(f);
t('every inline script on every page is covered by a fingerprint', miss.length === 0, miss.join(','));
t(
  'the policy still blocks framing, plugins and other base addresses',
  /frame-ancestors 'none'/.test(line) &&
    /object-src/.test(line) &&
    /base-uri 'self'/.test(line) &&
    /form-action 'self'/.test(line)
);
t(
  'no other header line is over 1900 characters',
  hdr.split('\n').every((l) => l.length <= MAX_LINE),
  Math.max(...hdr.split('\n').map((l) => l.length))
);
console.log(R.every(Boolean) ? 'ALL PASSED' : 'SOME FAILED', R.length, 'checks');
process.exit(R.every(Boolean) ? 0 : 1);
