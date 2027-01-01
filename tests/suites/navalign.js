/* The yellow "Free tools and calculators" pill in the top menu lines up with the other menu links (its text is on the same line) and is not cut off,
   on the home page, a trade page and the calculator pages, from a small phone to a wide laptop, with a mouse and with a finger. */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  const pages = [
    '/home.html',
    '/for/landlords.html',
    '/calculators/stamp-duty.html',
    '/calculators/buy-to-let.html',
    '/calculators/pension-calculator.html',
    '/calculators/'
  ];
  const looks = [
    ['mouse 360', { viewport: { width: 360, height: 700 } }],
    ['mouse 768', { viewport: { width: 768, height: 900 } }],
    ['mouse 981', { viewport: { width: 981, height: 900 } }],
    ['mouse 1100', { viewport: { width: 1100, height: 900 } }],
    ['mouse 1280', { viewport: { width: 1280, height: 900 } }],
    ['mouse 1400', { viewport: { width: 1400, height: 900 } }],
    ['mouse 1500', { viewport: { width: 1500, height: 900 } }],
    ['mouse 1561', { viewport: { width: 1561, height: 900 } }],
    ['mouse 1600', { viewport: { width: 1600, height: 900 } }],
    ['phone SE', { ...devices['iPhone SE'] }],
    ['phone 13', { ...devices['iPhone 13'] }],
    ['tablet', { ...devices['iPad (gen 7)'] }],
    ['tablet wide', { ...devices['iPad (gen 7) landscape'] }]
  ];
  const bad = [];
  const sizes = [];
  let views = 0;
  for (const [name, o] of looks) {
    const ctx = await b.newContext({ serviceWorkers: 'block', deviceScaleFactor: 1, ...o });
    for (const pg of pages) {
      const p = await ctx.newPage();
      await p.goto(BASE + pg);
      await p.waitForTimeout(250);
      const m = await p.evaluate(() => {
        const nav = document.querySelector('header nav.links');
        const pill = nav && nav.querySelector('a.ft');
        if (!nav || !pill) return null;
        const mid = (a) => {
          const r = document.createRange();
          r.selectNodeContents(a);
          const t = r.getBoundingClientRect();
          return t.top + t.height / 2;
        };
        const others = [...nav.querySelectorAll('a')].filter((a) => a !== pill && a.offsetParent !== null);
        const nr = nav.getBoundingClientRect(),
          pr = pill.getBoundingClientRect(),
          before = getComputedStyle(pill, '::before'),
          drawn = before.content !== 'none';
        /* what shows of the pill: its own box, or on a touch screen the part drawn behind it (6px in from the top and bottom of the tappable box) */
        const top = drawn ? pr.top + 6 : pr.top,
          bottom = drawn ? pr.bottom - 6 : pr.bottom,
          clipped = getComputedStyle(nav).overflowX !== 'visible';
        return {
          pill: Math.round(mid(pill) * 10) / 10,
          others: others.map((a) => Math.round(mid(a) * 10) / 10),
          heights: [pill, ...others].map((a) => Math.round(a.getBoundingClientRect().height)),
          cutTop: clipped ? Math.round((nr.top - (top - 3)) * 10) / 10 : 0,
          cutBottom: clipped ? Math.round((bottom + 3 - nr.bottom) * 10) / 10 : 0,
          cutLeft: clipped ? Math.round((nr.left - (pr.left - 3)) * 10) / 10 : 0,
          touchy: matchMedia('(pointer:coarse)').matches
        };
      });
      views++;
      if (!m) bad.push(name + ' ' + pg + ' no pill');
      else {
        if (m.others.some((x) => Math.abs(x - m.pill) > 0.6))
          bad.push(name + ' ' + pg + ' text not level: pill ' + m.pill + ' others ' + m.others.join('/'));
        if (m.cutTop > 0.6 || m.cutBottom > 0.6 || m.cutLeft > 0.6)
          bad.push(
            name + ' ' + pg + ' pill or its glow cut off: ' + [m.cutTop, m.cutBottom, m.cutLeft].join('/')
          );
        if (m.touchy) sizes.push(name + ' ' + pg + ' ' + m.heights.filter((h) => h < 36).join());
      }
      await p.close();
    }
    await ctx.close();
  }
  ok(
    'the pill text is level with the other menu links and the pill is not cut off: ' +
      views +
      ' page views, ' +
      looks.length +
      ' screens, ' +
      pages.length +
      ' pages',
    bad.length === 0,
    bad.slice(0, 6).join(' ;; ')
  );
  ok(
    'on touch screens every menu link, the pill included, is at least 36 pixels tall to tap',
    sizes.every((s) => /\s$/.test(s)),
    sizes
      .filter((s) => !/\s$/.test(s))
      .slice(0, 4)
      .join(' ;; ')
  );
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
