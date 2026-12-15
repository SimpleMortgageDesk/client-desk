const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const [mode, vp] of [
    ['computer', { width: 1280, height: 900 }],
    ['phone', { width: 390, height: 800 }]
  ]) {
    for (const tr of ['landlord', 'mortgage', 'plumber', 'beauty', 'accountant']) {
      const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      const er = [];
      p.on('pageerror', (e) => er.push(e.message));
      await p.goto('http://localhost:8766/?test=' + tr);
      await p.waitForTimeout(2500);
      // find where the calendar shows: the home page or the Appointments page
      const homeBtn = await p.evaluate(() => !!document.querySelector('#homeCal [data-shdopen]'));
      const hasCalHome = await p.evaluate(() => !!document.querySelector('#homeCal .aphead'));
      await p.evaluate(() => {
        view = 'appointments';
        render();
      });
      await p.waitForTimeout(500);
      const apBtn = await p.evaluate(() => !!document.querySelector('[data-shdopen]'));
      ok(
        mode + ' ' + tr + ': a Share your diary button is on screen wherever the calendar shows',
        hasCalHome ? homeBtn : apBtn,
        JSON.stringify({ homeBtn, hasCalHome, apBtn })
      );
      if (hasCalHome || apBtn) {
        const t = hasCalHome
          ? (await p.evaluate(() => {
              view = 'home';
              render();
              return 1;
            }),
            await p.waitForTimeout(500),
            '#homeCal [data-shdopen]')
          : '[data-shdopen]';
        const n = await p.locator(t+':visible').count();
        if (n) {
          await p.locator(t+':visible').first().click();
          await p.waitForTimeout(400);
          ok(
            mode + ' ' + tr + ': pressing it opens the Share your diary window',
            await p.evaluate(() => !!document.querySelector('#shdOv'))
          );
        }
      }
      ok(
        mode + ' ' + tr + ': no sideways scroll',
        await p.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
        )
      );
      ok(mode + ' ' + tr + ': no script errors', er.length === 0, er.join('|'));
      if (process.env.BSHOT && tr === 'landlord' && mode === 'computer') {
        await p.evaluate(() => {
          closeOv && closeOv('shdOv');
          view = 'home';
          render();
        });
        await p.waitForTimeout(500);
        await p.evaluate(() => {
          const e = document.querySelector('#homeCal');
          e && e.scrollIntoView({ block: 'start' });
        });
        await p.waitForTimeout(300);
        await p.screenshot({ path: process.env.BSHOT });
      }
      await ctx.close();
    }
  }
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
