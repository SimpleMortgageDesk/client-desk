const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  /* a person presses New note and starts typing in the title straight away: every letter must stay in the title, whatever the delay */
  const bad = [];
  let n = 0;
  for (const trade of ['landlord', 'gas']) {
    for (const delay of [0, 30, 80, 150, 250, 350, 500, 800]) {
      const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      const er = [];
      p.on('pageerror', (e) => er.push(e.message));
      await p.goto('http://localhost:8766/?test=' + trade);
      await p.waitForTimeout(2000);
      await p.evaluate(() => {
        view = 'notebook';
        render();
      });
      await p.waitForTimeout(400);
      await p.evaluate(() => document.getElementById('nbNew').click());
      await p.waitForTimeout(delay);
      await p.waitForSelector('#nbTitle', { timeout: 5000 });
      await p.click('#nbTitle');
      await p.keyboard.type('Hello note', { delay: 25 });
      await p.waitForTimeout(2200);
      const r = await p.evaluate(() => ({
        saved: notes.map((x) => x.title),
        field: (document.getElementById('nbTitle') || {}).value,
        body: (document.getElementById('nbBody') || {}).innerText
      }));
      n++;
      if (
        !(
          r.saved.length === 1 &&
          r.saved[0] === 'Hello note' &&
          r.field === 'Hello note' &&
          !(r.body || '').trim()
        )
      )
        bad.push({ trade, delay, r });
      if (er.length) bad.push({ trade, delay, er });
      await ctx.close();
    }
  }
  ok(
    'typing a title right after New note keeps every letter in the title (' +
      n +
      ' cases, delays from 0 to 800ms)',
    bad.length === 0,
    JSON.stringify(bad.slice(0, 3))
  );
  /* and when the person does not click into the title, the cursor still goes into the note by itself */
  {
    const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2000);
    await p.evaluate(() => {
      view = 'notebook';
      render();
    });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('nbNew').click());
    await p.waitForTimeout(1200);
    ok(
      'with no click, the cursor moves into the note body by itself',
      await p.evaluate(() => document.activeElement && document.activeElement.id === 'nbBody')
    );
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
