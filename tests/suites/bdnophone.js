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
    ['phone', { width: 390, height: 844 }]
  ]) {
    const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2800);
    await p.evaluate(() => {
      const t = iso(TODAY).slice(4);
      cases.forEach((c) => (c.applicants || []).forEach((a) => (a.dob = '')));
      cases[0].applicants = [
        { name: 'Ms Tabadina Hasan', phone: '', dob: TODAY.getFullYear() - 31 + t },
        { name: 'Mr Imran Khan', phone: '07000000072', dob: TODAY.getFullYear() - 40 + t }
      ];
      view = 'birthdays';
      render();
    });
    await p.waitForTimeout(600);
    const card = (n) =>
      p.evaluate((n) => {
        const c = [...document.querySelectorAll('.bdc')].find((x) => x.innerText.indexOf(n) > -1);
        const s = c.querySelector('.bdwa');
        return {
          dis: !!s && s.disabled,
          hasAdd: !!c.querySelector('[data-bdaddph]'),
          hint: /No phone number saved yet/.test(c.innerText),
          send: !!c.querySelector('[data-bdsend]')
        };
      }, n);
    let a = await card('Tabadina'),
      m = await card('Imran');
    ok(
      mode + ': with no phone the Send button is still there, greyed out',
      a.dis && !a.send,
      JSON.stringify(a)
    );
    ok(mode + ': it has an Add phone number button and says why', a.hasAdd && a.hint, JSON.stringify(a));
    ok(
      mode + ': a client with a phone number has a working Send button and no warning',
      m.send && !m.dis && !m.hasAdd && !m.hint,
      JSON.stringify(m)
    );
    await p.evaluate(() => {
      const c = [...document.querySelectorAll('.bdc')].find((x) => x.innerText.indexOf('Tabadina') > -1);
      c.querySelector('[data-bdaddph]').click();
    });
    await p.waitForTimeout(900);
    ok(
      mode + ": Add phone number opens that client's record",
      await p.evaluate(
        () =>
          !document.querySelector('#drawer').hidden &&
          /Tabadina/.test(document.querySelector('#drawer').innerText)
      )
    );
    ok(
      mode + ': no sideways scroll',
      await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
    );
    ok(mode + ': no script errors', er.length === 0, er.join('|'));
    if (process.env.BSHOT && mode === 'computer') {
      await p.evaluate(() => {
        closeDrawer && closeDrawer();
      });
      await p.waitForTimeout(400);
      await p.evaluate(() =>
        [...document.querySelectorAll('.bdc')]
          .find((x) => x.innerText.indexOf('Tabadina') > -1)
          .scrollIntoView({ block: 'start' })
      );
      await p.waitForTimeout(200);
      await p.screenshot({ path: process.env.BSHOT });
    }
    await ctx.close();
  }
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
