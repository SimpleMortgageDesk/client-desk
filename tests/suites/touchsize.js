const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const tablet = { viewport: { width: 768, height: 1024 }, hasTouch: true, serviceWorkers: 'block' };
  const small = () => {
    const out = [];
    for (const e of document.querySelectorAll(
      'button,a[href],summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea'
    )) {
      if (e.disabled) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      let hid = false;
      for (let x = e; x; x = x.parentElement) {
        const c = getComputedStyle(x);
        if (c.display === 'none' || c.visibility === 'hidden') {
          hid = true;
          break;
        }
        if (
          x.parentElement &&
          x.parentElement.tagName === 'DETAILS' &&
          !x.parentElement.open &&
          x.tagName !== 'SUMMARY'
        ) {
          hid = true;
          break;
        }
      }
      if (hid) continue;
      if (e.closest('#mdTest,#toast')) continue;
      if (e.tagName === 'A' && e.closest('p,li,small,.muted,.pl') && getComputedStyle(e).display === 'inline')
        continue;
      if (Math.min(r.width, r.height) < 24)
        out.push(
          e.tagName.toLowerCase() +
            (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '') +
            ':' +
            (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20) +
            ' ' +
            Math.round(r.width) +
            'x' +
            Math.round(r.height)
        );
    }
    return out;
  };
  /* a tablet: every control is at least 24px (the guideline minimum), and the main buttons are thumb size */
  {
    const ctx = await b.newContext(tablet);
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    ok(
      'the tablet counts as a touch screen (so the touch sizes apply)',
      await p.evaluate(() => matchMedia('(pointer:coarse)').matches)
    );
    const bad = [];
    for (const v of [
      'tasks',
      'cases',
      'reminders',
      'appointments',
      'assets',
      'myrecords',
      'budget',
      'invoices',
      'marketing',
      'lenders'
    ]) {
      await p.evaluate((v) => {
        try {
          view = v;
          render();
        } catch (e) {}
      }, v);
      await p.waitForTimeout(500);
      bad.push(...(await p.evaluate(small)).map((x) => v + ': ' + x));
    }
    await p.evaluate(() => {
      try {
        budOpen && budOpen();
      } catch (e) {}
    });
    await p.waitForTimeout(500);
    bad.push(...(await p.evaluate(small)).map((x) => 'budget planner: ' + x));
    ok(
      'landlord on a tablet: no control is smaller than 24px on the main screens',
      bad.length === 0,
      bad.slice(0, 6).join(' ;; ')
    );
    const btn = await p.evaluate(() => {
      view = 'reminders';
      render();
      return null;
    });
    await p.waitForTimeout(400);
    const hts = await p.evaluate(() =>
      [...document.querySelectorAll('#view button.btn')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.getBoundingClientRect().height)
    );
    ok(
      'buttons in a list are thumb size (36px or more) on a tablet',
      hts.length > 0 && hts.every((h) => h >= 36),
      Math.min(...hts)
    );
    ok('tablet: no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  /* a clickable reminder row (travel agents) is thumb size on a tablet */
  {
    const ctx = await b.newContext(tablet);
    const p = await ctx.newPage();
    await p.goto('http://localhost:8766/?test=travel');
    await p.waitForTimeout(3000);
    const hs = await p.evaluate(() =>
      [...document.querySelectorAll('.trow[role=button]')].map((e) =>
        Math.round(e.getBoundingClientRect().height)
      )
    );
    ok(
      'travel on a tablet: the clickable reminder rows are at least 36px tall (' + hs.length + ' rows)',
      hs.length > 0 && hs.every((h) => h >= 36),
      JSON.stringify(hs)
    );
    await ctx.close();
  }
  /* the row of buttons at the top of a record fits inside the window at every width, so Save and More are never pushed off the screen */
  for (const t of ['mortgage', 'landlord', 'gas']) {
    for (const w of [768, 820, 900, 1024, 1100]) {
      const ctx = await b.newContext({
        viewport: { width: w, height: 900 },
        hasTouch: true,
        serviceWorkers: 'block'
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost:8766/?test=' + t);
      await p.waitForTimeout(2300);
      await p.evaluate(() => {
        view = 'cases';
        render();
        openDrawer(casesAll[0].id);
      });
      await p.waitForTimeout(1200);
      const r = await p.evaluate(() => {
        const dr = document.getElementById('drawer').getBoundingClientRect();
        const bs = [...document.querySelectorAll('#drawer .dhb button,#drawer .dhb a')]
          .filter((e) => e.offsetParent !== null)
          .map((e) => e.getBoundingClientRect());
        return {
          n: bs.length,
          over: Math.round(Math.max(0, ...bs.map((x) => x.right - Math.min(dr.right, innerWidth)))),
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      });
      ok(
        t + ' record at ' + w + 'px: every button in the top row is on screen',
        r.n > 0 && r.over <= 1 && r.page <= 1,
        JSON.stringify(r)
      );
      await ctx.close();
    }
  }
  /* the website: links in the top bar and footer are tappable on a phone */
  {
    const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block'
    });
    const p = await ctx.newPage();
    for (const pg of ['/for/landlords.html', '/calculators/stamp-duty.html']) {
      await p.goto('http://localhost:8766' + pg);
      await p.waitForTimeout(900);
      const hs = await p.evaluate(() =>
        [...document.querySelectorAll('footer .wrap>a,nav.links a')]
          .filter((e) => e.offsetParent !== null)
          .map((e) => ({
            t: e.innerText.trim().slice(0, 16),
            h: Math.round(e.getBoundingClientRect().height)
          }))
      );
      ok(
        'website ' + pg + ': footer and top links are at least 36px tall to tap (' + hs.length + ' links)',
        hs.length > 0 && hs.every((x) => x.h >= 36),
        JSON.stringify(hs.filter((x) => x.h < 36).slice(0, 4))
      );
    }
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
