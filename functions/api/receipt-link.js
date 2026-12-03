/* POST /api/receipt-link   (an accountant's app, signed in: Authorization: Bearer <proof of sign-in>)
   Body (JSON): { t: the 32-character code of a client's private link, label: the client's first name, b: the business name shown on the client's page, action: "add" | "revoke" }
   "add" switches a link on (and keeps it going for another LINK_DAYS days); "revoke" switches it off for good.
   Without this, the upload address refuses a code, so nobody can send files with a made-up link. */
import { rateLimit } from './signup.js';
import { CODE_RE, ensureTables, json, clean, sameSite, who } from './receipt.js';

const LINK_DAYS = 120,
  PER_OWNER_LINKS = 2000;
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'not set up' }, 503);
  if (!sameSite(request)) return json({ error: 'forbidden' }, 403);
  const me = await who(request, env);
  if (!me) return json({ error: 'sign in again' }, 401);
  const raw = await request.text();
  if (raw.length > 2000) return json({ error: 'too large' }, 413);
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const t = clean(d.t, 40);
  if (!CODE_RE.test(t)) return json({ error: 'bad code' }, 400);
  const now = Date.now();
  await ensureTables(env.DB);
  if (await rateLimit(env.DB, request, new Date(now).toISOString(), 'rcptlink', 120))
    return json({ error: 'too many' }, 429);
  const row = await env.DB.prepare('SELECT owner FROM rcpt_links WHERE token = ?1').bind(t).first();
  if (row && row.owner !== me.sub) return json({ error: 'taken' }, 409);
  if (d.action === 'revoke') {
    if (row) await env.DB.prepare('UPDATE rcpt_links SET revoked = 1 WHERE token = ?1').bind(t).run();
    return json({ ok: true });
  }
  if (!row) {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM rcpt_links WHERE owner = ?1')
      .bind(me.sub)
      .first();
    if (n && n.n >= PER_OWNER_LINKS) return json({ error: 'too many links' }, 429);
    await env.DB.prepare(
      'INSERT INTO rcpt_links (token, owner, email, label, created, expires, revoked, last_mail, biz) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 0, ?7)'
    )
      .bind(
        t,
        me.sub,
        clean(me.email, 160).toLowerCase(),
        clean(d.label, 40),
        now,
        now + LINK_DAYS * 864e5,
        clean(d.b, 80)
      )
      .run();
  } else {
    await env.DB.prepare(
      'UPDATE rcpt_links SET email = ?1, label = ?2, expires = ?3, biz = ?5 WHERE token = ?4 AND revoked = 0'
    )
      .bind(
        clean(me.email, 160).toLowerCase(),
        clean(d.label, 40),
        now + LINK_DAYS * 864e5,
        t,
        clean(d.b, 80)
      )
      .run();
  }
  return json({ ok: true });
}
