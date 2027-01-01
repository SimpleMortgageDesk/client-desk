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
    [
      '/calculators/pension-calculator.html',
      async (p) => {
        await p.fill('#age', '40');
        await p.fill('#ret', '67');
        await p.fill('#want', '1500');
        await p.selectOption('#per', 'm');
        await p.fill('#pot', '30000');
      }
    ],
    [
      '/calculators/pension-calculator.html#advanced',
      async (p) => {
        await p.fill('#age', '40');
        await p.fill('#ret', '67');
        await p.fill('#want', '20000');
        await p.fill('#pot', '30000');
        await p.fill('#pay', '42000');
        await p.fill('#emp', '110');
        await p.selectOption('#rel', '40');
        await p.fill('#spa', '68');
      }
    ],
    ['/calculators/budget-planner.html', null]
  ];
  const widths = [320, 360, 375, 414, 768, 981, 1100, 1280, 1366, 1400, 1440, 1500, 1560, 1561, 1600];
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

  /* the same in a wider font. A computer without the usual font (GitHub's test computer) uses DejaVu Sans, which is wider, and the eight menu links
     then need about 1600px to sit in one row: the menu must move to its second row in time at every width, for every page */
  {
    const wideBad = [];
    let wideChecked = 0;
    for (const w of [1280, 1366, 1400, 1440, 1500, 1560, 1561, 1600, 1640, 1680, 1700, 1701, 1760, 1920]) {
      const wctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 800 } });
      for (const [pg] of pages) {
        const wp = await wctx.newPage();
        await wp.goto(BASE + pg);
        await wp.addStyleTag({
          content:
            ':root{--font:"DejaVu Sans",sans-serif!important}body{font-family:"DejaVu Sans",sans-serif!important}'
        });
        await wp.waitForTimeout(150);
        const o = await wp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        wideChecked++;
        if (o > 0) wideBad.push(w + 'px ' + pg + ' over by ' + o);
        await wp.close();
      }
      await wctx.close();
    }
    ok(
      'in a wider font (DejaVu Sans) no page scrolls sideways at 14 laptop and desktop widths from 1280 to 1920 pixels (' +
        wideChecked +
        ' page views checked)',
      wideBad.length === 0,
      wideBad.slice(0, 8).join(' ; ')
    );
  }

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
