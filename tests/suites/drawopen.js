const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const tr of ['mortgage', 'accountant', 'landlord', 'gas', 'beauty']) {
    const p = await (
      await b.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' })
    ).newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + tr);
    await p.waitForTimeout(2600);
    await p.evaluate(() => openDrawer(cases[0].id));
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const f = [...document.querySelectorAll('#drawer fieldset')].filter((x) => x.offsetParent !== null);
      return { n: f.length, open: f.filter((x) => !x.classList.contains('col-closed')).length };
    });
    ok(
      tr +
        (tr === 'landlord'
          ? ': an existing property opens with every section folded away'
          : ': an existing record opens with its first section already open'),
      tr === 'landlord' ? r.open === 0 : r.open >= 1,
      JSON.stringify(r)
    );
    ok(tr + ': no page errors', er.length === 0, er.join('|'));
    await p.context().close();
  }
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
