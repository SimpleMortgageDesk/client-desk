const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const p = await b.newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.goto('http://localhost:8766/?test=general');
  await p.waitForTimeout(2200);
  const r = await p.evaluate(() => ({
    m: [money(-5), money(-1234.5), money(0), money(1234.5), money('abc'), money(null), money(1.005)],
    g: [gbp(-5), gbp(1.005), gbp(0)],
    g0: [gbp0(-1234.5), gbp0(1234.4)],
    g2: [gbp2(-3), gbp2(1234.5)],
    r: [r2(1.005), r2(-1.005), r2(0.1 + 0.2), r2(2.675), r2(10)]
  }));
  ok(
    'money puts the minus before the pound sign',
    r.m[0] === '-£5' && r.m[1] === '-£1,234.50',
    JSON.stringify(r.m)
  );
  ok('money of a normal number is unchanged', r.m[2] === '£0' && r.m[3] === '£1,234.50');
  ok('money of something that is not a number shows a dash, never NaN', r.m[4] === '—' && r.m[5] === '—');
  ok(
    'money and gbp agree on 1.005 (both £1.01)',
    r.m[6] === '£1.01' && r.g[1] === '£1.01',
    JSON.stringify([r.m[6], r.g[1]])
  );
  ok('gbp keeps its negative form and zero', r.g[0] === '-£5.00' && r.g[2] === '£0.00');
  ok(
    'gbp0 and gbp2 put the minus before the pound sign',
    r.g0[0] === '-£1,234' && r.g0[1] === '£1,234' && r.g2[0] === '-£3.00' && r.g2[1] === '£1,234.50',
    JSON.stringify([r.g0, r.g2])
  );
  ok(
    'rounding to pence works for the awkward cases',
    r.r[0] === 1.01 && r.r[1] === -1.01 && r.r[2] === 0.3 && r.r[3] === 2.68 && r.r[4] === 10,
    JSON.stringify(r.r)
  );
  ok('no script errors', er.length === 0, er.join('|'));
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
