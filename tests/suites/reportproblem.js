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
    ['phone', devices['iPhone 13']],
    ['dark phone', { ...devices['iPhone 13'], colorScheme: 'dark' }]
  ]) {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelector('[data-sideacct="1"]').click());
    await p.waitForTimeout(700);
    await p.evaluate(() => {
      const h = [...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(
        (x) => x.getAttribute('data-s') === 'Help'
      );
      if (h) h.click();
    });
    await p.waitForTimeout(400);
    ok(
      nm + ': Help has a Report a problem row with a Report button',
      (await p.locator('.cds-ov [data-a="report"]').count()) === 1 &&
        /Report a problem/.test(await p.evaluate(() => document.querySelector('.cds-ov').innerText))
    );
    await p.click('.cds-ov [data-a="report"]');
    await p.waitForSelector('#rpOv');
    ok(
      nm + ': the window asks what went wrong and where, and the email link is ready',
      await p.evaluate(
        () =>
          !!document.getElementById('rpText') &&
          !!document.getElementById('rpWhere') &&
          /^mailto:support@mysimpledesk\.co\.uk\?subject=/.test(
            document.getElementById('rpMail').getAttribute('href')
          )
      )
    );
    await p.fill('#rpText', 'I pressed Save and nothing happened');
    await p.fill('#rpWhere', 'My properties and cars');
    const href = await p.evaluate(() =>
      decodeURIComponent(document.getElementById('rpMail').getAttribute('href'))
    );
    ok(
      nm + ': what was typed goes into the email',
      /I pressed Save and nothing happened/.test(href) && /My properties and cars/.test(href),
      href.slice(0, 200)
    );
    ok(
      nm +
        ': technical details include the app version, device and screen, but no client, tenant or property names',
      /App: /.test(href) &&
        /Device: /.test(href) &&
        /Screen: /.test(href) &&
        !/Sample|Example Road|Test User|test@example/i.test(href),
      href.slice(0, 400)
    );
    await p.uncheck('#rpTech');
    const h2 = await p.evaluate(() =>
      decodeURIComponent(document.getElementById('rpMail').getAttribute('href'))
    );
    ok(
      nm + ': unticking the box sends only what was typed',
      !/Technical details|Device:/.test(h2) && /nothing happened/.test(h2)
    );
    await p.check('#rpTech');
    ok(
      nm + ': the button opens the email app (a mailto link), it does not post anything to a website',
      await p.evaluate(() => !document.getElementById('rpMail').getAttribute('href').startsWith('http'))
    );
    const lum = (c) => {
      const m = c.match(/[\d.]+/g).map(Number);
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
    };
    const rr = (a, c) => {
      const x = lum(a),
        y = lum(c);
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const col = await p.evaluate(() => {
      const pn = document.querySelector('#rpOv .mkpanel'),
        h = pn.querySelector('h2'),
        pr = pn.querySelector('p');
      return {
        bg: getComputedStyle(pn).backgroundColor,
        h: getComputedStyle(h).color,
        p: getComputedStyle(pr).color
      };
    });
    ok(
      nm + ': the window text can be read on its background',
      rr(col.h, col.bg) >= 4.5 && rr(col.p, col.bg) >= 4.5,
      JSON.stringify(col)
    );
    if (nm === 'phone') await p.screenshot({ path: 'report-phone.png' });
    await p.click('#rpX');
    await p.waitForTimeout(200);
    ok(nm + ': Cancel closes it', (await p.locator('#rpOv').count()) === 0);
    ok(nm + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
