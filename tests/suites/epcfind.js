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
    await p.evaluate(() => {
      const f = document.getElementById('lgFs');
      if (f.classList.contains('col-closed')) f.querySelector('[data-coltoggle]').click();
      const pr = document.querySelector('[data-sec="property"]');
      if (pr.classList.contains('col-closed')) pr.querySelector('[data-coltoggle]').click();
      document.getElementById('lgDates').open = true;
    });
    await p.waitForTimeout(300);
    ok(
      nm + ': the Find the EPC button shows in the Legal to let box',
      await p.locator('#epcFind').isVisible()
    );
    await p.fill('#f-propertyAddress', '');
    await p.fill('#f-postcode', '');
    await p.click('#epcFind');
    ok(
      nm + ': it asks for the address and postcode first',
      /Fill in the address/.test(await p.textContent('#epcRes'))
    );
    await p.fill('#f-propertyAddress', '12 Sample Road');
    await p.fill('#f-postcode', 'ZZ1 1ZZ');
    await p.click('#epcFind');
    await p.waitForSelector('[data-epcpick]');
    ok(nm + ': two homes are offered to choose from', (await p.locator('[data-epcpick]').count()) === 2);
    await p.click('[data-epcpick="1"]');
    ok(
      nm + ': choosing one fills in the rating and the date',
      (await p.inputValue('#f-epcRating')) === 'B' &&
        /^\d{4}-\d\d-\d\d$/.test(await p.inputValue('#f-epcDate')),
      await p.inputValue('#f-epcDate')
    );
    ok(
      nm + ': the expiry date works itself out',
      /^\d{4}-\d\d-\d\d$/.test(await p.inputValue('#f-epcExpiry')),
      await p.inputValue('#f-epcExpiry')
    );
    ok(
      nm + ': the certificate number is shown',
      /0000-1111-2222-3333-5555/.test(await p.textContent('#epcRes'))
    );
    await p.fill('#f-propertyAddress', '1 Nowhere Lane');
    await p.click('#epcFind');
    await p.waitForTimeout(300);
    ok(
      nm + ': an address with no certificate says so and keeps the typed rating',
      /No certificate found/.test(await p.textContent('#epcRes')) &&
        (await p.inputValue('#f-epcRating')) === 'B'
    );
    await p.screenshot({ path: 'epcfind-' + nm + '.png' });
    ok(nm + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
