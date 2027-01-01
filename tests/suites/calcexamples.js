/* The free calculator pages: each has a worked example with real numbers, typed into the live calculator to prove the two agree,
   links inside the text to the next tool, and a title and description short enough for Google to show whole. */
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
  const BASE = 'http://localhost:8766/calculators/';
  const SLUGS = [
    'stamp-duty',
    'mortgage-payment',
    'mortgage-affordability',
    'buy-to-let',
    'income-tax',
    'pension-calculator',
    'budget-planner'
  ];
  const ROOT = path.resolve(__dirname, '..', '..');
  /* the words a visitor and a search engine see */
  for (const f of SLUGS.concat(['index'])) {
    const h = fs.readFileSync(path.join(ROOT, 'calculators', f + '.html'), 'utf8'),
      t = (h.match(/<title>([^<]*)/) || [])[1] || '',
      d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    ok(
      f + ': the title is 60 characters or fewer, so Google shows it whole',
      t.length > 0 && t.length <= 60,
      t.length + ' ' + t
    );
    ok(
      f + ': the description is 155 characters or fewer, so Google shows it whole',
      d.length > 60 && d.length <= 155,
      String(d.length)
    );
  }
  for (const [mode, o] of [
    ['desk', { viewport: { width: 1300, height: 1000 } }],
    ['touch', { ...devices['iPhone 13'] }]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
    for (const slug of SLUGS) {
      const p = await ctx.newPage();
      const er = [];
      p.on('pageerror', (e) => er.push(e.message));
      await p.goto(BASE + slug + '.html');
      await p.waitForTimeout(500);
      const ex = await p.evaluate(() => {
        const w = document.querySelector('.worked');
        try {
          return w
            ? {
                data: JSON.parse(w.getAttribute('data-ex')),
                text: w.innerText,
                id: !!document.getElementById('example')
              }
            : null;
        } catch (e) {
          return null;
        }
      });
      ok(slug + ' ' + mode + ': has a worked example with its figures attached', !!ex && ex.id && !!ex.data);
      if (!ex) {
        await p.close();
        continue;
      }
      const out = () => p.evaluate(() => document.querySelector('#out').innerText.replace(/\s+/g, ' '));
      const money = (n, dp) =>
        '£' + n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
      if (slug === 'stamp-duty') {
        for (const c of ex.data) {
          await p.selectOption('#country', c.country);
          await p.selectOption('#type', c.type);
          await p.fill('#price', String(c.price));
          await p.waitForTimeout(150);
          const o2 = await out();
          ok(
            slug +
              ' ' +
              mode +
              ': ' +
              c.type +
              ' at ' +
              money(c.price, 0) +
              ': the calculator gives ' +
              money(c.tax, 0) +
              ' and so does the example',
            o2.includes(money(c.tax, 0)) && ex.text.includes(money(c.tax, 0)),
            o2.slice(0, 160)
          );
        }
      } else if (slug === 'mortgage-payment') {
        const d = ex.data;
        await p.fill('#amt', String(d.amt));
        await p.fill('#rate', String(d.rate));
        await p.fill('#years', String(d.years));
        await p.waitForTimeout(150);
        const o2 = await out();
        const want = [money(d.repay, 2), money(d.io, 2), money(d.up, 2)];
        ok(
          slug +
            ' ' +
            mode +
            ': the calculator and the example agree on the repayment, interest-only and higher-rate figures',
          want.every((w) => o2.includes(w) && ex.text.includes(w)),
          want.join(' ') + ' | ' + o2.slice(0, 200)
        );
      } else if (slug === 'mortgage-affordability') {
        const d = ex.data;
        await p.fill('#inc1', String(d.inc));
        await p.fill('#debts', String(d.debts));
        await p.fill('#dep', String(d.dep));
        await p.fill('#rate', String(d.rate));
        await p.fill('#years', String(d.years));
        await p.waitForTimeout(150);
        const o2 = await out();
        const both = [
          ...d.loans.map((n) => money(n, 0)),
          money(d.used, 0),
          money(d.prices[1], 0),
          money(d.pay, 2),
          money(d.stress, 2),
          money(d.net, 2),
          d.share
        ];
        ok(
          slug +
            ' ' +
            mode +
            ': the calculator and the example agree on the three figures, what the debts take off, the home price, the payments and the share of take-home pay',
          both.every((w) => o2.includes(w) && ex.text.includes(w)) &&
            d.prices.every((n) => o2.includes(money(n, 0))),
          both.join(' ') + ' | ' + o2.slice(0, 300)
        );
      } else if (slug === 'buy-to-let') {
        const d = ex.data;
        await p.fill('#price', String(d.price));
        await p.fill('#dep', String(d.dep));
        await p.fill('#rent', String(d.rent));
        await p.fill('#rate', String(d.rate));
        await p.waitForTimeout(150);
        const o2 = await out();
        const want = [
          d.coverPc,
          d.gross,
          money(d.maxLoan, 0),
          money(d.extraDep, 0),
          money(d.rentNeeded, 2),
          money(d.pay, 2),
          money(d.month, 2),
          money(d.stamp, 0),
          money(d.funds, 0)
        ];
        ok(
          slug +
            ' ' +
            mode +
            ': the calculator and the example agree on rent cover, yield, the most the rent supports, cash flow, stamp duty and total funds',
          want.every((w) => o2.includes(w) && ex.text.includes(w)),
          want.join(' ') + ' | ' + o2.slice(0, 260)
        );
        /* the deposit calculator tab does the sum the example describes (25% of the price, then the costs), from the same price */
        await p.click('#tabDep');
        await p.waitForTimeout(150);
        const o3 = await out();
        const want2 = [
          'Deposit at ' + d.depPct + '%',
          money((d.price * d.depPct) / 100, 0),
          money(d.stamp, 0),
          money(d.funds, 0)
        ];
        ok(
          slug +
            ' ' +
            mode +
            ': the Buy to let deposit calculator tab and the example agree on the deposit (25% of the price), the stamp duty and the total cash needed',
          want2.every(
            (w) =>
              o3.toLowerCase().includes(w.toLowerCase()) &&
              (w.startsWith('Deposit at') || ex.text.includes(w))
          ) &&
            ex.text.includes(
              d.depPct + '% of ' + money(d.price, 0) + ' is ' + money((d.price * d.depPct) / 100, 0)
            ),
          want2.join(' ') + ' | ' + o3.slice(0, 300)
        );
      } else if (slug === 'pension-calculator') {
        const d = ex.data;
        await p.fill('#age', String(d.age));
        await p.fill('#ret', String(d.ret));
        await p.fill('#want', String(d.want));
        await p.fill('#pot', String(d.pot));
        await p.waitForTimeout(150);
        const o2 = await out();
        const want = [
          money(d.need, 0),
          money(d.fv, 0),
          money(d.build, 0),
          ...d.totals.map((n) => money(n, 0)),
          money(d.net, 0),
          'from age ' + d.spa
        ];
        ok(
          slug +
            ' ' +
            mode +
            ': the calculator and the example agree on the pot needed, your pot grown, what is left to build, the three monthly savings, the cost after tax relief and the State Pension age',
          want.every((w) => o2.includes(w) && ex.text.includes(w)),
          want.join(' ') + ' | ' + o2.slice(0, 300)
        );
        ok(
          slug +
            ' ' +
            mode +
            ': the example says the pot pays the whole income for the first year and only what the State Pension does not cover after that, and the growth after charges and inflation',
          ex.text.includes(money(d.want - d.spYr, 0)) && ex.text.includes(d.real + ' a year'),
          ex.text.slice(0, 300)
        );
      } else if (slug === 'income-tax') {
        const d = ex.data;
        await p.fill('#gross', String(d.gross));
        await p.waitForTimeout(150);
        const o2 = await out();
        const want = [money(d.tax, 2), money(d.ni, 2), money(d.net, 2), money(d.month, 2)];
        ok(
          slug +
            ' ' +
            mode +
            ': the calculator and the example agree on tax, National Insurance and take-home pay',
          want.every((w) => o2.includes(w) && ex.text.includes(w)),
          want.join(' ') + ' | ' + o2.slice(0, 220)
        );
      } else {
        const d = ex.data;
        const got = await p.evaluate(
          (rows) => rows.map((r) => Math.round(window.SITECALC.budMonthly(r.a, r.f) * 100) / 100),
          d.rows
        );
        ok(
          slug + ' ' + mode + ': the planner turns each bill into the monthly figure the example shows',
          JSON.stringify(got) === JSON.stringify(d.rows.map((r) => r.m)) &&
            d.rows.every((r) => ex.text.includes(money(r.m, 2))),
          JSON.stringify(got)
        );
        ok(
          slug +
            ' ' +
            mode +
            ': the small budget adds up (' +
            money(d.income, 0) +
            ' in, ' +
            money(d.out, 2) +
            ' out, ' +
            money(d.left, 2) +
            ' left)',
          Math.abs(d.income - d.out - d.left) < 0.005 && ex.text.includes(money(d.left, 2)),
          JSON.stringify(d)
        );
      }
      /* the next-step links sit in the text, not just in the menu */
      const nx = await p.evaluate(() => {
        const h = [...document.querySelectorAll('.cinfo h2')].find((x) => /What next/.test(x.textContent));
        const para = h && h.nextElementSibling;
        return para ? [...para.querySelectorAll('a')].map((a) => a.getAttribute('href')) : [];
      });
      ok(
        slug +
          ' ' +
          mode +
          ': a "What next?" paragraph links to at least two other tools, none of them this page',
        new Set(nx).size >= 2 &&
          !nx.some((h) => h.endsWith('/' + slug)) &&
          nx.every((h) => /^\/calculators\/[a-z-]+$/.test(h)),
        JSON.stringify(nx)
      );
      ok(
        slug + ' ' + mode + ': the example fits the screen, with no sideways scrolling',
        await p.evaluate(() => {
          const r = document.querySelector('.worked').getBoundingClientRect();
          return (
            document.documentElement.scrollWidth <= innerWidth + 1 && r.right <= innerWidth + 1 && r.left >= 0
          );
        })
      );
      ok(slug + ' ' + mode + ': no script errors', er.length === 0, er.join(' | '));
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
