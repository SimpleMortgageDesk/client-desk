const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.goto('http://localhost:8766/?test=mortgage');
  await p.waitForTimeout(3000);
  ok(
    'the mortgage home shows four number cards',
    await p.evaluate(() => document.querySelectorAll('#mgCards .mgc').length === 4)
  );
  ok(
    'the month calendar is on the home page',
    await p.evaluate(() => !!document.querySelector('#homeCal .apgrid, #homeCal .apcell'))
  );
  ok(
    'the To do, Upcoming and Overdue tabs are there',
    await p.evaluate(() => document.querySelectorAll('#mgTabs .mgt').length === 3)
  );
  await p.evaluate(() => {
    const c = cases[0],
      d = (n) => addDays(iso(TODAY), n);
    c.tasks = [
      { id: 't1', text: 'Chase the valuation', due: d(0) },
      { id: 't2', text: 'Send the offer', due: d(-3) },
      { id: 't3', text: 'Book the protection call', due: d(5) },
      { id: 't4', text: 'Collect payslips' }
    ];
    render();
  });
  await p.waitForTimeout(300);
  const n = await p.evaluate(() => [...document.querySelectorAll('.mgt .mgtn')].map((x) => +x.innerText));
  ok(
    'tab counts follow the tasks (today, coming up, overdue)',
    n[0] >= 1 && n[1] >= 1 && n[2] === 1,
    n.join(',')
  );
  ok(
    'the cards count open tasks and overdue',
    await p.evaluate(
      () =>
        /4/.test(document.querySelectorAll('.mgc')[2].innerText) &&
        /1/.test(document.querySelectorAll('.mgc')[3].innerText)
    )
  );
  await p.click('[data-mgdtab=over]');
  await p.waitForTimeout(200);
  ok(
    'the Overdue tab lists the overdue task with the client name',
    await p.evaluate(
      () =>
        /Send the offer/.test(document.querySelector('.mgbody').innerText) &&
        /Sample/.test(document.querySelector('.mgbody').innerText)
    )
  );
  await p.click('.mgbody [data-trk]');
  await p.waitForTimeout(500);
  ok(
    'ticking a task marks it done and the counts update',
    await p.evaluate(
      () =>
        +document.querySelectorAll('.mgt .mgtn')[2].innerText === 0 &&
        cases[0].tasks.find((t) => t.id === 't2').done === true
    )
  );
  ok(
    'the full task list is still on the page',
    await p.evaluate(() => !!document.querySelector('#trList') && !!document.querySelector('#trQ'))
  );
  ok('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300);
  ok(
    'no sideways scrolling on a phone',
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  );
  ok('no page errors', er.length === 0, er.join('|'));
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
