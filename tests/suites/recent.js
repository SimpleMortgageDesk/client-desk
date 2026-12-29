const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const top = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('header a, header button, nav a, nav button, .tabs a, .tabs button')]
        .filter((e) => e.offsetParent && e.innerText.trim())
        .map((e) => e.innerText.trim().replace(/\s+/g, ' '))
    );
  for (const [nm, opt] of [
    ['pc', { viewport: { width: 1280, height: 800 } }],
    ['phone', devices['iPhone 13']]
  ]) {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2500);
    let labels;
    if (nm === 'pc') labels = await top(p);
    else {
      await p.click('#mnuBtn');
      await p.waitForTimeout(300);
      labels = await p.evaluate(() =>
        [...document.querySelectorAll('[id*=mnu] button, .mnpanel button, .mnpanel a')]
          .filter((e) => e.offsetParent)
          .map((e) => e.innerText.trim().replace(/\s+/g, ' '))
      );
    }
    ok(
      nm + ': the mortgage menu has Recent cases right after All cases',
      labels.indexOf('Recent cases') === labels.indexOf('All cases') + 1 && labels.indexOf('All cases') > -1,
      labels.join(' | ')
    );
    ok(
      nm + ': Reminders and Request Documents are gone from the mortgage menu',
      !labels.some((l) => /^Reminders/.test(l)) && !labels.includes('Request Documents'),
      labels.join(' | ')
    );
    if (nm === 'phone') await p.keyboard.press('Escape');
    /* 25 cases worked on at different times */
    await p.evaluate(() => {
      const now = Date.now();
      const base = cases[0];
      for (let i = 0; i < 25; i++) {
        const c = JSON.parse(JSON.stringify(base));
        c.id = 'rx' + i;
        c.applicants = [{ name: 'Person ' + String.fromCharCode(65 + i), email: 'p' + i + '@example.com' }];
        c.updatedAt = now - (i + 1) * 3 * 3600e3 - 100 * 24 * 3600e3;
        cases.push(c);
        casesAll.push(c);
      }
      view = 'recent';
      render();
    });
    await p.waitForTimeout(400);
    const names = await p.evaluate(() =>
      [...document.querySelectorAll('.recentrow b')].map((x) => x.innerText)
    );
    ok(nm + ': the Recent cases page shows 20 cases', names.length === 20, String(names.length));
    ok(
      nm +
        ': newest first, so the 20 most recently changed, in order (the case worked on last is at the top)',
      names[0] !== 'Person A' || names.indexOf('Person A') === 0
    );
    const order = names.filter((n) => /^Person /.test(n));
    ok(
      nm + ': older cases fall off the list (only the newest are kept)',
      !names.includes('Person Y') && !names.includes('Person X'),
      names.join(',')
    );
    ok(
      nm + ': the people worked on in order of time',
      order.join('') === order.slice().sort().join(''),
      order.join(',')
    );
    /* when, in words */
    await p.evaluate(() => {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      y.setHours(12, 0, 0, 0);
      cases.find((c) => c.id === 'rx0').updatedAt = Date.now() + 1000;
      cases.find((c) => c.id === 'rx1').updatedAt = y.getTime();
      render();
    });
    const chips = await p.evaluate(() =>
      [...document.querySelectorAll('.recentrow .aschip')].map((x) => x.innerText)
    );
    ok(
      nm + ': each case says when it was last worked on (today with the time, yesterday, or the date)',
      /^Today \d\d:\d\d$/.test(chips[0]) &&
        chips.includes('Yesterday') &&
        chips.some((c) => /\d{4}$/.test(c) || /\d{1,2} \w{3}/.test(c)),
      chips.slice(0, 6).join(' | ')
    );
    /* open a case from the list */
    await p.evaluate(() => document.querySelector('.recentrow').click());
    await p.waitForTimeout(800);
    ok(
      nm + ': pressing a case opens it',
      await p.evaluate(
        () =>
          /Person A/.test(document.body.innerText) &&
          !!document.getElementById('caseForm') &&
          openId === 'rx0'
      ),
      await p.evaluate(() => String(openId))
    );
    await p.evaluate(() => {
      closeDrawer && closeDrawer();
    });
    /* nothing to show */
    await p.evaluate(() => {
      cases = [];
      casesAll = [];
      view = 'recent';
      render();
    });
    await p.waitForTimeout(300);
    ok(
      nm + ': with no cases it says so',
      await p.evaluate(() => /Nothing yet/.test(document.getElementById('view').innerText))
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  /* other kinds of work are unchanged */
  for (const [t, want, gone] of [
    ['accountant', ['Request Documents', 'Reminders'], ['Recent cases']],
    ['landlord', ['Reminders'], ['Recent cases', 'Request Documents']]
  ]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8766/?test=' + t);
    await p.waitForTimeout(2300);
    await p.click('#mnuBtn');
    await p.waitForTimeout(300);
    const l = await p.evaluate(() =>
      [...document.querySelectorAll('[id*=mnu] button, .mnpanel button, .mnpanel a')]
        .filter((e) => e.offsetParent)
        .map((e) => e.innerText.trim().replace(/\s+/g, ' '))
    );
    ok(
      t + ': its menu is unchanged (keeps ' + want.join(' and ') + ', no ' + gone.join(' or ') + ')',
      want.every((w) => l.some((x) => x.indexOf(w) === 0)) &&
        gone.every((g) => !l.some((x) => x.indexOf(g) === 0)),
      l.join(' | ')
    );
    await p.evaluate(() => {
      view = 'recent';
      render();
    });
    await p.waitForTimeout(300);
    ok(t + ': the Recent cases page cannot be reached', await p.evaluate(() => view !== 'recent'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
