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
    const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2500);
    await p.evaluate(() => dsOpenWin());
    await p.waitForTimeout(400);
    ok(
      mode + ': the window has a Days that are different section, empty to start',
      await p.evaluate(
        () =>
          /Days that are different/.test(document.querySelector('#shdOv').innerText) &&
          /Your usual week applies every day/.test(document.querySelector('#shdDays').innerText)
      )
    );
    const d1 = await p.evaluate(() => addDays(iso(TODAY), 10)),
      d2 = await p.evaluate(() => addDays(iso(TODAY), 12));
    await p.click('[data-shddayadd]');
    await p.waitForTimeout(150);
    ok(
      mode + ': adding without a date asks for the date',
      await p.evaluate(() => Object.keys(dsGet().days).length === 0)
    );
    await p.fill('#shdDayD', d1);
    await p.selectOption('#shdDayK', 'x');
    await p.click('[data-shddayadd]');
    await p.waitForTimeout(300);
    ok(
      mode + ': a closed day is added and listed',
      await p.evaluate(
        (d) =>
          dsGet().days[d] &&
          dsGet().days[d].length === 0 &&
          /closed all day/.test(document.querySelector('#shdDays').innerText),
        d1
      )
    );
    await p.fill('#shdDayD', d2);
    await p.selectOption('#shdDayK', 'h');
    await p.fill('#shdDayS', '09:00');
    await p.fill('#shdDayE', '13:00');
    await p.click('[data-shddayadd]');
    await p.waitForTimeout(300);
    ok(
      mode + ': a day with its own hours is added and listed',
      await p.evaluate(
        (d) =>
          JSON.stringify(dsGet().days[d]) === '[540,780]' &&
          /open 09:00 to 13:00/.test(document.querySelector('#shdDays').innerText),
        d2
      )
    );
    await p.fill('#shdDayD', d2);
    await p.selectOption('#shdDayK', 'h');
    await p.fill('#shdDayS', '14:00');
    await p.fill('#shdDayE', '13:00');
    await p.click('[data-shddayadd]');
    await p.waitForTimeout(200);
    ok(
      mode + ': a closing time before the opening time is refused',
      await p.evaluate((d) => JSON.stringify(dsGet().days[d]) === '[540,780]', d2)
    );
    ok(
      mode + ': the days are part of what is shared',
      await p.evaluate(
        ([a, b]) => {
          const s = dsSnap();
          return (
            Array.isArray(s.days[a]) && s.days[a].length === 0 && JSON.stringify(s.days[b]) === '[540,780]'
          );
        },
        [d1, d2]
      )
    );
    await p.click('[data-shddayrm="' + d1 + '"]');
    await p.waitForTimeout(300);
    ok(mode + ': a day can be removed', await p.evaluate((d) => !(d in dsGet().days), d1));
    ok(
      mode + ': no sideways scroll',
      await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
    );
    ok(mode + ': no script errors', er.length === 0, er.join('|'));
    if (process.env.BSHOT && mode === 'computer') {
      await p.evaluate(() => {
        const e = document.querySelector('#shdDays');
        e && e.scrollIntoView({ block: 'center' });
      });
      await p.waitForTimeout(300);
      await p.screenshot({ path: process.env.BSHOT });
    }
    await ctx.close();
  }
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
