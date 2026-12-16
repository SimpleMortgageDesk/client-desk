/* Share your diary with other people (a receptionist, a team): they see when you are free and book appointments.
   POST /api/diary-share   (the owner's app, signed in: Authorization: Bearer <proof of sign-in>)
   Body (JSON): { action: "add" | "revoke" | "publish" | "pull" | "ack", ... }
     add:     { t: private code of the link (12 letters and digits), label: the member's name, pin: a 6-digit code }
     revoke:  { t }
     publish: { snap: { biz, tz, slot, notice, horizon, hours: { "1": [540, 1020], ... }, busy: [{ d: "2026-12-15", s: 540, e: 570 }] } }
     pull:    {}  -> the bookings waiting to be collected
     ack:     { ids: [...] }  -> the app has saved them in its own diary, so they are deleted here
   The member's page (diary.html) calls diary-view.js and diary-book.js with the private code and the 6-digit code.

   What this server holds, and what it does not:
   - only the times that are busy (a date and two times, no names, no titles) and each member's private code;
   - a booking's details (who it is for, a note, a phone number) are locked in the member's own browser with a key that is in the link
     after the # and never reaches us, so we cannot read them. They wait here until the owner's app collects and deletes them.

   This address is open to the internet only for the owner (proof of sign-in) and the same-origin app. */
import { rateLimit } from './signup.js';
import { ensureTables as rcptTables, json, clean, sameSite, who, hex } from './receipt.js';

export const CODE_RE = /^[a-z0-9]{8,40}$/;
export const PER_OWNER_MEMBERS = 30,
  MAX_BUSY = 3000,
  MAX_HORIZON = 186,
  KEEP_DAYS = 30,
  PER_OWNER_WAITING = 200,
  PIN_TRIES = 6,
  LOCK_MS = 15 * 60e3;
let ready = false;
export async function ensureTables(db) {
  if (ready) return;
  await rcptTables(db);
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS dsh_members (token TEXT PRIMARY KEY, owner TEXT, label TEXT, salt TEXT, pin_hash TEXT, created INTEGER, revoked INTEGER DEFAULT 0, fails INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0, last_seen INTEGER DEFAULT 0)'
    )
    .run();
  await db
    .prepare('CREATE TABLE IF NOT EXISTS dsh_snap (owner TEXT PRIMARY KEY, body TEXT, updated INTEGER)')
    .run();
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS dsh_book (id TEXT PRIMARY KEY, owner TEXT, token TEXT, label TEXT, d TEXT, s INTEGER, e INTEGER, blob TEXT, created INTEGER)'
    )
    .run();
  try {
    await db.prepare('CREATE INDEX IF NOT EXISTS dsh_book_owner ON dsh_book (owner)').run();
  } catch (e) {}
  ready = true;
}
export const pinHash = (salt, pin) => hex(salt + '|' + pin, 64);
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/* the date and minutes now in the owner's time zone, so "in the past" and "opening hours" mean the owner's local time */
export function localNow(tz, now) {
  try {
    const p = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz || 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date(now));
    const g = (t) => +(p.find((x) => x.type === t) || {}).value;
    return {
      d: `${p.find((x) => x.type === 'year').value}-${p.find((x) => x.type === 'month').value}-${p.find((x) => x.type === 'day').value}`,
      m: g('hour') * 60 + g('minute')
    };
  } catch (e) {
    return localNow('Europe/London', now);
  }
}
export const addDays = (d, n) =>
  new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const weekday = (d) => new Date(Date.parse(d + 'T00:00:00Z')).getUTCDay();
/* clean up what the owner's app sent as a snapshot of the diary */
export function cleanSnap(s) {
  if (!s || typeof s !== 'object') return null;
  const hours = {};
  for (let w = 0; w < 7; w++) {
    const h = s.hours && s.hours[w];
    if (Array.isArray(h) && whole(h[0], 0, 1435) && whole(h[1], 5, 1440) && h[1] > h[0])
      hours[w] = [h[0], h[1]];
  }
  const busy = [];
  for (const b of Array.isArray(s.busy) ? s.busy.slice(0, MAX_BUSY) : []) {
    if (b && isDate(b.d) && whole(b.s, 0, 1435) && whole(b.e, 5, 1440) && b.e > b.s)
      busy.push({ d: b.d, s: b.s, e: b.e });
  }
  /* days that differ from the usual week: [] means closed all day, [from, to] means their own hours */
  const days = {};
  if (s.days && typeof s.days === 'object') {
    for (const [d, v] of Object.entries(s.days).slice(0, 400)) {
      if (!isDate(d) || !Array.isArray(v)) continue;
      if (v.length === 0) days[d] = [];
      else if (whole(v[0], 0, 1435) && whole(v[1], 5, 1440) && v[1] > v[0]) days[d] = [v[0], v[1]];
    }
  }
  const slot = [15, 20, 30, 45, 60, 90].includes(+s.slot) ? +s.slot : 30;
  let tz = clean(s.tz, 60);
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz });
  } catch (e) {
    tz = 'Europe/London';
  }
  return {
    biz: clean(s.biz, 80),
    tz,
    slot,
    notice: whole(+s.notice, 0, 168) ? +s.notice : 2,
    horizon: whole(+s.horizon, 1, MAX_HORIZON) ? +s.horizon : 92,
    hours,
    days,
    busy
  };
}
export async function sweep(env, now) {
  try {
    await env.DB.prepare('DELETE FROM dsh_book WHERE created < ?1')
      .bind(now - KEEP_DAYS * 864e5)
      .run();
  } catch (e) {}
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'not set up' }, 503);
  if (!sameSite(request)) return json({ error: 'forbidden' }, 403);
  const me = await who(request, env);
  if (!me) return json({ error: 'sign in again' }, 401);
  const raw = await request.text();
  if (raw.length > 200000) return json({ error: 'too large' }, 413);
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const now = Date.now();
  await ensureTables(env.DB);
  if (await rateLimit(env.DB, request, new Date(now).toISOString(), 'dshare', 600))
    return json({ error: 'too many' }, 429);
  const a = d.action;
  if (a === 'add') {
    const t = clean(d.t, 40),
      pin = String(d.pin || '');
    /* the 6-digit code is optional: with no code, the private link alone opens the diary */
    if (!CODE_RE.test(t) || (pin !== '' && !/^\d{6}$/.test(pin))) return json({ error: 'bad request' }, 400);
    const row = await env.DB.prepare('SELECT owner FROM dsh_members WHERE token = ?1').bind(t).first();
    if (row && row.owner !== me.sub) return json({ error: 'taken' }, 409);
    if (!row) {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM dsh_members WHERE owner = ?1 AND revoked = 0')
        .bind(me.sub)
        .first();
      if (n && n.n >= PER_OWNER_MEMBERS) return json({ error: 'too many people' }, 429);
    }
    const salt = await hex(me.sub + '|' + now + '|' + Math.random(), 16),
      ph = pin === '' ? '' : await pinHash(salt, pin);
    if (row)
      await env.DB.prepare(
        'UPDATE dsh_members SET label = ?1, salt = ?2, pin_hash = ?3, revoked = 0, fails = 0, locked_until = 0 WHERE token = ?4'
      )
        .bind(clean(d.label, 40), salt, ph, t)
        .run();
    else
      await env.DB.prepare(
        'INSERT INTO dsh_members (token, owner, label, salt, pin_hash, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
      )
        .bind(t, me.sub, clean(d.label, 40), salt, ph, now)
        .run();
    return json({ ok: true });
  }
  if (a === 'revoke') {
    const t = clean(d.t, 40);
    if (!CODE_RE.test(t)) return json({ error: 'bad request' }, 400);
    await env.DB.prepare('UPDATE dsh_members SET revoked = 1 WHERE token = ?1 AND owner = ?2')
      .bind(t, me.sub)
      .run();
    return json({ ok: true });
  }
  if (a === 'publish') {
    const snap = cleanSnap(d.snap);
    if (!snap) return json({ error: 'bad request' }, 400);
    await env.DB.prepare(
      'INSERT INTO dsh_snap (owner, body, updated) VALUES (?1, ?2, ?3) ON CONFLICT(owner) DO UPDATE SET body = ?2, updated = ?3'
    )
      .bind(me.sub, JSON.stringify(snap), now)
      .run();
    if (Math.random() < 0.05) await sweep(env, now);
    return json({ ok: true });
  }
  if (a === 'pull') {
    const r = await env.DB.prepare(
      'SELECT id, label, d, s, e, blob, created FROM dsh_book WHERE owner = ?1 ORDER BY created LIMIT 50'
    )
      .bind(me.sub)
      .all();
    return json({ items: r.results || [] });
  }
  if (a === 'ack') {
    const ids = (Array.isArray(d.ids) ? d.ids : []).slice(0, 50).map((x) => clean(x, 60));
    for (const id of ids)
      await env.DB.prepare('DELETE FROM dsh_book WHERE id = ?1 AND owner = ?2').bind(id, me.sub).run();
    return json({ ok: true });
  }
  return json({ error: 'bad request' }, 400);
}
