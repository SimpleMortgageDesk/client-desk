const epc = await import(new URL('../../functions/api/epc.js', import.meta.url).href);
const R = [];
const ok = (n, v, i) => R.push([v ? 'PASS' : 'FAIL', n, i || '']);
const asked = [];
const answer = (status, obj) => {
  globalThis.fetch = async (u, o) => {
    asked.push([String(u), o]);
    return { ok: status >= 200 && status < 300, status, json: async () => obj };
  };
};
const call = (body, env, origin = 'https://mysimpledesk.co.uk') =>
  epc.onRequestPost({
    request: new Request('https://mysimpledesk.co.uk/api/epc', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }),
    env
  });
const env = { EPC_API_TOKEN: 'secret-test-token' };
ok(
  'without a token the lookup says it is off',
  (await (await epc.onRequestGet({ env: {} })).json()).on === false
);
ok('with a token it says it is on', (await (await epc.onRequestGet({ env })).json()).on === true);
ok(
  'without a token a lookup is refused',
  (await call({ postcode: 'M20 4AP', address: '12 Example Road' }, {})).status === 503
);
ok(
  'a request from another website is refused',
  (await call({ postcode: 'M20 4AP', address: '12 Example Road' }, env, 'https://evil.example')).status ===
    403
);
ok(
  'a bad postcode is refused before asking the register',
  (await call({ postcode: 'nope', address: '12 Example Road' }, env)).status === 400 && asked.length === 0
);
ok('a missing address is refused', (await call({ postcode: 'M20 4AP', address: '' }, env)).status === 400);
const row = (n, l1, band, d, uprn) => ({
  certificateNumber: n,
  addressLine1: l1,
  addressLine2: null,
  postcode: 'M20+4AP',
  currentEnergyEfficiencyBand: band,
  registrationDate: d,
  uprn
});
answer(200, {
  data: [
    row('1', '12 Example Road', 'D', '2015-05-01', 11),
    row('2', '12 Example Road', 'C', '2022-03-04', 11),
    row('3', '14 Example Road', 'A', '2023-01-01', 12),
    row('4', 'Flat 1, 12 Example Road', 'F', '2019-02-02', 13)
  ]
});
let r = await call({ postcode: 'm204ap', address: '12 Example Rd' }, env);
let j = await r.json();
ok(
  'the newest certificate for the matching home is returned',
  r.status === 200 && j.matches.some((m) => m.cert === '2' && m.band === 'C' && m.date === '2022-03-04'),
  JSON.stringify(j)
);
ok('an older certificate for the same home is dropped', !j.matches.some((m) => m.cert === '1'));
ok('a different house number is not offered', !j.matches.some((m) => m.cert === '3'));
ok(
  'the register is asked with the token and a spaced postcode',
  asked[0][1].headers.Authorization === 'Bearer secret-test-token' && /postcode=M20%204AP/.test(asked[0][0]),
  asked[0][0]
);
ok(
  'only the rating, date, number and first address line are passed on',
  !('uprn' in j.matches[0]) && !('postcode' in j.matches[0])
);
answer(404, {});
j = await (await call({ postcode: 'M20 4AP', address: '12 Example Road' }, env)).json();
ok('no certificates gives an empty list', j.ok && j.matches.length === 0);
answer(401, {});
r = await call({ postcode: 'M20 4AP', address: '12 Example Road' }, env);
ok(
  'a refused token gives a readable reason (424, not 502)',
  r.status === 424 && /token/.test((await r.json()).why)
);
answer(429, {});
ok(
  'the register being busy gives 429',
  (await call({ postcode: 'M20 4AP', address: '12 Example Road' }, env)).status === 429
);
globalThis.fetch = async () => {
  throw new Error('down');
};
ok(
  'an unreachable register gives 424',
  (await call({ postcode: 'M20 4AP', address: '12 Example Road' }, env)).status === 424
);
R.forEach((x) => console.log(x.slice(0, 2).join(' ') + (x[2] ? ' ' + x[2] : '')));
console.log(R.filter((x) => x[0] === 'FAIL').length + ' failed of ' + R.length);
