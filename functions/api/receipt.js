/* Receipts from a client (accountants).
   POST /api/receipt  (the client's page, receipts.html, sends one PDF with the private code from their link)
   The PDF is held here only until the accountant's app collects it (see receipts/index.js and receipts/[id].js), then it is deleted.
   Anything not collected is deleted after KEEP_DAYS. Nothing is read, scanned or kept in any other form.
   Needs: the D1 database bound as DB (as for sign-up), an R2 bucket bound as RECEIPTS (Settings > Bindings), and optionally
   RESEND_API_KEY (the email "your client sent receipts") and MAIL_FROM. The tables are created automatically.

   This address is open to the internet, so:
   1. A link must be registered first by a signed-in accountant (receipt-link.js), so a made-up code is refused.
   2. Only a real PDF up to MAX_BYTES and MAX_PAGES pages is accepted. Each sender is limited per hour, each link per day,
      and each accountant's waiting files are capped.
   3. Only the app's own page can call it (same origin). */
import { rateLimit, verifyMs } from './signup.js';

/* a link's code: 12 letters and digits for new links (older links have 32 hex characters) */
export const CODE_RE = /^[a-z0-9]{8,40}$/;
export const KEEP_DAYS = 30,
  MAX_BYTES = 4 * 1024 * 1024,
  MAX_PAGES = 12,
  PER_LINK_DAY = 30,
  PER_OWNER_WAITING = 300,
  PER_OWNER_BYTES = 250 * 1024 * 1024,
  MAIL_GAP_MS = 3600e3;
export const json = (o, s) =>
  new Response(JSON.stringify(o), {
    status: s || 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin'
    }
  });
export const clean = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, n);
let ready = false;
export async function ensureTables(db) {
  if (ready) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS rcpt_links (token TEXT PRIMARY KEY, owner TEXT, email TEXT, label TEXT, created INTEGER, expires INTEGER, revoked INTEGER DEFAULT 0, last_mail INTEGER DEFAULT 0)'
    )
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS rcpt_files (id TEXT PRIMARY KEY, owner TEXT, token TEXT, note TEXT, pages INTEGER, size INTEGER, created INTEGER, r2key TEXT)'
    )
    .run();
  try {
    await db.prepare('ALTER TABLE rcpt_links ADD COLUMN biz TEXT').run();
  } catch (e) {}
  try {
    await db.prepare('CREATE INDEX IF NOT EXISTS rcpt_files_owner ON rcpt_files (owner)').run();
  } catch (e) {}
  ready = true;
}
export const hex = async (s, n) => {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, n);
};
/* same-origin only: the app's own pages */
export function sameSite(request) {
  const origin = request.headers.get('Origin');
  let oh = '';
  try {
    oh = new URL(origin).host;
  } catch (e) {}
  if (!origin || oh !== new URL(request.url).host) return false;
  const site = request.headers.get('Sec-Fetch-Site');
  return !(site && site !== 'same-origin');
}
/* the signed-in accountant, from the proof Microsoft or Google gave the app when they signed in (sent as Authorization: Bearer <proof>) */
export async function who(request, env) {
  const m = /^Bearer (\S{20,5000})$/.exec(request.headers.get('Authorization') || '');
  if (!m) return null;
  const id = await verifyMs(m[1], env);
  return id && id.sub ? id : null;
}
/* files older than KEEP_DAYS are deleted, now and then, whenever anything here is called */
export async function sweep(env, now) {
  try {
    const old = await env.DB.prepare('SELECT id, r2key FROM rcpt_files WHERE created < ?1 LIMIT 50')
      .bind(now - KEEP_DAYS * 864e5)
      .all();
    for (const r of old.results || []) {
      /* the record is only removed once the file is really gone; if the file could not be deleted, the record stays so the next sweep tries again */
      try {
        await env.RECEIPTS.delete(r.r2key);
      } catch (e) {
        continue;
      }
      await env.DB.prepare('DELETE FROM rcpt_files WHERE id = ?1').bind(r.id).run();
    }
  } catch (e) {}
}
async function tell(env, link, pages, note) {
  if (!env.RESEND_API_KEY || !link.email) return;
  const who = clean(link.label, 40) || 'A client',
    p = pages === 1 ? '1 page' : pages + ' pages',
    from = env.MAIL_FROM || 'MySimpleDesk <support@mysimpledesk.co.uk>',
    esc = (s) =>
      String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const html =
    '<div style="font:16px system-ui,sans-serif;color:#101C26;max-width:480px;line-height:1.5"><p>' +
    esc(who) +
    ' has sent you documents (' +
    p +
    ').</p>' +
    (note ? '<p>Their note: ' + esc(note) + '</p>' : '') +
    '<p>Open MySimpleDesk to review them. They are saved in your own client folder when your app collects them.</p></div>';
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [link.email],
        subject: who + ' sent you documents',
        html,
        text: who + ' has sent you documents (' + p + '). Open MySimpleDesk to review them.'
      })
    });
  } catch (e) {}
}
export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.RECEIPTS) return json({ error: 'not set up' }, 503);
  if (!sameSite(request)) return json({ error: 'forbidden' }, 403);
  const len = +(request.headers.get('Content-Length') || 0);
  if (len > MAX_BYTES + 20000) return json({ error: 'too large' }, 413);
  if (!/^multipart\/form-data/i.test(request.headers.get('Content-Type') || ''))
    return json({ error: 'bad request' }, 400);
  const now = Date.now(),
    iso = new Date(now).toISOString();
  await ensureTables(env.DB);
  if (await rateLimit(env.DB, request, iso, 'rcpt', 40)) return json({ error: 'too many' }, 429);
  let fd;
  try {
    fd = await request.formData();
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const t = clean(fd.get('t'), 40);
  if (!CODE_RE.test(t)) return json({ error: 'unknown link' }, 404);
  const link = await env.DB.prepare('SELECT * FROM rcpt_links WHERE token = ?1').bind(t).first();
  if (!link) return json({ error: 'unknown link' }, 404);
  if (link.revoked || link.expires < now) return json({ error: 'expired' }, 410);
  const f = fd.get('file');
  if (!f || typeof f === 'string' || typeof f.arrayBuffer !== 'function')
    return json({ error: 'no file' }, 400);
  if (f.size < 100 || f.size > MAX_BYTES) return json({ error: 'file size' }, 413);
  const pages = Math.round(+fd.get('pages'));
  if (!(pages >= 1 && pages <= MAX_PAGES)) return json({ error: 'pages' }, 400);
  const buf = await f.arrayBuffer(),
    head = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, 5));
  if (head !== '%PDF-') return json({ error: 'not a pdf' }, 400);
  const day = await env.DB.prepare('SELECT COUNT(*) AS n FROM rcpt_files WHERE token = ?1 AND created > ?2')
    .bind(t, now - 864e5)
    .first();
  if (day && day.n >= PER_LINK_DAY) return json({ error: 'too many' }, 429);
  const wait = await env.DB.prepare(
    'SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS b FROM rcpt_files WHERE owner = ?1'
  )
    .bind(link.owner)
    .first();
  if (wait && (wait.n >= PER_OWNER_WAITING || wait.b + buf.byteLength > PER_OWNER_BYTES))
    return json({ error: 'full' }, 429);
  const id = await hex(link.owner + '|' + now + '|' + Math.random(), 24),
    key = (await hex(link.owner, 16)) + '/' + id + '.pdf';
  await env.RECEIPTS.put(key, buf, { httpMetadata: { contentType: 'application/pdf' } });
  const note = clean(fd.get('note'), 300);
  await env.DB.prepare(
    'INSERT INTO rcpt_files (id, owner, token, note, pages, size, created, r2key) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
  )
    .bind(id, link.owner, t, note, pages, buf.byteLength, now, key)
    .run();
  if (now - (link.last_mail || 0) > MAIL_GAP_MS) {
    await env.DB.prepare('UPDATE rcpt_links SET last_mail = ?1 WHERE token = ?2').bind(now, t).run();
    await tell(env, link, pages, note);
  }
  if (Math.random() < 0.05) await sweep(env, now);
  return json({ ok: true });
}
