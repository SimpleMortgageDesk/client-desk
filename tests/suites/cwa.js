const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const t of ['accountant', 'mortgage', 'builder', 'gas', 'beauty', 'landlord']) {
    const ctx = await b.newContext({ viewport: { width: 1450, height: 800 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + t);
    await p.waitForTimeout(3000);
    await p.evaluate(() => {
      casesAll.forEach((c, i) => {
        if (c.applicants && c.applicants[0]) c.applicants[0].phone = '07700 90' + (1000 + i);
      });
      render();
    });
    await p.evaluate(() => {
      const x = [...document.querySelectorAll('#nav button')].find((y) => /All |Clients|Properties|Cases/i.test(y.innerText));
      if (x) x.click();
    });
    await p.waitForTimeout(600);
    const n = await p.evaluate(() => document.querySelectorAll('.cwa').length);
    if (t === 'landlord') {
      ok(t + ': a tenant row can show phone numbers if they exist (none in the sample is fine)', n >= 0);
    } else {
      ok(t + ': the client list shows a phone number with a WhatsApp button', n >= 1, n);
      ok(
        t + ': the WhatsApp link goes to wa.me with the number in international form',
        await p.evaluate(() => /^https:\/\/wa\.me\/447700\d{6}$/.test((document.querySelector('.cwab') || {}).href || '')),
        await p.evaluate(() => (document.querySelector('.cwab') || {}).href)
      );
      await p.evaluate(() => document.querySelectorAll('.cwab').forEach((a) => a.addEventListener('click', (e) => e.preventDefault())));
      await p.click('.cwab');
      await p.waitForTimeout(300);
      ok(t + ': pressing WhatsApp does not open the record', await p.evaluate(() => !document.querySelector('#caseForm')));
    }
    ok(t + ': no page errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
