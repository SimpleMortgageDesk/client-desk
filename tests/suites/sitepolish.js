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
  /* the usual font, and two others: a computer without the usual font uses a wider one (GitHub's test computer does), so the layout must hold in those too */
  const FONTS = [
    ['', null],
    [' in DejaVu Sans (wide)', '"DejaVu Sans"'],
    [' in Liberation Sans', '"Liberation Sans"']
  ];
  const useFont = (p, f) =>
    f
      ? p.addStyleTag({
          content:
            ':root{--font:' + f + ',sans-serif!important}body{font-family:' + f + ',sans-serif!important}'
        })
      : null;

  /* the list of free tools: the cards are all one width, and a last row that is not full sits in the middle */
  for (const [fontName, font, w, per] of FONTS.flatMap(([n, f]) =>
    [
      [1440, 3],
      [1100, 3],
      [820, 3],
      [600, 2],
      [390, 1]
    ].map(([w, per]) => [n, f, w, per])
  )) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/calculators/');
    await useFont(p, font);
    await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('.toolcard')];
      const rows = new Map();
      cards.forEach((c) => {
        const r = c.getBoundingClientRect();
        const key = c.offsetTop; /* not the drawn position: the cards slide in as the page scrolls */
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(r);
      });
      const list = [...rows.values()];
      const box = document.querySelector('.toolgrid').getBoundingClientRect();
      const last = list[list.length - 1];
      const widths = cards.map((c) => Math.round(c.getBoundingClientRect().width));
      return {
        cards: cards.length,
        perRow: list.map((r) => r.length),
        sameWidth: Math.max(...widths) - Math.min(...widths) <= 1,
        leftGap: Math.round(Math.min(...last.map((r) => r.left)) - box.left),
        rightGap: Math.round(box.right - Math.max(...last.map((r) => r.right))),
        over: document.documentElement.scrollWidth - innerWidth
      };
    });
    const full = Math.floor(m.cards / per);
    const want = Array(full)
      .fill(per)
      .concat(m.cards % per ? [m.cards % per] : []);
    ok(
      'the free tools list at ' +
        w +
        'px' +
        fontName +
        ' has ' +
        m.cards +
        ' cards of one width, ' +
        per +
        ' across, a short last row in the middle, and no sideways scrolling',
      m.cards === 7 &&
        JSON.stringify(m.perRow) === JSON.stringify(want) &&
        m.sameWidth &&
        Math.abs(m.leftGap - m.rightGap) <= 2 &&
        m.over <= 0,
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
        icon: Math.round(r('.bn').left - r('.brandlogo').right)
      };
    });
    ok(
      'the name on the page-not-found page is one word (no gaps between My, Simple and Desk), with the usual space after the icon',
      Math.abs(g.a) < 1 && Math.abs(g.c) < 1 && g.icon >= 6,
      JSON.stringify(g)
    );
    await p.context().close();
  }

  /* the plain pages use the same logo as the rest of the site, level with the name and the link on the right, and no black diamond */
  {
    const plain = ['about', 'delete-account', 'download', 'privacy', 'security', 'support', 'terms', 'try'];
    for (const [label, o] of [
      ['computer', { viewport: { width: 1280, height: 800 } }],
      ['phone', { ...devices['iPhone 13'] }]
    ]) {
      const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
      const p = await ctx.newPage();
      const bad = [];
      for (const pg of plain) {
        await p.goto(BASE + '/' + pg + '.html');
        await p.waitForTimeout(300);
        const m = await p.evaluate(() => {
          const logo = document.querySelector('.top svg.brandlogo');
          const name = document.querySelector('.top [data-brand]');
          const right = document.querySelector('.top > a:last-child');
          if (!logo || !name || !right) return { none: true };
          const mid = (e) => {
            const r = e.getBoundingClientRect();
            return r.top + r.height / 2;
          };
          const home = document.querySelector('header svg.brandlogo');
          return {
            size:
              Math.round(logo.getBoundingClientRect().width) +
              'x' +
              Math.round(logo.getBoundingClientRect().height),
            levelName: Math.abs(mid(logo) - mid(name)) <= 2,
            levelLink: Math.abs(mid(logo) - mid(right)) <= 3,
            diamond: /◆/.test(document.body.innerText),
            nameSize: parseFloat(getComputedStyle(name).fontSize),
            over: document.documentElement.scrollWidth - innerWidth,
            tap: Math.round(
              (document.querySelector('.top .brandlink') || logo).getBoundingClientRect().height
            ),
            coarse: matchMedia('(pointer:coarse)').matches
          };
        });
        if (m.none) bad.push(pg + ' has no logo');
        else {
          if (m.size !== '26x26') bad.push(pg + ' logo is ' + m.size);
          if (!m.levelName || !m.levelLink) bad.push(pg + ' logo is not level with the name and the link');
          if (m.diamond) bad.push(pg + ' still has the black diamond');
          if (m.nameSize < 18.5) bad.push(pg + ' name is ' + m.nameSize + 'px');
          if (m.over > 0) bad.push(pg + ' scrolls sideways');
          if (m.coarse && m.tap < 36) bad.push(pg + ' logo link only ' + m.tap + 'px tall to tap');
        }
      }
      ok(
        label +
          ': the ' +
          plain.length +
          ' plain pages show the site logo (26 by 26) level with the name and the link on the right, no black diamond, and a name as big as on the home page',
        bad.length === 0,
        bad.join(' ; ')
      );
      await ctx.close();
    }
    const src = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
    ok(
      'the page-not-found page has the same logo picture (not the old drawn square)',
      /class="brandlogo"/.test(src) && !/\.brand i/.test(src)
    );
  }

  /* lists of links: each name whole, each dot on the line it follows */
  for (const [label, o, font] of FONTS.flatMap(([n, f]) =>
    [
      ['computer', { viewport: { width: 1440, height: 900 } }],
      ['tablet', { viewport: { width: 820, height: 1100 } }],
      ['phone', { ...devices['iPhone 13'] }]
    ].map(([l, o]) => [l + n, o, f])
  )) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
    const p = await ctx.newPage();
    for (const [pg, sel] of [
      ['/home.html', '#trades'],
      ['/for/mortgage-advisers.html', '.olist'],
      ['/for/hairdressers-and-beauticians.html', '.olist'],
      ['/for/landlords.html', '.olist'],
      ['/for/builders.html', '.olist']
    ]) {
      await p.goto(BASE + pg);
      await useFont(p, font);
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
