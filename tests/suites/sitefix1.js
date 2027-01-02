/* The eight fixes from the first site audit, each proved on its own so it cannot quietly come back:
   1. stamp duty opens on "Moving home" (not "First-time buyer") and says who the answer is for;
   2. printing or saving as PDF shows every section, even ones the visitor never scrolled to (the fade-in), and the style files renew themselves on each release;
   3. the "I am a" dropdown: arrow keys and typing only move through the list, Enter opens the page, a mouse or finger choice opens it at once, screen readers are told;
   4. the log in and register email boxes are 16px (an iPhone zooms in on anything smaller);
   5. tap sizes on a phone: the "How it works" link, the tick boxes on the calculators and on the log in screen;
   6. the top bar never breaks a link over two lines, at any width from 700 to 1300, in the usual font and a wide one (the iPad turned sideways, a small laptop);
   7. the dots under the home page picture are one row or two even rows, never a row and a stray dot;
   8. the pension page explains itself in a few lines, and the small print does not repeat the notice. */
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
  const DESK = { viewport: { width: 1280, height: 800 } };
  const PHONE = devices['iPhone 13'];
  const WIDE = 'DejaVu Sans'; /* GitHub's test machine has no Inter, so the wider font stands in */
  const open = async (url, vp, font) => {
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
    await p.goto(BASE + url);
    await p.waitForTimeout(500);
    return { ctx, p, errors };
  };
  /* ONLY=3,6 runs just those numbered sections (for quick checks while working); the test runner runs them all */
  const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
  const want = (n) => !ONLY.length || ONLY.includes(String(n));
  const flat = (s) => String(s || '').replace(/\s+/g, ' ');
  const pagePath = (p) => new URL(p.url()).pathname;
  /* the width-sensitive checks run twice: in the usual font and in the wide one GitHub's test machine uses (a link that fits in one and breaks in the other is still a bug) */
  const widen = (ctx, f) =>
    ctx.addInitScript((font) => {
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent =
          'html,body,input,select,button,textarea{font-family:"' + font + '",sans-serif!important}';
        document.head.appendChild(st);
      });
    }, f);
  const FONTS = [
    ['usual font', ''],
    ['wide font', WIDE]
  ];

  /* 1. stamp duty opens on "Moving home" */
  if (want(1))
    for (const [label, vp] of [
      ['computer', DESK],
      ['phone', PHONE]
    ]) {
      const { ctx, p, errors } = await open('/calculators/stamp-duty.html', vp);
      const sel = await p.evaluate(() => {
        const s = document.getElementById('type');
        return { v: s.value, first: s.options[0].value, text: s.selectedOptions[0].textContent };
      });
      const out = async () => flat(await p.evaluate(() => document.getElementById('out').innerText));
      await p.fill('#price', '300000');
      await p.waitForTimeout(250);
      const std = await out();
      await p.selectOption('#type', 'ftb');
      await p.waitForTimeout(200);
      const ftb = await out();
      await p.selectOption('#type', 'extra');
      await p.waitForTimeout(200);
      const extra = await out();
      await p.selectOption('#type', 'std');
      await p.waitForTimeout(200);
      const back = await out();
      await p.selectOption('#country', 'sco');
      await p.waitForTimeout(200);
      const sco = await out();
      await p.selectOption('#country', 'wal');
      await p.waitForTimeout(200);
      const wal = await out();
      const NOTE = /Worked out for someone moving home/;
      ok(
        label +
          ': stamp duty opens on "Moving home" (first in the list), so £300,000 shows £5,000 and the answer says who it is worked out for',
        sel.v === 'std' &&
          sel.first === 'std' &&
          /Moving home/.test(sel.text) &&
          /Stamp duty to pay £5,000\.00/i.test(std) &&
          NOTE.test(std),
        JSON.stringify([sel, std.slice(0, 200)])
      );
      ok(
        label +
          ': First-time buyer (£0) and Additional property (£20,000) still work and do not carry the "moving home" line; choosing Moving home again brings it back',
        /Stamp duty to pay £0\.00/i.test(ftb) &&
          !NOTE.test(ftb) &&
          /Stamp duty to pay £20,000\.00/i.test(extra) &&
          !NOTE.test(extra) &&
          /Stamp duty to pay £5,000\.00/i.test(back) &&
          NOTE.test(back),
        JSON.stringify([ftb.slice(0, 120), extra.slice(0, 120), back.slice(0, 120)])
      );
      ok(
        label + ': Scotland and Wales say it too when moving home (LBTT / LTT)',
        /LBTT to pay/i.test(sco) && NOTE.test(sco) && /LTT to pay/i.test(wal) && NOTE.test(wal),
        JSON.stringify([sco.slice(0, 120), wal.slice(0, 120)])
      );
      ok(label + ': no script errors on the stamp duty page', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }

  /* 2. printing shows every section; the style and script files renew themselves */
  if (want(2)) {
    const pages = [];
    for (const d of ['.', 'for', 'calculators'])
      for (const f of fs.readdirSync(path.join(ROOT, d)))
        if (f.endsWith('.html') && /lively\.css/.test(fs.readFileSync(path.join(ROOT, d, f), 'utf8')))
          pages.push(d === '.' ? '/' + f : '/' + d + '/' + f);
    const ctx = await b.newContext({ serviceWorkers: 'block', ...DESK });
    const hiddenInPrint = [];
    const stale = [];
    let fadePages = 0;
    for (const u of pages) {
      const p = await ctx.newPage();
      await p.goto(BASE + u);
      await p.waitForTimeout(450);
      const count = () =>
        p.evaluate(() => {
          let n = 0;
          document.querySelectorAll('.rv > *, .rvb').forEach((e) => {
            const s = getComputedStyle(e);
            if (parseFloat(s.opacity) < 0.95 || (s.transform && s.transform !== 'none')) n++;
          });
          return n;
        });
      const onScreen = await count();
      if (onScreen > 0) fadePages++;
      const links = await p.evaluate(() =>
        [...document.querySelectorAll('link[href*="lively.css"], script[src*="lively.js"]')].map(
          (e) => e.getAttribute('href') || e.getAttribute('src')
        )
      );
      if (links.length !== 2 || links.some((h) => !/lively\.(css|js)\?v=\d{12}$/.test(h)))
        stale.push(u + ' ' + links.join(','));
      await p.emulateMedia({ media: 'print' });
      await p.waitForTimeout(250);
      const inPrint = await count();
      if (inPrint) hiddenInPrint.push(u + ':' + inPrint);
      await p.close();
    }
    await ctx.close();
    ok(
      'printing or saving as PDF shows every section on all ' +
        pages.length +
        ' pages that fade in (none left see-through)',
      pages.length >= 28 && hiddenInPrint.length === 0,
      pages.length + ' pages; invisible when printed: ' + hiddenInPrint.join(' ')
    );
    ok(
      'the on-screen fade-in still works (sections below the fold start hidden on at least 8 pages), so the print rule is not just switching it off everywhere',
      fadePages >= 8,
      'pages with a hidden section: ' + fadePages
    );
    ok(
      'the fade-in style and script are linked with a 12-digit number, which the build swaps for a new code on every release (nobody has to remember to bump it)',
      stale.length === 0,
      stale.slice(0, 4).join(' | ')
    );
  }

  /* 3. the "I am a" dropdown */
  if (want(3))
    for (const start of ['/home.html', '/for/plumbers.html']) {
      const fresh = async () => {
        const r = await open(start, DESK);
        return r;
      };
      let r = await fresh();
      let p = r.p;
      const startPath = pagePath(p);
      await p.focus('#tradePick');
      await p.keyboard.press('ArrowDown');
      await p.waitForTimeout(250);
      await p.keyboard.press('ArrowDown');
      await p.waitForTimeout(350);
      const stayed = pagePath(p) === startPath;
      const chosen = await p.evaluate(() => {
        const s = document.getElementById('tradePick');
        return s ? s.value : '(left the page)';
      });
      await p.keyboard.press('Enter');
      await p.waitForTimeout(800);
      const afterEnter = pagePath(p);
      await r.ctx.close();
      ok(
        start +
          ': two presses of the arrow key only move through the list (the page stays), and Enter opens the page that is shown',
        stayed && /^\/for\//.test(chosen) && afterEnter === chosen,
        JSON.stringify({ startPath, stayed, chosen, afterEnter })
      );

      r = await fresh();
      p = r.p;
      await p.focus('#tradePick');
      await p.keyboard.type('Sol');
      await p.waitForTimeout(350);
      const typedStay = pagePath(p) === startPath;
      const typedVal = await p.evaluate(() => {
        const s = document.getElementById('tradePick');
        return s ? s.value : '(left the page)';
      });
      await p.keyboard.press('Enter');
      await p.waitForTimeout(800);
      const typedEnd = pagePath(p);
      await r.ctx.close();
      ok(
        start +
          ': typing the first letters of a trade ("Sol") stays on the page; Enter then opens Solicitors',
        typedStay && typedVal === '/for/solicitors' && typedEnd === '/for/solicitors',
        JSON.stringify({ typedStay, typedVal, typedEnd })
      );

      r = await fresh();
      p = r.p;
      await p.selectOption('#tradePick', '/for/garages');
      await p.waitForTimeout(800);
      const direct = pagePath(p);
      await r.ctx.close();
      r = await fresh();
      p = r.p;
      await p.focus('#tradePick');
      await p.keyboard.press('ArrowDown');
      await p.waitForTimeout(250);
      await p.click('#tradePick');
      await p.selectOption('#tradePick', '/for/solicitors');
      await p.waitForTimeout(800);
      const afterMouse = pagePath(p);
      await r.ctx.close();
      ok(
        start +
          ': a trade chosen with the mouse, a finger or a screen reader opens its page at once, even after the keys were used',
        direct === '/for/garages' && afterMouse === '/for/solicitors',
        JSON.stringify({ direct, afterMouse })
      );

      r = await fresh();
      p = r.p;
      await p.focus('#tradePick');
      await p.keyboard.press('Enter');
      await p.waitForTimeout(500);
      const nothing = pagePath(p) === startPath;
      const hint = await p.evaluate(() => {
        const s = document.getElementById('tradePick');
        const h = s && document.getElementById(s.getAttribute('aria-describedby') || 'x');
        return h ? h.textContent : '';
      });
      await r.ctx.close();
      ok(
        start +
          ': Enter with nothing chosen does nothing; the box tells screen readers to use the arrow keys, then Enter',
        nothing && /arrow keys/i.test(hint) && /Enter/.test(hint),
        JSON.stringify({ nothing, hint })
      );
    }

  /* 4. the log in and register email boxes are 16px; the shared computer tick is big enough */
  if (want(4)) {
    let r = await open('/?p=login', PHONE);
    await r.p.waitForSelector('#lgMail', { timeout: 10000 }).catch(() => {});
    const lg = await r.p.evaluate(() => {
      const m = document.getElementById('lgMail');
      const t = document.getElementById('lgShared');
      const tr = t && t.getBoundingClientRect();
      return {
        mail: m ? parseFloat(getComputedStyle(m).fontSize) : 0,
        tick: tr ? Math.round(tr.width) + 'x' + Math.round(tr.height) : 'none'
      };
    });
    await r.ctx.close();
    r = await open('/?p=register', PHONE);
    await r.p.waitForSelector('#rgEm', { timeout: 10000 }).catch(() => {});
    const rg = await r.p.evaluate(() => {
      const m = document.getElementById('rgEm');
      return m ? parseFloat(getComputedStyle(m).fontSize) : 0;
    });
    await r.ctx.close();
    ok(
      'the log in and register email boxes are 16px (an iPhone does not zoom in), and the "Shared or public computer" tick is at least 24px',
      lg.mail >= 16 &&
        rg >= 16 &&
        /^(\d+)x(\d+)$/.test(lg.tick) &&
        +lg.tick.split('x')[0] >= 24 &&
        +lg.tick.split('x')[1] >= 24,
      JSON.stringify({ lg, rg })
    );
  }

  /* 5. tap sizes on a phone */
  if (want(5)) {
    const pages = ['/home.html'];
    for (const f of fs.readdirSync(path.join(ROOT, 'for'))) if (f.endsWith('.html')) pages.push('/for/' + f);
    for (const [fname, font] of FONTS) {
      const ctx = await b.newContext({ serviceWorkers: 'block', ...PHONE });
      if (font) await widen(ctx, font);
      const small = [];
      let seen = 0;
      for (const u of pages) {
        const p = await ctx.newPage();
        await p.goto(BASE + u);
        await p.waitForTimeout(350);
        const r = await p.evaluate(() => {
          const a = document.querySelector('.trustbar a');
          if (!a) return null;
          const x = a.getBoundingClientRect();
          return { w: Math.round(x.width), h: Math.round(x.height) };
        });
        if (r) {
          seen++;
          if (r.h < 40 || r.w < 40) small.push(u + ' ' + r.w + 'x' + r.h);
        }
        await p.close();
      }
      await ctx.close();
      ok(
        'the "How it works" link in the green bar is at least 40px tall and wide to tap, on all ' +
          seen +
          ' pages that have it (' +
          fname +
          ')',
        seen >= 14 && small.length === 0,
        seen + ' pages; too small: ' + small.join(' | ')
      );

      const boxes = [
        ['/calculators/stamp-duty.html', '#nonres'],
        ['/calculators/income-tax.html', '#pgl'],
        ['/calculators/budget-planner.html', '#budkeep']
      ];
      const tiny = [];
      for (const w of [320, 390]) {
        for (const [u, sel] of boxes) {
          const r = await open(
            u,
            { viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true },
            font
          );
          await r.p.waitForSelector(sel, { timeout: 8000 }).catch(() => {});
          const m = await r.p.evaluate((s) => {
            const e = document.querySelector(s);
            if (!e) return null;
            const x = e.getBoundingClientRect();
            const l = e.closest('label');
            return {
              w: Math.round(x.width),
              h: Math.round(x.height),
              row: l ? Math.round(l.getBoundingClientRect().height) : 0
            };
          }, sel);
          if (!m || m.w < 24 || m.h < 24 || m.row < 40) tiny.push(w + ' ' + sel + ' ' + JSON.stringify(m));
          await r.ctx.close();
        }
      }
      ok(
        'the tick boxes (not resident, postgraduate loan, remember my figures) are at least 24px with a row at least 40px tall, at 320 and 390 wide (' +
          fname +
          ')',
        tiny.length === 0,
        tiny.join(' | ')
      );
    }
  }

  /* 6. the top bar never breaks a link over two lines, and is one row above 1140px */
  if (want(6)) {
    const pages = [
      '/home.html',
      '/for/plumbers.html',
      '/for/garages.html',
      '/calculators/stamp-duty.html',
      '/calculators/index.html'
    ];
    const ONE_ROW = 1140; /* the home and trade pages switch to two rows at or below this width */
    const widths = [];
    for (let w = 700; w <= 1300; w += w >= 980 && w <= 1200 ? 2 : 20) widths.push(w);
    for (const [fname, font] of FONTS) {
      const bad = [];
      const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1200, height: 400 } });
      if (font) await widen(ctx, font);
      for (const u of pages) {
        const p = await ctx.newPage();
        await p.goto(BASE + u);
        await p.waitForTimeout(500);
        for (const w of widths) {
          await p.setViewportSize({ width: w, height: 400 });
          await p.waitForTimeout(25);
          const r = await p.evaluate(() => {
            /* a link is broken when its words sit on lines more than 10px apart (the logo's icon and words differ by a few px, which is not a break) */
            const split = [...document.querySelectorAll('header a, header button')]
              .filter((e) => e.getBoundingClientRect().width > 0 && !e.classList.contains('brand'))
              .filter((e) => {
                const g = document.createRange();
                g.selectNodeContents(e);
                const tops = [...g.getClientRects()].filter((x) => x.width > 2).map((x) => x.top);
                return tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 10;
              })
              .map((e) => e.textContent.trim().slice(0, 16));
            const h = document.querySelector('header').getBoundingClientRect().height;
            const seven = !!document.querySelector('header .wrap.hdr7');
            const nav = document.querySelector('header nav.links');
            const brand = document.querySelector('header .brand');
            const second =
              nav && brand
                ? nav.getBoundingClientRect().top >= brand.getBoundingClientRect().bottom - 2
                : null;
            return {
              split,
              h: Math.round(h),
              second,
              seven,
              over: document.documentElement.scrollWidth - innerWidth
            };
          });
          if (r.split.length) bad.push(u + '@' + w + ' split: ' + r.split.join('/'));
          else if (r.over > 0) bad.push(u + '@' + w + ' sideways scroll ' + r.over);
          else if (w > ONE_ROW && !r.seven && r.h > 80)
            bad.push(u + '@' + w + ' header is ' + r.h + 'px tall (should be one row)');
          else if ((w <= ONE_ROW || r.seven) && r.second === false)
            bad.push(u + '@' + w + ' links are not on their own row');
        }
        await p.close();
      }
      await ctx.close();
      ok(
        'the top bar (' +
          fname +
          '): no link or button breaks over two lines and nothing scrolls sideways at any width from 700 to 1300 (five pages); on the home and trade pages it is one row above ' +
          ONE_ROW +
          'px and at or below ' +
          ONE_ROW +
          'px the links have their own swipeable row (the calculator pages keep the two rows up to 1700px on purpose)',
        bad.length === 0,
        bad.slice(0, 6).join(' | ') + (bad.length > 6 ? ' ... ' + bad.length + ' in all' : '')
      );
    }
  }

  /* 7. the dots under the home page picture */
  if (want(7)) {
    for (const [fname, font] of FONTS) {
      const ctx = await b.newContext({
        serviceWorkers: 'block',
        viewport: { width: 390, height: 800 },
        isMobile: true,
        hasTouch: true
      });
      if (font) await widen(ctx, font);
      const p = await ctx.newPage();
      await p.goto(BASE + '/home.html');
      await p.waitForTimeout(600);
      const widths = [];
      for (let w = 320; w <= 700; w += 4) widths.push(w);
      [360, 375, 390, 393, 412, 414, 420, 421, 428, 430].forEach((w) => widths.push(w));
      const bad = [];
      let n = 0;
      for (const w of widths) {
        await p.setViewportSize({ width: w, height: 800 });
        await p.waitForTimeout(30);
        const rows = await p.evaluate(() => {
          const o = {};
          const d = [...document.querySelectorAll('.dots .dot')];
          d.forEach((x) => {
            const t = Math.round(x.getBoundingClientRect().top);
            o[t] = (o[t] || 0) + 1;
          });
          return {
            n: d.length,
            rows: Object.keys(o)
              .sort((a, c) => a - c)
              .map((k) => o[k])
          };
        });
        n = rows.n;
        const r = rows.rows;
        const fine = r.length === 1 || (r.length === 2 && Math.abs(r[0] - r[1]) <= 1);
        if (!fine) bad.push(w + ':' + r.join('+'));
        if (w <= 420 && r.length !== 2) bad.push(w + ' (phone) should be two even rows, got ' + r.join('+'));
      }
      await ctx.close();
      ok(
        'the ' +
          n +
          ' dots under the home page picture are one row or two even rows at every phone and small tablet width (never a row and a stray dot); two rows up to 420px wide (' +
          fname +
          ')',
        n >= 10 && bad.length === 0,
        bad.slice(0, 6).join(' | ')
      );
    }
  }

  /* 8. the pension page explains itself briefly; the small print does not repeat the notice */
  if (want(8)) {
    const worst = {};
    for (const [fname, font] of [
      ['Inter', ''],
      ['DejaVu', WIDE]
    ]) {
      for (const w of [320, 360, 390]) {
        const r = await open(
          '/calculators/pension-calculator.html',
          { viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true },
          font
        );
        const m = await r.p.evaluate(() => {
          const e = document.querySelector('.modenote');
          const x = e.getBoundingClientRect();
          const lh = parseFloat(getComputedStyle(e).lineHeight) || 21;
          return { lines: Math.round(x.height / lh), text: e.textContent };
        });
        worst[fname + '@' + w] = m.lines;
        if (fname === 'Inter' && w === 390)
          worst.text = /Simple/.test(m.text) && /Advanced/.test(m.text) && /work pension/.test(m.text);
        await r.ctx.close();
      }
    }
    const lines = Object.entries(worst).filter(([k]) => k !== 'text');
    ok(
      'pension page on a phone: the Simple / Advanced explanation is 7 lines or fewer at 320, 360 and 390 wide in both fonts (it was about 9 at 390) and still names both and the work pension',
      worst.text === true && lines.every(([, v]) => v <= 7),
      JSON.stringify(worst)
    );

    const CALCS = [
      'stamp-duty',
      'mortgage-payment',
      'mortgage-affordability',
      'buy-to-let',
      'income-tax',
      'pension-calculator',
      'budget-planner'
    ];
    const bad = [];
    const ctx = await b.newContext({ serviceWorkers: 'block', ...DESK });
    for (const s of CALCS) {
      const p = await ctx.newPage();
      await p.goto(BASE + '/calculators/' + s + '.html');
      await p.waitForTimeout(350);
      const f = await p.evaluate(() => {
        const e = document.querySelector('.cfig .fine, main .fine, p.fine');
        return { text: e ? e.textContent : '', n: document.querySelectorAll('.disclaimer').length };
      });
      if (/financial advice|guide to help you plan/i.test(f.text)) bad.push(s + ': ' + f.text.slice(0, 90));
      if (f.n !== 1) bad.push(s + ': notice appears ' + f.n + ' times');
      if (s === 'mortgage-affordability' && !/not a mortgage offer or an illustration/.test(f.text))
        bad.push(s + ': lost its mortgage offer / illustration line');
      await p.close();
    }
    const p2 = await ctx.newPage();
    await p2.goto(BASE + '/calculators/index.html');
    await p2.waitForTimeout(350);
    const hub = await p2.evaluate(() => ({
      fine: document.querySelectorAll('p.fine').length,
      notice: document.querySelectorAll('.disclaimer').length
    }));
    if (hub.fine !== 0 || hub.notice !== 1) bad.push('list page: ' + JSON.stringify(hub));
    await ctx.close();
    ok(
      'the small print under each calculator no longer repeats "not financial advice" (the notice says it once); the list page has no extra small print; mortgage affordability keeps its "not a mortgage offer or an illustration" line',
      bad.length === 0,
      bad.join(' | ')
    );
  }

  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
