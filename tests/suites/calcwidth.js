/* The free tools and calculators pages and the home and trade pages never scroll sideways, at any screen width from a small phone to a wide laptop,
   and the menu says "Free tools and calculators" and goes to the hub. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  /* what to type so each page shows its widest answer */
  const pages = [
    ['/home.html', null],
    ['/for/landlords.html', null],
    ['/for/mortgage-advisers.html', null],
    ['/calculators/', null],
    [
      '/calculators/stamp-duty.html',
      async (p) => {
        await p.fill('#price', '350000');
      }
    ],
    [
      '/calculators/mortgage-payment.html',
      async (p) => {
        await p.fill('#amt', '250000');
        await p.fill('#rate', '4.5');
        await p.fill('#years', '25');
      }
    ],
    [
      '/calculators/mortgage-affordability.html',
      async (p) => {
        await p.fill('#inc1', '50000');
        await p.fill('#inc2', '30000');
        await p.fill('#debts', '300');
        await p.fill('#dep', '25000');
        await p.fill('#rate', '4.5');
      }
    ],
    [
      '/calculators/buy-to-let.html#deposit-advanced',
      async (p) => {
        await p.fill('#price', '200000');
        await p.fill('#legal', '2000');
        await p.fill('#bother', '999');
      }
    ],
    [
      '/calculators/buy-to-let.html#deposit',
      async (p) => {
        await p.fill('#price', '2500000');
      }
    ],
    [
      '/calculators/buy-to-let.html#advanced',
      async (p) => {
        await p.fill('#price', '200000');
        await p.fill('#rent', '1000');
        await p.fill('#rate', '5');
        await p.fill('#agent', '10');
        await p.fill('#costs', '1200');
        await p.fill('#voids', '2');
      }
    ],
    [
      '/calculators/income-tax.html',
      async (p) => {
        await p.fill('#gross', '45000');
        await p.fill('#pen', '5');
      }
    ],
    ['/calculators/budget-planner.html', null]
  ];
  const widths = [320, 360, 375, 414, 768, 981, 1100, 1280, 1366, 1400, 1600];
  const bad = [];
  let checked = 0;
  for (const w of widths) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 800 } });
    for (const [pg, fill] of pages) {
      const p = await ctx.newPage();
      await p.goto(BASE + pg);
      await p.waitForTimeout(250);
      if (fill) {
        await fill(p);
        await p.waitForTimeout(200);
      }
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      checked++;
      if (o > 0) bad.push(w + 'px ' + pg + ' over by ' + o);
      await p.close();
    }
    await ctx.close();
  }
  ok(
    'no page scrolls sideways at any of ' +
      widths.length +
      ' widths from 320 to 1600 pixels (' +
      checked +
      ' page views checked)',
    bad.length === 0,
    bad.slice(0, 8).join(' ; ')
  );

  /* the menu link */
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 800 } });
  for (const [pg] of pages) {
    const p = await ctx.newPage();
    await p.goto(BASE + pg);
    await p.waitForTimeout(250);
    const l = await p.evaluate(() =>
      [...document.querySelectorAll('header nav a.ft')].map((a) => [a.textContent, a.getAttribute('href')])
    );
    ok(
      pg.split('#')[0] + ': the menu has one pill, "Free tools and calculators", going to /calculators/',
      l.length === 1 && l[0][0] === 'Free tools and calculators' && l[0][1] === '/calculators/',
      JSON.stringify(l)
    );
    await p.close();
  }
  const p = await ctx.newPage();
  await p.goto(BASE + '/calculators/');
  await p.waitForTimeout(250);
  const t = await p.evaluate(() => ({
    h1: document.querySelector('h1').textContent,
    title: document.title,
    crumb: document.querySelector('.crumbs').textContent
  }));
  ok(
    'the hub page is called "Free tools and calculators" in its heading, title and breadcrumb',
    t.h1 === 'Free tools and calculators' &&
      /^Free tools and calculators/.test(t.title) &&
      /Free tools and calculators$/.test(t.crumb.trim()),
    JSON.stringify(t)
  );
  await ctx.close();
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
