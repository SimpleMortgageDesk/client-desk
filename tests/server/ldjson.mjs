/* The structured data (JSON-LD) in the website's pages: every block is valid JSON, and a video's upload date has a time and a time zone,
   as Google's Search Console asks ("Invalid datetime value for uploadDate", "uploadDate is missing a timezone"). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const R = [];
const t = (n, c, i) => {
  R.push(c);
  console.log(c ? 'PASS' : 'FAIL', n, c ? '' : i || '');
};
const pages = [];
for (const d of ['', 'for', 'calculators'])
  for (const f of fs.readdirSync(path.join(root, d))) if (f.endsWith('.html')) pages.push(path.join(d, f));
let blocks = 0;
const bad = [];
const noTz = [];
const walk = (x, f) => {
  if (Array.isArray(x)) x.forEach((y) => walk(y, f));
  else if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      if (
        ['uploadDate', 'datePublished', 'dateModified'].includes(k) &&
        typeof v === 'string' &&
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(v) &&
        k === 'uploadDate'
      )
        noTz.push(f + ' ' + k + '=' + v);
      walk(v, f);
    }
  }
};
for (const f of pages) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    blocks++;
    try {
      walk(JSON.parse(m[1]), f);
    } catch (e) {
      bad.push(f + ': ' + e.message);
    }
  }
}
t('there are structured-data blocks on the site', blocks > 10, blocks);
t('every structured-data block is valid JSON', bad.length === 0, bad.join(' | '));
t('every video upload date has a time and a time zone', noTz.length === 0, noTz.join(' | '));
console.log(R.filter((x) => !x).length ? 'SOME FAILED' : 'ALL PASSED', R.length, 'checks');
