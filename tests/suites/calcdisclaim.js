/* The "not financial advice" notice on every free calculator and on the page that lists them: it is there once, says the things it must say (a guide only; not financial,
   mortgage, tax, legal or investment advice; not a quote, an offer or a recommendation; results can be wrong or out of date; speak to a regulated financial adviser; MoneyHelper),
   sits under the results and before the explanations, can be read (size and contrast), is reached by the short line under each introduction (even with the sticky header),
   is in the Save as PDF printout and the printed page, and fits a phone in the usual font and a wide one. The home page line says it too. */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  const CALCS = [
    'stamp-duty',
    'mortgage-payment',
    'mortgage-affordability',
    'buy-to-let',
    'income-tax',
    'pension-calculator',
    'budget-planner'
  ];
  const ALL = [...CALCS, 'index'];
  const url = (s) => BASE + '/calculators/' + (s === 'index' ? 'index.html' : s + '.html');
  const open = async (s, vp, font) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...vp });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    if (font)
      await p.addInitScript((f) => {
        document.addEventListener('DOMContentLoaded', () => {
          const st = document.createElement('style');
          st.textContent =
            'html,body,input,select,button,textarea{font-family:' + f + ',sans-serif!important}';
          document.head.appendChild(st);
        });
      }, font);
    await p.goto(url(s));
    await p.waitForTimeout(500);
    return { ctx, p, errors };
  };
  const DESK = { viewport: { width: 1280, height: 900 } };
  const lum = (c) => {
    const [r, g, bl] = c.map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const contrast = (a, z) => {
    const [x, y] = [lum(a), lum(z)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const rgb = (s) => (s.match(/\d+/g) || []).slice(0, 3).map(Number);

  /* 1. the words, once, on every page */
  {
    const bad = [];
    for (const s of ALL) {
      const { ctx, p } = await open(s, DESK);
      const m = await p.evaluate(() => {
        const all = document.querySelectorAll('#disclaimer');
        const d = all[0];
        const a = d ? [...d.querySelectorAll('a')] : [];
        return {
          n: all.length,
          role: d && d.getAttribute('role'),
          labelled:
            d && document.getElementById(d.getAttribute('aria-labelledby'))
              ? document.getElementById(d.getAttribute('aria-labelledby')).textContent
              : '',
          text: d ? d.innerText.replace(/\s+/g, ' ') : '',
          links: a.map((x) => x.getAttribute('href') + '|' + x.getAttribute('rel'))
        };
      });
      const many = s === 'index';
      const must = [
        many ? /Important: these are not financial advice/ : /Important: this is not financial advice/,
        many ? /These calculators are guides only\./ : /This calculator is a guide only\./,
        /not financial, mortgage, tax, legal or investment advice/,
        many ? /not quotes, offers or recommendations/ : /not a quote, an offer or a recommendation/,
        /MySimpleDesk does not give financial advice\./,
        /cannot take your own circumstances into account/,
        /Rates, rules and lenders’ requirements change/,
        /we cannot promise that the results are accurate, complete or up to date/,
        /do not rely on them alone when you make a decision/,
        /Before you make any financial decision, speak to a regulated financial adviser/,
        /such as a mortgage adviser or an independent financial adviser/,
        /Free, impartial guidance is also available from MoneyHelper/
      ];
      const missing = must.filter((re) => !re.test(m.text)).map(String);
      if (
        m.n !== 1 ||
        m.role !== 'note' ||
        !/not financial advice/.test(m.labelled) ||
        missing.length ||
        JSON.stringify(m.links) !==
          JSON.stringify(['https://www.moneyhelper.org.uk/|noopener', '/terms|null'])
      )
        bad.push(
          s + ': ' + JSON.stringify({ n: m.n, role: m.role, labelled: m.labelled, missing, links: m.links })
        );
      await ctx.close();
    }
    ok(
      'every calculator and the list page has the notice once, labelled, with all its sentences, the MoneyHelper link (rel="noopener") and the link to the terms',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  /* 2. where it sits, and that it can be read */
  {
    const bad = [];
    for (const s of ALL) {
      const { ctx, p } = await open(s, DESK);
      const m = await p.evaluate((isHub) => {
        const d = document.getElementById('disclaimer');
        const r = d.getBoundingClientRect();
        const cs = getComputedStyle(d);
        const link = d.querySelector('a');
        const before = isHub ? document.querySelector('.toolgrid') : document.getElementById('out');
        const after = isHub ? document.querySelector('.stamp') : document.querySelector('.cinfo');
        return {
          w: Math.round(r.width),
          h: Math.round(r.height),
          top: r.top + scrollY,
          bottom: r.bottom + scrollY,
          afterResults: before.getBoundingClientRect().bottom + scrollY,
          beforeInfo: after.getBoundingClientRect().top + scrollY,
          font: parseFloat(cs.fontSize),
          color: cs.color,
          bg: cs.backgroundColor,
          linkColor: getComputedStyle(link).color,
          display: cs.display
        };
      }, s === 'index');
      const c1 = contrast(rgb(m.color), rgb(m.bg));
      const c2 = contrast(rgb(m.linkColor), rgb(m.bg));
      if (
        m.display === 'none' ||
        m.w < 250 ||
        m.h < 100 ||
        m.font < 14 ||
        m.top < m.afterResults - 1 ||
        m.bottom > m.beforeInfo + 1 ||
        c1 < 7 ||
        c2 < 4.5
      )
        bad.push(s + ': ' + JSON.stringify({ ...m, c1: c1.toFixed(1), c2: c2.toFixed(1) }));
      await ctx.close();
    }
    ok(
      'on every page it is visible, at least 14px, below the results (or the list of calculators) and before the explanations, and its text and link are easy to read (contrast 7:1 and 4.5:1)',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  /* 3. the short line under the introduction, and the way to the notice (not hidden under the sticky header) */
  {
    const bad = [];
    for (const s of ALL) {
      for (const [name, vp] of [
        ['computer', DESK],
        ['phone', devices['iPhone 13']]
      ]) {
        const { ctx, p } = await open(s, vp);
        const m = await p.evaluate(() => {
          const g = document.querySelector('.guide-note');
          const lead = document.querySelector('.lead');
          const a = g ? g.querySelector('a') : null;
          return {
            text: g ? g.innerText.replace(/\s+/g, ' ') : '',
            href: a && a.getAttribute('href'),
            after: !!(g && lead && lead.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING),
            font: g ? parseFloat(getComputedStyle(g).fontSize) : 0
          };
        });
        await p.click('.guide-note a');
        await p.waitForTimeout(2200);
        const pos = await p.evaluate(() => {
          const h = document.querySelector('header').getBoundingClientRect();
          const d = document.getElementById('disclaimer').getBoundingClientRect();
          return {
            hash: location.hash,
            headerBottom: Math.round(h.bottom),
            top: Math.round(d.top),
            inView: d.top >= 0 && d.top < innerHeight - 40
          };
        });
        const many = s === 'index';
        const okText =
          (many ? /^Guides only, not financial advice\./ : /^A guide only, not financial advice\./).test(
            m.text
          ) &&
          /Read the important notice and speak to a regulated financial adviser before you make any financial decision\.$/.test(
            m.text
          );
        if (
          !okText ||
          m.href !== '#disclaimer' ||
          !m.after ||
          m.font < 14 ||
          pos.hash !== '#disclaimer' ||
          !pos.inView ||
          pos.top < pos.headerBottom
        )
          bad.push(s + ' ' + name + ': ' + JSON.stringify({ m, pos }));
        await ctx.close();
      }
    }
    ok(
      'each page has the short line after its introduction; its link goes to the notice and the notice stops below the sticky header (computer and phone)',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  /* 4. the printed page and the Save as PDF summary */
  {
    const bad = [];
    for (const s of ALL) {
      const { ctx, p } = await open(s, DESK);
      await p.evaluate(() => {
        window.print = () => {};
      });
      if (CALCS.includes(s) && s !== 'budget-planner') {
        await p.click('#savepdf');
        await p.waitForTimeout(200);
        const t = await p.evaluate(() => document.getElementById('printsum').innerText.replace(/\s+/g, ' '));
        if (
          !/not financial, mortgage, tax, legal or investment advice, and not a quote, an offer or a recommendation/.test(
            t
          ) ||
          !/Speak to a regulated financial adviser before you make any financial decision/.test(t)
        )
          bad.push(s + ' summary: ' + t.slice(0, 200));
      }
      await p.emulateMedia({ media: 'print' });
      const pr = await p.evaluate(() => {
        const d = document.getElementById('disclaimer');
        const g = document.querySelector('.guide-note');
        return {
          shown: d.offsetParent !== null && getComputedStyle(d).display !== 'none',
          text: /not financial, mortgage, tax, legal or investment advice/.test(d.innerText),
          guideHidden: !g || getComputedStyle(g).display === 'none'
        };
      });
      if (!pr.shown || !pr.text || !pr.guideHidden) bad.push(s + ' print: ' + JSON.stringify(pr));
      await ctx.close();
    }
    ok(
      'the Save as PDF summary carries the words on every calculator that has one, and on the printed page the full notice shows (the short line does not repeat it)',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  /* 5. a phone, in the usual font and in a wide one: no sideways scroll, the notice fits and is readable */
  for (const [fname, font] of [
    ['', null],
    [' in DejaVu Sans (wide)', '"DejaVu Sans"']
  ]) {
    const bad = [];
    for (const s of ALL) {
      for (const w of [320, 390]) {
        const { ctx, p } = await open(
          s,
          { viewport: { width: w, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
          font
        );
        const m = await p.evaluate(() => {
          const W = document.documentElement.clientWidth;
          const r = document.getElementById('disclaimer').getBoundingClientRect();
          const g = document.querySelector('.guide-note').getBoundingClientRect();
          return {
            over: document.documentElement.scrollWidth - W,
            left: Math.round(r.left),
            right: Math.round(r.right),
            W,
            gRight: Math.round(g.right),
            font: parseFloat(getComputedStyle(document.getElementById('disclaimer')).fontSize)
          };
        });
        if (m.over > 0 || m.left < 0 || m.right > m.W || m.gRight > m.W || m.font < 14)
          bad.push(s + ' ' + w + ': ' + JSON.stringify(m));
        await ctx.close();
      }
    }
    ok(
      'on a phone (320 and 390 pixels wide)' +
        fname +
        ': nothing scrolls sideways and the notice and the short line fit the screen',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  /* 6. the home page's line about the calculators says the same */
  {
    const { ctx, p } = await open('index', DESK);
    await p.goto(BASE + '/home.html');
    await p.waitForTimeout(500);
    const t = await p.evaluate(() => (document.querySelector('#tools .tmore') || {}).innerText || '');
    ok(
      'the home page line under the calculators: guides, not financial advice, speak to a regulated financial adviser',
      /not financial advice, so speak to a regulated financial adviser before you make any financial decision/.test(
        t
      ),
      t
    );
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
