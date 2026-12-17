const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const trades = [
    'landlord',
    'mortgage',
    'plumber',
    'electrician',
    'accountant',
    'beauty',
    'solicitor',
    'general'
  ];
  for (const tr of trades) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + tr);
    await p.waitForTimeout(2300);
    const r = await p.evaluate(() => {
      const t = (s) =>
        [...document.querySelectorAll(s)]
          .filter((x) => x.offsetParent)
          .map((x) => x.innerText.replace(/\n.*/s, '').trim());
      return { top: t('#nav button'), side: t('#sideTools .sbtn') };
    });
    ok(tr + ': the Calendar is in the top menu', r.top.some((x) => /^Calendar/.test(x)), JSON.stringify(r));
    ok(
      tr + ': the Calendar is not also in the left menu',
      !r.side.some((x) => /^(Calendar|Appointments)/.test(x)),
      JSON.stringify(r.side)
    );
    ok(
      tr + ': pressing Calendar in the top menu opens a calendar',
      await (async () => {
        await p.evaluate(() => {
          const x = [...document.querySelectorAll('#nav button')].find((y) =>
            y.innerText.trim().startsWith('Calendar')
          );
          x && x.click();
        });
        await p.waitForTimeout(700);
        return p.evaluate(
          () => !!document.querySelector('.aphead') && !!document.querySelector('[data-shdopen]')
        );
      })()
    );
    ok(tr + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  // two trades: one calendar with everything in it
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8766/?test=plumber');
  await p.waitForTimeout(2300);
  const m = await p.evaluate(() => {
    const d = iso(TODAY);
    apAll = [
      { id: 'a1', tr: 'plumber', date: d, time: '10:00', dur: 30, who: 'Plumbing visit', status: 'booked' },
      {
        id: 'a2',
        tr: 'electrician',
        date: d,
        time: '11:00',
        dur: 30,
        who: 'Electrics visit',
        status: 'booked'
      },
      { id: 'a3', tr: 'gas', date: d, time: '12:00', dur: 30, who: 'Gas check', status: 'booked' }
    ];
    setAppts();
    view = 'appointments';
    render();
    return { n: appts.length, html: document.body.innerText };
  });
  ok(
    'two or more trades share one calendar: every appointment is in it',
    m.n === 3 && /Plumbing visit/.test(m.html) && /Electrics visit/.test(m.html) && /Gas check/.test(m.html),
    JSON.stringify({ n: m.n })
  );
  // phone: Calendar is in the Menu
  const pc = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  const pp = await pc.newPage();
  for (const tr of ['landlord', 'plumber', 'accountant']) {
    await pp.goto('http://localhost:8766/?test=' + tr);
    await pp.waitForTimeout(2300);
    await pp.evaluate(() => {
      const m = document.querySelector('#mnuBtn');
      m && m.click();
    });
    ok(
      'phone ' + tr + ': Calendar is in the Menu',
      await pp.evaluate(() =>
        [...document.querySelectorAll('#mnuPanel button[role=menuitem]')].some((x) =>
          x.innerText.trim().startsWith('Calendar')
        )
      )
    );
  }
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
