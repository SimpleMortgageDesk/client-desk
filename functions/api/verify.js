/* POST /api/verify   {action:'start', email, name}  -> emails a confirmation link (once a minute, 5 a day per address)
                      {action:'status', email}       -> {status:'confirmed'|'pending'|'none'}
   GET  /api/verify?t=TOKEN&e=EMAIL                   -> the link in the email: shows a "Confirm my email" button (opening it changes nothing)
   POST /api/verify (the button's form: t, e)         -> marks the address as confirmed
   Needs: the D1 database bound as DB (already used by sign-up) and a secret RESEND_API_KEY (Settings > Variables and Secrets).
   Optional variable MAIL_FROM, default "MySimpleDesk <support@mysimpledesk.co.uk>".
   Only an address that has asked for a link can be 'pending'. People who registered before this existed have no row, so are never locked out.
   Tokens are stored only as a hash and expire after 48 hours. */
import { ensureTable, tooMany, rateLimit, verifyMs } from './signup.js';

const say = (t, s, h) =>
  new Response(t, {
    status: s || 200,
    headers: Object.assign(
      {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-origin'
      },
      h || {}
    )
  });
const json = (o, s) => say(JSON.stringify(o), s, { 'Content-Type': 'application/json' });
const clean = (v, n) =>
  String(v == null ? '' : v)
    .replace(/[\u0000-\u001f\u007f<>]+/g, ' ')
    .trim()
    .slice(0, n);
const hex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/* accounts first seen before this moment pre-date email confirmation and are let through; everyone after must register and confirm */
const LEGACY_BEFORE = '2026-11-17T20:06:48.000Z';
const DAY_CAP = 300; /* most confirmation emails sent in one day, to all addresses together */
let ready = false;
async function table(db) {
  await ensureTable(db);
  if (ready) return;
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS verify (email TEXT PRIMARY KEY, token_hash TEXT, sent_at TEXT, sent_day TEXT, sent_n INTEGER DEFAULT 0, confirmed_at TEXT)'
    )
    .run();
  /* who registered, so the admin page can show people still waiting to confirm their email */
  for (const c of ['name', 'mobile', 'trade', 'first_at']) {
    try {
      await db.prepare('ALTER TABLE verify ADD COLUMN ' + c + ' TEXT').run();
    } catch (e) {}
  }
  ready = true;
}
const page = (title, body) =>
  say(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      title +
      '</title><style>body{font:16px system-ui,sans-serif;background:#FBFAF7;color:#101C26;margin:0;display:grid;place-items:center;min-height:100vh;padding:20px}main{max-width:440px;background:#fff;border:1px solid #D4DBDF;border-radius:14px;padding:28px}h1{font-size:22px;margin:0 0 10px}a.b{display:inline-block;margin-top:14px;background:#0A6B50;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600}</style></head><body><main>' +
      body +
      '</main></body></html>',
    200,
    { 'Content-Type': 'text/html;charset=utf-8' }
  );

/* Welcome email, sent once when the address is first confirmed. Best effort: a failure never blocks confirming. */
async function welcome(env, email, origin, given) {
  if (!env.RESEND_API_KEY || env.WELCOME_EMAIL === 'off') return;
  try {
    const u = await env.DB.prepare(
      'SELECT name FROM users WHERE email = ?1 OR lower(account_email) = ?1 LIMIT 1'
    )
      .bind(email)
      .first();
    const name = (clean(u && u.name, 80) || clean(given, 80)).split(' ')[0] || 'there',
      from = env.MAIL_FROM || 'MySimpleDesk <support@mysimpledesk.co.uk>';
    const app = origin + '/?p=login',
      btn =
        'display:inline-block;background:#0A6B50;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600';
    const html =
      '<div style="font:16px system-ui,sans-serif;color:#101C26;max-width:480px;line-height:1.5"><p>Hello ' +
      name +
      ',</p><p>Welcome to MySimpleDesk. Your email is confirmed and your account is ready.</p><p><b>Getting started</b></p><ol style="padding-left:20px"><li>Log in with the same Microsoft or Google account you registered with.</li><li>Add your first client, property or job.</li><li>Set a reminder so nothing gets missed.</li></ol><p><a href="' +
      app +
      '" style="' +
      btn +
      '">Open MySimpleDesk</a></p><p>Your records are saved in your own OneDrive or Google Drive, so they stay yours.</p><p style="font-size:14px;color:#58697A">Need a hand? Just reply to this email or use Contact support in the Help section.</p><p>Thank you for joining,<br>The MySimpleDesk team</p></div>';
    const text =
      'Hello ' +
      name +
      ',\n\nWelcome to MySimpleDesk. Your email is confirmed and your account is ready.\n\nGetting started:\n1. Log in with the same Microsoft or Google account you registered with.\n2. Add your first client, property or job.\n3. Set a reminder so nothing gets missed.\n\nOpen the app: ' +
      app +
      '\n\nYour records are saved in your own OneDrive or Google Drive, so they stay yours.\n\nNeed a hand? Reply to this email or use Contact support in the Help section.\n\nThe MySimpleDesk team';
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: 'support@mysimpledesk.co.uk',
        subject: 'Welcome to MySimpleDesk',
        html,
        text
      })
    });
  } catch (x) {
    /* ignore */
  }
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return page('Not ready', '<h1>Not ready yet</h1><p>Please try again later.</p>');
  const u = new URL(request.url),
    t = u.searchParams.get('t') || '',
    e = clean(u.searchParams.get('e'), 160).toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(t) || !EMAIL.test(e))
    return page(
      'Link problem',
      '<h1>This link is not valid</h1><p>Open the latest email we sent you and use that link, or register again.</p>'
    );
  await table(env.DB);
  const row = await env.DB.prepare('SELECT token_hash, sent_at, confirmed_at FROM verify WHERE email = ?1')
    .bind(e)
    .first();
  if (row && row.confirmed_at)
    return page(
      'Confirmed',
      '<h1>Already confirmed</h1><p>Your email address is confirmed. You can log in.</p><a class="b" href="/?p=login">Log in</a>'
    );
  if (!row || row.token_hash !== (await sha(t)) || Date.now() - Date.parse(row.sent_at) > 48 * 3600e3)
    return page(
      'Link problem',
      '<h1>This link has expired or is not valid</h1><p>Go back to the app and press <b>Send the email again</b>.</p><a class="b" href="/?p=login">Open the app</a>'
    );
  /* opening the link only shows a button: some email programs open every link to scan it, and that must not confirm the address by itself */
  const attr = (v) =>
    String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return page(
    'Confirm your email',
    '<h1>Confirm your email</h1><p>Press the button to confirm <b>' +
      attr(e) +
      '</b>.</p><form method="post" action="/api/verify"><input type="hidden" name="t" value="' +
      attr(t) +
      '"><input type="hidden" name="e" value="' +
      attr(e) +
      '"><button class="b" type="submit" style="border:0;cursor:pointer;font:inherit">Confirm my email</button></form>'
  );
}
/* the button above: this is what actually confirms the address */
async function confirmByForm({ request, env }) {
  const u = new URL(request.url);
  let f;
  try {
    f = await request.formData();
  } catch (x) {
    return page(
      'Link problem',
      '<h1>This link is not valid</h1><p>Open the latest email we sent you and use that link.</p>'
    );
  }
  const t = String(f.get('t') || ''),
    e = clean(f.get('e'), 160).toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(t) || !EMAIL.test(e))
    return page(
      'Link problem',
      '<h1>This link is not valid</h1><p>Open the latest email we sent you and use that link, or register again.</p>'
    );
  await table(env.DB);
  const row = await env.DB.prepare('SELECT token_hash, sent_at, confirmed_at FROM verify WHERE email = ?1')
    .bind(e)
    .first();
  if (row && row.confirmed_at)
    return page(
      'Confirmed',
      '<h1>Already confirmed</h1><p>Your email address is confirmed. You can log in.</p><a class="b" href="/?p=login">Log in</a>'
    );
  if (!row || row.token_hash !== (await sha(t)) || Date.now() - Date.parse(row.sent_at) > 48 * 3600e3)
    return page(
      'Link problem',
      '<h1>This link has expired or is not valid</h1><p>Go back to the app and press <b>Send the email again</b>.</p><a class="b" href="/?p=login">Open the app</a>'
    );
  await env.DB.prepare('UPDATE verify SET confirmed_at = ?2, token_hash = NULL WHERE email = ?1')
    .bind(e, new Date().toISOString())
    .run();
  await welcome(
    env,
    e,
    u.origin
  ); /* once only: the 'already confirmed' branch above returns before reaching here */
  return page(
    'Confirmed',
    '<h1>Email confirmed</h1><p>Thank you. Your email address is confirmed. You can now log in.</p><a class="b" href="/?p=login">Log in</a>'
  );
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'not set up' }, 503);
  const origin = request.headers.get('Origin');
  let oh = '';
  try {
    oh = new URL(origin).host;
  } catch (e) {}
  if (!origin || oh !== new URL(request.url).host) return json({ error: 'forbidden' }, 403);
  const site = request.headers.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin') return json({ error: 'forbidden' }, 403);
  if (/^application\/x-www-form-urlencoded/i.test(request.headers.get('Content-Type') || ''))
    return confirmByForm({ request, env });
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: 'too large' }, 413);
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    return json({ error: 'bad request' }, 400);
  }
  const email = clean(d.email, 160).toLowerCase();
  if (!EMAIL.test(email)) return json({ error: 'bad email' }, 400);
  await table(env.DB);
  const row = await env.DB.prepare(
    'SELECT sent_at, sent_day, sent_n, confirmed_at FROM verify WHERE email = ?1'
  )
    .bind(email)
    .first();
  if (d.action === 'proof') {
    /* Microsoft or Google has just signed this person in with this address, and the app holds their signed proof of it. That is stronger evidence than a link in an email, so the address is confirmed straight away. */
    const nowP = new Date().toISOString();
    if (await rateLimit(env.DB, request, nowP, 'proof', 40)) return json({ error: 'too many requests' }, 429);
    const id = d.idt ? await verifyMs(String(d.idt), env) : null;
    if (!id || !id.email || id.email !== email) return json({ error: 'not proven' }, 403);
    const first = !(row && row.confirmed_at);
    await env.DB.prepare(
      "INSERT INTO verify (email, token_hash, sent_at, sent_day, sent_n, confirmed_at, name, mobile, trade, first_at) VALUES (?1, NULL, ?2, ?3, 0, ?2, ?4, ?5, ?6, ?2) ON CONFLICT(email) DO UPDATE SET token_hash = NULL, confirmed_at = COALESCE(verify.confirmed_at, ?2), name = COALESCE(NULLIF(?4, ''), verify.name), mobile = COALESCE(NULLIF(?5, ''), verify.mobile), trade = COALESCE(NULLIF(?6, ''), verify.trade), first_at = COALESCE(verify.first_at, ?2)"
    )
      .bind(email, nowP, nowP.slice(0, 10), clean(d.name, 80), clean(d.mobile, 30), clean(d.trade, 60))
      .run();
    if (first) await welcome(env, email, new URL(request.url).origin, d.name);
    return json({ status: 'confirmed' });
  }
  if (d.action === 'taken') {
    /* asked from the Register form before anything is sent: is there already an account for this address? Limited per sender like the status check. */
    if (await rateLimit(env.DB, request, new Date().toISOString(), 'status', 120))
      return json({ error: 'too many requests' }, 429);
    try {
      const u = await env.DB.prepare(
        'SELECT 1 AS x FROM users WHERE (email = ?1 OR lower(account_email) = ?1) AND deleted_at IS NULL LIMIT 1'
      )
        .bind(email)
        .first();
      const vr = await env.DB.prepare('SELECT confirmed_at FROM verify WHERE email = ?1').bind(email).first();
      const taken = !!u || !!(vr && vr.confirmed_at);
      return json({ taken, confirmed: !!(vr && vr.confirmed_at) || (taken && !vr) });
    } catch (e) {
      return json({ error: 'could not check' }, 503);
    }
  }
  if (d.action === 'status') {
    /* anyone can ask whether an address is registered, so each sender is limited: it stops people trying a long list of addresses */
    if (await rateLimit(env.DB, request, new Date().toISOString(), 'status', 120))
      return json({ error: 'too many requests' }, 429);
    const key = /^[a-f0-9]{32,64}$/.test(String(d.k || '')) ? String(d.k) : '';
    let sus = false,
      no = null,
      since = null,
      pay = 'trial',
      tu = null,
      at = null,
      gate = 'register',
      confirmed = false,
      pending = false;
    try {
      const alt = EMAIL.test(clean(d.alt, 160).toLowerCase()) ? clean(d.alt, 160).toLowerCase() : email;
      const u = await env.DB.prepare(
        'SELECT 1 AS x FROM users WHERE (email IN (?1, ?2) OR lower(account_email) IN (?1, ?2)) AND suspended IS NOT NULL AND deleted_at IS NULL LIMIT 1'
      )
        .bind(email, alt)
        .first();
      sus = !!u;
      /* every email address linked to this account: the one asked about, the one typed at registration, and the ones the sign-up list ties together */
      const links = await env.DB.prepare(
        'SELECT email, first_seen FROM users WHERE (email IN (?1, ?2) OR lower(account_email) IN (?1, ?2)) AND deleted_at IS NULL'
      )
        .bind(email, alt)
        .all();
      const set = [email];
      if (alt !== email) set.push(alt);
      let legacy = false,
        oldest = null;
      (links.results || []).forEach((r) => {
        if (set.indexOf(r.email) < 0 && set.length < 6) set.push(r.email);
        if (r.first_seen && r.first_seen < LEGACY_BEFORE) legacy = true;
        if (r.first_seen && (!oldest || r.first_seen < oldest)) oldest = r.first_seen;
      });
      let oldAsk = false;
      for (const e of set) {
        const vr = await env.DB.prepare('SELECT confirmed_at, sent_at FROM verify WHERE email = ?1')
          .bind(e)
          .first();
        if (!vr) continue;
        if (vr.confirmed_at) confirmed = true;
        else {
          pending = true;
          /* an account that existed before this link was asked for is never held back: stops someone locking out an existing user by asking for a link in their name */ if (
            oldest &&
            vr.sent_at &&
            oldest < new Date(Date.parse(vr.sent_at) - 3600e3).toISOString()
          )
            oldAsk = true;
        }
      }
      /* the rule: only a registered and confirmed account gets in. Accounts from before confirmation existed are let through; anyone else must register and confirm. */
      gate = confirmed ? 'allow' : legacy || (pending && oldAsk) ? 'allow' : pending ? 'confirm' : 'register';
      const me = await env.DB.prepare(
        'SELECT user_no, pay, trade_unlock, all_trades, del_key, ms_sub, COALESCE(signed_up, first_seen) AS since FROM users WHERE (email IN (?1, ?2) OR lower(account_email) IN (?1, ?2)) AND deleted_at IS NULL ORDER BY COALESCE(signed_up, first_seen) ASC LIMIT 1'
      )
        .bind(email, alt)
        .first();
      /* the user number, dates and payment status go only to the app signed in to that account (it holds the matching key) */
      /* once the account is tied to a Microsoft sign-in, only Microsoft's proof of that sign-in will do */
      const id = me && me.ms_sub && d.idt ? await verifyMs(String(d.idt), env) : null;
      if (me && (me.ms_sub ? id && id.sub === me.ms_sub : key && me.del_key && me.del_key === key)) {
        no = me.user_no;
        since = me.since;
        pay = me.pay || 'trial';
        tu = me.trade_unlock || null;
        at = me.all_trades || null;
      }
    } catch (e) {
      return json({ error: 'could not check' }, 503);
    }
    return json({
      status: confirmed ? 'confirmed' : gate === 'confirm' ? 'pending' : 'none',
      gate,
      suspended: sus,
      no,
      since,
      pay,
      tu,
      at
    });
  }
  if (d.action !== 'start') return json({ error: 'bad request' }, 400);
  if (clean(d.name, 80).length < 2) return json({ error: 'name needed' }, 400);
  if (!env.RESEND_API_KEY) return json({ error: 'email sending is not set up' }, 503);
  if (row && row.confirmed_at) return json({ status: 'confirmed' });
  const now = new Date(),
    nowIso = now.toISOString(),
    day = nowIso.slice(0, 10);
  if (await tooMany(env.DB, request, nowIso)) return json({ error: 'too many requests' }, 429);
  if (row && Date.now() - Date.parse(row.sent_at) < 60e3) return json({ status: 'pending', wait: true });
  const all = await env.DB.prepare('SELECT COALESCE(SUM(sent_n), 0) AS c FROM verify WHERE sent_day = ?1')
    .bind(day)
    .first();
  if (all && all.c >= DAY_CAP) return json({ error: 'too many emails today' }, 429);
  const n = row && row.sent_day === day ? row.sent_n || 0 : 0;
  if (n >= 5) return json({ error: 'too many emails today' }, 429);
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const link = new URL(request.url).origin + '/api/verify?t=' + token + '&e=' + encodeURIComponent(email);
  const name = clean(d.name, 80) || 'there',
    from = env.MAIL_FROM || 'MySimpleDesk <support@mysimpledesk.co.uk>';
  const html =
    '<div style="font:16px system-ui,sans-serif;color:#101C26;max-width:480px"><p>Hello ' +
    name +
    ',</p><p>Please confirm your email address to finish registering with MySimpleDesk.</p><p><a href="' +
    link +
    '" style="display:inline-block;background:#0A6B50;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Confirm my email</a></p><p style="font-size:13px;color:#58697A">Or copy this link into your browser:<br>' +
    link +
    '</p><p style="font-size:13px;color:#58697A">The link works for 48 hours. If you did not register, you can ignore this email.</p></div>';
  const text =
    'Hello ' +
    name +
    ',\n\nPlease confirm your email address to finish registering with MySimpleDesk:\n' +
    link +
    '\n\nThe link works for 48 hours. If you did not register, ignore this email.';
  let ok = false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [email], subject: 'Confirm your email for MySimpleDesk', html, text })
    });
    ok = r.ok;
  } catch (e) {
    ok = false;
  }
  if (!ok) return json({ error: 'could not send' }, 502);
  await env.DB.prepare(
    'INSERT INTO verify (email, token_hash, sent_at, sent_day, sent_n, name, mobile, trade, first_at) VALUES (?1, ?2, ?3, ?4, 1, ?6, ?7, ?8, ?3) ON CONFLICT(email) DO UPDATE SET token_hash = ?2, sent_at = ?3, sent_day = ?4, sent_n = ?5, name = ?6, mobile = ?7, trade = ?8, first_at = COALESCE(verify.first_at, ?3)'
  )
    .bind(
      email,
      await sha(token),
      nowIso,
      day,
      n + 1,
      clean(d.name, 80),
      clean(d.mobile, 30),
      clean(d.trade, 60)
    )
    .run();
  return json({ status: 'pending' });
}
