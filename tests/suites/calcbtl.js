/* The free buy to let calculator: the sums (against figures worked out by hand), the page on a computer and a phone, odd figures, and its place in the menus and the sitemap. */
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
  const near = (a, x, e) => Math.abs(a - x) <= (e || 0.005);
  const BASE = 'http://localhost:8766';
  const ROOT = path.resolve(__dirname, '..', '..');

  /* 1. the sums */
  {
    const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(500);
    const calc = (o) =>
      p.evaluate(
        (x) =>
          SITECALC.btlCalc(
            Object.assign({ years: 25, kind: 'io', cover: 125, test: NaN, agent: 0, costs: 0, voids: 0 }, x)
          ),
        o
      );
    const A = await calc({ price: 200000, dep: 50000, rent: 1000, rate: 5 });
    ok(
      'buy to let sums: the worked example (200,000, 50,000 deposit, 1,000 rent, 5%) comes to loan 150,000, test 7%, cover 114.29%, fails, most 137,142.86, rent needed 1,093.75, 12,857.14 more deposit, yield 6%, payment 625, 375 a month left',
      A.loan === 150000 &&
        A.test === 7 &&
        near(A.cover, 114.2857, 0.001) &&
        !A.pass &&
        near(A.maxLoan, 137142.857) &&
        near(A.rentNeeded, 1093.75) &&
        near(A.extraDep, 12857.143) &&
        near(A.gross, 6, 1e-9) &&
        near(A.pay, 625) &&
        near(A.month, 375),
      JSON.stringify(A)
    );
    const B = await calc({ price: 200000, dep: 100000, rent: 1000, rate: 4 });
    ok(
      'buy to let sums: a loan the rent covers passes (cover 200%, most 160,000, no extra deposit)',
      B.pass &&
        near(B.cover, 200, 0.001) &&
        near(B.maxLoan, 160000) &&
        B.extraDep === 0 &&
        near(B.pay, 333.3333),
      JSON.stringify(B)
    );
    const T = await p.evaluate(() =>
      [3, 3.5, 3.6, 4]
        .map((r) => SITECALC.btlTestRate(r, NaN))
        .concat([SITECALC.btlTestRate(5, 4.99), SITECALC.btlTestRate(5, 0)])
    );
    ok(
      'buy to let sums: the usual test rate is the higher of 5.5% and the rate plus 2 (3% and 3.5% give 5.5, 3.6% gives 5.6, 4% gives 6), your own test rate wins, and 0 means the usual rule',
      near(T[0], 5.5, 1e-9) &&
        near(T[1], 5.5, 1e-9) &&
        near(T[2], 5.6, 1e-9) &&
        near(T[3], 6, 1e-9) &&
        T[4] === 4.99 &&
        T[5] === 7,
      JSON.stringify(T)
    );
    const D = await calc({ price: 150000, dep: 0, rent: 900, rate: 5, kind: 'rep', years: 25 });
    const r = 0.05 / 12,
      refPay = (150000 * r) / (1 - Math.pow(1 + r, -300));
    ok(
      'buy to let sums: a repayment mortgage uses the standard repayment formula',
      near(D.pay, refPay, 1e-6) && near(D.pay, 876.89, 0.01),
      D.pay + ' vs ' + refPay
    );
    const E = await calc({ price: 200000, dep: 50000, rent: 1000, rate: 5, voids: 4, agent: 10, costs: 600 });
    const lost = (12000 * 4) / 52,
      fee = (12000 - lost) * 0.1,
      net = 12000 - lost - fee - 600;
    ok(
      'buy to let sums: empty weeks, the agent fee and other costs come off before the net yield and cash flow',
      near(E.lost, lost, 1e-6) &&
        near(E.fee, fee, 1e-6) &&
        near(E.net, net, 1e-6) &&
        near(E.netYield, (net / 200000) * 100, 1e-6) &&
        near(E.flow, net - 7500, 1e-6) &&
        near(E.month, (net - 7500) / 12, 1e-6),
      JSON.stringify(E)
    );
    const F = await calc({ price: 200000, dep: 200000, rent: 1000, rate: 5 });
    ok(
      'buy to let sums: with no mortgage there is no test, no payment and no NaN',
      F.loan === 0 && F.pass && F.pay === 0 && !isNaN(F.net) && !isNaN(F.maxLoan) && F.extraDep === 0,
      JSON.stringify(F)
    );
    const buy = { legal: 2000, adviser: 700, valuation: 300 };
    const G = {};
    for (const [k, o] of Object.entries({
      eng: {},
      comp: { buyer: 'company' },
      std: { buyer: 'std' },
      nonres: { nonRes: true },
      sco: { country: 'sco' },
      wal: { country: 'wal' },
      scoNR: { country: 'sco', nonRes: true }
    }))
      G[k] = await calc(Object.assign({ price: 200000, dep: 50000, rent: 1000, rate: 5 }, buy, o));
    ok(
      'buy to let sums: the stamp duty and total funds on a 200,000 flat are worked out by hand: England additional home 11,500 (total 64,500), company 11,500, only property 1,500 (54,500), non-UK resident 15,500 (68,500), Scotland 17,100 (70,100), Wales 10,700 (63,700)',
      G.eng.stamp === 11500 &&
        G.eng.funds === 64500 &&
        G.comp.stamp === 11500 &&
        G.std.stamp === 1500 &&
        G.std.funds === 54500 &&
        G.nonres.stamp === 15500 &&
        G.nonres.funds === 68500 &&
        G.sco.stamp === 17100 &&
        G.sco.funds === 70100 &&
        G.wal.stamp === 10700 &&
        G.wal.funds === 63700,
      JSON.stringify(Object.keys(G).map((k) => [k, G[k].stamp, G[k].funds]))
    );
    ok(
      'buy to let sums: the 2% for a non-UK resident only applies in England',
      G.scoNR.stamp === G.sco.stamp
    );
    const H = await calc({
      price: 200000,
      dep: 50000,
      rent: 1000,
      rate: 5,
      legal: 1500,
      adviser: 800,
      valuation: 400,
      buyOther: 999
    });
    ok(
      'buy to let sums: the fees and other costs of buying are added to the deposit and the stamp duty (50,000 + 11,500 + 1,500 + 800 + 400 + 999 = 65,199)',
      H.buy === 3699 && H.funds === 65199,
      JSON.stringify([H.buy, H.funds])
    );
    const H0 = await calc({ price: 200000, dep: 50000, rent: 1000, rate: 5 });
    ok(
      'buy to let sums: with no fees given, the total funds are the deposit plus the stamp duty only',
      H0.buy === 0 && H0.funds === 61500,
      JSON.stringify([H0.buy, H0.funds])
    );
    const props = await p.evaluate(() => {
      let bad = 0,
        n = 0;
      for (let k = 0; k < 300; k++) {
        const price = 50000 + Math.round(Math.random() * 950000),
          rent = 300 + Math.round(Math.random() * 3000),
          rate = Math.round(Math.random() * 100) / 10,
          cover = [125, 140, 145][k % 3],
          test = k % 4 === 0 ? 4 + Math.random() * 4 : NaN;
        const first = SITECALC.btlCalc({
          price: price,
          dep: 0,
          rent: rent,
          rate: rate,
          kind: 'io',
          years: 25,
          cover: cover,
          test: test,
          agent: 0,
          costs: 0,
          voids: 0
        });
        const max = Math.min(first.maxLoan, price);
        /* borrowing exactly the most the rent supports just passes; borrowing 1,000 more fails (when there is room under the price) */
        const at = SITECALC.btlCalc({
          price: price,
          dep: price - max,
          rent: rent,
          rate: rate,
          kind: 'io',
          years: 25,
          cover: cover,
          test: test,
          agent: 0,
          costs: 0,
          voids: 0
        });
        n++;
        if (!at.pass) bad++;
        if (first.maxLoan + 1000 <= price) {
          const over = SITECALC.btlCalc({
            price: price,
            dep: price - first.maxLoan - 1000,
            rent: rent,
            rate: rate,
            kind: 'io',
            years: 25,
            cover: cover,
            test: test,
            agent: 0,
            costs: 0,
            voids: 0
          });
          if (over.pass) bad++;
          /* and the rent that loan needs really is enough */
          const need = SITECALC.btlCalc({
            price: price,
            dep: price - first.maxLoan - 1000,
            rent: over.rentNeeded,
            rate: rate,
            kind: 'io',
            years: 25,
            cover: cover,
            test: test,
            agent: 0,
            costs: 0,
            voids: 0
          });
          if (!need.pass) bad++;
        }
      }
      return { bad: bad, n: n };
    });
    ok(
      'buy to let sums: for 300 random cases, the most the rent supports passes, 1,000 more fails, and the rent needed for that loan passes',
      props.bad === 0,
      JSON.stringify(props)
    );
    await p.close();
  }

  /* 2. the page */
  for (const [mode, o] of [
    ['desk', { viewport: { width: 1280, height: 900 } }],
    ['phone', { ...devices['iPhone SE'] }]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/cloudflare|Failed to load resource/.test(m.text())) er.push(m.text());
    });
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(600);
    const out = () => p.evaluate(() => document.querySelector('#out').innerText.replace(/\s+/g, ' '));
    const fill = async (o2) => {
      for (const k of Object.keys(o2)) {
        if (k === 'kind' || k === 'country' || k === 'buyer') await p.selectOption('#' + k, o2[k]);
        else if (k === 'nonres') await p.setChecked('#nonres', !!o2[k]);
        else await p.fill('#' + k, String(o2[k]));
      }
      await p.waitForTimeout(150);
    };
    const empty = await out();
    ok(
      mode + ': starts with a gentle prompt, not an error',
      /^Enter/.test(empty) && !/NaN|undefined/.test(empty),
      empty
    );
    ok(
      mode + ': the hint under the test rate explains the usual rule before anything is typed',
      /5\.5% and your rate plus 2/.test(
        await p.evaluate(() => document.querySelector('#testhint').textContent)
      )
    );
    await fill({ price: 200000, dep: 50000, rent: 1000, rate: 5 });
    let t = await out();
    ok(
      mode + ': the worked example falls short, with the figures',
      /Falls short/.test(t) &&
        t.includes('114.3%') &&
        t.includes('£137,143') &&
        t.includes('£12,857') &&
        t.includes('£1,093.75') &&
        t.includes('6.0%') &&
        t.includes('£625.00') &&
        t.includes('£375.00'),
      t.slice(0, 300)
    );
    ok(
      mode + ': the hint now says which test rate is used',
      /Using 7%/.test(await p.evaluate(() => document.querySelector('#testhint').textContent))
    );
    await fill({ dep: 100000 });
    t = await out();
    ok(
      mode + ': a bigger deposit meets the test',
      /Meets the test/.test(t) && t.includes('171.4%') && !/Falls short/.test(t),
      t.slice(0, 200)
    );
    /* the two versions: Simple is where it starts */
    const shown = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('form.fields input, form.fields select')]
          .filter((e) => e.offsetParent !== null)
          .map((e) => e.id)
      );
    const pressed = () =>
      p.evaluate(() =>
        [document.getElementById('modeSimple'), document.getElementById('modeAdv')]
          .map((b) => b.getAttribute('aria-pressed'))
          .join()
      );
    ok(
      mode +
        ': it starts as the Simple version, with only the price, deposit, rent and interest rate showing',
      (await p.evaluate(() => document.body.getAttribute('data-mode'))) === 'simple' &&
        (await pressed()) === 'true,false' &&
        (await shown()).join() === 'price,dep,rent,rate',
      (await shown()).join()
    );
    ok(
      mode + ': the Simple and Advanced buttons are real buttons at least 44 pixels tall, and fit the screen',
      await p.evaluate(() => {
        const bs = [...document.querySelectorAll('.modebar button')];
        return (
          bs.length === 2 &&
          bs.every(
            (b) =>
              b.tagName === 'BUTTON' &&
              b.getBoundingClientRect().height >= 44 &&
              b.getBoundingClientRect().right <= innerWidth
          ) &&
          document.documentElement.scrollWidth <= innerWidth + 1
        );
      })
    );
    await fill({ dep: 50000 });
    t = await out();
    ok(
      mode +
        ': Simple gives the full answer on the usual assumptions, including total funds of £64,500, and says what it assumed',
      t.includes('114.3%') &&
        t.includes('Total funds needed £64,500') &&
        /This is the Simple version/.test(t) &&
        /interest-only/.test(t) &&
        /£2,000 for legal costs, £700 for the adviser and £300 for the valuation/.test(t) &&
        !!(await p.$('#out button[data-mode-go="adv"]')),
      t.slice(-500)
    );
    /* the deposit left empty: a straight 25% of the price, then the stamp duty and the other costs are added */
    await fill({ dep: '' });
    t = await out();
    ok(
      mode +
        ': leaving the deposit empty uses 25% of the price (£50,000), adds the stamp duty (£11,500) and the other costs (£3,000), and gives £64,500 in all',
      /Deposit at 25%/i.test(t) &&
        t.includes('£50,000 of the £200,000 price') &&
        t.includes(
          '25% of £200,000 is £50,000. Add £11,500 of stamp duty and £3,000 of other costs and you need £64,500 in all.'
        ) &&
        t.includes('You left the deposit empty, so the answers use a 25% deposit') &&
        t.includes('Total funds needed £64,500'),
      t.slice(0, 500)
    );
    ok(
      mode +
        ': the rent cover and the rest are worked out on that deposit (114.3% cover, borrowing £150,000), and it says how much more deposit the rent needs',
      t.includes('114.3%') &&
        /Falls short/.test(t) &&
        /Borrowing £150,000/.test(t) &&
        t.includes('£12,857 more deposit'),
      t.slice(0, 700)
    );
    ok(
      mode + ': there is no comparison table, no "least you need" and no "Deposit required" any more',
      !/Compare deposits|least you need|Deposit required|Works\?/i.test(t)
    );
    await fill({ dep: 40000 });
    t = await out();
    ok(
      mode +
        ': with a deposit typed in there is no 25% headline, and the answers use it (£40,000, £54,500 in all)',
      !/Deposit at/i.test(t) &&
        !/You left the deposit empty/.test(t) &&
        t.includes('Total funds needed £54,500') &&
        /Borrowing £160,000/.test(t),
      t.slice(0, 300)
    );
    await fill({ dep: 0 });
    t = await out();
    ok(
      mode +
        ': a deposit of 0 typed in is a real 0, not empty: no headline, borrowing £200,000, £14,500 in all',
      !/Deposit at/i.test(t) &&
        /Borrowing £200,000/.test(t) &&
        /Falls short/.test(t) &&
        t.includes('Total funds needed £14,500'),
      t.slice(0, 300)
    );
    /* the price on its own is enough for the cash to buy */
    await fill({ dep: '', rent: '', rate: '' });
    t = await out();
    ok(
      mode +
        ': the price on its own gives the deposit at 25%, the stamp duty and costs, and £64,500 in all, and asks for the rent and the rate for the rest',
      /Deposit at 25%/i.test(t) &&
        t.includes('you need £64,500 in all') &&
        t.includes('Total funds needed £64,500') &&
        /Stamp duty \(SDLT\), additional property £11,500\.00/.test(t) &&
        t.includes(
          'Add the rent and the interest rate to see the rent cover, the yield and the monthly cash flow'
        ) &&
        !/Falls short|Meets the test|No test to pass|Left over, before tax|Gross yield/.test(t) &&
        /This is the Simple version/.test(t),
      t.slice(0, 400)
    );
    await fill({ rent: 1000 });
    t = await out();
    ok(
      mode + ': with the rent but no rate it asks only for the interest rate',
      t.includes('Add the interest rate to see the rent cover') && t.includes('Total funds needed £64,500'),
      t.slice(-400)
    );
    await fill({ rent: '', rate: 5 });
    t = await out();
    ok(
      mode + ': with the rate but no rent it asks only for the rent',
      t.includes('Add the rent to see the rent cover') && t.includes('Total funds needed £64,500'),
      t.slice(-400)
    );
    await fill({ dep: 40000, rate: '' });
    t = await out();
    ok(
      mode + ': a typed deposit with only the price works out the cash too (£40,000, £54,500 in all)',
      !/Deposit at/i.test(t) &&
        t.includes('Total funds needed £54,500') &&
        t.includes('Add the rent and the interest rate to see'),
      t.slice(0, 300)
    );
    await fill({ price: '' });
    t = await out();
    ok(
      mode + ': with no price it asks for the price, and shows nothing else',
      /^Enter the purchase price/.test(t) && !/£|NaN|undefined/.test(t),
      t
    );
    await fill({ price: 200000, dep: 50000, rent: 1000, rate: 5 });
    /* typed-over hidden boxes are ignored by Simple, and kept for Advanced */
    await p.evaluate(() => {
      const set = (id, v) => {
        const e = document.getElementById(id);
        e.value = v;
        e.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set('cover', '200');
      set('agent', '50');
      set('legal', '9999');
      set('costs', '5000');
      set('country', 'sco');
      set('dpct', '50');
    });
    await p.waitForTimeout(150);
    t = await out();
    ok(
      mode + ': Simple ignores anything typed in the hidden Advanced boxes (the answer is unchanged)',
      t.includes('114.3%') &&
        t.includes('Total funds needed £64,500') &&
        !/Letting agent|Running costs/.test(t),
      t.slice(0, 300)
    );
    await fill({ dep: '' });
    t = await out();
    ok(
      mode +
        ': Simple ignores a hidden deposit percentage of 50 too: an empty deposit is still 25% (£50,000)',
      /Deposit at 25%/i.test(t) && t.includes('£50,000 of the £200,000 price'),
      t.slice(0, 200)
    );
    await fill({ dep: 50000 });
    await p.click('#modeAdv');
    await p.waitForTimeout(150);
    t = await out();
    ok(
      mode +
        ': Advanced uses what was typed (200% cover wanted, Scotland, £9,999 legal costs, agent fee and running costs) and keeps it',
      (await pressed()) === 'false,true' &&
        !/This is the Simple version/.test(t) &&
        t.includes('the lender wants 200.0%') &&
        /Falls short/.test(t) &&
        t.includes('Legal costs £9,999.00') &&
        /LBTT/.test(t) &&
        /Letting agent fee \(50%\)/.test(t) &&
        /Running costs/.test(t) &&
        (await shown()).length >= 17,
      t.slice(0, 300)
    );
    await p.click('#modeSimple');
    await p.waitForTimeout(150);
    t = await out();
    ok(
      mode + ': back to Simple the answer is on the usual assumptions again and the boxes are hidden',
      t.includes('114.3%') &&
        t.includes('Total funds needed £64,500') &&
        (await shown()).join() === 'price,dep,rent,rate'
    );
    await p.click('#out button[data-mode-go="adv"]');
    await p.waitForTimeout(150);
    ok(
      mode + ': the "Switch to Advanced" link in the answer opens Advanced and moves to its first box',
      (await pressed()) === 'false,true' && (await p.evaluate(() => document.activeElement.id)) === 'kind'
    );
    await p.evaluate(() => {
      const set = (id, v) => {
        const e = document.getElementById(id);
        e.value = v;
        e.dispatchEvent(new Event('input', { bubbles: true }));
        e.dispatchEvent(new Event('change', { bubbles: true }));
      };
      set('cover', '125');
      set('agent', '');
      set('legal', '2000');
      set('costs', '');
      set('country', 'eng');
    });
    await p.waitForTimeout(150);
    const adv = await out();
    await p.click('#modeSimple');
    await p.click('#modeAdv');
    ok(
      mode + ': switching versions back and forth never changes the figures typed',
      (await out()) === adv && !/NaN|undefined/.test(adv)
    );
    const sum = await p.evaluate(() => {
      printSummary();
      return document.querySelector('#printsum').innerText.replace(/\s+/g, ' ');
    });
    ok(
      mode + ': the Advanced printout lists the advanced boxes too',
      /Mortgage type/.test(sum) &&
        /Rent cover the lender wants/.test(sum) &&
        /Legal costs/.test(sum) &&
        !/This is the Simple version/.test(sum),
      sum.slice(0, 300)
    );
    await p.click('#modeSimple');
    const sum2 = await p.evaluate(() => {
      printSummary();
      return document.querySelector('#printsum').innerText.replace(/\s+/g, ' ');
    });
    ok(
      mode + ': the Simple printout lists only the four figures and says what Simple assumed',
      /Purchase price/.test(sum2) &&
        /Rent each month/.test(sum2) &&
        !/Mortgage type|Legal costs|Rent cover the lender wants/.test(sum2) &&
        /This is the Simple version/.test(sum2),
      sum2.slice(0, 400)
    );
    await p.click('#modeAdv');
    await p.waitForTimeout(150);
    await p.goto(BASE + '/calculators/buy-to-let.html#advanced');
    await p.waitForTimeout(500);
    ok(
      mode + ': the address ending #advanced opens the Advanced version',
      (await p.evaluate(() => document.body.getAttribute('data-mode'))) === 'adv' &&
        (await pressed()) === 'false,true'
    );
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(500);
    await p.click('#modeAdv');
    await fill({ price: 200000, dep: 50000, rent: 1000, rate: 5 });
    await fill({ dep: 50000, test: 4.99 });
    t = await out();
    ok(
      mode + ': typing the lender’s own test rate changes the answer (160.3%) and the hint',
      /Meets the test/.test(t) &&
        t.includes('160.3%') &&
        /Using your test rate/.test(await p.evaluate(() => document.querySelector('#testhint').textContent)),
      t.slice(0, 200)
    );
    await fill({ test: '' });
    await fill({ cover: '' });
    t = await out();
    ok(
      mode + ': emptying the rent cover box falls back to 125%',
      t.includes('the lender wants 125.0%') && /Falls short/.test(t),
      t.slice(0, 200)
    );
    await fill({ cover: 110 });
    t = await out();
    ok(
      mode + ': a lender that wants 110% is met (114.3%)',
      /Meets the test/.test(t) && t.includes('the lender wants 110.0%'),
      t.slice(0, 200)
    );
    await fill({ cover: 125, kind: 'rep', years: '' });
    t = await out();
    ok(mode + ': a repayment mortgage asks for the term', /^Enter the term/.test(t), t);
    await fill({ years: 25 });
    t = await out();
    ok(
      mode + ': a repayment mortgage over 25 years costs £876.89 a month on 150,000 at 5%',
      t.includes('£876.89') && /repayment/.test(t),
      t.slice(0, 300)
    );
    await fill({ kind: 'io', voids: 4, agent: 10, costs: 600 });
    t = await out();
    ok(
      mode + ': empty weeks, the agent fee and running costs get their own lines',
      t.includes('Empty weeks (4)') &&
        t.includes('Letting agent fee (10%)') &&
        t.includes('Running costs') &&
        /Left over, before tax/.test(t),
      t.slice(0, 400)
    );
    await fill({ voids: '', agent: '', costs: '', dep: 250000 });
    t = await out();
    ok(
      mode + ': a deposit bigger than the price is refused',
      /deposit cannot be more than the price/.test(t),
      t
    );
    await fill({ dep: 200000 });
    t = await out();
    ok(
      mode + ': with no mortgage there is no test and no payment',
      /No mortgage/.test(t) && !/NaN|Infinity|undefined/.test(t) && /No mortgage payment/.test(t),
      t.slice(0, 300)
    );
    await fill({ dep: 50000 });
    /* the total funds needed */
    const defaults = await p.evaluate(() =>
      ['legal', 'adv', 'val', 'bother'].map((id) => document.getElementById(id).value)
    );
    ok(
      mode +
        ': the fee boxes start at £2,000 legal, £700 adviser and £300 valuation, with the usual ranges beside them',
      defaults.join() === '2000,700,300,' &&
        /£600 to £800/.test(await p.evaluate(() => document.querySelector('label[for="adv"]').innerText)) &&
        /£200 to £400/.test(await p.evaluate(() => document.querySelector('label[for="val"]').innerText)),
      defaults.join()
    );
    t = await out();
    ok(
      mode +
        ': Total funds needed lists the deposit, stamp duty, legal costs, adviser and valuation fees, and adds them to £64,500',
      t.includes('Total funds needed') &&
        t.includes('Deposit £50,000.00') &&
        /Stamp duty \(SDLT\), additional property £11,500\.00/.test(t) &&
        t.includes('Legal costs £2,000.00') &&
        t.includes('Adviser fee £700.00') &&
        t.includes('Valuation fee £300.00') &&
        t.includes('£64,500') &&
        t.includes('£14,500 on top of the deposit'),
      t.slice(0, 700)
    );
    await fill({ adv: 800, val: 400 });
    t = await out();
    ok(
      mode + ': the top ends of the adviser (£800) and valuation (£400) ranges give £64,700',
      t.includes('Total funds needed £64,700'),
      t.slice(0, 500)
    );
    await fill({ adv: 600, val: 200 });
    t = await out();
    ok(
      mode + ': the low ends (£600 and £200) give £64,300',
      t.includes('Total funds needed £64,300'),
      t.slice(0, 500)
    );
    await fill({ adv: 700, val: 300, bother: 999 });
    t = await out();
    ok(
      mode + ': other costs of buying get their own line and are added (£65,499)',
      t.includes('Other costs of buying £999.00') && t.includes('Total funds needed £65,499'),
      t.slice(0, 500)
    );
    await fill({ bother: '', buyer: 'std' });
    t = await out();
    ok(
      mode + ': a buyer with no other property pays the standard stamp duty (£1,500, total £54,500)',
      /standard rates £1,500\.00/.test(t) && t.includes('Total funds needed £54,500'),
      t.slice(0, 500)
    );
    await fill({ buyer: 'company' });
    t = await out();
    ok(
      mode + ': a limited company pays the higher rate (£11,500, total £64,500)',
      /bought by a company £11,500\.00/.test(t) && t.includes('Total funds needed £64,500'),
      t.slice(0, 500)
    );
    await fill({ buyer: 'extra', country: 'sco' });
    t = await out();
    ok(
      mode +
        ': in Scotland it is LBTT with the extra 8% (£17,100, total £70,100) and the non-resident box is hidden',
      /Land and Buildings Transaction Tax \(LBTT\), additional property £17,100\.00/.test(t) &&
        t.includes('Total funds needed £70,100') &&
        (await p.evaluate(() => getComputedStyle(document.getElementById('nonresrow')).display)) === 'none',
      t.slice(0, 500)
    );
    await fill({ country: 'wal' });
    t = await out();
    ok(
      mode + ': in Wales it is LTT at the higher rates (£10,700, total £63,700)',
      /Land Transaction Tax \(LTT\), additional property £10,700\.00/.test(t) &&
        t.includes('Total funds needed £63,700'),
      t.slice(0, 500)
    );
    await fill({ country: 'eng', nonres: true });
    t = await out();
    ok(
      mode + ': a non-UK resident buying in England pays 2% more (£15,500, total £68,500)',
      /non-UK resident £15,500\.00/.test(t) && t.includes('Total funds needed £68,500'),
      t.slice(0, 500)
    );
    await fill({ nonres: false, legal: '', adv: '', val: '' });
    t = await out();
    ok(
      mode + ': emptied fee boxes drop off the list and the total is the deposit plus stamp duty (£61,500)',
      !/Legal costs|Adviser fee|Valuation fee/.test(t) && t.includes('Total funds needed £61,500'),
      t.slice(0, 500)
    );
    await fill({ legal: 2000, adv: 700, val: 300 });
    /* the deposit percentage used when the deposit is left empty (Advanced) */
    await fill({ dep: '', dpct: 20 });
    t = await out();
    ok(
      mode + ': Advanced: a 20% deposit is £40,000, and £54,500 in all',
      /Deposit at 20%/i.test(t) &&
        t.includes('£40,000 of the £200,000 price') &&
        t.includes('Total funds needed £54,500') &&
        /Borrowing £160,000/.test(t),
      t.slice(0, 300)
    );
    await fill({ dpct: 15 });
    t = await out();
    ok(
      mode + ': Advanced: 15% is £30,000 and £44,500 in all',
      /Deposit at 15%/i.test(t) && t.includes('Total funds needed £44,500'),
      t.slice(0, 200)
    );
    await fill({ dpct: 17.5 });
    t = await out();
    ok(
      mode + ': Advanced: 17.5% is £35,000 and £49,500 in all, and the headline keeps the half',
      /Deposit at 17\.5%/i.test(t) &&
        t.includes('£35,000 of the £200,000 price') &&
        t.includes('Total funds needed £49,500'),
      t.slice(0, 200)
    );
    await fill({ dpct: '' });
    t = await out();
    ok(
      mode + ': Advanced: emptying the percentage box falls back to 25% (£50,000)',
      /Deposit at 25%/i.test(t) && t.includes('Total funds needed £64,500'),
      t.slice(0, 200)
    );
    await fill({ dpct: 100 });
    t = await out();
    ok(
      mode + ': Advanced: 100% is the whole price, so no mortgage (£214,500 in all)',
      /Deposit at 100%/i.test(t) && /No mortgage/i.test(t) && t.includes('Total funds needed £214,500'),
      t.slice(0, 300)
    );
    await fill({ dpct: 101 });
    t = await out();
    ok(
      mode + ': Advanced: more than 100% is turned away politely',
      /outside what this calculator can work out/.test(t) && !/NaN|undefined|Infinity/.test(t),
      t
    );
    await fill({ dpct: 25, country: 'sco' });
    t = await out();
    ok(
      mode + ': in Scotland the deposit is still 25% and the tax is called LBTT',
      /Deposit at 25%/i.test(t) &&
        t.includes('£50,000 of the £200,000 price') &&
        /of LBTT/.test(t) &&
        /LBTT/.test(t),
      t.slice(0, 300)
    );
    await fill({ country: 'eng', dep: 50000, dpct: 25 });
    /* round figures, worked out by hand with an England stamp duty of its own (bands, then 5% more on the whole price) */
    const byHand = (price, pct) => {
      const bands = [
        [125000, 0],
        [250000, 2],
        [925000, 5],
        [1500000, 10],
        [Infinity, 12]
      ];
      let tax = 0,
        from = 0;
      for (const [to, r] of bands) {
        if (price > from) tax += ((Math.min(price, to) - from) * r) / 100;
        from = to;
      }
      tax += (price * 5) / 100;
      return { dep: (price * pct) / 100, stamp: tax, total: (price * pct) / 100 + tax + 3000 };
    };
    const money0 = (x) => '£' + x.toLocaleString('en-GB', { maximumFractionDigits: 0 });
    let badSum = '';
    for (const [price, pct] of [
      [60000, 25],
      [95000, 10],
      [125000, 25],
      [180000, 20],
      [250000, 25],
      [310000, 30],
      [450000, 15],
      [600000, 25],
      [925000, 25],
      [1000000, 35],
      [1500000, 25],
      [2000000, 40]
    ]) {
      await fill({ price: price, dep: '', dpct: pct });
      const x = await out();
      const e = byHand(price, pct);
      const want = [
        'Deposit at ' + pct + '%',
        money0(e.dep) + ' of the ' + money0(price) + ' price',
        'Add ' +
          money0(e.stamp) +
          ' of stamp duty and £3,000 of other costs and you need ' +
          money0(e.total) +
          ' in all',
        'Total funds needed ' + money0(e.total) + '.00'
      ];
      for (const w of want)
        if (!x.toLowerCase().includes(w.toLowerCase()))
          badSum += price + '/' + pct + ' missing "' + w + '" ;; ';
    }
    ok(
      mode + ': twelve prices and percentages, worked out by hand, agree to the pound with the page',
      badSum === '',
      badSum
    );
    await fill({ price: 200000, dep: 50000, dpct: 25, rent: 1000, rate: 5 });
    /* odd figures never show NaN, Infinity or undefined */
    const odd = [
      { price: 0 },
      { price: -5 },
      { price: '1e12' },
      { price: 200000, rent: 0 },
      { rent: '1e10' },
      { rent: 1000, rate: -1 },
      { rate: 1000 },
      { rate: 0 },
      { rate: 5, agent: 150 },
      { agent: 10, voids: 60 },
      { voids: 2, costs: -5 },
      { costs: '1e12' },
      { costs: 100, cover: 0 },
      { cover: 5000 },
      { cover: 125, test: 500 },
      { test: 0.0001 },
      { test: '', years: 1000 },
      { years: 0 },
      { years: 25, dep: 0 },
      { dep: 199999.99 },
      { dep: 50000, legal: -1 },
      { legal: '1e12' },
      { legal: 2000, adv: -5 },
      { adv: '1e10' },
      { adv: 700, val: -5 },
      { val: '1e10' },
      { val: 300, bother: -1 },
      { bother: '1e12' },
      { bother: '' },
      { dep: '', dpct: 0 },
      { dpct: 101 },
      { dpct: -5 },
      { dpct: '1e9' },
      { dpct: 25, dep: '', rent: '1e8' },
      { rent: 1, dep: '' },
      { rent: '', dep: '' },
      { rent: 1000, rate: '', dep: '' },
      { price: '1e12', rent: '', dep: '' },
      { price: 200000, rent: 1000, rate: 5, dep: 50000 }
    ];
    let badTxt = '';
    for (const o3 of odd) {
      await fill(o3);
      const x = await out();
      if (/NaN|Infinity|undefined|\[object/.test(x))
        badTxt +=
          JSON.stringify(o3) +
          ' => ' +
          (x.match(/.{20}(NaN|Infinity|undefined).{10}/) || [x.slice(0, 60)])[0] +
          ' ;; ';
    }
    ok(mode + ': odd figures never show NaN, Infinity or undefined', badTxt === '', badTxt);
    await fill({
      price: 200000,
      dep: 50000,
      rent: 1000,
      rate: 5,
      kind: 'io',
      years: '',
      agent: '',
      costs: '',
      voids: '',
      test: '',
      cover: 125
    });
    await p.press('#rate', 'Enter').catch(() => {});
    await p.waitForTimeout(200);
    ok(
      mode + ': pressing Enter does not reload or clear the page',
      await p.evaluate(() => document.querySelector('#out').innerText.length > 80 && !location.search)
    );
    const m = await p.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      h1: document.querySelectorAll('h1').length,
      canon: (document.querySelector('link[rel=canonical]') || {}).href,
      ld: (() => {
        try {
          return JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)[
            '@graph'
          ].length;
        } catch (e) {
          return 0;
        }
      })(),
      labels: [...document.querySelectorAll('.cbox input,.cbox select')].filter(
        (i) => !i.id || !document.querySelector('label[for="' + i.id + '"]')
      ).length,
      nav: [...document.querySelectorAll('header nav a')].map((a) => a.textContent),
      note: document.querySelector('#ratesnote').hidden,
      checked: document.querySelector('#checked').textContent,
      more: [...document.querySelectorAll('.more a')].map((a) => a.getAttribute('href'))
    }));
    ok(mode + ': no sideways scrolling', m.over <= 0, m.over);
    ok(
      mode + ': one heading, valid page data, every box has a label',
      m.h1 === 1 && m.ld === 3 && /\/calculators\/buy-to-let$/.test(m.canon) && m.labels === 0,
      JSON.stringify(m)
    );
    ok(
      mode +
        ': the menu has Buy to let, the date the lender tests were checked is shown, and there is no out-of-date warning',
      m.nav.includes('Buy to let') && m.checked === '31 December 2026' && m.note,
      JSON.stringify([m.nav, m.checked, m.note])
    );
    ok(
      mode + ': "More free calculators" links to the others',
      ['stamp-duty', 'mortgage-payment', 'mortgage-affordability', 'income-tax', 'budget-planner'].every((s) =>
        m.more.includes('/calculators/' + s)
      ),
      JSON.stringify(m.more)
    );
    const ps = await p.evaluate(() => {
      printSummary();
      return document.querySelector('#printsum').innerText.replace(/\s+/g, ' ');
    });
    ok(
      mode + ': the Save as PDF summary lists what was typed and the date the tests were checked',
      /Purchase price/.test(ps) &&
        /Rent each month/.test(ps) &&
        /Rent cover the lender wants/.test(ps) &&
        /Rates checked 31 December 2026/.test(ps),
      ps.slice(0, 300)
    );
    await p.evaluate(() => {
      RATES.btl.checkedISO = '2025-01-01';
      staleNotice();
    });
    ok(
      mode + ': an old check date shows a plain warning to check the lender',
      await p.evaluate(
        () =>
          !document.querySelector('#ratesnote').hidden &&
          /lender/.test(document.querySelector('#ratesnote').textContent)
      )
    );
    ok(mode + ': no script errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }

  /* 3. its place on the site */
  {
    const p = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
    ).newPage();
    await p.goto(BASE + '/calculators/');
    await p.waitForTimeout(400);
    const cards = await p.evaluate(() =>
      [...document.querySelectorAll('.toolcard')].map((a) => a.getAttribute('href'))
    );
    ok(
      'Free tools page lists the buy to let calculator as one of six',
      cards.length === 6 && cards.includes('/calculators/buy-to-let'),
      JSON.stringify(cards)
    );
    for (const s of ['stamp-duty', 'mortgage-payment', 'mortgage-affordability', 'income-tax', 'budget-planner']) {
      await p.goto(BASE + '/calculators/' + s + '.html');
      const l = await p.evaluate(() =>
        [...document.querySelectorAll('header nav a, .more a')].map((a) => a.getAttribute('href'))
      );
      ok(
        s + ': the menu and "More free calculators" both link to the buy to let calculator',
        l.filter((h) => h === '/calculators/buy-to-let').length === 2,
        JSON.stringify(l.filter((h) => /buy/.test(h)))
      );
    }
    const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    ok(
      'the sitemap lists the buy to let calculator once',
      (sm.match(/\/calculators\/buy-to-let</g) || []).length === 1
    );
    await p.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
