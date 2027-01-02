/* The work pension part of the free pension calculator (NHS, Teachers', Civil Service, Local Government, and "Another pension"): the sums against a year-by-year
   model written out in this file (it shares no formulas with calculators/calc.js, and the schemes' rates are written here from the schemes' own rules, so a change
   to them in calc.js must be made here on purpose too), cases worked by hand, which boxes show, the words, odd figures, the printed summary, the page's worked example
   typed into the calculator, and the phone layout. The page clock is fixed at 15 January 2027 so the State Pension age guess does not depend on the day of the test. */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  const PAGE = '/calculators/pension-calculator.html';
  const YEAR = 2027;
  const money = (n) => '£' + (Math.round(n) + 0).toLocaleString('en-GB');
  const num = (s) => parseFloat(String(s).replace(/[£,%\s]/g, ''));
  const up = (x) =>
    Math.ceil(x - 1e-9) + 0; /* the + 0 turns a negative zero into 0, so it prints as £0 and not £-0 */

  /* the four schemes, from their own rules: what is built up each year as a share of pay, and the points added to inflation each year while you are still working */
  const SCH = {
    nhs: { name: 'NHS Pension Scheme', rate: 1 / 54, rev: 1.5, txt: '1/54th' },
    tps: { name: 'Teachers’ Pension Scheme', rate: 1 / 57, rev: 1.6, txt: '1/57th' },
    csps: { name: 'Civil Service Pension Scheme (alpha)', rate: 0.0232, rev: 0, txt: '2.32%' },
    lgps: { name: 'Local Government Pension Scheme', rate: 1 / 49, rev: 0, txt: '1/49th' }
  };
  const spaGuess = (age) => {
    const born = YEAR - age;
    return born <= 1960 ? 66 : born <= 1977 ? 67 : 68;
  };
  /* the model, year by year: the pension built (each year the balance so far is increased, then that year's slice is added), the pot needed (each year of income
     is the part the State Pension and the work pension do not pay), and the monthly saving (month by month) */
  const model = (o) => {
    const S = SCH[o.sch];
    let schYr = 0;
    if (S) {
      const rise = (1 + (o.infl + S.rev) / 100) / (1 + o.infl / 100);
      let acc = 0;
      for (let k = 1; k <= o.ret - o.age; k++) acc = acc * rise + o.pay * S.rate;
      schYr = o.built + acc;
    } else if (o.sch === 'other') schYr = o.fix;
    const start = o.sch === 'other' ? o.oage || o.spa : o.start || Math.max(65, o.spa);
    return [-3, 0, 3].map((d) => {
      const r = (1 + (o.grow + d - o.chg) / 100) / (1 + o.infl / 100) - 1;
      let need = 0;
      for (let t = 0; t < o.end - o.ret; t++) {
        const a = o.ret + t;
        need +=
          Math.max(0, o.want - (a >= o.spa ? o.sp * 52 : 0) - (o.sch && a >= start ? schYr : 0)) /
          Math.pow(1 + r, t);
      }
      const n = (o.ret - o.age) * 12;
      const m = Math.pow(1 + r, 1 / 12) - 1;
      let fv = o.pot;
      let unit = 0;
      for (let i = 0; i < n; i++) {
        fv *= 1 + m;
        unit = unit * (1 + m) + 1;
      }
      return { schYr, start, need, total: Math.max(0, (need - fv) / unit) };
    });
  };

  const open = async (w, font) => {
    const ctx = await b.newContext(
      w && w.ua
        ? { serviceWorkers: 'block', ...w.ua }
        : { serviceWorkers: 'block', viewport: { width: (w && w.w) || 1300, height: 1000 } }
    );
    const p = await ctx.newPage();
    await ctx.clock.setFixedTime(new Date('2027-01-15T12:00:00'));
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    if (font)
      await p.addInitScript((f) => {
        document.addEventListener('DOMContentLoaded', () => {
          const s = document.createElement('style');
          s.textContent =
            'html,body,input,select,button,textarea{font-family:' + f + ',sans-serif!important}';
          document.head.appendChild(s);
        });
      }, font);
    await p.goto(BASE + PAGE);
    await p.waitForTimeout(500);
    return { ctx, p, errors };
  };
  const set = async (p, o) => {
    for (const [k, v] of Object.entries(o)) {
      if (k === 'sch' || k === 'per') await p.selectOption('#' + k, String(v));
      else await p.fill('#' + k, v === '' || v === null ? '' : String(v));
    }
    await p.waitForTimeout(60);
  };
  const mode = async (p, m) => {
    await p.click(m === 'adv' ? '#modeAdv' : '#modeSimple');
    await p.waitForTimeout(150);
  };
  const read = (p) =>
    p.evaluate(() => {
      const out = document.getElementById('out');
      const row = [...out.querySelectorAll('tr')].find((tr) => /Saving needed a month/.test(tr.innerText));
      const sn = out.querySelector('.schnote');
      return {
        text: out.innerText.replace(/\s+/g, ' '),
        totals: row ? [...row.querySelectorAll('td')].slice(1).map((td) => td.innerText) : [],
        schnote: sn ? sn.innerText.replace(/\s+/g, ' ') : '',
        notes: [...out.querySelectorAll('p.note')].map((x) => x.innerText.replace(/\s+/g, ' ')),
        big: (out.querySelector('.big b') || {}).innerText || ''
      };
    });
  const visible = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('form.fields [id]')]
        .filter((e) => e.offsetParent !== null && /^(INPUT|SELECT)$/.test(e.tagName))
        .map((e) => e.id)
        .join(' ')
    );
  const RP = { sp: 241.3, grow: 5, chg: 0.75, infl: 2.5, end: 95 };

  /* 1. the sums against the model: every scheme, six cases each, in the Simple and the Advanced calculator (with the start age typed in for some) */
  {
    const { ctx, p, errors } = await open();
    const live = await p.evaluate(() => {
      const q = window.SITECALC.RATES.pen;
      return { sp: q.sp, grow: q.grow, chg: q.chg, infl: q.infl, end: q.end };
    });
    ok(
      'the usual figures on the page are the ones this test uses (State Pension, growth, charges, inflation, age 95)',
      JSON.stringify(live) === JSON.stringify(RP),
      JSON.stringify(live)
    );
    let seed = 20270115;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const between = (a, z) => a + Math.floor(rnd() * (z - a + 1));
    let checked = 0;
    const bad = [];
    for (const id of Object.keys(SCH)) {
      for (let i = 0; i < 6; i++) {
        const age = between(24, 62);
        const ret = Math.min(75, age + between(3, 40));
        const adv = i % 3 === 2;
        const o = {
          sch: id,
          age,
          ret,
          want: between(12, 50) * 1000,
          pot: i % 2 ? between(0, 150) * 1000 : 0,
          pay: between(20, 80) * 1000,
          built: i % 3 === 1 ? 0 : between(1, 25) * 1000,
          start: adv && i % 2 ? between(60, 70) : 0,
          ...RP,
          emp: 0,
          rel: 20
        };
        o.spa = spaGuess(age);
        await mode(p, adv ? 'adv' : 'simple');
        await set(p, {
          sch: id,
          age: o.age,
          ret: o.ret,
          want: o.want,
          per: 'y',
          pot: o.pot || '',
          spay: o.pay,
          sbuilt: o.built || ''
        });
        if (adv) await set(p, { sage: o.start || '' });
        const m = model(o);
        const got = await read(p);
        const want = m.map((c) => money(up(c.total)));
        const okTotals = JSON.stringify(got.totals) === JSON.stringify(want);
        const okNote =
          o.ret <= o.age
            ? true
            : m[1].schYr > 0
              ? got.schnote.includes('about ' + money(m[1].schYr) + ' a year from age ' + m[1].start)
              : true;
        checked++;
        if (!okTotals || !okNote)
          bad.push(
            JSON.stringify({
              o,
              got: got.totals,
              want,
              note: got.schnote.slice(0, 120),
              exp: money(m[1].schYr) + ' from ' + m[1].start
            })
          );
      }
    }
    ok(
      '24 cases (all four schemes, Simple and Advanced): the three monthly savings and the pension counted match the year-by-year model',
      checked === 24 && bad.length === 0,
      bad.slice(0, 2).join(' | ')
    );
    ok('no script errors while doing that', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  /* 2. cases worked by hand */
  {
    const { ctx, p } = await open();
    /* Civil Service alpha has no increase on top of inflation, so the pension built is simply pay x 2.32% x the years: 32,000 x 0.0232 x 33 = 24,499.20. Born 1992,
       so State Pension age 68; 12,547.60 of State Pension + 24,499.20 is more than the 20,000 wanted, so nothing more is needed. */
    await set(p, { sch: 'csps', age: 35, ret: 68, want: 20000, per: 'y', pot: '', spay: 32000, sbuilt: '' });
    let r = await read(p);
    ok(
      'by hand, Civil Service: 32,000 x 2.32% x 33 years = £24,499 a year from 68, and with the State Pension that is more than £20,000, so "Nothing more" to save',
      r.schnote.includes('about £24,499 a year from age 68') &&
        /Nothing more/i.test(r.big) &&
        /The State Pension and your Civil Service Pension Scheme \(alpha\) pay at least that much/.test(
          r.text
        ) &&
        JSON.stringify(r.totals) === JSON.stringify(['£0', '£0', '£0']),
      JSON.stringify([r.schnote, r.big, r.totals])
    );
    /* one year to go in the NHS scheme: the slice built in the last year has had no increase yet, so the pension is £1,000 built + 54,000 / 54 = £2,000 from 67 (born 1961) */
    await set(p, { sch: 'nhs', age: 66, ret: 67, want: 15000, per: 'y', pot: '', spay: 54000, sbuilt: 1000 });
    r = await read(p);
    ok(
      'by hand, NHS with one year to go: £1,000 built up plus one slice of 54,000 / 54 = £1,000 is £2,000 a year from 67',
      r.schnote.includes('about £2,000 a year from age 67') &&
        r.schnote.includes('£1,000 built up so far and about £1,000 from the years you still work'),
      r.schnote
    );
    /* with nothing built and no pay typed, it asks for them instead of counting nothing */
    await set(p, { sch: 'tps', age: 40, ret: 67, want: 20000, per: 'y', pot: '', spay: '', sbuilt: '' });
    r = await read(p);
    ok(
      'a scheme with no pay and nothing built up asks for them, and the answer is the same as with no scheme',
      /Add your pay, and the pension you have built up so far if you know it, and the calculator will count your Teachers’ Pension Scheme pension/.test(
        r.text
      ) && !/pension is counted/.test(r.text),
      r.text.slice(0, 300)
    );
    await set(p, { sch: '' });
    const none = await read(p);
    ok(
      'choosing "No, or not sure" again gives back the plain answer and no work pension words',
      /TO GET|To get/i.test(none.text) &&
        !/Pension Scheme/.test(none.text) &&
        !/contracted out/.test(none.text),
      none.text.slice(0, 200)
    );
    await ctx.close();
  }

  /* 3. which boxes show */
  {
    const { ctx, p } = await open();
    const base = 'age ret want per pot sch';
    ok(
      'Simple, no scheme: the four usual boxes, how often, and the scheme question',
      (await visible(p)) === base,
      await visible(p)
    );
    const lab = await p.evaluate(() => ({
      label: (document.querySelector('label[for="sch"]').childNodes[0] || {}).textContent,
      options: [...document.querySelectorAll('#sch option')].map((o) => o.value + '=' + o.textContent)
    }));
    ok(
      'the question is labelled, with "No, or not sure", the four schemes and "Another pension"',
      lab.label === 'Are you in one of these pension schemes?' &&
        JSON.stringify(lab.options) ===
          JSON.stringify([
            '=No, or not sure',
            'nhs=NHS Pension Scheme (England and Wales)',
            'tps=Teachers’ Pension Scheme (England and Wales)',
            'csps=Civil Service Pension Scheme (alpha)',
            'lgps=Local Government Pension Scheme (England and Wales)',
            'other=Another pension that pays a set amount for life'
          ]),
      JSON.stringify(lab)
    );
    await set(p, { sch: 'nhs' });
    ok(
      'Simple with a scheme: your pay and what you have built up appear (and not the start age)',
      (await visible(p)) === base + ' spay sbuilt',
      await visible(p)
    );
    await mode(p, 'adv');
    ok(
      'Advanced with a scheme: the start age appears too, beside the usual advanced boxes',
      /\bspay sbuilt sage\b/.test(await visible(p)) &&
        /\bpay emp rel sp spa grow chg infl end\b/.test(await visible(p)),
      await visible(p)
    );
    await set(p, { sch: 'other' });
    ok(
      'Another pension: the yearly amount and the age it starts (and not the scheme boxes)',
      /\bofix oage\b/.test(await visible(p)) && !/spay|sbuilt|sage/.test(await visible(p)),
      await visible(p)
    );
    await mode(p, 'simple');
    ok(
      'Another pension in Simple: still both boxes',
      (await visible(p)) === base + ' ofix oage',
      await visible(p)
    );
    const infos = [];
    for (const [id, S] of Object.entries(SCH)) {
      await set(p, { sch: id });
      const t = await p.evaluate(() => document.getElementById('schinfo').textContent);
      infos.push(
        t.startsWith('You build up ' + S.txt + ' of your pay') &&
          (S.rev > 0 ? t.includes('inflation plus ' + S.rev + '% while') : /inflation while/.test(t)) &&
          /never under 65/.test(t)
      );
    }
    ok(
      'each scheme says its own rate and yearly increase in one line (1/54th + 1.5%, 1/57th + 1.6%, 2.32%, 1/49th)',
      infos.every(Boolean),
      JSON.stringify(infos)
    );
    await set(p, { sch: '' });
    ok(
      'no scheme: the line is empty and every scheme box is hidden again',
      (await visible(p)) === base &&
        (await p.evaluate(() => document.getElementById('schinfo').offsetParent === null)),
      await visible(p)
    );
    await ctx.close();
  }

  /* 4. the words */
  {
    const { ctx, p } = await open();
    await set(p, {
      sch: 'nhs',
      age: 40,
      ret: 64,
      want: 25000,
      per: 'y',
      pot: 5000,
      spay: 40000,
      sbuilt: 4000
    });
    let r = await read(p);
    const note = r.notes.join(' | ');
    ok(
      'retiring before the pension age: it says the pot pays the whole income until then, and points to "Another pension" for an early figure',
      /You plan to stop work before age 68, so your pot pays the whole income until the pension starts/.test(
        note
      ) && /Another pension/.test(note),
      note.slice(0, 400)
    );
    ok(
      'it explains the rate and the yearly increase, that pay stays the same, and what it leaves out',
      /Each year 1\/54th of your pay is built up as yearly pension/.test(note) &&
        /increased each year by inflation plus 1\.5% while you are still working/.test(note) &&
        /Your pay is taken as staying the same in today’s money/.test(note) &&
        /Lump sums from older parts of the scheme, pension you have bought and early-retirement reductions are not worked out/.test(
          note
        ),
      note.slice(0, 500)
    );
    ok(
      'it says most public service pensions were contracted out, so the State Pension may be lower, with a GOV.UK link',
      /contracted out/.test(note) &&
        /State Pension may be less than the full amount/.test(note) &&
        (await p.evaluate(
          () =>
            !!document.querySelector('#out a[href="https://www.gov.uk/check-state-pension"][rel="noopener"]')
        )),
      note
    );
    await set(p, { ret: 68 });
    r = await read(p);
    ok(
      'retiring at the pension age: no "stop work before" note',
      !/stop work before/.test(r.notes.join(' ')),
      r.notes.join(' | ').slice(0, 300)
    );
    const w = await read(p);
    ok(
      'the answer says what the pension is worth: "Without it the middle case would need about" and a figure',
      /Without it the middle case would need about £[\d,]+ a month/.test(w.schnote) ||
        w.big === 'Nothing more',
      w.schnote
    );
    await mode(p, 'adv');
    await set(p, { sp: 150 });
    r = await read(p);
    ok(
      'in Advanced, a State Pension typed below the full amount removes the "contracted out" reminder (you have already allowed for it)',
      !/contracted out/.test(r.notes.join(' ')),
      r.notes.join(' | ').slice(0, 300)
    );
    await set(p, { sp: 241.3, sage: 60 });
    r = await read(p);
    ok(
      'a start age typed in Advanced is used and said ("from age 60")',
      /pension is counted: about £[\d,]+ a year from age 60/.test(r.schnote) &&
        !/your normal pension age/.test(r.notes.join(' ')),
      r.schnote + ' | ' + r.notes.join(' | ').slice(0, 200)
    );
    await set(p, { sch: 'other', ofix: 8000, oage: '' });
    r = await read(p);
    ok(
      'Another pension with no age: £8,000 a year from the State Pension age (68 at 40), and the note says so',
      /The pension you typed is counted: £8,000 a year from age 68/.test(r.schnote) &&
        /counted from age 68, your State Pension age/.test(r.notes.join(' ')) &&
        !/contracted out/.test(r.notes.join(' ')),
      r.schnote + ' | ' + r.notes.join(' | ').slice(0, 300)
    );
    await set(p, { oage: 60 });
    r = await read(p);
    ok(
      'Another pension with an age: "from age 60"',
      /£8,000 a year from age 60/.test(r.schnote) && /counted from age 60, and/.test(r.notes.join(' ')),
      r.schnote
    );
    await ctx.close();
  }

  /* 5. odd figures: a plain message, never NaN, Infinity or undefined; and the answer does not change for someone with no scheme */
  {
    const { ctx, p, errors } = await open();
    /* (a box can only be typed in while it shows, so pick the scheme first) */
    const reset = async () => {
      await set(p, { sch: 'nhs', spay: '', sbuilt: '' });
      await set(p, { sch: 'other', ofix: '', oage: '' });
      await set(p, { sch: '', age: 40, ret: 67, want: 20000, per: 'y', pot: '' });
    };
    const odd = [
      { sch: 'nhs', spay: -5 },
      { sch: 'nhs', spay: 20000000 },
      { sch: 'tps', spay: 40000, sbuilt: -1 },
      { sch: 'tps', spay: 40000, sbuilt: 2000000 },
      { sch: 'other', ofix: -1 },
      { sch: 'other', ofix: 20000000 },
      { sch: 'other', ofix: 5000, oage: 150 }
    ];
    const bad = [];
    for (const o of odd) {
      await reset();
      await set(p, o);
      const r = await read(p);
      if (!/outside what this calculator can work out/.test(r.text) || /NaN|Infinity|undefined/.test(r.text))
        bad.push(JSON.stringify(o) + ' -> ' + r.text.slice(0, 100));
    }
    ok(
      'figures outside what it can work out (negative or enormous pay, built-up pension, yearly amount or age) give the plain message',
      bad.length === 0,
      bad.join(' | ')
    );
    const wide = [
      { sch: 'lgps', age: 20, ret: 75, spay: 90000, sbuilt: 0, want: 90000 },
      { sch: 'csps', age: 70, ret: 71, spay: 50000, sbuilt: 20000, want: 5000 },
      { sch: 'nhs', age: 40, ret: 41, spay: 1, sbuilt: '', want: 1000 },
      { sch: 'tps', age: 55, ret: 60, spay: 40000, sbuilt: 30000, want: 60000 }
    ];
    const bad2 = [];
    for (const o of wide) {
      await reset();
      await set(p, o);
      const r = await read(p);
      if (/NaN|Infinity|undefined|null/.test(r.text) || r.text.length < 50)
        bad2.push(JSON.stringify(o) + ' -> ' + r.text.slice(0, 120));
    }
    ok(
      'extreme but allowed figures (age 20 to 75, pay £1, £90,000) never show NaN, Infinity or undefined',
      bad2.length === 0,
      bad2.join(' | ')
    );
    ok('no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  /* 6. Save as PDF: the printed summary lists the scheme, the pay and what has been built up, and carries the not-advice words */
  {
    const { ctx, p } = await open();
    await p.evaluate(() => {
      window.print = () => {};
    });
    await set(p, {
      sch: 'tps',
      age: 45,
      ret: 65,
      want: 30000,
      per: 'y',
      pot: 20000,
      spay: 42000,
      sbuilt: 9000
    });
    await p.click('#savepdf');
    await p.waitForTimeout(200);
    const t = await p.evaluate(() => document.getElementById('printsum').innerText.replace(/\s+/g, ' '));
    ok(
      'the printed summary has the scheme, the pay and the pension built up so far',
      /Are you in one of these pension schemes\?\s*Teachers’ Pension Scheme \(England and Wales\)/.test(t) &&
        /Your pay before tax \(a year\)\s*42000/.test(t) &&
        /Pension you have built up so far \(a year, optional\)\s*9000/.test(t),
      t.slice(0, 500)
    );
    ok(
      'and it says it is not financial, mortgage, tax, legal or investment advice and to speak to a regulated financial adviser',
      /not financial, mortgage, tax, legal or investment advice/.test(t) &&
        /regulated financial adviser/.test(t),
      t.slice(0, 400)
    );
    await ctx.close();
  }

  /* 7. the page's worked example, typed into the calculator, gives the page's own answers */
  {
    const { ctx, p } = await open();
    const ex = await p.evaluate(() =>
      JSON.parse(document.querySelector('[data-ex-sch]').getAttribute('data-ex-sch'))
    );
    const words = await p.evaluate(() =>
      document.querySelector('[data-ex-sch]').innerText.replace(/\s+/g, ' ')
    );
    await set(p, {
      sch: ex.id,
      age: ex.age,
      ret: ex.ret,
      want: ex.want,
      per: 'y',
      pot: ex.pot,
      spay: ex.pay,
      sbuilt: ex.built
    });
    const r = await read(p);
    ok(
      'the worked example (a teacher aged 45): the three savings, the pension counted and the figure without the scheme are the same in the calculator as on the page',
      JSON.stringify(r.totals) === JSON.stringify(ex.totals.map((x) => money(x))) &&
        r.schnote.includes('about ' + money(ex.scheme) + ' a year from age ' + ex.spa) &&
        r.schnote.includes('about ' + money(ex.future) + ' from the years you still work') &&
        r.schnote.includes('about ' + money(ex.without) + ' a month'),
      JSON.stringify([r.totals, ex.totals, r.schnote])
    );
    ok(
      'and the words of the example use those same figures',
      words.includes(money(ex.scheme) + ' a year') &&
        words.includes('about ' + money(ex.totals[1]) + ' a month') &&
        words.includes(money(ex.without)) &&
        words.includes('already covered'),
      words.slice(0, 400)
    );
    await set(p, { ret: ex.spa });
    const late = await read(p);
    ok(
      'working on to the pension age, the same teacher needs to save nothing more',
      /Nothing more/i.test(late.big) && JSON.stringify(late.totals) === JSON.stringify(['£0', '£0', '£0']),
      JSON.stringify([late.big, late.totals])
    );
    ok(
      'that later case: the page says her scheme pension would then be ' + money(ex.late) + ' a year',
      words.includes(money(ex.late) + ' a year'),
      words.slice(-300)
    );
    await ctx.close();
  }

  /* 8. the page's words and table about the four schemes */
  {
    const { ctx, p } = await open();
    const m = await p.evaluate(() => {
      const h = document.getElementById('work-pensions');
      const table = h ? h.parentElement.querySelector('table') : null;
      return {
        h2: h ? h.textContent : '',
        rows: table
          ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent))
          : [],
        heads: table ? [...table.querySelectorAll('thead th')].map((c) => c.textContent) : [],
        region: table
          ? table.parentElement.getAttribute('role') + '|' + table.parentElement.getAttribute('tabindex')
          : '',
        info: document.querySelector('.cinfo').innerText.replace(/\s+/g, ' ')
      };
    });
    ok(
      'the table: one row for each scheme with its rate and yearly increase, in a keyboard-reachable region',
      m.h2.startsWith('Work pensions: NHS, teachers’, civil service and local government') &&
        JSON.stringify(m.heads) ===
          JSON.stringify(['Scheme', 'Built up each year', 'Increased each year while you work']) &&
        JSON.stringify(m.rows) ===
          JSON.stringify([
            ['NHS Pension Scheme (England and Wales)', '1/54th of your pay', 'Inflation plus 1.5%'],
            ['Teachers’ Pension Scheme (England and Wales)', '1/57th of your pay', 'Inflation plus 1.6%'],
            ['Civil Service Pension Scheme (alpha)', '2.32% of your pay', 'Inflation'],
            ['Local Government Pension Scheme (England and Wales)', '1/49th of your pay', 'Inflation']
          ]) &&
        m.region === 'region|0',
      JSON.stringify([m.heads, m.rows, m.region])
    );
    ok(
      'the words: career average, the pension age (never under 65), Scotland and Northern Ireland, the schemes’ own sources and the date they were checked',
      /career average/.test(m.info) &&
        /paid from your State Pension age, and never before age 65/.test(m.info) &&
        /run separately in Scotland and Northern Ireland/.test(m.info) &&
        /last checked on 2 January 2027/.test(m.info) &&
        /State Pension may be lower/i.test(m.info),
      m.info.slice(0, 200)
    );
    await ctx.close();
  }

  /* 9. the phone: with a scheme chosen, nothing scrolls sideways at 320, 360 and 390 pixels, in the usual font and in a wide one, and the boxes are wide enough to type in */
  for (const [fname, font] of [
    ['', null],
    [' in DejaVu Sans (wide)', '"DejaVu Sans"']
  ]) {
    const bad = [];
    for (const w of [320, 360, 390]) {
      const { ctx, p } = await open({ w }, font);
      await set(p, {
        sch: 'lgps',
        age: 42,
        ret: 66,
        want: 2000,
        per: 'm',
        pot: 15000,
        spay: 28000,
        sbuilt: 5000
      });
      const m = await p.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const box = (id) => Math.round(document.getElementById(id).getBoundingClientRect().width);
        return {
          over: document.documentElement.scrollWidth - W,
          spay: box('spay'),
          sbuilt: box('sbuilt'),
          sch: box('sch'),
          info: document.getElementById('schinfo').getBoundingClientRect().right <= W
        };
      });
      if (m.over > 0 || m.spay < 120 || m.sbuilt < 120 || m.sch < 200 || !m.info)
        bad.push(w + ': ' + JSON.stringify(m));
      await ctx.close();
    }
    ok(
      'phone widths 320, 360 and 390' +
        fname +
        ': no sideways scroll with a scheme chosen, the boxes are wide enough, the one-line rules fit',
      bad.length === 0,
      bad.join(' | ')
    );
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
