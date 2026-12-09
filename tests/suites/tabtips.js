const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const t of [
    'mortgage',
    'accountant',
    'gas',
    'builder',
    'beauty',
    'landlord',
    'solicitor',
    'driving'
  ]) {
    const ctx = await b.newContext({ viewport: { width: 1450, height: 700 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + t);
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() =>
      [...document.querySelectorAll('#nav button,#sideTools button')]
        .filter((x) => x.offsetParent)
        .map((x) => [x.innerText.trim().replace(/\s+\d.*/, ''), x.title])
    );
    const miss = r.filter((x) => (x[1] || '').length < 15).map((x) => x[0]);
    ok(t + ': every menu tab has a short note on hover', r.length >= 8 && miss.length === 0, miss.join(', '));
    ok(t + ': no page errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
