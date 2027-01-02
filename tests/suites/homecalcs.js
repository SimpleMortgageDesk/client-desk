/* The "Free calculators" section on the home page: it lists the same seven calculators as the Free tools page (same order, names and addresses, so the two cannot
   drift apart), sits between "Who it's for" and "Your data stays yours", every link opens, the cards are one width with a last row that is not full in the middle
   (4 and 3 on a computer, 3 and 3 and 1 on a tablet, 2 across, and on a phone one short row each), nothing scrolls sideways, in the usual font and in two wider ones
   (GitHub's test computer has no Inter and uses a wider font), and the cards appear as the page is scrolled. */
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
  const errors = [];
  const FONTS = [
    ['', null],
    [' in DejaVu Sans (wide)', '"DejaVu Sans"'],
    [' in Liberation Sans', '"Liberation Sans"']
  ];
  const open = async (url, o, font) => {
    const ctx = await b.newContext({
      serviceWorkers: 'block',
      ...(o || { viewport: { width: 1280, height: 900 } })
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/cloudflare|Failed to load resource/.test(m.text())) errors.push(m.text());
    });
    await p.goto(BASE + url);
    if (font)
      await p.addStyleTag({
        content:
          ':root{--font:' + font + ',sans-serif!important}body{font-family:' + font + ',sans-serif!important}'
      });
    await p.waitForTimeout(350);
    return { ctx, p };
  };

  /* 1. the words, the order on the page and the links */
  {
    let t = await open('/calculators/');
    const hub = await t.p.evaluate(() =>
      [...document.querySelectorAll('.toolcard')].map((a) => ({
        href: a.getAttribute('href'),
        name: a.querySelector('h2').textContent.trim()
      }))
    );
    await t.ctx.close();
    t = await open('/home.html');
    const h = await t.p.evaluate(() => {
      const s = document.getElementById('tools');
      const cards = [...s.querySelectorAll('.tools > a.card')];
      const order = [...document.querySelectorAll('main > section')].map((x) => x.id);
      const text = s.innerText.replace(/\s+/g, ' ');
      return {
        order,
        kicker: (s.querySelector('.kicker') || {}).textContent,
        h2: [...s.querySelectorAll('h2')].map((x) => x.textContent),
        labelled: s.getAttribute('aria-labelledby') === (s.querySelector('h2') || {}).id,
        h3: [...s.querySelectorAll('h3')].length,
        h1: s.querySelectorAll('h1').length,
        cards: cards.map((a) => ({
          href: a.getAttribute('href'),
          name: a.querySelector('h3').textContent.trim(),
          blurb: (a.querySelector('p') || {}).textContent,
          icon:
            !!a.querySelector('.ico svg') && a.querySelector('.ico').getAttribute('aria-hidden') === 'true'
        })),
        more: [...s.querySelectorAll('.tmore a')].map((a) => a.getAttribute('href')),
        text
      };
    });
    ok(
      'the section is between "Who it\'s for" and "Your data stays yours"',
      h.order.indexOf('tools') === h.order.indexOf('who') + 1 &&
        h.order.indexOf('privacy') === h.order.indexOf('tools') + 1,
      h.order.join()
    );
    ok(
      'the heading is "Free calculators for buying, letting and planning", under a "Free tools" label, and the section is named by its heading',
      /^Free tools$/i.test((h.kicker || '').trim()) &&
        h.h2.length === 1 &&
        h.h2[0] === 'Free calculators for buying, letting and planning' &&
        h.labelled &&
        h.h1 === 0,
      JSON.stringify([h.kicker, h.h2, h.labelled])
    );
    ok(
      'it says there is nothing to sign up for and that nothing typed leaves the device',
      /Nothing to sign up for, and nothing you type leaves your device\./.test(h.text),
      h.text.slice(0, 200)
    );
    ok(
      'there are seven cards, the same calculators as the Free tools page: same order, same addresses, same names',
      h.cards.length === 7 &&
        JSON.stringify(h.cards.map((c) => [c.href, c.name])) ===
          JSON.stringify(hub.map((c) => [c.href, c.name])),
      JSON.stringify([h.cards.map((c) => [c.href, c.name]), hub.map((c) => [c.href, c.name])])
    );
    ok(
      'every card has a picture hidden from screen readers, one heading (a level 3 heading under the level 2 one) and one line of words',
      h.cards.every((c) => c.icon && c.blurb && c.blurb.length > 15 && c.blurb.length < 70) && h.h3 === 7,
      JSON.stringify(h.cards.map((c) => [c.icon, (c.blurb || '').length]))
    );
    ok(
      'the words name no tax year, so nothing in this section goes out of date each April',
      !/20\d\d\s*\/\s*\d\d|20\d\d-\d\d/.test(h.text),
      h.text.slice(0, 300)
    );
    ok(
      'the closing line links to the Free tools page and says the calculators are guides, not financial advice, so speak to a regulated financial adviser',
      JSON.stringify(h.more) === JSON.stringify(['/calculators/']) &&
        /They are guides to help you plan, not financial advice, so speak to a regulated financial adviser before you make any financial decision\./.test(h.text),
      JSON.stringify(h.more)
    );
    const codes = [];
    for (const c of h.cards) {
      const r = await t.p.request.get(BASE + c.href + '.html');
      codes.push(r.status());
    }
    ok(
      'every card opens its calculator',
      codes.every((x) => x === 200),
      codes.join()
    );
    await t.ctx.close();
    const src = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
    ok(
      'home.html has the two markers once each (tools/make-calculator-pages.mjs writes the section between them)',
      (src.match(/<!-- calcs:start -->/g) || []).length === 1 &&
        (src.match(/<!-- calcs:end -->/g) || []).length === 1,
      ''
    );
  }

  /* 2. the layout: one width, a short last row in the middle, nothing scrolling sideways, in three fonts */
  const perRow = (w) => (w <= 460 ? 1 : w <= 760 ? 2 : w <= 1100 ? 3 : 4);
  for (const [fontName, font, w] of FONTS.flatMap(([n, f]) =>
    [320, 360, 390, 460, 461, 600, 760, 761, 820, 1100, 1101, 1280, 1440, 1700, 1920].map((w) => [n, f, w])
  )) {
    const { ctx, p } = await open('/home.html', { viewport: { width: w, height: 900 } }, font);
    const m = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#tools .tools > .card')];
      const rows = new Map();
      cards.forEach((c) => {
        const key = c.offsetTop; /* not the drawn position: the cards slide in as the page scrolls */
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(c.getBoundingClientRect());
      });
      const list = [...rows.values()];
      const box = document.querySelector('#tools .tools').getBoundingClientRect();
      const last = list[list.length - 1];
      const widths = cards.map((c) => Math.round(c.getBoundingClientRect().width));
      const clipped = cards.filter(
        (c) => c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1
      ).length;
      return {
        n: cards.length,
        perRow: list.map((r) => r.length),
        sameWidth: Math.max(...widths) - Math.min(...widths) <= 1,
        leftGap: Math.round(Math.min(...last.map((r) => r.left)) - box.left),
        rightGap: Math.round(box.right - Math.max(...last.map((r) => r.right))),
        clipped,
        over: document.documentElement.scrollWidth - innerWidth
      };
    });
    const per = perRow(w);
    const want = Array(Math.floor(7 / per))
      .fill(per)
      .concat(7 % per ? [7 % per] : []);
    ok(
      w +
        'px' +
        fontName +
        ': ' +
        want.join('+') +
        ' cards, all one width, a short last row in the middle, no text cut off, and no sideways scrolling',
      m.n === 7 &&
        JSON.stringify(m.perRow) === JSON.stringify(want) &&
        m.sameWidth &&
        Math.abs(m.leftGap - m.rightGap) <= 2 &&
        m.clipped === 0 &&
        m.over <= 0,
      JSON.stringify(m)
    );
    await ctx.close();
  }

  /* 3. a phone: each card is a short row a finger can hit, with the words big enough to read; a computer keeps the "Open" line */
  {
    const { ctx, p } = await open('/home.html', { ...devices['iPhone 13'] });
    const m = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#tools .tools > .card')];
      return {
        tall: Math.min(...cards.map((c) => Math.round(c.getBoundingClientRect().height))),
        taller: Math.max(...cards.map((c) => Math.round(c.getBoundingClientRect().height))),
        iconLeft: cards.every(
          (c) =>
            c.querySelector('.ico').getBoundingClientRect().right <=
            c.querySelector('h3').getBoundingClientRect().left
        ),
        goHidden: cards.every((c) => getComputedStyle(c.querySelector('.go')).display === 'none'),
        small: Math.min(
          ...[...document.querySelectorAll('#tools .card p, #tools .card h3')].map((e) =>
            parseFloat(getComputedStyle(e).fontSize)
          )
        )
      };
    });
    ok(
      'phone: a card is a row (picture on the left, words on the right), at least 44px tall to tap, and every word is at least 14px',
      m.iconLeft && m.goHidden && m.tall >= 44 && m.taller < 200 && m.small >= 14,
      JSON.stringify(m)
    );
    await ctx.close();
    const d = await open('/home.html');
    const g = await d.p.evaluate(() =>
      [...document.querySelectorAll('#tools .tools > .card')].map(
        (c) =>
          getComputedStyle(c.querySelector('.go')).display !== 'none' &&
          /Open/.test(c.querySelector('.go').textContent)
      )
    );
    ok('computer: each card has its "Open" line', g.length === 7 && g.every(Boolean), JSON.stringify(g));
    await d.ctx.close();
  }

  /* 4. the cards show as the page is scrolled to them (they pop in), and a card can be reached and opened from the keyboard */
  {
    const { ctx, p } = await open('/home.html');
    await p.evaluate(() => document.getElementById('tools').scrollIntoView());
    /* the page scrolls smoothly, so the cards only start to appear when it arrives; then the last one takes about a second */
    await p.waitForFunction(() => document.querySelector('#tools .tools').classList.contains('in'), null, {
      timeout: 8000
    });
    await p.waitForTimeout(1600);
    const v = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('#tools .tools > .card')];
      return {
        shown: cards.every((c) => getComputedStyle(c).opacity === '1'),
        colours: new Set(cards.map((c) => getComputedStyle(c).borderTopColor)).size
      };
    });
    ok(
      'the cards are all showing after scrolling to them, in more than one colour',
      v.shown && v.colours >= 3,
      JSON.stringify(v)
    );
    await p.focus('#tools .tools > .card:nth-child(6)');
    const f = await p.evaluate(() => document.activeElement.getAttribute('href'));
    await Promise.all([
      p.waitForURL(/pension-calculator/, { timeout: 8000 }).catch(() => {}),
      p.keyboard.press('Enter')
    ]);
    ok(
      'a card can be opened from the keyboard (the sixth is the pension calculator)',
      f === '/calculators/pension-calculator' && /pension-calculator/.test(p.url()),
      f + ' ' + p.url()
    );
    await ctx.close();
  }

  ok('no script errors on any of the pages opened', errors.length === 0, errors.slice(0, 3).join(' | '));
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
