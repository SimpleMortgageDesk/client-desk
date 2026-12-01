import { DatabaseSync } from 'node:sqlite';
const sig = await import(new URL('../../functions/api/signup.js', import.meta.url).href);
const ver = await import(new URL('../../functions/api/verify.js', import.meta.url).href);
const adm = await import(new URL('../../functions/api/admin/users.js', import.meta.url).href);
const sdb = new DatabaseSync(':memory:');
const mk = extra => Object.assign({ DB: { prepare(sql) { const st = sdb.prepare(sql); let a = []; const o = { bind(...x) { a = x; return o; }, async first() { return st.get(...a) || null; }, async run() { st.run(...a); return {}; }, async all() { return { results: st.all(...a) }; } }; return o; } } }, extra || {});
const R = []; const ok = (n, v, i) => R.push([v ? 'PASS' : 'FAIL', n, i || '']);
const env = mk(); const st = (ip) => ver.onRequestPost({ request: new Request('https://mysimpledesk.co.uk/api/verify', { method: 'POST', headers: { Origin: 'https://mysimpledesk.co.uk', 'CF-Connecting-IP': ip }, body: JSON.stringify({ action: 'status', email: 'x@example.com' }) }), env });
let codes = []; for (let i = 0; i < 125; i++) codes.push((await st('7.7.7.7')).status);
ok('first 120 email checks from one sender are answered', codes.slice(0, 120).every(c => c === 200), [...new Set(codes.slice(0, 120))].join());
ok('the 121st and later are refused (429)', codes.slice(120).every(c => c === 429), codes.slice(118, 125).join());
ok('a different sender is not affected', (await st('8.8.8.8')).status === 200);
// the sign-up counter is separate: heavy status use does not block registering
const sp = await sig.onRequestPost({ request: new Request('https://mysimpledesk.co.uk/api/signup', { method: 'POST', headers: { Origin: 'https://mysimpledesk.co.uk', 'CF-Connecting-IP': '7.7.7.7' }, body: JSON.stringify({ event: 'signup', email: 'p@example.com', name: 'Pat Person', mobile: '07700900123', trade: 'Plumber', k: 'a'.repeat(40) }) }), env });
ok('the sender who hit the status limit can still register (separate counters)', sp.status === 200, sp.status);
// admin flag, using a signed fake Access login
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey); jwk.kid = 'k1'; jwk.alg = 'RS256';
const b64u = b => Buffer.from(b).toString('base64url');
const jwt = async () => { const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), p = b64u(JSON.stringify({ iss: 'https://team.cloudflareaccess.com', aud: ['aud123'], exp: Math.floor(Date.now()/1000)+600, email: 'boss@example.com' })); const s = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(h + '.' + p)); return h + '.' + p + '.' + b64u(s); };
globalThis.fetch = async () => ({ json: async () => ({ keys: [jwk] }) });
const call = async (e) => { const r = await adm.onRequest({ request: new Request('https://mysimpledesk.co.uk/api/admin/users', { headers: { 'Cf-Access-Jwt-Assertion': await jwt() } }), env: e }); return r.json(); };
let a1 = await call(mk({ ACCESS_TEAM: 'team.cloudflareaccess.com', ACCESS_AUD: 'aud123' })); ok('admin: without ADMIN_EMAILS the page refuses everyone (fails closed)', !!a1.error && !a1.users, JSON.stringify(Object.keys(a1)));
let a2 = await call(mk({ ACCESS_TEAM: 'team.cloudflareaccess.com', ACCESS_AUD: 'aud123', ADMIN_EMAILS: 'boss@example.com' })); ok('admin: with ADMIN_EMAILS set it reports hardened', a2.hardened === true);
let a3 = await adm.onRequest({ request: new Request('https://mysimpledesk.co.uk/api/admin/users', { headers: { 'Cf-Access-Jwt-Assertion': await jwt() } }), env: mk({ ACCESS_TEAM: 'team.cloudflareaccess.com', ACCESS_AUD: 'aud123', ADMIN_EMAILS: 'someone.else@example.com' }) }); ok('admin: a signed-in person who is not on the list is refused', a3.status === 401);
const f = R.filter(x => x[0] === 'FAIL'); console.log(R.length + ' checks, ' + f.length + ' failed'); R.forEach(x => { if (x[0] === 'FAIL') console.log(x[0], x[1], x[2]); });
