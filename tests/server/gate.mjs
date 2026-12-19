import { DatabaseSync } from 'node:sqlite';
const sig = await import(new URL('../../functions/api/signup.js', import.meta.url).href);
const ver = await import(new URL('../../functions/api/verify.js', import.meta.url).href);
const sdb = new DatabaseSync(':memory:');
const env = { DB: { prepare(sql) { const st = sdb.prepare(sql); let args = []; const o = { bind(...a) { args = a; return o; }, async first() { return st.get(...args) || null; }, async run() { st.run(...args); return {}; }, async all() { return { results: st.all(...args) }; } }; return o; } }, RESEND_API_KEY: 'test' };
const sent = []; globalThis.fetch = async (u, o) => { if (String(u).includes('resend.com')) { sent.push(JSON.parse(o.body)); return { ok: true }; } return { json: async () => ({}) }; };
const R = []; const ok = (n, v, i) => R.push([v ? 'PASS' : 'FAIL', n, i || '']);
let ipn = 0; const hdr = () => ({ Origin: 'https://mysimpledesk.co.uk', 'CF-Connecting-IP': '10.0.0.' + (++ipn) });
const V = body => ver.onRequestPost({ request: new Request('https://mysimpledesk.co.uk/api/verify', { method: 'POST', headers: hdr(), body: JSON.stringify(body) }), env });
const S = body => sig.onRequestPost({ request: new Request('https://mysimpledesk.co.uk/api/signup', { method: 'POST', headers: hdr(), body: JSON.stringify(body) }), env });
const st = async (email, extra) => (await (await V(Object.assign({ action: 'status', email }, extra || {}))).json());
const K = 'a'.repeat(40);
// 1 a stranger who never registered
let r = await st('nobody@example.com'); ok('never registered: gate is register', r.gate === 'register' && r.status === 'none', JSON.stringify(r));
// 2 an unregistered sign-in's activity creates nothing
await S({ event: 'seen', email: 'nobody@example.com', name: 'No Body', k: K }); r = sdb.prepare("SELECT COUNT(*) c FROM users").get(); ok('activity from an unregistered sign-in creates no entry', r.c === 0);
// 3 an incomplete registration creates nothing
let x = await S({ event: 'signup', email: 'half@example.com', name: 'Half Done', mobile: '', trade: '', k: K }); ok('incomplete registration is refused', x.status === 400 && sdb.prepare("SELECT COUNT(*) c FROM users").get().c === 0, x.status);
x = await S({ event: 'signup', email: 'half@example.com', name: 'Half Done', mobile: '07700 900123', trade: '', k: K }); ok('registration without the kind of work is refused', x.status === 400);
// 4 start needs a real name
x = await V({ action: 'start', email: 'new@example.com', name: '' }); ok('confirmation email not sent without a name', x.status === 400 && sent.length === 0);
// 5 registered: start -> pending
x = await V({ action: 'start', email: 'new@example.com', name: 'New Person' }); ok('confirmation email is sent', x.status === 200 && sent.length === 1 && sent[0].to[0] === 'new@example.com');
r = await st('new@example.com'); ok('after start, before confirming: gate is confirm (blocked)', r.gate === 'confirm' && r.status === 'pending', JSON.stringify(r));
// 6 still blocked even after the signup entry exists
await S({ event: 'signup', email: 'new@example.com', name: 'New Person', mobile: '07700 900123', trade: 'Plumber', account: 'Microsoft', k: K });
r = await st('new@example.com', { k: K }); ok('registered entry exists but unconfirmed: still blocked', r.gate === 'confirm', JSON.stringify(r));
// 7 confirm via the emailed link
const link = new URL(sent[0].text.match(/https?:\/\/\S+/)[0]);
x = await ver.onRequestGet({ request: new Request(link.href), env }); const pg = await x.text();
ok('opening the emailed link only shows a Confirm button', x.status === 200 && /Confirm my email/.test(pg));
r = await st('new@example.com', { k: K }); ok('and opening it (as an email scanner does) confirms nothing', r.gate === 'confirm', JSON.stringify(r));
const fm = (o) => ver.onRequestPost({ env, request: new Request('https://mysimpledesk.co.uk/api/verify', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://mysimpledesk.co.uk', 'Sec-Fetch-Site': 'same-origin' }, o.h || {}), body: new URLSearchParams(o.b).toString() }) });
x = await fm({ b: { t: link.searchParams.get('t'), e: 'someone-else@example.com' } }); ok('the button with another address does nothing', !/Email confirmed/.test(await x.text()));
x = await fm({ b: { t: link.searchParams.get('t'), e: link.searchParams.get('e') }, h: { Origin: 'https://evil.example' } }); ok('another website cannot press the button', x.status === 403);
x = await fm({ b: { t: link.searchParams.get('t'), e: link.searchParams.get('e') } }); ok('pressing the button confirms', x.status === 200 && /Email confirmed/.test(await x.text()));
r = await st('new@example.com', { k: K }); ok('after confirming: gate is allow', r.gate === 'allow' && r.status === 'confirmed', JSON.stringify(r));
// 8 a different, unconfirmed account typed into the same call cannot ride on it
r = await st('other@example.com'); ok('another email is not let in by that confirmation', r.gate === 'register');
// 9 account email differs from the typed email: typed one linked and confirmed
sdb.prepare("UPDATE users SET account_email = 'acct@outlook.com' WHERE email = 'new@example.com'").run();
r = await st('acct@outlook.com', { alt: 'new@example.com' }); ok('account email linked to a confirmed registration is allowed', r.gate === 'allow', JSON.stringify(r));
// 10 an account from before confirmation existed is let through
sdb.prepare("INSERT INTO users (email, name, first_seen, last_seen, days_active) VALUES ('old@example.com','Old User','2026-11-10T10:00:00.000Z','2026-11-10T10:00:00.000Z',3)").run();
r = await st('old@example.com'); ok('an existing account from before is not locked out', r.gate === 'allow', JSON.stringify(r));
// 11 an entry created after the cut-off without confirming is not let through
sdb.prepare("INSERT INTO users (email, name, first_seen, last_seen, days_active) VALUES ('late@example.com','Late User',?1,?1,1)").run(new Date(Date.now()+86400000).toISOString());
r = await st('late@example.com'); ok('a new entry that never confirmed is not let through', r.gate === 'register', JSON.stringify(r));
// 12 attacker asking for a link in an old user's name cannot lock them out
await V({ action: 'start', email: 'old@example.com', name: 'Attacker' }); r = await st('old@example.com'); ok('asking for a link in an old user\'s name does not lock them out', r.gate === 'allow', JSON.stringify(r));
// 13 a deleted account has to register again
sdb.prepare("UPDATE users SET deleted_at = '2026-11-20T00:00:00.000Z' WHERE email = 'old@example.com'").run();
r = await st('old@example.com'); ok('a deleted account is not let in (confirmed or not)', r.gate === 'register' || r.gate === 'confirm', JSON.stringify(r));
// 14 suspended still reported
sdb.prepare("UPDATE users SET suspended = '2026-11-20T00:00:00.000Z' WHERE email = 'new@example.com'").run(); r = await st('new@example.com', { k: K }); ok('suspension is still reported', r.suspended === true);
const f = R.filter(x => x[0] === 'FAIL'); console.log(R.length + ' checks, ' + f.length + ' failed'); R.forEach(x => { if (x[0] === 'FAIL') console.log(x[0], x[1], x[2]); });
