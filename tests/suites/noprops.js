const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const [nm, opt] of [
    ['pc', { viewport: { width: 1280, height: 900 } }],
    ['phone', devices['iPhone 13']]
  ]) {
    const ctx = await b.newContext(opt);
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    await p.evaluate(() => {
      document.querySelector('#view tbody tr').click();
    });
    await p.waitForTimeout(800);
    ok(
      nm + ': the Property reference box is gone',
      (await p.locator('#f-clientNo').count()) === 0 &&
        !/Property reference/.test(await p.textContent('#caseForm'))
    );
    ok(nm + ': the Type box is still there', (await p.locator('#f-type').count()) === 1);
    const before = await p.evaluate(() => {
      const c = (window.cases || []).find((x) => x.id === openId);
      return c && c.clientNo;
    });
    await p.evaluate(() => {
      const f = document.querySelector('[data-sec="property"]');
      if (f.classList.contains('col-closed')) f.querySelector('[data-coltoggle]').click();
    });
    await p.fill('#f-bedrooms', '4');
    await p.waitForTimeout(2500);
    const after = await p.evaluate(() => {
      const c = (window.cases || []).find((x) => x.id === openId);
      return c && c.clientNo;
    });
    ok(nm + ': saving still keeps the hidden reference number', before === after, before + ' / ' + after);
    await p.evaluate(() => {
      document.querySelector('#newBtn,[data-act="new"]').click();
    });
    await p.waitForTimeout(800);
    ok(
      nm + ': a new property shows the Property section open so the address can be typed',
      await p.locator('#f-propertyAddress').isVisible()
    );
    ok(nm + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
