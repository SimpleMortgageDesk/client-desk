/* Small things found by scanning the whole public website: the list of free tools is three across and two down, the plain pages show the current year,
   the page-not-found page spells the name in one piece, lists of links keep each name whole and each dot on the line it follows, the little lines in the
   example cards are big enough to read, and the budget planner's "a month" labels are real text. */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  const ROOT = path.resolve(__dirname, '..', '..');
  const year = new Date().getFullYear();

  /* the list of free tools */
  for (const [w, per] of [
    [1440, 3],
    [1100, 3],
    [820, 3],
    [600, 2],
    [390, 1]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/calculators/');
    await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const tops = [...document.querySelectorAll('.toolcard')].map((c) => c.offsetTop);
      const rows = {};
      tops.forEach((t) => (rows[t] = (rows[t] || 0) + 1));
      return {
        cards: tops.length,
        perRow: Object.values(rows),
        over: document.documentElement.scrollWidth - innerWidth
      };
    });
    ok(
      'the free tools list at ' +
        w +
        'px has ' +
        m.cards +
        ' cards, ' +
        per +
        ' across, none left on their own in a short row where they can be even, and no sideways scrolling',
      m.cards === 6 && m.perRow.every((n) => n === per) && m.over <= 0,
      JSON.stringify(m)
    );
    await ctx.close();
  }

  /* the year in every footer */
  {
    const p = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
    ).newPage();
    const bad = [];
    const pages = [
      'about',
      'delete-account',
      'download',
      'security',
      'support',
      'terms',
      'try',
      'home',
      'for/landlords',
      'for/garages',
      'calculators/index',
      'calculators/stamp-duty'
    ];
    for (const pg of pages) {
      await p.goto(BASE + '/' + pg + '.html');
      await p.waitForTimeout(300);
      const t = await p.evaluate(() => {
        const f = [...document.querySelectorAll('footer, .foot, main')].map((e) => e.innerText).join(' ');
        return (f.match(/©\s*(\d{4})/) || [])[1] || 'none';
      });
      if (t !== String(year)) bad.push(pg + ' shows ' + t);
    }
    ok(
      'the footer of ' +
        pages.length +
        ' pages shows the current year (' +
        year +
        '), not a year typed into the page',
      bad.length === 0,
      bad.join(' ; ')
    );
    const src = ['about', 'delete-account', 'download', 'security', 'support', 'terms', 'try'].filter((f) =>
      /©\s*20\d\d|&copy;\s*20\d\d/.test(fs.readFileSync(path.join(ROOT, f + '.html'), 'utf8'))
    );
    ok('no plain page has a year typed into its footer', src.length === 0, src.join());
    await p.context().close();
  }

  /* the page-not-found page */
  {
    const p = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 700 } })
    ).newPage();
    await p.goto(BASE + '/404.html');
    await p.waitForTimeout(300);
    const g = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return {
        a: Math.round((r('.bn-simple').left - r('.bn-my').right) * 10) / 10,
        c: Math.round((r('.bn-desk').left - r('.bn-simple').right) * 10) / 10,
        icon: Math.round(r('.bn').left - r('.brand i').right)
      };
    });
    ok(
      'the name on the page-not-found page is one word (no gaps between My, Simple and Desk), with the usual space after the icon',
      Math.abs(g.a) < 1 && Math.abs(g.c) < 1 && g.icon >= 6,
      JSON.stringify(g)
    );
    await p.context().close();
  }

  /* lists of links: each name whole, each dot on the line it follows */
  for (const [label, o] of [
    ['computer', { viewport: { width: 1440, height: 900 } }],
    ['tablet', { viewport: { width: 820, height: 1100 } }],
    ['phone', { ...devices['iPhone 13'] }]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
    const p = await ctx.newPage();
    for (const [pg, sel] of [
      ['/home.html', '#trades'],
      ['/for/mortgage-advisers.html', '.olist'],
      ['/for/hairdressers-and-beauticians.html', '.olist']
    ]) {
      await p.goto(BASE + pg);
      await p.waitForTimeout(300);
      const m = await p.evaluate((sel) => {
        const box = document.querySelector(sel);
        if (!box) return { none: true };
        const split = [...box.querySelectorAll('a')]
          .filter((a) => a.getClientRects().length > 1)
          .map((a) => a.textContent.trim().slice(0, 30));
        /* a dot that starts a line: its top is below the bottom of the link before it */
        const lone = [];
        const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = tw.nextNode())) {
          let i = n.textContent.indexOf('·');
          while (i >= 0) {
            const r = document.createRange();
            r.setStart(n, i);
            r.setEnd(n, i + 1);
            const dot = r.getBoundingClientRect();
            const prev =
              n.previousSibling && n.previousSibling.nodeType === 1
                ? n.previousSibling
                : n.parentElement.previousElementSibling;
            if (prev && prev.getClientRects && prev.getClientRects().length) {
              const last = [...prev.getClientRects()].pop();
              if (dot.top > last.bottom - 2) lone.push(prev.textContent.trim().slice(0, 24));
            }
            i = n.textContent.indexOf('·', i + 1);
          }
        }
        return { split, lone, over: document.documentElement.scrollWidth - innerWidth };
      }, sel);
      ok(
        label +
          ' ' +
          pg +
          ' ' +
          sel +
          ': no link name is broken across lines, no dot starts a line, no sideways scrolling',
        !m.none && m.split.length === 0 && m.lone.length === 0 && m.over <= 0,
        JSON.stringify(m)
      );
    }
    await ctx.close();
  }

  /* text size in the example cards */
  {
    const p = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
    ).newPage();
    const bad = [];
    for (const pg of [
      '/home.html',
      ...fs
        .readdirSync(path.join(ROOT, 'for'))
        .filter((f) => f.endsWith('.html'))
        .map((f) => '/for/' + f)
    ]) {
      await p.goto(BASE + pg);
      await p.waitForTimeout(250);
      const s = await p.evaluate(() => {
        const out = new Set();
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = tw.nextNode())) {
          const e = n.parentElement;
          if (
            !/[A-Za-z0-9]/.test(n.textContent) ||
            !e ||
            /SCRIPT|STYLE|NOSCRIPT/.test(e.tagName) ||
            e.offsetParent === null
          )
            continue;
          const fs = parseFloat(getComputedStyle(e).fontSize);
          if (fs < 12) out.add(fs + 'px ' + n.textContent.trim().slice(0, 24));
        }
        return [...out].slice(0, 2);
      });
      if (s.length) bad.push(pg + ' ' + s.join(' | '));
    }
    ok(
      'no visible text on the home page or the 14 trade pages is smaller than 12 pixels (the example cards included)',
      bad.length === 0,
      bad.slice(0, 3).join(' ;; ')
    );
    await p.context().close();
  }

  /* the budget planner: "a month" is real text, not a label on a plain span */
  {
    const p = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
    ).newPage();
    await p.goto(BASE + '/calculators/budget-planner.html');
    await p.waitForTimeout(800);
    const m = await p.evaluate(() => ({
      labelled: document.querySelectorAll('span.budm[aria-label], span[aria-label]:not([role])').length,
      rows: document.querySelectorAll('.budrow').length,
      withText: [...document.querySelectorAll('.budm')].filter((e) =>
        /^A month:/.test(e.querySelector('.sr') ? e.querySelector('.sr').textContent : '')
      ).length
    }));
    ok(
      'the budget planner has no aria-label on a plain span, and every row has "A month:" as hidden text',
      m.labelled === 0 && m.rows > 5 && m.withText === m.rows,
      JSON.stringify(m)
    );
    await p.fill('.budrow .buda', '120');
    await p.selectOption('.budrow .budf', 'w');
    await p.waitForTimeout(250);
    const v = await p.evaluate(() => {
      const r = document.querySelector('.budrow');
      return {
        amount: r.querySelector('.budm .bv').textContent,
        total: document.body.innerText.includes('£520.00')
      };
    });
    ok(
      'a weekly £120 shows £520.00 a month in that row, beside the hidden "A month:" text',
      v.amount === '£520.00' && v.total,
      JSON.stringify(v)
    );
    ok(
      'the app’s budget planner has the same fix',
      !/budm" aria-label/.test(fs.readFileSync(path.join(ROOT, 'js', 'app-budget.js'), 'utf8')) &&
        /class="budm"><span class="sr">A month: /.test(
          fs.readFileSync(path.join(ROOT, 'js', 'app-budget.js'), 'utf8')
        )
    );
    await p.context().close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
