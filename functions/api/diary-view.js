/* POST /api/diary-view   (the member's page, diary.html)
   Body (JSON): { t: the private code from the link, pin: the 6-digit code }
   Returns the opening hours and the busy times (dates and times only: no names, no titles) so the page can show when the owner is free.
   A wrong code is counted: after PIN_TRIES wrong tries the link is locked for LOCK_MS, and every sender is limited per hour. */
import { rateLimit } from './signup.js';
import { json, clean, sameSite } from './receipt.js';
import { ensureTables, CODE_RE, PIN_TRIES, LOCK_MS, pinHash, localNow, addDays } from './diary-share.js';

/* checks the private code and the 6-digit code; returns { m: the member row, owner snapshot } or { r: a response to send back } */
export async function openLink(request, env, t, pin, now, scope) {
  if (!env.DB) return { r: json({ error: 'not set up' }, 503) };
  if (!sameSite(request)) return { r: json({ error: 'forbidden' }, 403) };
  await ensureTables(env.DB);
  if (await rateLimit(env.DB, request, new Date(now).toISOString(), scope, 120))
    return { r: json({ error: 'too many' }, 429) };
  t = clean(t, 40);
  pin = String(pin || '');
  if (!CODE_RE.test(t)) return { r: json({ error: 'wrong code' }, 403) };
  const m = await env.DB.prepare('SELECT * FROM dsh_members WHERE token = ?1').bind(t).first();
  if (!m || m.revoked) return { r: json({ error: 'wrong code' }, 403) };
  /* a link made without a 6-digit code (pin_hash empty) opens with the private link alone */
  const needPin = !!m.pin_hash;
  if (needPin && !/^\d{6}$/.test(pin)) return { r: json({ error: 'wrong code' }, 403) };
  if (m.locked_until > now) return { r: json({ error: 'locked', until: m.locked_until }, 429) };
  const ok = !needPin || (await pinHash(m.salt, pin)) === m.pin_hash;
  if (!ok) {
    const fails = (m.fails || 0) + 1;
    await env.DB.prepare('UPDATE dsh_members SET fails = ?1, locked_until = ?2 WHERE token = ?3')
      .bind(fails >= PIN_TRIES ? 0 : fails, fails >= PIN_TRIES ? now + LOCK_MS : 0, t)
      .run();
    return { r: json({ error: 'wrong code' }, 403) };
  }
  if (m.fails)
    await env.DB.prepare('UPDATE dsh_members SET fails = 0, last_seen = ?1 WHERE token = ?2')
      .bind(now, t)
      .run();
  else await env.DB.prepare('UPDATE dsh_members SET last_seen = ?1 WHERE token = ?2').bind(now, t).run();
  const row = await env.DB.prepare('SELECT body FROM dsh_snap WHERE owner = ?1').bind(m.owner).first();
  let snap = null;
  try {
    snap = row && JSON.parse(row.body);
  } catch (e) {}
  return { m, snap, t };
}
export async function onRequestPost({ request, env }) {
  const now = Date.now(),
    raw = await request.text();
  if (raw.length > 500) return json({ error: 'too large' }, 413);
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const o = await openLink(request, env, d.t, d.pin, now, 'dview');
  if (o.r) return o.r;
  if (!o.snap) return json({ error: 'not ready' }, 404);
  const ln = localNow(o.snap.tz, now),
    last = addDays(ln.d, o.snap.horizon),
    pend = await env.DB.prepare('SELECT d, s, e FROM dsh_book WHERE owner = ?1').bind(o.m.owner).all();
  const inRange = (x) => x.d >= ln.d && x.d <= last;
  return json({
    label: o.m.label,
    biz: o.snap.biz,
    tz: o.snap.tz,
    slot: o.snap.slot,
    notice: o.snap.notice,
    horizon: o.snap.horizon,
    hours: o.snap.hours,
    days: o.snap.days || {},
    today: ln.d,
    nowMin: ln.m,
    busy: o.snap.busy.filter(inRange).concat((pend.results || []).filter(inRange))
  });
}
