const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const inter = (a, c) => {
    const w = Math.min(a.right, c.right) - Math.max(a.left, c.left),
      h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
    return w > 0.5 && h > 0.5;
  };
  for (const [nm, opt] of [
    ['phone', devices['iPhone 13']],
    ['small phone', { ...devices['iPhone 13'], viewport: { width: 360, height: 780 } }],
    ['dark phone', { ...devices['iPhone 13'], colorScheme: 'dark' }]
  ]) {
    for (const t of ['gas', 'garage', 'beauty', 'landlord', 'general']) {
      const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      const er = [];
      p.on('pageerror', (e) => er.push(e.message));
      await p.goto('http://localhost:8766/?test=' + t);
      await p.waitForTimeout(2300);
      await p.evaluate(() => {
        view = 'cases';
        render();
      });
      await p.waitForTimeout(700);
      const rows = await p.evaluate(() =>
        [...document.querySelectorAll('.cwa')]
          .map((w) => {
            const n = w.querySelector('.cwph'),
              a = w.querySelector('.cwab');
            if (!n || !a) return null;
            const r = (e) => {
              const x = e.getBoundingClientRect();
              return { left: x.left, right: x.right, top: x.top, bottom: x.bottom, h: x.height };
            };
            return { n: r(n), a: r(a) };
          })
          .filter(Boolean)
      );
      ok(
        nm + ' ' + t + ': the phone number and its WhatsApp pill do not overlap (' + rows.length + ' rows)',
        rows.length > 0 && rows.every((x) => !inter(x.n, x.a)),
        JSON.stringify(rows[0])
      );
      ok(
        nm + ' ' + t + ': the WhatsApp pill is tall enough to tap (36px or more)',
        rows.every((x) => x.a.h >= 35.5),
        rows[0] && rows[0].a.h
      );
      ok(nm + ' ' + t + ': no script errors', er.length === 0, er.join('|'));
      await ctx.close();
    }
  }
  /* the marketing contact pills */
  const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8766/?test=beauty');
  await p.waitForTimeout(2300);
  await p.evaluate(() => {
    view = 'marketing';
    render();
  });
  await p.waitForTimeout(800);
  const pills = await p.evaluate(() =>
    [...document.querySelectorAll('.mklinks')]
      .map((w) =>
        [...w.querySelectorAll('.mklink')].map((a) => {
          const x = a.getBoundingClientRect();
          return { left: x.left, right: x.right, top: x.top, bottom: x.bottom };
        })
      )
      .filter((g) => g.length > 1)
  );
  ok(
    'marketing contacts: the WhatsApp and Email pills do not overlap each other',
    pills.every((g) => g.every((a, i) => g.every((c, j) => i === j || !inter(a, c)))),
    JSON.stringify(pills[0])
  );
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
