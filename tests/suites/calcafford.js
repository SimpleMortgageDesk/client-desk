/* The free mortgage affordability calculator, a guide only: the sums (against figures worked out by hand), the page on a computer and a phone,
   odd figures, and its place in the menus and the sitemap. */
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
  const money = (n, dp) =>
    '£' + n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  /* what £1 a month for n months is worth at a yearly rate: the usual annuity formula, written out here on its own */
  const pv = (rate, n) => {
    const r = rate / 1200;
    return r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r;
  };
  /* take-home pay a month for a yearly pay between 12,570 and 50,270: 20% tax and 8% National Insurance on what is above 12,570 */
  const net = (g) => (g - 0.28 * (g - 12570)) / 12;

  /* 1. the sums */
  {
    const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
    await p.goto(BASE + '/calculators/mortgage-affordability.html');
    await p.waitForTimeout(500);
    const calc = (o) =>
      p.evaluate(
        (x) =>
          SITECALC.affCalc(Object.assign({ i1: 50000, i2: 0, debts: 0, dep: 0, rate: NaN, years: 25 }, x)),
        o
      );
    const A = await calc({});
    ok(
      'affordability sums: £50,000 income gives £200,000, £225,000 and £275,000 (4, 4.5 and 5.5 times), nothing off, and the usual 7% test rate',
      A.cols.map((c) => c.loan).join() === '200000,225000,275000' &&
        A.used === 0 &&
        A.test === 7 &&
        A.inc === 50000 &&
        A.cols.every((c) => c.pay === 0 && c.stress === 0),
      JSON.stringify(A)
    );
    ok(
      'affordability sums: take-home pay for £50,000 is £3,293.30 a month (20% tax and 8% National Insurance above £12,570)',
      near(A.net, net(50000)) && near(A.net, 3293.3),
      A.net
    );
    const B = await calc({ i2: 30000 });
    ok(
      'affordability sums: a second income of £30,000 is added: £320,000, £360,000 and £440,000, and the take-home pay of both (£5,386.60)',
      B.cols.map((c) => c.loan).join() === '320000,360000,440000' &&
        near(B.net, net(50000) + net(30000)) &&
        near(B.net, 5386.6),
      JSON.stringify([B.cols.map((c) => c.loan), B.net])
    );
    const C = await calc({ debts: 300, rate: 4.5, dep: 25000 });
    const usedC = 300 * pv(7.5, 300);
    ok(
      'affordability sums: £300 a month of debts at a 7.5% test rate (4.5% + 3 points) over 25 years takes £' +
        usedC.toFixed(2) +
        ' off each figure',
      C.test === 7.5 &&
        near(C.used, usedC, 0.01) &&
        C.cols.every((c, i) => near(c.loan, [200000, 225000, 275000][i] - usedC, 0.01)),
      JSON.stringify([C.test, C.used, usedC])
    );
    ok(
      'affordability sums: payment, payment at 3 points higher, home price, loan to value and the share of take-home pay all follow from the loan',
      C.cols.every(
        (c) =>
          near(c.pay, c.loan / pv(4.5, 300), 0.005) &&
          near(c.stress, c.loan / pv(7.5, 300), 0.005) &&
          near(c.price, c.loan + 25000, 0.005) &&
          near(c.ltv, (c.loan / (c.loan + 25000)) * 100, 1e-9) &&
          near(c.share, (c.pay / net(50000)) * 100, 1e-6)
      ),
      JSON.stringify(C.cols)
    );
    ok(
      'affordability sums: the typical figure on those figures is £184,404, paying £1,024.98 a month, £1,362.73 at 7.5%, 31.1% of take-home pay',
      near(C.cols[1].loan, 184404.12, 0.01) &&
        near(C.cols[1].pay, 1024.98, 0.01) &&
        near(C.cols[1].stress, 1362.73, 0.01) &&
        near(C.cols[1].share, 31.12, 0.01),
      JSON.stringify(C.cols[1])
    );
    const D = await calc({ debts: 300 });
    ok(
      'affordability sums: with debts but no rate the usual 7% test rate is used (£300 takes £' +
        (300 * pv(7, 300)).toFixed(2) +
        ' off)',
      D.test === 7 && near(D.used, 300 * pv(7, 300), 0.01),
      JSON.stringify([D.test, D.used])
    );
    const Z = await calc({ rate: 0, debts: 120 });
    ok(
      'affordability sums: at 0% the payment is the loan divided by 300 months and the 3-point rate is 3%',
      Z.cols.every((c) => near(c.pay, c.loan / 300, 0.005) && near(c.stress, c.loan / pv(3, 300), 0.005)) &&
        Z.test === 3,
      JSON.stringify(Z.cols)
    );
    const T = await Promise.all([10, 25, 35].map((y) => calc({ debts: 300, rate: 4.5, years: y })));
    ok(
      'affordability sums: a longer term means the same debts use up more borrowing (10 years < 25 years < 35 years)',
      T[0].used < T[1].used && T[1].used < T[2].used && near(T[0].used, 300 * pv(7.5, 120), 0.01),
      JSON.stringify(T.map((x) => x.used))
    );
    const E = await calc({ i1: 20000, debts: 1000, rate: 4.5 });
    ok(
      'affordability sums: debts bigger than the borrowing leave nothing, never a negative figure',
      E.cols.every((c) => c.loan === 0 && c.pay === 0 && c.stress === 0 && c.price === 0 && c.ltv === 0),
      JSON.stringify(E.cols)
    );
    const props = await p.evaluate(() => {
      let bad = '';
      for (let k = 0; k < 300; k++) {
        const o = {
          i1: Math.round(Math.random() * 120000),
          i2: k % 3 ? Math.round(Math.random() * 60000) : 0,
          debts: k % 2 ? Math.round(Math.random() * 1500) : 0,
          dep: k % 4 ? Math.round(Math.random() * 100000) : 0,
          rate: k % 5 ? Math.round(Math.random() * 90) / 10 : NaN,
          years: 5 + Math.round(Math.random() * 40)
        };
        if (!(o.i1 + o.i2 > 0)) continue;
        const r = SITECALC.affCalc(o),
          n = o.years * 12;
        for (let j = 0; j < 3; j++) {
          const c = r.cols[j],
            raw = (o.i1 + o.i2) * c.mult - r.used;
          if (!(c.loan >= 0) || Math.abs(c.loan - Math.max(0, raw)) > 1e-6)
            bad += 'loan ' + JSON.stringify(o) + ';';
          if (Math.abs(c.price - c.loan - o.dep) > 1e-6) bad += 'price ' + JSON.stringify(o) + ';';
          if (j > 0 && c.loan < r.cols[j - 1].loan) bad += 'order ' + JSON.stringify(o) + ';';
          if (isFinite(o.rate) && c.loan > 0) {
            const f = o.rate === 0 ? n : (1 - Math.pow(1 + o.rate / 1200, -n)) / (o.rate / 1200);
            if (Math.abs(c.pay - c.loan / f) > 0.005 || c.stress < c.pay - 1e-9)
              bad += 'pay ' + JSON.stringify(o) + ';';
          } else if (c.pay !== 0 || c.stress !== 0) bad += 'nopay ' + JSON.stringify(o) + ';';
        }
        if (r.used < 0 || !isFinite(r.used) || !(r.net >= 0)) bad += 'used ' + JSON.stringify(o) + ';';
      }
      return bad;
    });
    ok(
      'affordability sums: 300 random cases keep to the rules (never negative, in order, payments follow from the loan)',
      props === '',
      props.slice(0, 300)
    );
    await p.context().close();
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
    await p.goto(BASE + '/calculators/mortgage-affordability.html');
    await p.waitForTimeout(600);
    const out = () => p.evaluate(() => document.querySelector('#out').innerText.replace(/\s+/g, ' '));
    const fill = async (o2) => {
      for (const k of Object.keys(o2)) await p.fill('#' + k, String(o2[k]));
      await p.waitForTimeout(150);
    };
    let t = await out();
    ok(
      mode + ': starts with a gentle prompt, not an error',
      /^Enter your yearly income/.test(t) && !/NaN|undefined/.test(t),
      t
    );
    ok(
      mode + ': the term starts at 25 years and every box has a label',
      (await p.evaluate(() => document.getElementById('years').value)) === '25' &&
        (await p.evaluate(
          () =>
            [...document.querySelectorAll('form.fields input')].filter(
              (i) => !document.querySelector('label[for="' + i.id + '"]')
            ).length
        )) === 0
    );
    await fill({ inc1: 50000 });
    t = await out();
    ok(
      mode +
        ': income alone gives £225,000 typical and the range £200,000 to £275,000 in a table of three figures',
      t.includes('£225,000') &&
        t.includes('typical: 4.5× your income') &&
        t.includes('The range is £200,000 to £275,000') &&
        t.includes('Lower (4×)') &&
        t.includes('Typical (4.5×)') &&
        t.includes('Higher (5.5×)') &&
        t.includes('You could borrow £200,000 £225,000 £275,000'),
      t.slice(0, 500)
    );
    ok(
      mode + ': with no rate it offers to show the payments, and shows no payment, deposit or debts lines',
      t.includes('Add an interest rate to see the monthly payments') &&
        !/Monthly payment at|Home price with|Loan to value|monthly debts of|less your debts/.test(t),
      t.slice(-400)
    );
    ok(
      mode + ': it says it is a guide and not an offer or advice',
      /This is a guide, not a mortgage offer or advice/.test(t) && /Each lender sets its own limits/.test(t)
    );
    await fill({ rate: 4.5 });
    t = await out();
    const pay = (l) => money(l / pv(4.5, 300), 2),
      stress = (l) => money(l / pv(7.5, 300), 2);
    ok(
      mode +
        ': with a 4.5% rate the payments appear for each figure (£1,111.66, £1,250.62, £1,528.54) and at 7.5%',
      t.includes('Monthly payment at 4.5% ' + [200000, 225000, 275000].map(pay).join(' ')) &&
        t.includes('If the rate rose to 7.5% ' + [200000, 225000, 275000].map(stress).join(' ')),
      t.slice(300, 900)
    );
    ok(
      mode +
        ': it shows take-home pay (£3,293.30 a month) and the share of it the payment takes (33.7%, 38.0% and 46.4%)',
      t.includes('Take-home pay is £3,293.30 a month') &&
        t.includes(
          'Share of take-home pay at 4.5% ' +
            [200000, 225000, 275000]
              .map((l) => ((l / pv(4.5, 300) / net(50000)) * 100).toFixed(1) + '%')
              .join(' ')
        ),
      t.slice(300, 1100)
    );
    await fill({ debts: 300 });
    const used = 300 * pv(7.5, 300);
    t = await out();
    ok(
      mode +
        ': £300 a month of debts takes about £' +
        Math.round(used).toLocaleString('en-GB') +
        ' off each figure, and says how',
      t.includes(
        'Your monthly debts of £300 take about £' +
          Math.round(used).toLocaleString('en-GB') +
          ' off each figure'
      ) &&
        t.includes('test rate of 7.5% over 25 years') &&
        t.includes('less your debts') &&
        t.includes('You could borrow ' + [200000, 225000, 275000].map((l) => money(l - used, 0)).join(' ')),
      t.slice(0, 700)
    );
    await fill({ dep: 25000 });
    t = await out();
    ok(
      mode + ': a deposit adds the home price (£184,404 + £25,000) and the loan to value',
      t.includes('With your £25,000 deposit, that is a home of about ' + money(225000 - used + 25000, 0)) &&
        t.includes('Home price with your deposit') &&
        t.includes('Loan to value') &&
        t.includes((((225000 - used) / (225000 - used + 25000)) * 100).toFixed(1) + '%'),
      t.slice(0, 600)
    );
    await fill({ inc2: 30000, debts: '', dep: '' });
    t = await out();
    ok(
      mode + ': a second income is added: £360,000 typical and a range of £320,000 to £440,000',
      t.includes('£360,000') &&
        t.includes('The range is £320,000 to £440,000') &&
        t.includes('Take-home pay is £5,386.60'),
      t.slice(0, 400)
    );
    await fill({ inc2: '' });
    await fill({ inc1: 100000, dep: 1000, debts: '', rate: '' });
    t = await out();
    ok(
      mode +
        ': a very small deposit (a loan over 95% of the price) gets the note that most lenders want at least 5%',
      t.includes('Most lenders want a deposit of at least 5% of the price'),
      t.slice(0, 400)
    );
    await fill({ dep: 100000 });
    t = await out();
    ok(
      mode + ': a big deposit does not',
      !t.includes('Most lenders want a deposit of at least 5%') && t.includes('Loan to value'),
      t.slice(0, 400)
    );
    await fill({ inc1: 50000, dep: '', debts: '', rate: 4.5, years: 30 });
    t = await out();
    ok(
      mode +
        ': a 30-year term changes the payments (£' +
        (225000 / pv(4.5, 360)).toFixed(2) +
        ' for £225,000) and says so',
      t.includes(money(225000 / pv(4.5, 360), 2)) && t.includes('repayment mortgage over 30 years'),
      t.slice(300, 900)
    );
    await fill({ years: '' });
    const empty25 = await out();
    await fill({ years: 25 });
    ok(mode + ': an empty term is 25 years', empty25 === (await out()) && empty25.includes('over 25 years'));
    await fill({ years: 0 });
    ok(mode + ': a term of 0 is 25 years too', (await out()) === empty25);
    await fill({ years: 50 });
    ok(mode + ': 50 years is allowed', !/outside what this calculator/.test(await out()));
    await fill({ years: 51 });
    ok(
      mode + ': 51 years is turned away politely',
      /outside what this calculator can work out/.test(await out())
    );
    await fill({ years: 25, rate: 0 });
    t = await out();
    ok(
      mode + ': a rate of 0% is a real rate: £225,000 over 300 months is £750.00, and the 3-point rate is 3%',
      t.includes('Monthly payment at 0% £666.67 £750.00 £916.67') && t.includes('If the rate rose to 3%'),
      t.slice(300, 800)
    );
    await fill({ rate: 4.5, inc1: 20000, debts: 1000 });
    t = await out();
    ok(
      mode +
        ': debts bigger than the borrowing say so plainly, with no table and no figures that make no sense',
      /Very little/i.test(t) &&
        /On these figures, not much/.test(t) &&
        !/Lower \(4×\)|NaN|Infinity|-£/.test(t),
      t.slice(0, 400)
    );
    await fill({ inc1: 50000, debts: '', rate: 4.5, dep: 25000, inc2: 30000 });
    /* odd figures never show NaN, Infinity or undefined */
    const odd = [
      { inc1: 0 },
      { inc1: -5 },
      { inc1: '1e12' },
      { inc1: 50000, inc2: -1 },
      { inc2: '1e12' },
      { inc2: 30000, debts: -1 },
      { debts: '1e9' },
      { debts: 300, dep: -1 },
      { dep: '1e12' },
      { dep: 25000, rate: -1 },
      { rate: 1000 },
      { rate: 100 },
      { rate: 4.5, years: -1 },
      { years: 1 },
      { years: 1e9 },
      { years: 25, inc1: 0.01, inc2: '' },
      { inc1: 1e7, debts: 5, dep: 0 },
      { inc1: '', inc2: 30000 },
      { inc1: '', inc2: '' },
      { inc1: 50000, inc2: 30000, debts: '', dep: '', rate: '' }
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
    await fill({ inc1: '', inc2: 30000, debts: '', dep: '', rate: '' });
    t = await out();
    ok(
      mode + ': the second income alone is enough to start (£120,000 to £165,000)',
      t.includes('The range is £120,000 to £165,000'),
      t.slice(0, 200)
    );
    await fill({ inc1: 50000, inc2: '', debts: 300, dep: 25000, rate: 4.5 });
    const sum = await p.evaluate(() => {
      printSummary();
      return document.querySelector('#printsum').innerText.replace(/\s+/g, ' ');
    });
    ok(
      mode + ': the printout lists the figures typed and the date the lender figures were checked',
      /Your income before tax \(a year\)\s*50000/.test(sum) &&
        /Monthly debts \(optional\)\s*300/.test(sum) &&
        /Rates checked 31 December 2026/.test(sum),
      sum.slice(0, 400)
    );
    const m = await p.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      note: document.getElementById('ratesnote').hidden,
      checked: document.getElementById('checked').textContent,
      h1: document.querySelectorAll('h1').length,
      ld: (() => {
        try {
          const j = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
          return {
            n: j['@graph'].length,
            faq: j['@graph'].find((g) => g['@type'] === 'FAQPage').mainEntity.length
          };
        } catch (e) {
          return null;
        }
      })(),
      details: document.querySelectorAll('.faq details').length,
      canon: (document.querySelector('link[rel=canonical]') || {}).href,
      nav: [...document.querySelectorAll('header nav a')].map((a) => a.getAttribute('href')),
      more: [...document.querySelectorAll('.more a')].map((a) => a.getAttribute('href')),
      guide: /not a mortgage offer, an illustration or financial advice/.test(
        document.querySelector('.fine').textContent
      )
    }));
    ok(mode + ': no sideways scrolling', m.over <= 0, m.over);
    ok(
      mode +
        ': valid page data (three items, six questions shown and in the data), one heading, the check date shown and no out-of-date warning',
      m.ld &&
        m.ld.n === 3 &&
        m.ld.faq === 6 &&
        m.details === 6 &&
        m.h1 === 1 &&
        m.checked === '31 December 2026' &&
        m.note === true &&
        /\/calculators\/mortgage-affordability$/.test(m.canon),
      JSON.stringify(m)
    );
    ok(
      mode +
        ': the menu has Mortgage affordability, and "More free calculators" does not list the page itself',
      m.nav.filter((h) => h === '/calculators/mortgage-affordability').length === 1 &&
        !m.more.includes('/calculators/mortgage-affordability') &&
        m.more.includes('/calculators/mortgage-payment') &&
        m.guide,
      JSON.stringify([m.nav, m.more])
    );
    ok(mode + ': no script errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }

  /* 3. the hub, the other calculators' menus and the sitemap */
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
      'the Free tools page lists the mortgage affordability calculator, between mortgage payment and buy to let',
      cards.length === 7 &&
        cards.indexOf('/calculators/mortgage-affordability') ===
          cards.indexOf('/calculators/mortgage-payment') + 1 &&
        cards.indexOf('/calculators/buy-to-let') === cards.indexOf('/calculators/mortgage-affordability') + 1,
      JSON.stringify(cards)
    );
    for (const s of [
      'stamp-duty',
      'mortgage-payment',
      'buy-to-let',
      'income-tax',
      'pension-calculator',
      'budget-planner'
    ]) {
      await p.goto(BASE + '/calculators/' + s + '.html');
      const l = await p.evaluate(() =>
        [...document.querySelectorAll('header nav a, .more a')].map((a) => a.getAttribute('href'))
      );
      ok(
        s + ': the menu and "More free calculators" both link to the mortgage affordability calculator',
        l.filter((h) => h === '/calculators/mortgage-affordability').length === 2,
        JSON.stringify(l.filter((h) => /afford/.test(h)))
      );
    }
    for (const s of ['stamp-duty', 'mortgage-payment']) {
      await p.goto(BASE + '/calculators/' + s + '.html');
      const nx = await p.evaluate(() => {
        const h = [...document.querySelectorAll('.cinfo h2')].find((x) => /What next/.test(x.textContent));
        return h && h.nextElementSibling
          ? [...h.nextElementSibling.querySelectorAll('a')].map((a) => a.getAttribute('href'))
          : [];
      });
      ok(
        s + ': "What next?" points to the mortgage affordability calculator',
        nx.includes('/calculators/mortgage-affordability'),
        JSON.stringify(nx)
      );
    }
    const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    ok(
      'the sitemap lists the mortgage affordability calculator once, and the page is not blocked from search engines',
      (sm.match(/\/calculators\/mortgage-affordability</g) || []).length === 1 &&
        !/noindex/.test(
          fs.readFileSync(path.join(ROOT, 'calculators', 'mortgage-affordability.html'), 'utf8')
        ),
      ''
    );
    await p.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
