/* GET /api/receipt-info?t=<code>   (the client's page, receipts.js, asks who the link is for)
   Gives back only the business name and the client's first name stored with the link, so the link itself can be short.
   An unknown, switched-off or expired code gets 404 or 410. Each sender is limited per hour. */
import { rateLimit } from './signup.js';
import { CODE_RE, ensureTables, json, clean } from './receipt.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'not set up' }, 503);
  const t = clean(new URL(request.url).searchParams.get('t'), 40),
    now = Date.now();
  if (!CODE_RE.test(t)) return json({ error: 'unknown link' }, 404);
  await ensureTables(env.DB);
  if (await rateLimit(env.DB, request, new Date(now).toISOString(), 'rcptinfo', 60))
    return json({ error: 'too many' }, 429);
  const row = await env.DB.prepare('SELECT label, biz, revoked, expires FROM rcpt_links WHERE token = ?1')
    .bind(t)
    .first();
  if (!row) return json({ error: 'unknown link' }, 404);
  if (row.revoked || row.expires < now) return json({ error: 'expired' }, 410);
  return json({ ok: true, b: row.biz || '', c: row.label || '' });
}
