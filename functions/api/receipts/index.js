/* GET /api/receipts   (an accountant's app, signed in: Authorization: Bearer <proof of sign-in>)
   Lists the receipts clients have sent that this accountant's app has not collected yet. */
import { ensureTables, json, who, sweep } from '../receipt.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.RECEIPTS) return json({ error: 'not set up' }, 503);
  /* no cookies are used: the signed proof in the Authorization header is the only way in, so another website cannot call this */
  const me = await who(request, env);
  if (!me) return json({ error: 'sign in again' }, 401);
  await ensureTables(env.DB);
  const now = Date.now();
  if (Math.random() < 0.1) await sweep(env, now);
  const r = await env.DB.prepare(
    'SELECT f.id, f.token, f.note, f.pages, f.size, f.created, l.label FROM rcpt_files f LEFT JOIN rcpt_links l ON l.token = f.token WHERE f.owner = ?1 ORDER BY f.created LIMIT 100'
  )
    .bind(me.sub)
    .all();
  return json({ ok: true, items: r.results || [] });
}
