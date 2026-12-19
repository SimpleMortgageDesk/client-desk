/* POST /api/diary-book   (the member's page, diary.html)
   Body (JSON): { t, pin, d: "2026-12-15", s: start minute of the day, e: end minute, blob: the booking's details locked in the member's browser }
   The details (who it is for, a note, a phone number) are locked with a key that is only in the link after the #, so we cannot read them.
   They wait here until the owner's app collects them, and are then deleted. Times are checked here against the opening hours and the busy times,
   so two people cannot book the same time. */
import { json, clean, hex } from './receipt.js';
import { PER_OWNER_WAITING, localNow, addDays, weekday } from './diary-share.js';
import { openLink } from './diary-view.js';

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export async function onRequestPost({ request, env }) {
  const now = Date.now(),
    raw = await request.text();
  if (raw.length > 8000) return json({ error: 'too large' }, 413);
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const o = await openLink(request, env, d.t, d.pin, now, 'dbook');
  if (o.r) return o.r;
  const snap = o.snap;
  if (!snap) return json({ error: 'not ready' }, 404);
  const day = clean(d.d, 10),
    s = d.s,
    e = d.e,
    blob = typeof d.blob === 'string' ? d.blob : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !whole(s, 0, 1435) || !whole(e, 5, 1440) || s % 5 || e % 5)
    return json({ error: 'bad request' }, 400);
  /* a date that looks right but is not on the calendar (31 February) is refused */
  const chk = new Date(day + 'T00:00:00Z');
  if (isNaN(chk.getTime()) || chk.toISOString().slice(0, 10) !== day)
    return json({ error: 'bad request' }, 400);
  if (e - s < 15 || e - s > 240) return json({ error: 'bad length' }, 400);
  if (!/^[A-Za-z0-9_-]{16,6000}$/.test(blob)) return json({ error: 'bad request' }, 400);
  const ln = localNow(snap.tz, now);
  if (day < ln.d || day > addDays(ln.d, snap.horizon)) return json({ error: 'date' }, 409);
  if (day === ln.d && s < ln.m + snap.notice * 60) return json({ error: 'too soon' }, 409);
  /* a day that differs from the usual week (closed, or its own hours) overrides the weekday's hours */
  const special =
    snap.days && Object.prototype.hasOwnProperty.call(snap.days, day) ? snap.days[day] : undefined;
  const h = special !== undefined ? (special.length ? special : null) : snap.hours[weekday(day)];
  if (!h || s < h[0] || e > h[1]) return json({ error: 'closed' }, 409);
  const clash = (x) => x.d === day && x.s < e && x.e > s;
  if (snap.busy.some(clash)) return json({ error: 'taken' }, 409);
  const pend = await env.DB.prepare('SELECT d, s, e FROM dsh_book WHERE owner = ?1').bind(o.m.owner).all();
  if ((pend.results || []).some(clash)) return json({ error: 'taken' }, 409);
  if ((pend.results || []).length >= PER_OWNER_WAITING) return json({ error: 'full' }, 429);
  const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM dsh_book WHERE token = ?1 AND created > ?2')
    .bind(o.t, now - 864e5)
    .first();
  if (mine && mine.n >= 30) return json({ error: 'too many' }, 429);
  const id = await hex(o.m.owner + '|' + now + '|' + Math.random(), 24);
  /* the check and the booking are ONE statement, so two people choosing the same time at the same moment cannot both get it:
     the row is only added if nothing already waiting overlaps it */
  const res = await env.DB.prepare(
    'INSERT INTO dsh_book (id, owner, token, label, d, s, e, blob, created) ' +
      'SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9 ' +
      'WHERE NOT EXISTS (SELECT 1 FROM dsh_book WHERE owner = ?2 AND d = ?5 AND s < ?7 AND e > ?6)'
  )
    .bind(id, o.m.owner, o.t, clean(o.m.label, 40), day, s, e, blob, now)
    .run();
  const changes = res && (res.meta ? res.meta.changes : res.changes);
  if (!changes) return json({ error: 'taken' }, 409);
  return json({ ok: true, id });
}
