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
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    /* a landlord with rentals sees the page they had before */
    await p.evaluate(() => {
      view = 'assets';
      render();
    });
    await p.waitForTimeout(600);
    let t = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(
      nm + ': a landlord with rentals still sees My Properties and Cars and the rental table',
      /My Properties and Cars/.test(t) && /Investment properties/.test(t) && !/Set up your home/.test(t),
      t.slice(0, 160)
    );
    /* a home owner with nothing added yet */
    await p.evaluate(() => {
      casesAll = [];
      cases = [];
      HOME = {};
      view = 'assets';
      render();
    });
    await p.waitForTimeout(600);
    t = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(
      nm + ': with no rentals the page is My home, with a Set up your home list (0 of 4)',
      /My home/.test(t) &&
        !/My Properties and Cars/.test(t) &&
        /Set up your home/.test(t) &&
        /0 of 4 done/.test(t),
      t.slice(0, 200)
    );
    ok(
      nm + ': the empty rental table is gone and a Do you let out a property? box is offered',
      !/Investment properties/.test(t) &&
        /Do you let out a property\\?/.test(t) &&
        (await p.locator('#hoRental').count()) === 1
    );
    ok(
      nm + ': the landlord Get started box shows only the backup line',
      await p.evaluate(() => {
        const c = document.getElementById('ckBox');
        return (
          !c ||
          c.hidden ||
          (/Safety copies/.test(c.innerText) && !/first property|appointment|diary/i.test(c.innerText))
        );
      })
    );
    ok(
      nm + ': the duplicate empty Residential property box is not shown',
      !/None yet\\. Press Add, then Residential/.test(t)
    );
    /* the first step opens the home form with the address box ready */
    await p.click('[data-hstep="addr1"]');
    await p.waitForTimeout(500);
    ok(
      nm + ': the first step opens the home form at the address box',
      await p.evaluate(() => {
        const f = document.getElementById('hm-addr1');
        return !!f && document.activeElement === f;
      })
    );
    await p.evaluate(() => {
      document.querySelectorAll('.mkov,.cds-ov,[id$="Ov"]').forEach((o) => o.remove());
    });
    /* partly set up */
    await p.evaluate(() => {
      HOME = {
        addr1: '9 Home Close',
        ownership: 'Owned with a mortgage',
        dealEnd: addDays(iso(TODAY), 48),
        insRenewal: addDays(iso(TODAY), 130)
      };
      view = 'assets';
      render();
    });
    await p.waitForTimeout(600);
    t = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(
      nm + ': progress counts what is filled in (3 of 4) and the boiler step is left',
      /3 of 4 done/.test(t) && (await p.locator('[data-hstep="boiler"]:not(.done)').count()) === 1,
      t.slice(0, 200)
    );
    ok(
      nm + ': Coming up lists the deal end and the insurance renewal with days to go',
      /Coming up/.test(t) && /Mortgage deal ends/.test(t) && /in 48 days/.test(t) && /in 130 days/.test(t)
    );
    ok(
      nm + ': a deal that ends in 48 days is not called overdue',
      !/overdue/i.test(t.split('Cars')[0]),
      t.slice(0, 400)
    );
    /* owned outright: no mortgage step */
    await p.evaluate(() => {
      HOME = { addr1: '9 Home Close', ownership: 'Owned outright' };
      view = 'assets';
      render();
    });
    await p.waitForTimeout(500);
    t = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(
      nm + ': someone who owns outright is not asked for a mortgage date (2 of 3)',
      /of 3 done/.test(t) &&
        !/mortgage deal ends/i.test(t) &&
        (await p.locator('[data-hstep="dealEnd"]').count()) === 0,
      t.slice(0, 120)
    );
    /* the rental button opens the add-rental form */
    await p.click('#hoRental');
    await p.waitForTimeout(600);
    ok(nm + ': Add a rental property opens the rental form', (await p.locator('#qa-rent').count()) === 1);
    ok(
      nm + ': no sideways scroll',
      await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
    );
    ok(nm + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
