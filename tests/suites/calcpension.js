/* The free pension calculator (a guide only): the sums against a year-by-year model written out in this file (it shares no formulas with calculators/calc.js),
   a case worked out by hand, the two versions (Simple and Advanced), odd figures, the words, the Save as PDF summary, the out-of-date notice and the phone layout.
   The page clock is fixed at 15 January 2027 so the State Pension age guess and the notices do not depend on the day the test is run. */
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
  const PAGE = '/calculators/pension-calculator.html';
  const YEAR = 2027;
  const NOW = new Date('2027-01-15T12:00:00');
  const money = (n, dp) =>
    '£' + n.toLocaleString('en-GB', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  const num = (s) => parseFloat(String(s).replace(/[£,%\s]/g, ''));

  /* the State Pension age guess from the GOV.UK timetable: 66 (born before 6 April 1960), 67 (6 March 1961 to 5 April 1977), 68 (from 6 April 1978) */
  const spaGuess = (age) => {
    const born = YEAR - age;
    return born <= 1960 ? 66 : born <= 1977 ? 67 : 68;
  };
  /* the model: money is in today's prices, growth is after charges and inflation; the pot pays out at the start of each year, and the rest grows for the year */
  const model = (o, spread) => {
    const one = (g) => {
      const r = (1 + (g - o.chg) / 100) / (1 + o.infl / 100) - 1;
      const years = o.end - o.ret;
      let need = 0;
      for (let t = years - 1; t >= 0; t--) {
        const w = Math.max(0, o.want - (o.ret + t >= o.spa ? o.sp * 52 : 0));
        need = w + need / (1 + r);
      }
      const n = (o.ret - o.age) * 12;
      const m = Math.pow(1 + r, 1 / 12) - 1;
      let fv = o.pot;
      let unit = 0; /* what 1 paid at the end of each month is worth when you retire */
      for (let i = 0; i < n; i++) {
        fv *= 1 + m;
        unit = unit * (1 + m) + 1;
      }
      const total = Math.max(0, (need - fv) / unit);
      const own = Math.max(0, total - o.emp);
      return {
        g,
        r,
        need,
        fv,
        build: Math.max(0, need - fv),
        total,
        own,
        net: own * (1 - o.rel / 100),
        share: o.pay > 0 ? (total / (o.pay / 12)) * 100 : 0
      };
    };
    return [one(o.grow - spread), one(o.grow), one(o.grow + spread)];
  };

  let errors = [];
  const open = async (url, o, when, font) => {
    const ctx = await b.newContext({
      serviceWorkers: 'block',
      ...(o || { viewport: { width: 1280, height: 900 } })
    });
    await ctx.clock.setFixedTime(when || NOW);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/cloudflare|Failed to load resource/.test(m.text())) errors.push(m.text());
    });
    await p.addInitScript(() => {
      window.__printed = 0;
      window.print = () => {
        window.__printed++;
      };
    });
    await p.goto(BASE + url);
    if (font)
      await p.addStyleTag({
        content:
          ':root{--font:' + font + ',sans-serif!important}body{font-family:' + font + ',sans-serif!important}'
      });
    await p.waitForTimeout(400);
    return { ctx, p };
  };
  const fill = async (p, f) => {
    for (const [k, v] of Object.entries(f)) {
      if (k === 'per' || k === 'rel') await p.selectOption('#' + k, String(v));
      else await p.fill('#' + k, String(v));
    }
    await p.waitForTimeout(120);
  };
  const read = (p) =>
    p.evaluate(() => {
      const rows = {};
      document.querySelectorAll('#out table tbody tr').forEach((tr) => {
        rows[tr.children[0].innerText.trim()] = [...tr.children].slice(1).map((td) => td.innerText.trim());
      });
      return {
        rows,
        big: (document.querySelector('#out .big b') || { innerText: '' }).innerText,
        label: (document.querySelector('#out .big span') || { innerText: '' }).innerText,
        text: document.querySelector('#out').innerText.replace(/\s+/g, ' ')
      };
    });
  const rowOf = (rows, start) => {
    const k = Object.keys(rows).find((x) => x.startsWith(start));
    return k ? rows[k] : null;
  };

  /* the usual figures on the page (so the test follows them when they are updated each April) */
  let RP;
  {
    const { ctx, p } = await open(PAGE);
    RP = await p.evaluate(() => JSON.parse(JSON.stringify(SITECALC.RATES.pen)));
    await ctx.close();
  }
  const defaults = {
    sp: RP.sp,
    end: RP.end,
    grow: RP.grow,
    chg: RP.chg,
    infl: RP.infl,
    emp: 0,
    rel: RP.rel,
    pay: 0
  };

  /* 1. a case worked out by hand: no State Pension, growth that only just keeps up with charges and inflation (so the pot neither grows nor shrinks),
        £12,000 a year for 30 years from 60 is exactly £360,000, and saving it over the 30 years from 30 is exactly £1,000 a month */
  {
    const { ctx, p } = await open(PAGE + '#advanced');
    await fill(p, {
      age: 30,
      ret: 60,
      want: 1000,
      per: 'm',
      sp: 0,
      grow: RP.infl + RP.chg,
      chg: RP.chg,
      infl: RP.infl,
      end: 90
    });
    const g = await read(p);
    const need = rowOf(g.rows, 'Pot needed');
    const tot = rowOf(g.rows, 'Saving needed');
    ok(
      'by hand: £1,000 a month for 30 years with no growth is a pot of £360,000, and saving it over 30 years is £1,000 a month (middle case)',
      need && need[1] === '£360,000' && tot && tot[1] === '£1,000' && /£1,000 a month/.test(g.big),
      JSON.stringify([need, tot, g.big])
    );
    ok(
      'by hand: the same case with the State Pension left out says it counts none',
      /counts no State Pension/.test(g.text),
      g.text.slice(-400)
    );
    await ctx.close();
  }

  /* 2. the sums against the model, the page's own figures in every column, in the Simple and the Advanced calculator */
  const SIMPLE = [
    [
      'the example: 40, retire at 67, £20,000 a year, £30,000 saved',
      { age: 40, ret: 67, want: 20000, pot: 30000 }
    ],
    [
      'monthly income: 30, retire at 65, £1,500 a month, nothing saved',
      { age: 30, ret: 65, want: 1500, per: 'm' }
    ],
    [
      'retiring years before State Pension age: 55, retire at 60, £25,000 a year, £150,000 saved',
      { age: 55, ret: 60, want: 25000, pot: 150000 }
    ],
    [
      'retiring exactly at State Pension age: 25, retire at 68, £40,000 a year',
      { age: 25, ret: 68, want: 40000 }
    ],
    [
      'one year before State Pension age: 60, retire at 66, £18,000 a year, £50,000 saved',
      { age: 60, ret: 66, want: 18000, pot: 50000 }
    ],
    [
      'an income below the State Pension, retiring 6 years early: 41, retire at 62, £9,000 a year',
      { age: 41, ret: 62, want: 9000 }
    ],
    ['the smallest gap: 16, retire at 17, £20,000 a year', { age: 16, ret: 17, want: 20000 }],
    ['a very long wait: 16, retire at 85, £50,000 a year', { age: 16, ret: 85, want: 50000 }]
  ];
  const ADV = [
    [
      'everything changed: 35, retire at 60, £2,500 a month, £12,000 saved, pay £55,000, employer £250, 40% relief, State Pension £200 from 66, growth 4, charges 1, inflation 3, to age 90',
      {
        age: 35,
        ret: 60,
        want: 2500,
        per: 'm',
        pot: 12000,
        pay: 55000,
        emp: 250,
        rel: 40,
        sp: 200,
        spa: 66,
        grow: 4,
        chg: 1,
        infl: 3,
        end: 90
      }
    ],
    [
      'no real growth in the middle case (growth less charges equals inflation)',
      { age: 40, ret: 67, want: 20000, pot: 30000, grow: 3.25, chg: 0.75, infl: 2.5 }
    ],
    ['no State Pension at all', { age: 40, ret: 67, want: 20000, pot: 30000, sp: 0 }],
    ['no tax relief, with pay', { age: 40, ret: 67, want: 20000, pot: 30000, rel: 0, pay: 40000 }],
    [
      'an employer paying in more than is needed, 45% relief',
      { age: 40, ret: 67, want: 20000, pot: 30000, emp: 2000, rel: 45, pay: 30000 }
    ],
    ['State Pension age typed as 70', { age: 40, ret: 66, want: 20000, spa: 70 }],
    ['negative growth and high charges', { age: 45, ret: 65, want: 15000, grow: -2, chg: 3, infl: 1 }],
    ['a short retirement: 50, retire at 60, income to age 62', { age: 50, ret: 60, want: 30000, end: 62 }]
  ];
  for (const [mode, list] of [
    ['Simple', SIMPLE],
    ['Advanced', ADV]
  ]) {
    for (const [name, f] of list) {
      const { ctx, p } = await open(PAGE + (mode === 'Advanced' ? '#advanced' : ''));
      await fill(p, f);
      const o = {
        age: f.age,
        ret: f.ret,
        want: f.per === 'm' ? f.want * 12 : f.want,
        pot: f.pot || 0,
        ...defaults,
        ...(mode === 'Advanced' ? f : {}),
        spa: mode === 'Advanced' && f.spa ? f.spa : spaGuess(f.age)
      };
      if (mode === 'Advanced') {
        o.want = f.per === 'm' ? f.want * 12 : f.want;
        o.pot = f.pot || 0;
      }
      const cols = model(o, RP.spread);
      const g = await read(p);
      const bad = [];
      const within = (got, want, tol, what, i) => {
        if (!(Math.abs(got - want) <= tol))
          bad.push(what + '[' + i + '] page ' + got + ' model ' + want.toFixed(3));
      };
      const up = (got, want, what, i) => {
        if (!(got >= want - 1e-6 && got < want + 1))
          bad.push(what + '[' + i + '] page ' + got + ' model ' + want.toFixed(3));
      };
      const need = rowOf(g.rows, 'Pot needed'),
        fv = rowOf(g.rows, 'Your pot now'),
        build = rowOf(g.rows, 'Still to build'),
        tot = rowOf(g.rows, 'Saving needed'),
        own = rowOf(g.rows, 'Of which you add'),
        net = rowOf(g.rows, 'Your cost after'),
        share = rowOf(g.rows, 'Share of your pay');
      if (!need || !fv || !build || !tot) bad.push('missing table rows ' + Object.keys(g.rows).join('|'));
      else {
        cols.forEach((c, i) => {
          within(num(need[i]), c.need, 0.51, 'pot needed', i);
          within(num(fv[i]), c.fv, 0.51, 'pot grown', i);
          within(num(build[i]), c.build, 0.51, 'still to build', i);
          up(num(tot[i]), c.total, 'saving a month', i);
          if (o.emp > 0) {
            if (!own) bad.push('no "Of which you add" row');
            else up(num(own[i]), c.own, 'you add', i);
          } else if (own) bad.push('an "Of which you add" row with no employer');
          if (o.rel > 0) {
            if (!net) bad.push('no cost-after-relief row');
            else up(num(net[i]), c.net, 'cost after relief', i);
          } else if (net) bad.push('a cost-after-relief row with no relief');
          if (o.pay > 0) {
            if (!share) bad.push('no share-of-pay row');
            else within(num(share[i]), c.share, 0.051, 'share of pay', i);
          } else if (share) bad.push('a share-of-pay row with no pay');
        });
        const mid = cols[1];
        if (mid.need <= 0 || mid.total <= 0) {
          if (!/Nothing more/i.test(g.big)) bad.push('headline should say nothing more, says ' + g.big);
        } else if (g.big !== money(Math.ceil(mid.total - 1e-9)) + ' a month') {
          bad.push('headline ' + g.big + ' model ' + mid.total.toFixed(3));
        }
      }
      const asked = money(f.want) + (f.per === 'm' ? ' a month' : ' a year');
      if (!new RegExp('to get ' + asked.replace(/[£.]/g, '\\$&') + ' from age ' + f.ret, 'i').test(g.label))
        bad.push('the heading does not repeat the income as typed: ' + g.label);
      ok(
        mode + ' calculator, ' + name + ': every figure in the three columns matches the model',
        bad.length === 0,
        bad.join(' ; ')
      );
      await ctx.close();
    }
  }

  /* 3. the words for the special cases */
  {
    let t = await open(PAGE);
    await fill(t.p, { age: 66, ret: 67, want: 15000, pot: 300000 });
    let g = await read(t.p);
    ok(
      'a big pot already: says you are already covered by the pot, and still points to the low case',
      /You are already covered\./.test(g.text) &&
        g.text.includes('The pot you have now, growing at ' + RP.grow + '% a year, is enough.') &&
        /Try the low case/.test(g.text) &&
        /Nothing more/i.test(g.big) &&
        !/NaN|Infinity|undefined/.test(g.text),
      g.text.slice(0, 260)
    );
    await t.ctx.close();
    t = await open(PAGE);
    await fill(t.p, { age: 41, ret: 68, want: 9000 });
    g = await read(t.p);
    ok(
      'an income the State Pension alone pays: says so',
      /You are already covered\./.test(g.text) &&
        /The State Pension alone pays at least that much\./.test(g.text),
      g.text.slice(0, 260)
    );
    await t.ctx.close();
    /* the high growth case needs nothing more: the sentence says so instead of "about £0" */
    t = await open(PAGE);
    await fill(t.p, { age: 40, ret: 67, want: 1500, per: 'm', pot: 30000 });
    g = await read(t.p);
    ok(
      'when the high growth case needs nothing, the sentence says "you would not need to save anything more", not "£0"',
      /if they grow faster \(8%\) you would not need to save anything more\./.test(g.text) &&
        !/about £0/.test(g.text),
      g.text.slice(0, 400)
    );
    await t.ctx.close();
  }

  /* 4. State Pension age guesses, and the notes about the State Pension and the earliest age */
  {
    const { ctx, p } = await open(PAGE);
    const spa = await p.evaluate(() =>
      [
        [70, 2027],
        [67, 2027],
        [66, 2027],
        [60, 2027],
        [50, 2027],
        [49, 2027],
        [40, 2027],
        [18, 2027],
        [40, 2030],
        [10, 2035]
      ].map(([a, y]) => SITECALC.penSpa(a, y))
    );
    ok(
      'State Pension age guess: born before 6 April 1960 is 66, 1961 to 1977 is 67, 1978 on is 68',
      JSON.stringify(spa) === JSON.stringify([66, 66, 67, 67, 67, 68, 68, 68, 68, 68]),
      JSON.stringify(spa)
    );
    await fill(p, { age: 40, ret: 67, want: 20000 });
    let g = await read(p);
    ok(
      'Simple: the note says the State Pension age (68 for someone aged 40) is a guess to check on GOV.UK, and names the weekly and yearly State Pension',
      /from age 68, which is our guess from your age: check yours on GOV\.UK/.test(g.text) &&
        g.text.includes(money(RP.sp * 52) + ' a year of State Pension (£' + RP.sp.toFixed(2) + ' a week'),
      g.text.slice(-700)
    );
    await p.click('#modeAdv');
    await fill(p, { spa: 70, sp: 150 });
    g = await read(p);
    ok(
      'Advanced: a State Pension age you type is used and not called a guess, and the weekly figure you type is used',
      /from age 70\. All the amounts/.test(g.text) &&
        !/our guess/.test(g.text) &&
        g.text.includes('£150.00 a week'),
      g.text.slice(-600)
    );
    await ctx.close();
    /* the earliest age to take a pension: 55 now, 57 from 6 April 2028 */
    let t = await open(PAGE);
    await fill(t.p, { age: 50, ret: 54, want: 20000 });
    g = await read(t.p);
    ok(
      'retiring at 54 (in 2031): the note says most pensions cannot be taken before 57, and that it is 55 now and rises on 6 April 2028',
      /Most pensions cannot be taken before age 57 \(it is 55 now and rises to 57 on 6 April 2028\), so check you can retire that early\./.test(
        g.text
      ),
      g.text.slice(-500)
    );
    await fill(t.p, { ret: 60 });
    g = await read(t.p);
    ok('retiring at 60: no note about the earliest age', !/cannot be taken before/.test(g.text));
    await t.ctx.close();
    t = await open(PAGE, null, new Date('2028-06-01T12:00:00'));
    await fill(t.p, { age: 50, ret: 54, want: 20000 });
    g = await read(t.p);
    ok(
      'after 6 April 2028 the note no longer says "55 now"',
      /Most pensions cannot be taken before age 57, so check you can retire that early\./.test(g.text) &&
        !/55 now/.test(g.text),
      g.text.slice(-400)
    );
    await t.ctx.close();
  }

  /* 5. the employer, tax relief and pay sentences */
  {
    const f = {
      age: 35,
      ret: 60,
      want: 2500,
      per: 'm',
      pot: 12000,
      pay: 55000,
      emp: 250,
      rel: 40,
      sp: 200,
      spa: 66,
      grow: 4,
      chg: 1,
      infl: 3,
      end: 90
    };
    const mid = model({ ...defaults, ...f, want: 30000 }, RP.spread)[1];
    let t = await open(PAGE + '#advanced');
    await fill(t.p, f);
    let g = await read(t.p);
    const pc = (x) => (Math.round(x * 10) / 10).toFixed(1) + '%';
    ok(
      'with an employer, pay and 40% relief: "including tax relief and your employer’s £250", what you add, what it costs after 40% relief, and the share of pay',
      g.text.includes(
        'the total going into the pension each month, including tax relief and your employer’s £250.'
      ) &&
        g.text.includes('You would add ' + money(Math.ceil(mid.own - 1e-9)) + ' of it.') &&
        g.text.includes(
          'After 40% tax relief it costs you about ' + money(Math.ceil(mid.net - 1e-9)) + ' a month'
        ) &&
        g.text.includes('the total is about ' + pc(mid.share) + ' of your pay'),
      g.text.slice(0, 600)
    );
    await fill(t.p, { rel: 0, emp: '', pay: '' });
    g = await read(t.p);
    const m2 = model({ ...defaults, ...f, want: 30000, rel: 0, emp: 0, pay: 0 }, RP.spread)[1];
    ok(
      'with no relief, no employer and no pay: no "including", no "You would add", "With no tax relief it costs you about" the whole amount',
      !/including tax relief|employer|You would add|of your pay/.test(
        g.text.split('The three growth cases')[0]
      ) &&
        g.text.includes(
          'With no tax relief it costs you about ' + money(Math.ceil(m2.net - 1e-9)) + ' a month'
        ),
      g.text.slice(0, 500)
    );
    await fill(t.p, { emp: 5000, rel: 20 });
    g = await read(t.p);
    const own = rowOf(g.rows, 'Of which you add');
    ok(
      'an employer paying more than the whole saving: what you add is £0 (never "£-0"), and so is the cost',
      own && own.every((x) => x === '£0') && !/£-0|-£0/.test(g.text),
      JSON.stringify(own)
    );
    await t.ctx.close();
  }

  /* 6. the Simple and the Advanced calculator */
  {
    const adv = ['pay', 'emp', 'rel', 'sp', 'spa', 'grow', 'chg', 'infl', 'end'];
    const { ctx, p } = await open(PAGE);
    const vis = () =>
      p.evaluate((ids) => {
        const lab = (id) => document.querySelector('label[for="' + id + '"]');
        return {
          mode: document.body.getAttribute('data-mode'),
          hidden: ids.filter((id) => lab(id).offsetParent === null),
          shown: ['age', 'ret', 'want', 'per', 'pot'].every((id) => lab(id).offsetParent !== null),
          pressed: [
            document.getElementById('modeSimple').getAttribute('aria-pressed'),
            document.getElementById('modeAdv').getAttribute('aria-pressed')
          ].join(),
          hash: location.hash
        };
      }, adv);
    let v = await vis();
    ok(
      'it opens as the Simple calculator: the five boxes shown, the nine Advanced boxes hidden, Simple pressed, and no #advanced on the address',
      v.mode === 'simple' && v.shown && v.hidden.length === 9 && v.pressed === 'true,false' && v.hash === '',
      JSON.stringify(v)
    );
    await fill(p, { age: 40, ret: 67, want: 20000, pot: 30000 });
    const first = (await read(p)).text;
    await p.click('#modeAdv');
    v = await vis();
    ok(
      'Advanced shows the nine more boxes, presses Advanced, and the address ends #advanced',
      v.mode === 'adv' &&
        v.hidden.length === 0 &&
        v.shown &&
        v.pressed === 'false,true' &&
        v.hash === '#advanced',
      JSON.stringify(v)
    );
    await fill(p, { grow: 9 });
    const changed = (await read(p)).text;
    await p.click('#modeSimple');
    const back = (await read(p)).text;
    v = await vis();
    ok(
      'changing the growth in Advanced changes the answer; going back to Simple uses the usual figures again (the same answer as at the start) and takes #advanced off the address',
      changed !== first && back === first && v.mode === 'simple' && v.hash === '',
      JSON.stringify([first.slice(0, 80), changed.slice(0, 80), back.slice(0, 80), v.hash])
    );
    await p.click('#modeAdv');
    const again = await p.evaluate(() => document.getElementById('grow').value);
    ok('what was typed in the Advanced box is still there when you go back', again === '9', again);
    await p.click('#modeSimple');
    await p.click('[data-mode-go]');
    v = await vis();
    ok(
      'the "Switch to the Advanced calculator" link in the note opens Advanced and puts the cursor in the first Advanced box',
      v.mode === 'adv' &&
        (await p.evaluate(() => document.activeElement && document.activeElement.id)) === 'pay',
      JSON.stringify(v)
    );
    await p.evaluate(() => {
      location.hash = '';
    });
    await p.waitForTimeout(150);
    v = await vis();
    ok(
      'taking #advanced off the address by hand goes back to Simple',
      v.mode === 'simple',
      JSON.stringify(v)
    );
    await p.evaluate(() => {
      location.hash = '#advanced';
    });
    await p.waitForTimeout(150);
    v = await vis();
    ok('typing #advanced on the address opens Advanced', v.mode === 'adv', JSON.stringify(v));
    await ctx.close();
    const d = await open(PAGE + '#advanced');
    v = await d.p.evaluate(
      () =>
        document.body.getAttribute('data-mode') +
        ' ' +
        document.getElementById('modeAdv').getAttribute('aria-pressed')
    );
    ok('a link ending #advanced opens the Advanced calculator', v === 'adv true', v);
    await d.ctx.close();
  }

  /* 7. odd figures: a plain message, never NaN, Infinity or undefined */
  {
    const { ctx, p } = await open(PAGE + '#advanced');
    const cases = [
      ['no figures', {}, /^Enter your age, the age you want to retire and the pension income you want/],
      ['no retirement age', { age: 40, ret: '', want: 20000 }, /^Enter your age/],
      ['no income', { age: 40, ret: 67, want: '' }, /^Enter your age/],
      ['an income of 0', { age: 40, ret: 67, want: 0 }, /^Enter your age/],
      [
        'retiring at the age you are now',
        { age: 40, ret: 40, want: 20000 },
        /must be later than your age now/
      ],
      ['retiring before now', { age: 40, ret: 30, want: 20000 }, /must be later than your age now/],
      [
        'the income lasting no longer than it starts',
        { age: 40, ret: 67, want: 20000, end: 67 },
        /has to last beyond the age you retire/
      ],
      [
        'the income ending before it starts',
        { age: 40, ret: 67, want: 20000, end: 60 },
        /has to last beyond the age you retire/
      ],
      ['age 15', { age: 15, ret: 67, want: 20000, end: 95 }, /outside what this calculator can work out/],
      ['age 90', { age: 90, ret: 95, want: 20000, end: 100 }, /outside what this calculator can work out/],
      [
        'retiring at 90',
        { age: 40, ret: 90, want: 20000, end: 100 },
        /outside what this calculator can work out/
      ],
      [
        'an income of £20 million',
        { age: 40, ret: 67, want: 2e7, end: 95 },
        /outside what this calculator can work out/
      ],
      [
        'a negative pot',
        { age: 40, ret: 67, want: 20000, pot: -5 },
        /outside what this calculator can work out/
      ],
      [
        'a pot of £1e12',
        { age: 40, ret: 67, want: 20000, pot: 1e12 },
        /outside what this calculator can work out/
      ],
      [
        'negative pay',
        { age: 40, ret: 67, want: 20000, pot: '', pay: -1 },
        /outside what this calculator can work out/
      ],
      [
        'a negative employer payment',
        { age: 40, ret: 67, want: 20000, pay: '', emp: -1 },
        /outside what this calculator can work out/
      ],
      [
        'a State Pension of £99,999 a week',
        { age: 40, ret: 67, want: 20000, emp: '', sp: 99999 },
        /outside what this calculator can work out/
      ],
      [
        'a State Pension age of 90',
        { age: 40, ret: 67, want: 20000, sp: 241.3, spa: 90 },
        /outside what this calculator can work out/
      ],
      [
        'growth of 99%',
        { age: 40, ret: 67, want: 20000, spa: '', grow: 99 },
        /outside what this calculator can work out/
      ],
      [
        'growth of -50%',
        { age: 40, ret: 67, want: 20000, grow: -50 },
        /outside what this calculator can work out/
      ],
      [
        'charges of 50%',
        { age: 40, ret: 67, want: 20000, grow: 5, chg: 50 },
        /outside what this calculator can work out/
      ],
      [
        'inflation of 99%',
        { age: 40, ret: 67, want: 20000, chg: 0.75, infl: 99 },
        /outside what this calculator can work out/
      ],
      [
        'income to age 200',
        { age: 40, ret: 67, want: 20000, infl: 2.5, end: 200 },
        /outside what this calculator can work out/
      ]
    ];
    const bad = [];
    for (const [name, f, re] of cases) {
      await fill(p, {
        age: '',
        ret: '',
        want: '',
        pot: '',
        pay: '',
        emp: '',
        sp: RP.sp,
        spa: '',
        grow: RP.grow,
        chg: RP.chg,
        infl: RP.infl,
        end: RP.end
      });
      await fill(p, f);
      const t = (await read(p)).text;
      if (!re.test(t) || /NaN|Infinity|undefined|\[object/.test(t)) bad.push(name + ': ' + t.slice(0, 90));
    }
    ok(
      'odd figures (' +
        cases.length +
        ' cases) each give a plain message and never NaN, Infinity or undefined',
      bad.length === 0,
      bad.join(' || ')
    );
    /* empty boxes in Advanced fall back to the usual figures rather than break */
    await fill(p, {
      age: 40,
      ret: 67,
      want: 20000,
      pot: '',
      pay: '',
      emp: '',
      sp: '',
      spa: '',
      grow: '',
      chg: '',
      infl: '',
      end: ''
    });
    const g = await read(p);
    const mid = model(
      { age: 40, ret: 67, want: 20000, pot: 0, ...defaults, spa: spaGuess(40) },
      RP.spread
    )[1];
    ok(
      'empty Advanced boxes use the usual figures (the same answer as the Simple calculator)',
      g.big === money(Math.ceil(mid.total - 1e-9)) + ' a month',
      g.big + ' ' + mid.total
    );
    await ctx.close();
  }

  /* 8. Save as PDF and the printed summary */
  {
    for (const adv of [false, true]) {
      const { ctx, p } = await open(PAGE + (adv ? '#advanced' : ''));
      await fill(p, { age: 40, ret: 67, want: 1500, per: 'm', pot: 30000 });
      await p.click('#savepdf');
      const ps = await p.evaluate(() => ({
        printed: window.__printed,
        text: document.querySelector('#printsum').innerText.replace(/\s+/g, ' ')
      }));
      ok(
        (adv ? 'Advanced' : 'Simple') +
          ': Save as PDF opens the print window once, and the summary names the calculator, the date the State Pension was checked and what was typed',
        ps.printed === 1 &&
          /MySimpleDesk: Pension calculator/.test(ps.text) &&
          new RegExp('Rates checked ' + RP.checked).test(ps.text) &&
          /Your age now\s*40/.test(ps.text) &&
          /Age you want to retire\s*67/.test(ps.text) &&
          /Pension income you want\s*1500/.test(ps.text) &&
          /How often\s*a month/.test(ps.text) &&
          /Pension savings you have now \(optional\)\s*30000/.test(ps.text),
        ps.text.slice(0, 400)
      );
      ok(
        (adv ? 'Advanced' : 'Simple') +
          ': ' +
          (adv
            ? 'the summary lists the Advanced boxes (growth, charges, inflation, State Pension) and has no "This is the Simple calculator" line'
            : 'the summary says what the Simple calculator assumed and does not list the hidden Advanced boxes'),
        adv
          ? /Growth \(% a year, before charges\)\s*5/.test(ps.text) &&
              /Charges \(% a year\)\s*0\.75/.test(ps.text) &&
              /Inflation \(% a year\)\s*2\.5/.test(ps.text) &&
              /State Pension \(a week\)\s*241\.3/.test(ps.text) &&
              !/This is the Simple calculator/.test(ps.text)
          : /This is the Simple calculator\. It assumes the full new State Pension/.test(ps.text) &&
              !/Charges \(% a year\)|Inflation \(% a year\)/.test(ps.text),
        ps.text.slice(0, 700)
      );
      await ctx.close();
    }
  }

  /* 9. the out-of-date notice: shown from 6 April 2027, when the 2026/27 State Pension figure ends */
  {
    const day = (iso, plus) => {
      const d = new Date(iso + 'T12:00:00');
      d.setDate(d.getDate() + plus);
      return (
        d.getFullYear() +
        '-' +
        ('0' + (d.getMonth() + 1)).slice(-2) +
        '-' +
        ('0' + d.getDate()).slice(-2) +
        'T12:00:00'
      );
    };
    for (const [when, want] of [
      ['2027-01-15T12:00:00', false],
      [day(RP.validTo, 0), false],
      [day(RP.validTo, 1), true]
    ]) {
      const { ctx, p } = await open(PAGE, null, new Date(when));
      const s = await p.evaluate(() => ({
        hidden: document.querySelector('#ratesnote').hidden,
        text: document.querySelector('#ratesnote').textContent
      }));
      ok(
        'on ' +
          when.slice(0, 10) +
          ' the page ' +
          (want ? 'shows' : 'does not show') +
          ' a notice about the State Pension figure',
        s.hidden === !want && (!want || s.text.includes(RP.taxYear + ' tax year, which has ended')),
        JSON.stringify(s)
      );
      await ctx.close();
    }
    const { ctx, p } = await open(PAGE);
    const chk = await p.evaluate(() => document.querySelector('#checked').textContent);
    ok(
      'the page shows the date the State Pension figure was checked',
      chk === RP.checked && /^\d{1,2} \w+ \d{4}$/.test(chk),
      chk
    );
    await ctx.close();
  }

  /* 10. the page as a visitor reads it: the words, the figures in them and the links */
  {
    const html = fs.readFileSync(path.join(ROOT, PAGE.slice(1)), 'utf8');
    const { ctx, p } = await open(PAGE);
    const m = await p.evaluate(() => {
      const info = document.querySelector('.cinfo').innerText.replace(/\s+/g, ' ');
      return {
        info,
        h1: document.querySelector('h1').textContent,
        title: document.title,
        links: [...document.querySelectorAll('.cinfo a')].map(
          (a) => a.getAttribute('href') + '|' + (a.getAttribute('rel') || '')
        ),
        faq: [...document.querySelectorAll('.faq summary')].map((s) => s.textContent),
        canon: document.querySelector('link[rel=canonical]').href,
        labelled: [...document.querySelectorAll('form.fields input, form.fields select')].every((e) =>
          document.querySelector('label[for="' + e.id + '"]')
        ),
        live: document.querySelector('#out').getAttribute('aria-live')
      };
    });
    ok(
      'the words: the State Pension figure and the tax year come from the same rates the sums use, and the three State Pension age groups match the GOV.UK timetable',
      m.info.includes(
        '£' + RP.sp.toFixed(2) + ' a week in ' + RP.taxYear + ' (' + money(RP.sp * 52) + ' a year)'
      ) &&
        /66 if you were born before 6 April 1960, 67 if you were born from 6 March 1961 to 5 April 1977, and 68 if you were born on or after 6 April 1978/.test(
          m.info
        ),
      m.info.slice(0, 200)
    );
    ok(
      'the words: it says it is a guide, not advice, that investments can fall, what it leaves out, and points to MoneyHelper and a regulated adviser',
      /not financial advice/i.test(html) &&
        /Investments can fall as well as rise/.test(m.info) &&
        /What this does not include/.test(m.info) &&
        /MoneyHelper/.test(m.info) &&
        /regulated/.test(m.info),
      ''
    );
    {
      /* GOV.UK and MoneyHelper, and for the work pensions the schemes' own websites and the Local Government regulations: nothing else, each with rel="noopener" */
      const ext = m.links.filter((l) => /^https?:/.test(l));
      const hosts = [...new Set(ext.map((l) => new URL(l.split('|')[0]).host))].sort();
      ok(
        'the only links that leave the site are GOV.UK, MoneyHelper and the four work pension sources, each with rel="noopener"',
        ext.every((l) => /\|noopener$/.test(l)) &&
          JSON.stringify(hosts) ===
            JSON.stringify([
              'www.civilservicepensionscheme.org.uk',
              'www.gov.uk',
              'www.legislation.gov.uk',
              'www.moneyhelper.org.uk',
              'www.nhsbsa.nhs.uk',
              'www.teacherspensions.co.uk'
            ]) &&
          ext.includes('https://www.gov.uk/check-state-pension|noopener') &&
          ext.includes('https://www.gov.uk/state-pension-age|noopener') &&
          ext.includes(
            'https://www.gov.uk/new-state-pension/youve-been-in-a-workplace-personal-or-stakeholder-pension|noopener'
          ),
        JSON.stringify(ext)
      );
    }
    ok(
      'one heading, the canonical address, every box has a label, and the answer is announced to screen readers',
      m.h1 === 'Pension calculator' &&
        /\/calculators\/pension-calculator$/.test(m.canon) &&
        m.labelled &&
        m.live === 'polite',
      JSON.stringify([m.h1, m.canon, m.labelled, m.live])
    );
    ok(
      'nine questions and answers, with the three about work pensions after the State Pension one',
      JSON.stringify(m.faq) ===
        JSON.stringify([
          'How much should I save each month for a pension?',
          'Does it include the State Pension?',
          'I work for the NHS, a school, the civil service or a council. Does the calculator count my pension?',
          'How are NHS, teachers’ and civil service pensions worked out?',
          'Why could my State Pension be lower if I work in the public sector?',
          'Are the answers in today’s money?',
          'What growth does it assume?',
          'Does it include tax?',
          'Is this financial advice?'
        ]),
      JSON.stringify(m.faq)
    );
    await ctx.close();
  }

  /* the usual font, and a wider one: a computer without it (GitHub's test computer) uses DejaVu Sans, which is wider, and the layout must hold in both */
  const FONTS = [
    ['', null],
    [' in DejaVu Sans (wide)', '"DejaVu Sans"']
  ];
  /* 11. the phone: the income and how often it is paid stay side by side and whole, nothing scrolls sideways, the big figure stays on one line */
  for (const [fontName, font, w] of FONTS.flatMap(([n, f]) => [320, 360, 390].map((w) => [n, f, w]))) {
    const { ctx, p } = await open(PAGE, { viewport: { width: w, height: 800 } }, null, font);
    await fill(p, { age: 40, ret: 67, want: 1500, per: 'm', pot: 30000 });
    const m = await p.evaluate(() => {
      const a = document.getElementById('want').getBoundingClientRect();
      const s = document.getElementById('per').getBoundingClientRect();
      const big = document.querySelector('#out .big b');
      const one = big.getBoundingClientRect().height < parseFloat(getComputedStyle(big).fontSize) * 1.8;
      return {
        over: document.documentElement.scrollWidth - innerWidth,
        sameRow: Math.abs(a.top - s.top) < 3 && Math.abs(a.height - s.height) <= 2,
        wantW: Math.round(a.width),
        perW: Math.round(s.width),
        one
      };
    });
    ok(
      w +
        'px wide' +
        fontName +
        ': the income box (' +
        m.wantW +
        'px) and "a month" (' +
        m.perW +
        'px) sit side by side and are wide enough, the big figure is on one line, nothing scrolls sideways',
      m.over <= 0 && m.sameRow && m.wantW >= 100 && m.perW >= 100 && m.one,
      JSON.stringify(m)
    );
    await ctx.close();
  }

  /* 12. the boxes in the first row are level with each other (the income and "a year" share one name above them), on a tablet and a laptop */
  for (const [fontName, font, w, adv] of FONTS.flatMap(([n, f]) =>
    [
      [820, false],
      [1000, true],
      [1100, true],
      [1280, true],
      [1600, true],
      [1700, true],
      [1800, true]
    ].map(([w, a]) => [n, f, w, a])
  )) {
    const { ctx, p } = await open(
      PAGE + (adv ? '#advanced' : ''),
      { viewport: { width: w, height: 900 } },
      null,
      font
    );
    await fill(p, { age: 40, ret: 67, want: 20000, pot: 30000 });
    const m = await p.evaluate(() => {
      const top = (id) => Math.round(document.getElementById(id).getBoundingClientRect().top);
      const lab = document.querySelector('label[for="want"]').getBoundingClientRect();
      return {
        tops: ['age', 'ret', 'want', 'per'].map(top),
        oneLine: lab.height < 24,
        perW: Math.round(document.getElementById('per').getBoundingClientRect().width),
        over: document.documentElement.scrollWidth - innerWidth
      };
    });
    const first = m.tops.slice(0, 3);
    const sameRowAsAge = Math.max(...m.tops) - Math.min(...m.tops) <= 3;
    ok(
      w +
        'px' +
        fontName +
        ' ' +
        (adv ? 'Advanced' : 'Simple') +
        ': the income name is on one line, "a year" is level with the income box' +
        (adv ? ' and with the age boxes' : ''),
      m.oneLine &&
        m.over <= 0 &&
        m.perW >= 100 &&
        Math.abs(m.tops[2] - m.tops[3]) <= 2 &&
        (!adv || sameRowAsAge),
      JSON.stringify(m)
    );
    await ctx.close();
  }

  ok('no script errors on any of the pages opened', errors.length === 0, errors.slice(0, 3).join(' | '));
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
