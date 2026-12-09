const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const t of ['mortgage', 'accountant']) {
    const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + t);
    await p.waitForTimeout(3000);
    ok(t + ': Request Documents is on the top menu', await p.evaluate(() => [...document.querySelectorAll('#nav button')].some((x) => /Request Documents/.test(x.innerText))));
    const n0 = await p.evaluate(() => casesAll.length);
    await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => /Request Documents/.test(x.innerText)).click());
    await p.waitForSelector('#rnOv');
    await p.click('#rnForm button[type=submit]');
    ok(t + ': a name is needed', await p.evaluate(() => /name/i.test(document.getElementById('rnMsg').innerText)));
    await p.fill('#rn-name', 'Alex Newclient');
    await p.click('#rnForm button[type=submit]');
    ok(t + ': a mobile or email is needed', await p.evaluate(() => /mobile|email/i.test(document.getElementById('rnMsg').innerText)));
    await p.fill('#rn-ph', '07700900123');
    await p.click('#rnForm button[type=submit]');
    await p.waitForSelector('#rcOv', { timeout: 5000 });
    ok(t + ': the new client is added', await p.evaluate((n) => casesAll.length === n + 1 && casesAll.some((c) => (c.applicants || []).some((a) => a.name === 'Alex Newclient' && a.phone === '07700900123')), n0));
    ok(t + ': the ask-for-documents window opens for them', await p.evaluate(() => /Alex Newclient/.test(document.querySelector('#rcOv h2').innerText)));
    ok(t + ': the private link is made', await p.waitForFunction(() => /\/r\/[a-z0-9]{8,}/.test((document.getElementById('rcLink') || {}).value || ''), null, { timeout: 5000 }).then(() => true, () => false));
    ok(t + ': no page errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
