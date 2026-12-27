/* The Content-Security-Policy header: the site's own inline scripts are allowed by their fingerprint (hash), so a script an attacker injected cannot run.
   Only scripts that RUN need a fingerprint. Data blocks such as <script type="application/ld+json"> are never run, so they are left out:
   counting them made the header longer than Cloudflare accepts (it ignores any header line over 2000 characters, and the live site then had NO policy at all). */
import { createHash } from 'node:crypto';

/* Cloudflare Pages ignores a _headers line longer than 2000 characters, so stay well under it */
export const MAX_LINE = 1900;

/* the inline scripts on a page that the browser actually runs */
export function inlineScripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!m[2].trim()) continue;
    const type = (/\stype=["']?([^"'\s>]+)/i.exec(m[1]) || [])[1] || '';
    if (type && !/^(module|text\/javascript|application\/javascript)$/i.test(type)) continue;
    out.push(m[2]);
  }
  return out;
}

export function scriptHash(code) {
  return "'sha256-" + createHash('sha256').update(code).digest('base64') + "'";
}

/* puts the fingerprints in place of 'unsafe-inline' in the script-src of the headers file text */
export function applyCsp(headers, htmls) {
  const set = new Set();
  for (const h of htmls) for (const s of inlineScripts(h)) set.add(scriptHash(s));
  const text = headers.replace(/(script-src [^;]*?)'unsafe-inline'/, '$1' + [...set].join(' '));
  const line = text.split('\n').find((l) => /Content-Security-Policy:/i.test(l)) || '';
  return { text, hashes: set.size, length: line.length };
}
