const { chromium } = require('playwright');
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
    return w > 2 && h > 2;
  };
  /* the To do page: the calendar stays inside its own box and never draws over the Today box below it (tablet widths and heights) */
  for (const [w, h] of [
    [768, 1024],
    [820, 1180],
    [900, 700],
    [1000, 800],
    [1099, 900],
    [1100, 900]
  ]) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      hasTouch: w < 1000,
      serviceWorkers: 'block'
    });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2300);
    await p.evaluate(() => {
      const e = [...document.querySelectorAll('#sideTools button,#nav button,#topnav button,.sbtn')].find(
        (x) => /^To do/i.test((x.innerText || '').trim())
      );
      if (e) e.click();
    });
    await p.waitForTimeout(2200);
    const r = await p.evaluate(() => {
      const cal = document.getElementById('homeCal'),
        grid = document.querySelector('#homeCal .apgrid'),
        td = document.querySelector('.tdhome .tdmain');
      if (!cal || !grid || !td) return { missing: true };
      const c = cal.getBoundingClientRect(),
        g = grid.getBoundingClientRect(),
        t = td.getBoundingClientRect();
      const input = document.getElementById('td-text');
      const ir = input.getBoundingClientRect();
      const top = document.elementFromPoint(
        ir.left + ir.width / 2,
        ir.top + Math.min(ir.height / 2, innerHeight - ir.top - 1)
      );
      return {
        gridInside: g.bottom <= c.bottom + 1,
        calAboveToday:
          c.bottom <= t.top + 2 || c.top >= t.bottom - 2 || c.right <= t.left + 2 || c.left >= t.right - 2,
        inputReachable: ir.top > innerHeight ? 'below the fold' : top === input
      };
    });
    ok(
      'To do page at ' + w + 'x' + h + ': the calendar stays inside its box and does not cover the Today box',
      !r.missing && r.gridInside && r.calAboveToday && r.inputReachable !== false,
      JSON.stringify(r)
    );
    ok('To do page at ' + w + 'x' + h + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  /* the Lenders table on a tablet: the password box is usable and the lender buttons do not sit on top of each other */
  for (const w of [768, 820, 1024]) {
    const ctx = await b.newContext({
      viewport: { width: w, height: 1000 },
      hasTouch: true,
      serviceWorkers: 'block'
    });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2300);
    await p.evaluate(() => {
      view = 'lenders';
      render();
    });
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      const pw = [...document.querySelectorAll('input.leni')].find((e) =>
        /password/i.test(e.getAttribute('aria-label') || '')
      );
      const links = [...document.querySelectorAll('a.lenb')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.getBoundingClientRect());
      return {
        pw: pw ? Math.round(pw.getBoundingClientRect().width) : 0,
        n: links.length,
        links: links.slice(0, 40).map((x) => ({ left: x.left, right: x.right, top: x.top, bottom: x.bottom }))
      };
    });
    let overlaps = 0;
    for (let i = 0; i < r.links.length; i++)
      for (let j = i + 1; j < r.links.length; j++) if (inter(r.links[i], r.links[j])) overlaps++;
    ok('Lenders at ' + w + 'px: the password box is at least 60px wide', r.pw >= 60, r.pw);
    ok(
      'Lenders at ' + w + 'px: the lender buttons (' + r.n + ') do not overlap each other',
      r.n > 0 && overlaps === 0,
      overlaps
    );
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
