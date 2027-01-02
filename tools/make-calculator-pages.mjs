/* Makes the free calculator pages (calculators/*.html) from home.html (for the header, footer and look) and the words below.
   The sums themselves are in calculators/calc.js. Run:  node tools/make-calculator-pages.mjs   then commit the result.
   The sitemap is written by tools/make-trade-pages.mjs (it lists these pages too). */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
const SITE = 'https://mysimpledesk.co.uk';
const CHECKED = '12 December 2026';
const home = readFileSync('home.html', 'utf8');
const cut = (a, b, from = 0) => {
  const i = home.indexOf(a, from);
  const j = home.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('missing ' + a);
  return home.slice(i, j + b.length);
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/* the shared page styles live in site/base.css (one cached file), not copied into every page */
const baseCss = readFileSync('site/base.css', 'utf8');
const style = `<link rel="stylesheet" href="/site/base.css?v=${createHash('sha1').update(baseCss).digest('hex').slice(0, 8)}">`;
const configTag = home
  .match(/<script src="config\.js[^>]*><\/script>/)[0]
  .replace('src="config.js', 'src="/config.js');
const icons = home
  .match(/<meta name="theme-color"[^\n]*\n/)[0]
  .replace('href="manifest.webmanifest"', 'href="/manifest.webmanifest"')
  .replace('href="apple-touch-icon.png', 'href="/apple-touch-icon.png');
const NAV =
  '<nav class="links" aria-label="Free tools and calculators"><a class="ft" href="/calculators/">Free tools and calculators</a><a href="/calculators/stamp-duty">Stamp duty</a><a href="/calculators/mortgage-payment">Mortgage payment</a><a href="/calculators/mortgage-affordability">Mortgage affordability</a><a href="/calculators/buy-to-let">Buy to let</a><a href="/calculators/income-tax">Income tax</a><a href="/calculators/pension-calculator">Pension</a><a href="/calculators/budget-planner">Budget planner</a></nav>';
const header = cut('<header>', '</header>')
  .replace('href="#top"', 'href="/home"')
  .replace(/<nav class="links"[\s\S]*?<\/nav>/, NAV)
  /* eight links do not fit beside the logo and buttons on a laptop screen: calc.css moves them to a second row up to 1700px wide */
  .replace('<div class="wrap">', '<div class="wrap hdr7">')
  .replace(/href="\.\/\?p=/g, 'href="/?p=');
const footer = cut('<footer>', '</footer>')
  .replace('href="privacy.html"', 'href="/privacy"')
  .replace('The examples on this page are invented.', '');
const script = cut('<script>\n(function () {', '})();\n')
  .replace(/\n  document\.title = [^\n]*/, '')
  .replace('a[href^="./?p="]', 'a[href^="/?p="]')
  .replace("a.href = './'", "a.href = '/'");

/* ---- worked examples: every figure is worked out by the same sums the calculators use (calculators/calc.js is run here), so an
   example can never disagree with its calculator. tests/suites/calcexamples.js also types each example into the live calculator. ---- */
const sb = {};
vm.createContext(sb);
vm.runInContext(readFileSync('calculators/calc.js', 'utf8'), sb);
const {
  sdBands,
  sdTotal,
  mPay,
  takeHome,
  budMonthly,
  btlCalc,
  affCalc,
  penCalc,
  penSch,
  penSpa,
  gbp,
  gbp0,
  RATES
} = sb;
const must = (c, m) => {
  if (!c)
    throw new Error(
      'A worked example no longer matches the rates (' +
        m +
        '). Rewrite the example text in tools/make-calculator-pages.mjs.'
    );
};
/* the usual fees put in the buy to let calculator's boxes to start with (the visitor can change them) */
const BUY = RATES.fees;
const attr = (o) => esc(JSON.stringify(o));
const pct = (x) => Math.round(x * 100);
const A = (slug, text) => `<a href="/calculators/${slug}">${text}</a>`;
/* the "not financial advice" notice, the same on every calculator (the plural form is for the page that lists them all). tests/suites/calcdisclaim.js checks it on every page. */
const disclaimer = (
  many
) => `<div class="disclaimer" id="disclaimer" role="note" aria-labelledby="disclaimerH">
<h3 id="disclaimerH">Important: ${many ? 'these are' : 'this is'} not financial advice</h3>
<p><b>${many ? 'These calculators are guides' : 'This calculator is a guide'} only.</b> ${many ? 'They are' : 'It is'} not financial, mortgage, tax, legal or investment advice, and ${many ? 'not quotes, offers or recommendations' : 'not a quote, an offer or a recommendation'}. MySimpleDesk does not give financial advice.</p>
<p>${many ? 'They give' : 'It gives'} estimates from the figures you type in and some general assumptions, and ${many ? 'they cannot' : 'it cannot'} take your own circumstances into account. Rates, rules and lenders’ requirements change, and we cannot promise that the results are accurate, complete or up to date. Please do not rely on them alone when you make a decision, and check important figures with the organisation concerned.</p>
<p><b>Before you make any financial decision, speak to a regulated financial adviser</b>, such as a mortgage adviser or an independent financial adviser, who can look at your whole situation. Free, impartial guidance is also available from <a href="https://www.moneyhelper.org.uk/" rel="noopener">MoneyHelper</a>.</p>
</div>`;
const guideNote = (many) =>
  `<p class="guide-note"><b>${many ? 'Guides only, not financial advice.' : 'A guide only, not financial advice.'}</b> <a href="#disclaimer">Read the important notice</a> and speak to a regulated financial adviser before you make any financial decision.</p>`;

/* stamp duty: a 350,000 home in England */
const SDP = 350000;
const sdCase = (type) => {
  const rows = sdBands(SDP, type, false, 'eng');
  return { country: 'eng', type, price: SDP, rows, tax: sdTotal(rows) };
};
const sdStd = sdCase('std'),
  sdFtb = sdCase('ftb'),
  sdExtra = sdCase('extra');
must(
  sdStd.rows.length === 3 && sdStd.rows[0].rate === 0 && sdStd.rows[1].rate === 2 && sdStd.rows[2].rate === 5,
  'stamp duty slices'
);
must(
  sdFtb.rows.length === 2 && sdFtb.rows[0].rate === 0 && sdFtb.rows[0].to === RATES.sd.ftb[0][0],
  'first-time buyer slices'
);
must(sdExtra.tax === sdStd.tax + (SDP * RATES.sd.extra) / 100, 'second home surcharge');
const sdLabel = (r, i) =>
  i === 0 ? 'First ' + gbp0(r.amt) : 'Next ' + gbp0(r.amt) + ', up to ' + gbp0(r.to);
const stampWorked = `<h2 id="example">Worked example: a ${gbp0(SDP)} home in England</h2>
<div class="worked" data-ex="${attr([sdStd, sdFtb, sdExtra].map((c) => ({ country: c.country, type: c.type, price: c.price, tax: c.tax })))}">
<h3>Moving home (the only home you own)</h3>
<table><thead><tr><th>Slice of the price</th><th>Rate</th><th>Tax</th></tr></thead><tbody>
${sdStd.rows.map((r, i) => `<tr><td>${sdLabel(r, i)}</td><td>${r.rate}%</td><td>${gbp0(r.tax)}</td></tr>`).join('\n')}
<tr class="tot"><td colspan="2">Stamp duty to pay</td><td>${gbp0(sdStd.tax)}</td></tr></tbody></table>
<p>The same ${gbp0(SDP)} costs a <b>first-time buyer</b> ${gbp0(sdFtb.tax)} (nothing up to ${gbp0(RATES.sd.ftb[0][0])}, then ${RATES.sd.ftb[1][1]}% on the last ${gbp0(SDP - RATES.sd.ftb[0][0])}), and someone buying a <b>second home or buy to let</b> ${gbp0(sdExtra.tax)} (${RATES.sd.extra} percentage points more on every slice). Type ${gbp0(SDP)} into the calculator above to see each one.</p>
</div>`;
const stampNext = `<h2>What next?</h2>
<p>Stamp duty is one cost of buying a home. Not sure how much you can borrow? Try the ${A('mortgage-affordability', 'mortgage affordability calculator')}. Work out what the mortgage will cost each month with the ${A('mortgage-payment', 'mortgage payment calculator')}, then see whether it fits in your ${A('budget-planner', 'household budget')}. Buying to let? Work out the rent cover and how much deposit you need with the ${A('buy-to-let', 'buy to let calculator')}.</p>`;

/* mortgage payment: 250,000 over 25 years at 4.5% */
const MP = 250000,
  MR = 4.5,
  MN = 300;
const mRp = mPay(MP, MR, MN),
  mIo = (MP * MR) / 1200,
  mUp = mPay(MP, MR + 1, MN);
const mortWorked = `<h2 id="example">Worked example: ${gbp0(MP)} over ${MN / 12} years at ${MR}%</h2>
<div class="worked" data-ex="${attr({ amt: MP, rate: MR, years: MN / 12, repay: Math.round(mRp * 100) / 100, io: Math.round(mIo * 100) / 100, up: Math.round(mUp * 100) / 100 })}">
<table><tbody>
<tr><td>Repayment mortgage: monthly payment</td><td>${gbp(mRp)}</td></tr>
<tr><td>Total interest over ${MN / 12} years</td><td>${gbp(mRp * MN - MP)}</td></tr>
<tr><td>Interest-only mortgage: monthly payment</td><td>${gbp(mIo)}</td></tr>
<tr><td>Repayment if the rate rose to ${MR + 1}%</td><td>${gbp(mUp)} (${gbp(mUp - mRp)} a month more)</td></tr>
</tbody></table>
<p>So one percentage point on the rate adds about ${gbp0(mUp - mRp)} a month. Interest only is ${gbp(mRp - mIo)} a month cheaper, but the full ${gbp0(MP)} is still owed at the end of the term. Type these figures into the calculator above to check.</p>
</div>`;
const mortNext = `<h2>What next?</h2>
<p>Not sure how much you can borrow? Try the ${A('mortgage-affordability', 'mortgage affordability calculator')}. Buying a home? Add the ${A('stamp-duty', 'stamp duty')} to the cash you need on the day. To see whether the payment fits what you earn, work out your ${A('income-tax', 'take-home pay')} and put it into the ${A('budget-planner', 'household budget planner')}. Buying to let? Use the ${A('buy-to-let', 'buy to let calculator')}, which also works out how much deposit you need.</p>`;

/* income tax: 40,000 a year, employed, standard code */
const IG = 40000;
const ih = takeHome(IG, 'emp', 0, false, { code: { kind: 'none' }, plan: '', pg: false });
const iTaxable = IG - RATES.pa;
must(
  iTaxable > 0 && iTaxable <= RATES.basic && Math.abs(ih.tax - iTaxable * RATES.rates[0]) < 0.005,
  'income tax is basic rate only'
);
must(
  IG <= RATES.niHi && Math.abs(ih.ni - (IG - RATES.niLo) * RATES.eeNI[0]) < 0.005,
  'National Insurance is the main rate only'
);
const taxWorked = `<h2 id="example">Worked example: ${gbp0(IG)} a year, employed</h2>
<div class="worked" data-ex="${attr({ gross: IG, tax: ih.tax, ni: ih.ni, net: Math.round(ih.net * 100) / 100, month: Math.round((ih.net / 12) * 100) / 100 })}">
<p>Someone in England, Wales or Northern Ireland on ${gbp0(IG)} a year, with the standard tax code (1257L), no pension and no student loan:</p>
<table><tbody>
<tr><td>Pay before tax</td><td>${gbp(IG)} a year</td></tr>
<tr><td>Income tax: ${pct(RATES.rates[0])}% of the ${gbp0(iTaxable)} above the ${gbp0(RATES.pa)} tax-free allowance</td><td>${gbp(ih.tax)}</td></tr>
<tr><td>National Insurance: ${pct(RATES.eeNI[0])}% of the ${gbp0(IG - RATES.niLo)} above ${gbp0(RATES.niLo)}</td><td>${gbp(ih.ni)}</td></tr>
<tr class="tot"><td>Take-home pay</td><td>${gbp(ih.net)} a year, or ${gbp(ih.net / 12)} a month</td></tr>
</tbody></table>
<p>That is ${((ih.net / IG) * 100).toFixed(1)}% of what was earned. Type ${gbp0(IG)} into the calculator above to see the same figures, then add a pension or a student loan to see what changes.</p>
</div>`;
const taxNext = `<h2>What next?</h2>
<p>Put your take-home pay into the ${A('budget-planner', 'household budget planner')} to see what is left each month. Thinking of buying a home? See the ${A('mortgage-payment', 'monthly mortgage payment')} and the ${A('stamp-duty', 'stamp duty')}.</p>`;

/* budget planner: turning bills into monthly figures, and a small budget */
const bFreq = { w: 'every week', f: 'every 4 weeks', q: 'every 3 months', y: 'every year' };
const bEx = [
  [120, 'w'],
  [100, 'f'],
  [300, 'q'],
  [600, 'y']
].map(([a, f]) => ({ a, f, m: Math.round(budMonthly(a, f) * 100) / 100 }));
must(bEx[0].m === 520 && bEx[2].m === 100 && bEx[3].m === 50, 'budget conversions');
const bIn = 2400,
  bOut = 950 + 150 + budMonthly(60, 'w') + budMonthly(480, 'y');
const budWorked = `<h2 id="example">Worked example: bills turned into monthly figures</h2>
<div class="worked" data-ex="${attr({ rows: bEx, income: bIn, out: Math.round(bOut * 100) / 100, left: Math.round((bIn - bOut) * 100) / 100 })}">
<table><thead><tr><th>A bill of</th><th>Paid</th><th>Counts as, each month</th></tr></thead><tbody>
${bEx.map((e) => `<tr><td>${gbp0(e.a)}</td><td>${bFreq[e.f]}</td><td>${gbp(e.m)}</td></tr>`).join('\n')}
</tbody></table>
<p>Now a small budget. Say ${gbp0(bIn)} comes in each month. Rent is £950, council tax is £150, energy is £60 a week (${gbp(budMonthly(60, 'w'))} a month) and car insurance is £480 a year (${gbp(budMonthly(480, 'y'))} a month). That is ${gbp(bOut)} going out each month, which leaves <b>${gbp(bIn - bOut)} a month</b>, or ${gbp0((bIn - bOut) * 12)} a year.</p>
</div>`;
const budNext = `<h2>What next?</h2>
<p>Not sure what to put for take-home pay? Work it out with the ${A('income-tax', 'income tax calculator')}. Planning to buy a home? Check the ${A('mortgage-payment', 'monthly mortgage payment')} and the ${A('stamp-duty', 'stamp duty')}.</p>`;

/* buy to let: a 200,000 flat with 50,000 deposit, 1,000 rent, 5% interest only, 125% rent cover, usual test rate */
const BP = 200000,
  BD = 50000,
  BR = 1000,
  BI = 5,
  BC = 125;
const bt = btlCalc({
  price: BP,
  dep: BD,
  rent: BR,
  rate: BI,
  kind: 'io',
  years: 25,
  cover: BC,
  test: NaN,
  agent: 0,
  costs: 0,
  voids: 0,
  country: 'eng',
  buyer: 'extra',
  nonRes: false,
  legal: BUY.legal,
  adviser: BUY.adviser,
  valuation: BUY.valuation,
  buyOther: 0
});
must(bt.test === Math.max(RATES.btl.test, BI + RATES.btl.add) && bt.test > BI, 'test rate');
must(
  bt.stamp === sdTotal(sdBands(BP, 'std', false, 'eng')) + (BP * RATES.sd.extra) / 100,
  'additional property stamp duty is the standard figure plus the surcharge on the whole price'
);
must(
  !bt.pass && bt.extraDep > 0,
  'the example is meant to fall short of the test, to show what the cover means'
);
must(
  BD === (BP * RATES.btl.dep) / 100,
  'the example deposit is meant to be the usual buy to let deposit (25% of the price), so it is also what the calculator works out when the deposit box is left empty'
);
const btlPc = (x) => (Math.round(x * 10) / 10).toFixed(1) + '%';
const btlWorked = `<h2 id="example">Worked example: ${gbp0(BP)} flat, ${gbp0(BR)} a month rent</h2>
<div class="worked" data-ex="${attr({ price: BP, dep: BD, rent: BR, rate: BI, cover: BC, test: bt.test, loan: bt.loan, coverPc: btlPc(bt.cover), gross: btlPc(bt.gross), pay: Math.round(bt.pay * 100) / 100, maxLoan: Math.round(bt.maxLoan), extraDep: Math.round(bt.extraDep), rentNeeded: Math.round(bt.rentNeeded * 100) / 100, month: Math.round(bt.month * 100) / 100, stamp: bt.stamp, funds: bt.funds, depPct: RATES.btl.dep })}">
<p>A ${gbp0(BP)} flat bought with a ${gbp0(BD)} deposit, let at ${gbp0(BR)} a month, on an interest-only mortgage at ${BI}%, with a lender that wants ${BC}% rent cover:</p>
<table><tbody>
<tr><td>Borrowing</td><td>${gbp0(bt.loan)} (${btlPc(bt.ltv)} of the price)</td></tr>
<tr><td>Gross yield: ${gbp0(bt.yr)} a year ÷ ${gbp0(BP)}</td><td>${btlPc(bt.gross)}</td></tr>
<tr><td>Real mortgage payment</td><td>${gbp(bt.pay)} a month</td></tr>
<tr><td>Test rate: the higher of ${RATES.btl.test}% and ${BI}% + ${RATES.btl.add}</td><td>${bt.test}%</td></tr>
<tr><td>Interest at the test rate</td><td>${gbp0(bt.testInt)} a year</td></tr>
<tr class="tot"><td>Rent cover: ${gbp0(bt.yr)} ÷ ${gbp0(bt.testInt)}</td><td>${btlPc(bt.cover)}, below the ${BC}% wanted</td></tr>
</tbody></table>
<p>So this loan does not pass. The most the rent supports is <b>${gbp0(bt.maxLoan)}</b>, which means about <b>${gbp0(bt.extraDep)}</b> more deposit. Or the rent would need to be <b>${gbp(bt.rentNeeded)}</b> a month. The real payment of ${gbp(bt.pay)} still leaves ${gbp(bt.month)} a month before tax and costs, but the lender looks at the test rate, not the real one.</p>
<p><b>Cash needed to buy.</b> On top of the ${gbp0(BD)} deposit come stamp duty on an additional home in England of ${gbp0(bt.stamp)}, legal costs of ${gbp0(BUY.legal)}, an adviser’s fee of ${gbp0(BUY.adviser)} and a valuation fee of ${gbp0(BUY.valuation)}. That is ${gbp0(bt.stamp + bt.buy)} of costs, so the <b>total funds needed are ${gbp0(bt.funds)}</b>. Type these figures into the calculator above to see the same answers.</p>
<p><b>How much deposit?</b> Open the Buy to let deposit calculator tab and type the price, and it does this sum for you: ${RATES.btl.dep}% of ${gbp0(BP)} is ${gbp0(BD)}, then it adds the stamp duty of ${gbp0(bt.stamp)} and ${gbp0(bt.buy)} of other costs, which is the same <b>${gbp0(bt.funds)}</b>. Most buy to let lenders lend up to 75% of the price, which is why the usual deposit is ${RATES.btl.dep}%.</p>
</div>`;
const btlNext = `<h2>What next?</h2>
<p>Buying as an additional home? Add the extra ${A('stamp-duty', 'stamp duty')} to the cash you need. To compare a repayment mortgage, use the ${A('mortgage-payment', 'mortgage payment calculator')}.</p>`;

/* mortgage affordability: one buyer on 50,000 a year with 300 a month of debts and a 25,000 deposit, a 25-year mortgage at 4.5% */
const AI = 50000,
  AD = 300,
  AP = 25000,
  AR = 4.5,
  AY = 25;
const af = affCalc({ i1: AI, i2: 0, debts: AD, dep: AP, rate: AR, years: AY });
const afNone = affCalc({ i1: AI, i2: 0, debts: 0, dep: 0, rate: NaN, years: AY });
const [aLo, aMid, aHi] = af.cols;
must(af.test === AR + RATES.aff.add, 'the test rate is the rate plus the stress points');
must(
  afNone.cols[1].loan === AI * RATES.aff.mid && afNone.test === RATES.aff.test,
  'without debts the typical figure is just the income multiple, and with no rate the usual test rate is used'
);
must(
  aLo.loan > 0 && af.used > 0 && af.used < AI * RATES.aff.lo,
  'the debts take something off, but not everything'
);
must(aMid.price === aMid.loan + AP, 'the home price is the loan plus the deposit');
const affNext = `<h2>What next?</h2>
<p>See what a loan of that size costs each month on the ${A('mortgage-payment', 'mortgage payment calculator')}, and add the ${A('stamp-duty', 'stamp duty')} to the cash you need on the day. To check the payment fits your spending, work out your ${A('income-tax', 'take-home pay')} and put it into the ${A('budget-planner', 'household budget planner')}. Buying to let? Use the ${A('buy-to-let', 'buy to let calculator')}.</p>`;
const affWorked = `<h2 id="example">Worked example: ${gbp0(AI)} income, ${gbp0(AD)} a month of debts</h2>
<div class="worked" data-ex="${attr({ inc: AI, debts: AD, dep: AP, rate: AR, years: AY, test: af.test, used: Math.round(af.used), loans: af.cols.map((c) => Math.round(c.loan)), prices: af.cols.map((c) => Math.round(c.price)), pay: Math.round(aMid.pay * 100) / 100, stress: Math.round(aMid.stress * 100) / 100, net: Math.round(af.net * 100) / 100, share: btlPc(aMid.share) })}">
<p>One buyer earning ${gbp0(AI)} a year, paying ${gbp0(AD)} a month on a car loan and a credit card, with a ${gbp0(AP)} deposit, looking at a ${AY}-year mortgage at ${AR}%:</p>
<table><tbody>
<tr><td>Income multiples: ${RATES.aff.lo}×, ${RATES.aff.mid}× and ${RATES.aff.hi}× of ${gbp0(AI)}</td><td>${gbp0(AI * RATES.aff.lo)}, ${gbp0(AI * RATES.aff.mid)} and ${gbp0(AI * RATES.aff.hi)}</td></tr>
<tr><td>Test rate: ${AR}% + ${RATES.aff.add} points</td><td>${af.test}%</td></tr>
<tr><td>What a ${gbp0(AD)} a month mortgage payment borrows at the test rate</td><td>${gbp0(af.used)}</td></tr>
<tr class="tot"><td>Typical figure: ${gbp0(AI * RATES.aff.mid)} − ${gbp0(af.used)}</td><td>${gbp0(aMid.loan)}</td></tr>
</tbody></table>
<p>So lenders might offer between <b>${gbp0(aLo.loan)}</b> and <b>${gbp0(aHi.loan)}</b>, with <b>${gbp0(aMid.loan)}</b> typical. With the ${gbp0(AP)} deposit, that is a home of about <b>${gbp0(aMid.price)}</b>.</p>
<p><b>The monthly check.</b> A loan of ${gbp0(aMid.loan)} costs <b>${gbp(aMid.pay)}</b> a month at ${AR}%, which is ${btlPc(aMid.share)} of take-home pay of ${gbp(af.net)} a month. If the rate rose to ${af.test}% it would be <b>${gbp(aMid.stress)}</b>. Type these figures into the calculator above to see the same answers.</p>
</div>`;

/* pension: someone aged 40 who wants 20,000 a year (today's money, before tax) from 67 and has 30,000 saved, with the usual figures in RATES.pen */
const PA = 40,
  PR = 67,
  PW = 20000,
  PPOT = 30000;
const PSPA = penSpa(PA, new Date().getFullYear());
const pe = penCalc({
  age: PA,
  ret: PR,
  want: PW,
  pot: PPOT,
  sp: RATES.pen.sp,
  spa: PSPA,
  end: RATES.pen.end,
  grow: RATES.pen.grow,
  chg: RATES.pen.chg,
  infl: RATES.pen.infl,
  emp: 0,
  rel: RATES.pen.rel,
  pay: 0
});
const [pLo, pMid, pHi] = pe.cols;
const up = (x) => Math.ceil(x - 1e-9);
must(
  PSPA === 68 && pe.k0 === 1 && pe.N === RATES.pen.end - PR && pe.T === PR - PA,
  'the pension example: State Pension age 68 for someone aged 40 (so the pot pays everything for one year), and the years between'
);
must(
  PW > pe.spYr && pLo.total > pMid.total && pMid.total > pHi.total && pHi.total > 0,
  'the pension example: the income is more than the State Pension, and the three growth cases run from most to least saving, all needing some'
);
const penWorked = `<h2 id="example">Worked example: ${gbp0(PW)} a year from age ${PR}</h2>
<div class="worked" data-ex="${attr({ age: PA, ret: PR, want: PW, pot: PPOT, spa: PSPA, spYr: Math.round(pe.spYr * 100) / 100, real: btlPc(pMid.r * 100), need: Math.round(pMid.need), fv: Math.round(pMid.fv), build: Math.round(pMid.build), totals: pe.cols.map((c) => up(c.total)), net: up(pMid.net) })}">
<p>Someone aged ${PA} who wants ${gbp0(PW)} a year before tax, in today’s money, from age ${PR}, and already has ${gbp0(PPOT)} in pensions. The Simple calculator’s usual figures are used: the full State Pension (${gbp0(pe.spYr)} a year) from age ${PSPA}, growth of ${RATES.pen.grow}% a year before charges of ${RATES.pen.chg}%, inflation of ${RATES.pen.infl}%, and income until age ${RATES.pen.end}.</p>
<table><tbody>
<tr><td>Growth after charges and inflation (the middle case)</td><td>${btlPc(pMid.r * 100)} a year</td></tr>
<tr><td>Pot needed at ${PR}, to pay the income for ${pe.N} years</td><td>${gbp0(pMid.need)}</td></tr>
<tr><td>Your ${gbp0(PPOT)} grown to ${PR}</td><td>${gbp0(pMid.fv)}</td></tr>
<tr><td>Still to build</td><td>${gbp0(pMid.build)}</td></tr>
<tr class="tot"><td>Saving needed each month</td><td>${gbp0(up(pMid.total))}</td></tr>
</tbody></table>
<p>The State Pension pays ${gbp0(pe.spYr)} a year from age ${PSPA}, so the pot has to pay all of the income for the first year and only the other ${gbp0(PW - pe.spYr)} a year after that. <b>That is about ${gbp0(up(pMid.total))} a month</b>, or about ${gbp0(up(pMid.net))} after ${RATES.pen.rel}% tax relief.</p>
<p>Growth makes a big difference. If the investments grow at ${pLo.g}% a year instead of ${pMid.g}%, the same income needs about <b>${gbp0(up(pLo.total))}</b> a month, and at ${pHi.g}% about <b>${gbp0(up(pHi.total))}</b>. Type these figures into the calculator above to see the same answers.</p>
</div>`;
/* pension with a work pension: a teacher aged 45 on 42,000 who has built up 9,000 a year so far, has 20,000 in other pensions and wants 30,000 a year from 65 (three years
   before her normal pension age), and the same teacher working on to her normal pension age */
const SA = 45,
  SR = 65,
  SW = 30000,
  SPOT = 20000,
  SPAY = 42000,
  SBUILT = 9000,
  SID = 'tps';
const SSPA = penSpa(SA, new Date().getFullYear());
const SNPA = Math.max(RATES.pen.schMin, SSPA);
const sch1 = penSch(SID, SPAY, SBUILT, SR - SA, RATES.pen.infl);
const sch2 = penSch(SID, SPAY, SBUILT, SNPA - SA, RATES.pen.infl);
const sBase = {
  age: SA,
  ret: SR,
  want: SW,
  pot: SPOT,
  sp: RATES.pen.sp,
  spa: SSPA,
  end: RATES.pen.end,
  grow: RATES.pen.grow,
  chg: RATES.pen.chg,
  infl: RATES.pen.infl,
  emp: 0,
  rel: RATES.pen.rel,
  pay: SPAY
};
const sWith = penCalc({ ...sBase, sch: sch1.total, schAge: SNPA });
const sWithout = penCalc({ ...sBase, sch: 0 });
const sLate = penCalc({ ...sBase, ret: SNPA, sch: sch2.total, schAge: SNPA });
const [sLo, sMid, sHi] = sWith.cols;
must(
  SSPA === 68 && SNPA === 68 && sWith.k0 === SNPA - SR && sWith.k1 === SNPA - SR,
  'the work pension example: State Pension age and normal pension age 68 for someone aged 45, so she stops work three years before both'
);
must(
  sLo.total > sMid.total &&
    sMid.total > sHi.total &&
    sHi.total > 0 &&
    sWithout.cols[1].total > 3 * sMid.total,
  'the work pension example: the three growth cases all need some saving, and the scheme makes a big difference'
);
must(
  sLate.cols.every((c) => c.total === 0) && sch2.total + sWith.spYr > SW && sch1.total + sWith.spYr > SW,
  'the work pension example: working on to the normal pension age, the scheme and the State Pension together pay more than she wants'
);
const penWorked2 = `<h2 id="example-work">Worked example with a work pension: a teacher who wants ${gbp0(SW)} a year</h2>
<div class="worked" data-ex-sch="${attr({ id: SID, age: SA, ret: SR, want: SW, pot: SPOT, pay: SPAY, built: SBUILT, spa: SSPA, scheme: Math.round(sch1.total), future: Math.round(sch1.future), need: Math.round(sMid.need), fv: Math.round(sMid.fv), build: Math.round(sMid.build), totals: sWith.cols.map((c) => up(c.total)), without: up(sWithout.cols[1].total), late: Math.round(sch2.total) })}">
<p>A teacher aged ${SA} in the ${RATES.pen.sch[SID].name} on ${gbp0(SPAY)} a year, who has built up ${gbp0(SBUILT)} a year of pension so far (it is on her statement) and has ${gbp0(SPOT)} in other pensions. She wants ${gbp0(SW)} a year before tax, in today’s money, and would like to retire at ${SR}. The usual figures are used, and her State Pension age is ${SSPA}.</p>
<table><tbody>
<tr><td>Pension from her scheme, paid from ${SNPA} (${gbp0(SBUILT)} built so far plus ${gbp0(sch1.future)} from the next ${SR - SA} years)</td><td>${gbp0(sch1.total)} a year</td></tr>
<tr><td>The State Pension, paid from ${SSPA}</td><td>${gbp0(sWith.spYr)} a year</td></tr>
<tr><td>Pot needed at ${SR}, to pay the whole ${gbp0(SW)} for the ${SNPA - SR} years before that (the middle case)</td><td>${gbp0(sMid.need)}</td></tr>
<tr><td>Her ${gbp0(SPOT)} grown to ${SR}</td><td>${gbp0(sMid.fv)}</td></tr>
<tr><td>Still to build</td><td>${gbp0(sMid.build)}</td></tr>
<tr class="tot"><td>Saving needed each month</td><td>${gbp0(up(sMid.total))}</td></tr>
</tbody></table>
<p>From ${SNPA} the scheme pension and the State Pension together (${gbp0(sch1.total + sWith.spYr)} a year) pay more than the ${gbp0(SW)} she wants, so her pot only has to pay for the ${SNPA - SR} years before that. <b>That is about ${gbp0(up(sMid.total))} a month</b> in the middle case, ${gbp0(up(sLo.total))} if growth is low and ${gbp0(up(sHi.total))} if it is high. Without the scheme pension it would be about <b>${gbp0(up(sWithout.cols[1].total))}</b> a month.</p>
<p>The age she stops work matters. If she kept working until ${SNPA}, her scheme pension would be ${gbp0(sch2.total)} a year and she would be <b>already covered</b>, with nothing more to save. A pension like this can usually be taken earlier with a reduction, which the calculator does not work out: ask your scheme for an estimate and try it under “Another pension”. Choose the ${RATES.pen.sch[SID].name} and type these figures into the calculator above to see the same answers.</p>
</div>`;
const penNext = `<h2>What next?</h2>
<p>Work out your ${A('income-tax', 'take-home pay')} to see what paying into a pension does to it, and put the monthly saving into the ${A('budget-planner', 'household budget planner')}. Still paying off a home? See what the mortgage costs each month on the ${A('mortgage-payment', 'mortgage payment calculator')}.</p>`;

const EXTRA = {
  'stamp-duty': stampWorked + '\n' + stampNext,
  'mortgage-payment': mortWorked + '\n' + mortNext,
  'buy-to-let': btlWorked + '\n' + btlNext,
  'income-tax': taxWorked + '\n' + taxNext,
  'pension-calculator': penWorked + '\n' + penWorked2 + '\n' + penNext,
  'mortgage-affordability': affWorked + '\n' + affNext,
  'budget-planner': budWorked + '\n' + budNext
};

const SC =
  '<span class="fine">Scotland and Wales have their own taxes, so this is not for properties there.</span>';
const PAGES = [
  {
    slug: 'stamp-duty',
    key: 'stamp',
    name: 'Stamp duty calculator',
    title: 'Stamp duty calculator: SDLT, LBTT and LTT | MySimpleDesk',
    desc: 'Work out stamp duty (SDLT), Scottish LBTT or Welsh LTT: home movers, first-time buyers, second homes and buy to let. Free, nothing to sign up for.',
    h1: 'Stamp duty calculator',
    lead: 'Work out the tax on a home in England, Northern Ireland, Scotland or Wales: stamp duty (SDLT), Scottish LBTT or Welsh LTT. See how it is worked out, slice by slice. Free, and nothing you type leaves your device.',
    form: `<label for="price">Purchase price<span class="ig"><i>£</i><input id="price" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 350000" autocomplete="off"></span></label>
<label for="country">Where is the property?<select id="country"><option value="eng">England or Northern Ireland</option><option value="sco">Scotland</option><option value="wal">Wales</option></select></label>
<label for="type">Who is buying?<select id="type"><option value="ftb">First-time buyer</option><option value="std">Moving home (the only home you own)</option><option value="extra">Additional property (second home or buy to let)</option><option value="company">A company buying a home</option></select></label>
<label class="chk" id="nonresrow" for="nonres"><input id="nonres" type="checkbox"> The buyer is not resident in the UK (England and Northern Ireland only)</label>`,
    info: `<h2>How stamp duty is worked out</h2>
<p>Stamp duty land tax is charged on <b>slices</b> of the price, not on the whole price. Each slice has its own rate, and you add them up. These are the rates for homes bought in England and Northern Ireland, completing on or after 1 April 2025.</p>
<table><thead><tr><th>Slice of the price</th><th>Standard rate</th></tr></thead><tbody><tr><td>Up to £125,000</td><td>0%</td></tr><tr><td>£125,001 to £250,000</td><td>2%</td></tr><tr><td>£250,001 to £925,000</td><td>5%</td></tr><tr><td>£925,001 to £1.5 million</td><td>10%</td></tr><tr><td>Over £1.5 million</td><td>12%</td></tr></tbody></table>
<h2>Scotland and Wales</h2>
<p><b>Scotland</b> charges Land and Buildings Transaction Tax (LBTT): 0% up to £145,000, 2% to £250,000, 5% to £325,000, 10% to £750,000 and 12% above. First-time buyers get a zero-rate band up to £175,000. Additional homes and homes bought by companies pay an extra 8% Additional Dwelling Supplement on the whole price.</p>
<p><b>Wales</b> charges Land Transaction Tax (LTT): 0% up to £225,000, 6% to £400,000, 7.5% to £750,000, 10% to £1.5 million and 12% above. There is no first-time buyer relief. Additional homes and homes bought by companies pay the higher rates: 5% up to £180,000, 8.5% to £250,000, 10% to £400,000, 12.5% to £750,000, 15% to £1.5 million and 17% above.</p>
<h2>England and Northern Ireland</h2>
<ul><li><b>First-time buyers</b> pay nothing up to £300,000 and 5% on the part between £300,001 and £500,000. Above £500,000 there is no relief and the standard rates apply to the whole price.</li>
<li><b>Additional homes</b> (second homes and buy to let) pay <b>5 percentage points more</b> on every slice.</li>
<li><b>Buyers not resident in the UK</b> pay a further <b>2 percentage points</b> on top.</li></ul>`,
    faqs: [
      [
        'Does this work for Scotland and Wales?',
        'Yes. Choose where the property is. Scotland charges Land and Buildings Transaction Tax (LBTT) and Wales charges Land Transaction Tax (LTT), with their own rates, reliefs and rules.'
      ],
      [
        'Who pays stamp duty and when?',
        'The buyer pays. It has to be paid, and a return filed, within 14 days of completion. Your solicitor or conveyancer normally does this for you and collects the money from you before completion.'
      ],
      [
        'Who counts as a first-time buyer?',
        'Everyone buying the property must never have owned a home anywhere in the world, and the price must be £500,000 or less. If one buyer has owned a home before, the relief is lost.'
      ],
      [
        'Is the answer a quote?',
        'No. It is a guide to help you plan. Reliefs, mixed-use properties, shared ownership, leasehold and other cases can change the figure, so your solicitor confirms the exact amount.'
      ]
    ],
    cta: 'Buying to let? Keep each property, its certificates, rent and reminders in one place.'
  },
  {
    slug: 'mortgage-payment',
    key: 'mortgage',
    name: 'Mortgage payment calculator',
    title: 'Mortgage payment calculator: monthly cost | MySimpleDesk',
    desc: 'Work out your monthly mortgage payment, repayment or interest only, and what a rate rise would add. Free, nothing to sign up for.',
    h1: 'Mortgage payment calculator',
    lead: 'See your monthly mortgage payment on a repayment and an interest-only mortgage, and what it would be if the rate went up. Free, and nothing you type leaves your device.',
    form: `<label for="amt">Mortgage amount<span class="ig"><i>£</i><input id="amt" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 250000" autocomplete="off"></span></label>
<label for="rate">Interest rate (% a year)<input id="rate" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 4.5" autocomplete="off"></label>
<div class="row2"><label for="years">Term: years<input id="years" type="number" step="1" min="0" inputmode="numeric" placeholder="e.g. 25" autocomplete="off"></label><label for="months">and months<input id="months" type="number" step="1" min="0" inputmode="numeric" placeholder="0" autocomplete="off"></label></div>`,
    info: `<h2>Repayment or interest only?</h2>
<p>With a <b>repayment</b> mortgage each monthly payment pays the interest and also pays off part of what you borrowed, so the mortgage is cleared at the end of the term.</p>
<p>With an <b>interest-only</b> mortgage you pay only the interest each month. The payments are lower, but you still owe the full amount at the end, and you need a plan to repay it, such as savings, an investment or selling the property.</p>
<h2>What affects your payment</h2>
<ul><li><b>The amount you borrow.</b> A larger loan means larger payments.</li><li><b>The interest rate.</b> A small change in rate makes a noticeable difference, which is why the table shows what would happen if the rate rose by 1, 2 or 3 percentage points.</li><li><b>The term.</b> A longer term lowers the monthly payment but you pay more interest overall.</li></ul>`,
    faqs: [
      [
        'How is the monthly payment worked out?',
        'The standard repayment formula is used, with the interest rate divided by 12 and compounded each month. Your lender may work it out slightly differently, for example by charging interest daily, so your real payment can differ by a small amount.'
      ],
      [
        'Does it include fees, insurance or a fixed-rate period?',
        'No. It works out the payment on the amount, rate and term you enter, as if the rate stayed the same for the whole term. Most mortgages have a fixed period, after which the rate changes.'
      ],
      [
        'What if I want to overpay?',
        'Overpaying reduces the amount you owe and the interest you pay. This calculator does not include overpayments, and many lenders limit how much you can overpay each year without a charge.'
      ],
      [
        'Is this advice?',
        'No. It is an illustration to help you understand the numbers. For advice on which mortgage suits you, speak to a qualified mortgage adviser.'
      ]
    ],
    cta: 'Advising clients on mortgages? Keep clients, cases and key dates in one place.'
  },
  {
    slug: 'mortgage-affordability',
    key: 'aff',
    name: 'Mortgage affordability calculator',
    title: 'Mortgage affordability calculator | MySimpleDesk',
    desc: 'A guide to how much a lender might offer from your income, with the monthly payment and a check if rates rise. Free, nothing to sign up for.',
    h1: 'Mortgage affordability calculator',
    lead: 'A guide to how much you might be able to borrow from your income and debts, with the monthly payment and what it would be if rates rose. Free, and nothing you type leaves your device.',
    form: `<label for="inc1">Your income before tax (a year)<span class="ig"><i>£</i><input id="inc1" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 50000" autocomplete="off"></span><span class="hint">Your basic pay. If you are self-employed, your average yearly profit.</span></label>
<label for="inc2">Second applicant’s income (a year, optional)<span class="ig"><i>£</i><input id="inc2" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 30000" autocomplete="off"></span><span class="hint">Leave empty if you are buying alone.</span></label>
<label for="debts">Monthly debts (optional)<span class="ig"><i>£</i><input id="debts" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 300" autocomplete="off"></span><span class="hint">Loan, car finance, credit card payments and childcare, each month.</span></label>
<label for="dep">Deposit (optional)<span class="ig"><i>£</i><input id="dep" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 25000" autocomplete="off"></span><span class="hint">To see the price of home it could buy.</span></label>
<label for="rate">Interest rate (% a year, optional)<input id="rate" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 4.5" autocomplete="off"><span class="hint">To see the monthly payments.</span></label>
<label for="years">Term (years)<input id="years" type="number" step="1" min="0" inputmode="numeric" value="25" autocomplete="off"></label>`,
    info: `<h2>How much can I borrow?</h2>
<p>Most lenders work from your income. Many lend around <b>${RATES.aff.lo} to ${RATES.aff.mid} times</b> your yearly income before tax, and some lend up to <b>${RATES.aff.hi} times</b> or more for certain borrowers, such as higher earners or people with a bigger deposit. This calculator shows ${RATES.aff.lo}, ${RATES.aff.mid} and ${RATES.aff.hi} times as a lower, a typical and a higher figure. With two applicants, the two incomes are added together.</p>
<h2>Why this is only a guide</h2>
<p>Every lender runs its own affordability rules, so a calculator cannot match them. Lenders look at:</p>
<ul><li><b>What counts as income.</b> Basic pay is usually counted in full. Bonus, overtime, commission, self-employed profit, contract work and benefits are each treated differently from lender to lender.</li>
<li><b>Your debts and spending.</b> Loans, car finance, credit cards and childcare are taken off, and lenders estimate your living costs using their own model.</li>
<li><b>A stress test.</b> They check that you could still pay if the interest rate went up, using a test rate higher than the one you will actually pay.</li>
<li><b>Your credit record, the deposit and the property.</b> These can change the amount, the rate, or whether a lender will lend at all.</li></ul>
<p>So the same person can get quite different answers from different lenders, and the more complicated the case, the wider the gap. A mortgage adviser can compare lenders for you, and only a lender’s own offer is certain.</p>
<h2>How the debts are handled</h2>
<p>Money you pay each month on debts cannot also go on a mortgage. The calculator works out how much a mortgage payment of that size would borrow at a test rate (your interest rate plus ${RATES.aff.add} points, or ${RATES.aff.test}% if you leave the rate empty) over the term, and takes that off each figure. Lenders do it differently, so treat it as a rough guide.</p>
<h2>The monthly check</h2>
<p>Add an interest rate to see the monthly payment on a repayment mortgage, what it would be if the rate rose by ${RATES.aff.add} points, and how much of your take-home pay it takes. Take-home pay uses the 2026/27 income tax and National Insurance rates for England, Wales and Northern Ireland.</p>`,
    faqs: [
      [
        'How much can I borrow for a mortgage?',
        'Many lenders lend around 4 to 4.5 times your yearly income before tax, and some lend up to 5.5 times or more, for example to higher earners or people with a bigger deposit. What you are actually offered depends on your debts, your spending, the type of income you have and your credit record.'
      ],
      [
        'How accurate is a mortgage affordability calculator?',
        'It is a ballpark, never a decision. Every lender sets its own income multiple, decides how to count bonus and self-employed income, estimates your living costs its own way and stress-tests the payment at its own rate. For a plain employed buyer with no debts, many lenders land near the same figure, so a calculator is a fair guide. The more complicated the case, the wider the gap between lenders.'
      ],
      [
        'Do debts and credit cards affect how much I can borrow?',
        'Yes. Lenders add up what you pay each month on loans, car finance, credit cards and childcare and take it off what you can afford. Paying debts down before you apply can raise what a lender will offer.'
      ],
      [
        'Does a bigger deposit mean I can borrow more?',
        'Not directly: the amount you can borrow depends mainly on your income. A bigger deposit lets you buy a more expensive home with the same loan, and a smaller loan compared with the price can get you a better interest rate.'
      ],
      [
        'What is the stress test?',
        'Lenders check that you could still afford the payments if the interest rate went up, using a test rate higher than the one you will pay. This calculator shows the payment at your rate and at 3 points higher, so you can see the effect for yourself.'
      ],
      [
        'Is this advice?',
        'No. It is a guide to help you plan, not a mortgage offer or advice. For what lenders would really offer you, speak to a qualified mortgage adviser.'
      ]
    ],
    fine: `Lender figures last checked on <span id="checked">${RATES.aff.checked}</span>. This calculator is a guide to help you plan and is not a mortgage offer, an illustration or financial advice. Every lender sets its own rules, so speak to a qualified mortgage adviser about what you could really borrow.`,
    cta: 'Advising clients on mortgages? Keep clients, cases and key dates in one place.'
  },
  {
    slug: 'buy-to-let',
    key: 'btl',
    name: 'Buy to let calculator',
    title: 'Buy to let calculator: rent cover and deposit | MySimpleDesk',
    desc: 'Work out rental yield, lender rent cover (ICR), the deposit you need, total funds and monthly cash flow on a buy to let. Free, nothing to sign up for.',
    h1: 'Buy to let calculator',
    lead: 'Work out the rental yield, whether the rent passes a lender’s rent cover test, the total cash to buy and what is left each month, or use the deposit calculator tab to see how much deposit you need. Free, and nothing you type leaves your device.',
    before: `<div class="tabbar" role="tablist" aria-label="Buy to let tools"><button type="button" role="tab" id="tabBtl" aria-selected="true" aria-controls="out">Buy to let calculator</button><button type="button" role="tab" id="tabDep" aria-selected="false" tabindex="-1" aria-controls="out">Buy to let deposit calculator</button></div>
<div class="modebar" role="group" aria-label="Version of the calculator"><button type="button" id="modeSimple" aria-pressed="true">Simple calculator</button><button type="button" id="modeAdv" aria-pressed="false">Advanced calculator</button></div>
<p class="modenote" data-t="btl">The Simple calculator needs just a few figures and uses the usual assumptions for the rest. The Advanced calculator lets you set the mortgage, the lender’s test, the costs of buying and the running costs yourself.</p>
<p class="modenote" data-t="dep">The Simple calculator needs only the price: it works out a ${RATES.btl.dep}% deposit, then adds the stamp duty and the usual fees. The Advanced calculator lets you change the deposit percentage, where the property is, who is buying and each cost.</p>`,
    form: `<label for="price">Purchase price<span class="ig"><i>£</i><input id="price" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 200000" autocomplete="off"></span></label>
<label for="dep" data-t="btl">Deposit<span class="ig"><i>£</i><input id="dep" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 50000" autocomplete="off"></span><span class="hint">Not sure? The Buy to let deposit calculator tab works it out.</span></label>
<label for="rent" data-t="btl">Rent each month<span class="ig"><i>£</i><input id="rent" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 1000" autocomplete="off"></span></label>
<label for="rate" data-t="btl">Interest rate (% a year)<input id="rate" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 5" autocomplete="off"></label>
<label for="kind" class="adv" data-t="btl">Mortgage type<select id="kind"><option value="io">Interest only</option><option value="rep">Repayment</option></select></label>
<label for="years" class="adv" data-t="btl">Term (years)<input id="years" type="number" step="1" min="0" inputmode="numeric" placeholder="e.g. 25" autocomplete="off"><span class="hint">Only needed for a repayment mortgage.</span></label>
<label for="cover" class="adv" data-t="btl">Rent cover the lender wants (%)<input id="cover" type="number" step="any" min="0" inputmode="decimal" value="125" autocomplete="off"><span class="hint">Usually 125 for a limited company or basic-rate taxpayer, and 140 to 145 for a higher-rate taxpayer.</span></label>
<label for="test" class="adv" data-t="btl">Lender’s test rate (% a year, optional)<input id="test" type="number" step="any" min="0" inputmode="decimal" placeholder="Usual rule" autocomplete="off"><span id="testhint" class="hint"></span></label>
<label for="dpct" class="adv" data-t="dep">Deposit (% of the price)<input id="dpct" type="number" step="any" min="0" max="100" inputmode="decimal" value="${RATES.btl.dep}" autocomplete="off"><span class="hint">Usually ${RATES.btl.dep} for buy to let, because most lenders lend up to 75%. A few lenders and products allow less.</span></label>
<h3 class="fgroup adv">Costs of buying</h3>
<label for="country" class="adv">Where is the property?<select id="country"><option value="eng">England or Northern Ireland</option><option value="sco">Scotland</option><option value="wal">Wales</option></select></label>
<label for="buyer" class="adv">Who is buying?<select id="buyer"><option value="extra">I own another home</option><option value="company">A limited company</option><option value="std">I own no other property</option></select></label>
<label for="legal" class="adv">Legal costs<span class="ig"><i>£</i><input id="legal" type="number" step="any" min="0" inputmode="decimal" value="${BUY.legal}" autocomplete="off"></span><span class="hint">Conveyancing for the purchase.</span></label>
<label for="adv" class="adv">Adviser fee<span class="ig"><i>£</i><input id="adv" type="number" step="any" min="0" inputmode="decimal" value="${BUY.adviser}" autocomplete="off"></span><span class="hint">Usually £600 to £800.</span></label>
<label for="val" class="adv">Valuation fee<span class="ig"><i>£</i><input id="val" type="number" step="any" min="0" inputmode="decimal" value="${BUY.valuation}" autocomplete="off"></span><span class="hint">Usually £200 to £400.</span></label>
<label for="bother" class="adv">Other costs of buying (optional)<span class="ig"><i>£</i><input id="bother" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 999" autocomplete="off"></span><span class="hint">Mortgage arrangement fee, survey, furniture, repairs before letting.</span></label>
<label class="chk adv" id="nonresrow" for="nonres"><input id="nonres" type="checkbox"> The buyer is not resident in the UK (England and Northern Ireland only)</label>
<h3 class="fgroup adv" data-t="btl">Running the property (optional)</h3>
<label for="agent" class="adv" data-t="btl">Letting agent fee (% of rent)<input id="agent" type="number" step="any" min="0" max="100" inputmode="decimal" placeholder="e.g. 10" autocomplete="off"></label>
<label for="costs" class="adv" data-t="btl">Running costs each year<span class="ig"><i>£</i><input id="costs" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 1200" autocomplete="off"></span><span class="hint">Insurance, repairs, service charge, ground rent.</span></label>
<label for="voids" class="adv" data-t="btl">Empty weeks each year<input id="voids" type="number" step="any" min="0" max="52" inputmode="decimal" placeholder="e.g. 2" autocomplete="off"></label>`,
    info: `<h2>Two calculators on this page</h2>
<p>The <b>Buy to let calculator</b> tab works out the rental yield, whether the rent passes a lender’s rent cover test, the total cash to buy and what is left each month. The <b>Buy to let deposit calculator</b> tab works out how much deposit you need and the total cash to buy from the price alone. Each has a <b>Simple calculator</b> and an <b>Advanced calculator</b>, and the price you type is kept when you change tab.</p>
<h2 id="deposit">How much deposit do I need?</h2>
<p>Most buy to let lenders lend up to 75% of the price, so they want a <b>${RATES.btl.dep}% deposit</b>. Open the <b>Buy to let deposit calculator</b> tab and type the price. It does the sum for you: ${RATES.btl.dep}% of the price, plus the stamp duty and the other costs of buying (legal costs, the adviser’s fee and the valuation fee), gives the total cash you need. Nothing else is needed.</p>
<p>The rent can change the answer. The loan also has to be small enough for the rent to pass the lender’s rent cover test, so if the rent is low you may need more than ${RATES.btl.dep}% down. Type your deposit, the rent and the interest rate on the <b>Buy to let calculator</b> tab and it tells you whether the rent passes, and how much more deposit it would need if it does not.</p>
<h2>Simple calculator or Advanced calculator</h2>
<p>On the <b>Buy to let calculator</b> tab, the <b>Simple calculator</b> gives a quick answer from four figures: the price, your deposit, the rent and the interest rate. It assumes an interest-only mortgage on an additional home in England, the usual lender test and typical fees. The <b>Advanced calculator</b> lets you change all of that: repayment or interest only, the rent cover and test rate your lender uses, where the property is and who is buying, each fee, and your running costs.</p>
<p>On the <b>Buy to let deposit calculator</b> tab, the <b>Simple calculator</b> needs only the price. The <b>Advanced calculator</b> lets you change the deposit percentage, where the property is, who is buying and each cost of buying.</p>
<h2>What the calculator shows</h2>
<ul><li><b>Gross yield</b> is a year’s rent divided by the price. <b>Net yield</b> first takes off empty weeks, your letting agent’s fee and your other yearly costs. Neither includes the mortgage.</li>
<li><b>Rent cover</b> (lenders also call it ICR, short for interest cover ratio) tests whether the rent is comfortably more than the mortgage interest. The lender works the interest out at a higher <b>test rate</b> than the real one, in case rates rise.</li>
<li><b>Total funds needed</b> is the deposit plus the costs of buying: stamp duty (at the additional-property rates, or as a company), legal costs, the adviser’s fee, the valuation fee and anything else you add.</li>
<li><b>Cash flow</b> is what is left each month after costs and the real mortgage payment, before tax.</li></ul>
<h2>How rent cover is worked out</h2>
<p>Rent cover is the yearly rent divided by the yearly interest at the test rate, shown as a percentage. If the rent is £12,000 a year and the interest at the test rate is £10,500, the cover is 114%.</p>
<p>Lenders usually want the cover to reach a set figure: often 125% for a limited company or a basic-rate taxpayer, and 140% to 145% for a higher-rate taxpayer. A common test rate for a 2-year fixed rate is the higher of 5.5% and the mortgage rate plus 2 percentage points. Some lenders use a lower test rate on longer fixed rates, so you can type in your lender’s own.</p>
<p>If the rent falls short, there are two ways out: borrow less, which means a bigger deposit, or find more rent. The calculator shows both figures.</p>
<h2>What lenders look at that this does not</h2>
<ul><li>Your own income. Some lenders let it top up weak rent (called top slicing).</li><li>The type of property, how many properties you already let, the size of the loan, a minimum income and your credit history.</li></ul>
<p>Each lender has its own rules, so check with the lender or a mortgage adviser before you rely on the answer.</p>`,
    faqs: [
      [
        'How much deposit do I need for a buy to let?',
        'Usually 25% of the price, because most buy to let lenders lend up to 75%. A few lenders and products allow a smaller deposit. Open the Buy to let deposit calculator tab and type the price: it works out 25% of the price, then adds the stamp duty and the other costs of buying to show the total cash you need.'
      ],
      [
        'Why might I need more than a 25% deposit?',
        'Because the rent has to pass the lender’s rent cover test. The lender works out the interest on the loan at a higher test rate than the real one and wants the rent to cover it by 125% to 145%. If the rent is low for the price, the loan must be smaller, so the deposit is bigger. The Buy to let calculator tab shows how much more deposit the rent needs.'
      ],
      [
        'What is the difference between the Simple calculator and the Advanced calculator?',
        'On the Buy to let calculator tab, the Simple calculator needs the price, your deposit, the rent and the interest rate, and uses the usual assumptions for everything else: an interest-only mortgage, a property in England bought as an additional home, 125% rent cover at the usual test rate and typical fees. The Advanced calculator lets you change each of those and add your letting agent’s fee, running costs and empty weeks. On the Buy to let deposit calculator tab, the Simple calculator needs only the price, and the Advanced calculator lets you change the deposit percentage and the costs of buying. Whatever you type in the Advanced calculator is kept if you switch to the Simple calculator and back, but the Simple calculator does not use it.'
      ],
      [
        'What is rent cover (ICR)?',
        'It is a test lenders use for buy to let mortgages. They compare the rent with the mortgage interest, worked out at a higher test rate than the real one, and want the rent to be a set percentage of it, usually between 125% and 145%.'
      ],
      [
        'Why does the lender use a higher rate than my mortgage rate?',
        'To check the rent would still cover the interest if rates rose. A common rule for a 2-year fixed rate is the higher of 5.5% and the mortgage rate plus 2 percentage points. Lenders differ, so you can type in your lender’s test rate.'
      ],
      [
        'Does it include tax, stamp duty or the cost of buying?',
        'No. A second home or buy to let pays extra stamp duty: use the stamp duty calculator. Tax on rental profit depends on how you own the property. A person who owns in their own name cannot deduct all the mortgage interest from the rent, so speak to an accountant.'
      ],
      [
        'What is in the total funds figure?',
        'The deposit, the stamp duty (or Scottish LBTT or Welsh LTT), legal costs, the adviser’s fee, the valuation fee and any other costs you add. The fees start at typical figures, £2,000 for legal costs, £700 for the adviser and £300 for the valuation, so change them to match your quotes. A mortgage arrangement fee, a survey, furniture and repairs before letting are not in unless you add them under other costs of buying.'
      ],
      [
        'Can my own income make up the rent cover?',
        'Some lenders allow it, which is called top slicing. This calculator does not. It shows what the rent on its own supports.'
      ],
      [
        'Is this advice or a mortgage offer?',
        'No. It is an illustration to help you plan. A lender decides what it will lend, and a qualified mortgage adviser can tell you which mortgage suits you.'
      ]
    ],
    fine: `Typical lender tests last checked on <span id="checked">${RATES.btl.checked}</span>. This calculator is a guide to help you plan and is not tax, legal or financial advice. Lenders set their own rent cover and test rate, so check with the lender or a qualified adviser before you rely on it.`,
    cta: 'Let out property? Keep each property, its tenancy, certificates and rent reminders in one place.'
  },
  {
    slug: 'income-tax',
    key: 'pay',
    name: 'Income tax calculator',
    title: 'Income tax calculator 2026/27: take-home pay | MySimpleDesk',
    desc: 'Work out income tax, National Insurance and take-home pay for 2026/27, with tax code and student loan. Employed or self-employed. Free.',
    h1: 'Income tax calculator',
    lead: 'Work out your income tax and National Insurance for the 2026/27 tax year, and see what you keep after pension and any student loan, if you are employed or self-employed. Free, and nothing you type leaves your device.',
    form: `<label for="kind">You are<select id="kind"><option value="emp">Employed</option><option value="self">Self-employed (sole trader)</option></select></label>
<label for="gross">Yearly pay before tax<span class="ig"><i>£</i><input id="gross" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 40000" autocomplete="off"></span><span class="hint">For self-employed people, your yearly profit after business expenses.</span></label>
<label for="pen"><span id="penLbl">Pension contribution (% of pay)</span><input id="pen" type="number" step="any" min="0" max="100" inputmode="decimal" placeholder="0" autocomplete="off"></label>
<label for="code">Tax code (optional)<input id="code" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. 1257L" aria-describedby="codeMsg"><span class="hint">Leave empty to use the standard code, 1257L. It is on your payslip.</span><span id="codeMsg" class="err" role="alert"></span></label>
<label for="loan">Student loan<select id="loan"><option value="">No student loan</option><option value="p1">Plan 1</option><option value="p2">Plan 2</option><option value="p4">Plan 4 (Scotland)</option><option value="p5">Plan 5</option></select></label>
<label class="chk" for="pgl"><input id="pgl" type="checkbox"> I also have a postgraduate loan</label>
<div id="sacRow"><label for="sac">How is the pension paid?<select id="sac"><option value="net">Taken from pay before tax (net pay)</option><option value="sac">Salary sacrifice</option></select></label></div>
<span class="fine">For England, Wales and Northern Ireland. Scotland has different income tax bands, so the result there would differ.</span>`,
    info: `<h2>What comes off your pay</h2>
<table><thead><tr><th>Tax year 2026/27</th><th>Amount</th></tr></thead><tbody><tr><td>Personal allowance (tax-free)</td><td>£12,570</td></tr><tr><td>Basic rate 20%</td><td>on the next £37,700</td></tr><tr><td>Higher rate 40%</td><td>up to £125,140</td></tr><tr><td>Additional rate 45%</td><td>over £125,140</td></tr><tr><td>Employee National Insurance</td><td>8% from £12,570 to £50,270, then 2%</td></tr><tr><td>Self-employed Class 4 National Insurance</td><td>6% from £12,570 to £50,270, then 2%</td></tr></tbody></table>
<p>The personal allowance is reduced by £1 for every £2 of income over £100,000, and is gone completely at £125,140. That is why earning between £100,000 and £125,140 is taxed at an effective rate of about 60%.</p>
<h2>What this calculator leaves out</h2>
<ul><li>Other income such as savings, dividends or rent, benefits in kind, Scottish income tax bands.</li><li>For the self-employed: Class 2 National Insurance (no longer charged for most people), and payments on account.</li></ul>`,
    faqs: [
      [
        'What is the difference between net pay and salary sacrifice for a pension?',
        'With net pay, your pension contribution is taken before income tax, so you save tax but still pay National Insurance on the full amount. With salary sacrifice you give up part of your salary, so you save both tax and National Insurance. Check with your employer which one your scheme uses.'
      ],
      [
        'Why is my real pay slightly different?',
        'Payroll uses your tax code, pay periods and any other income or deductions, such as student loans. This calculator assumes a standard tax code (1257L) and no other income, so treat it as a close guide.'
      ],
      [
        'Does it work for Scotland?',
        'No. Scotland sets its own income tax rates and bands, so the tax would be different. National Insurance is the same everywhere in the UK.'
      ],
      [
        'How is self-employed tax different?',
        'You pay income tax on your profit and Class 4 National Insurance on profits over £12,570. You pay it through your yearly Self Assessment tax return rather than from a payslip, so it helps to set money aside as you earn.'
      ]
    ],
    cta: 'Self-employed? Keep your jobs, customers, quotes, invoices and receipts in one place.'
  },
  {
    slug: 'pension-calculator',
    key: 'pen',
    name: 'Pension calculator',
    title: 'Pension calculator: how much to save a month | MySimpleDesk',
    desc: 'See how much to save each month for the retirement income you want. Counts the State Pension and NHS, teachers’, civil service and council pensions. Free.',
    h1: 'Pension calculator',
    lead: 'Say how much income you want in retirement, and see how much to pay into your pension each month to get there, with the State Pension counted, and your NHS, teachers’, civil service or council pension if you have one. Everything is in today’s money. Free, and nothing you type leaves your device.',
    before: `<div class="modebar" role="group" aria-label="Version of the calculator"><button type="button" id="modeSimple" aria-pressed="true">Simple calculator</button><button type="button" id="modeAdv" aria-pressed="false">Advanced calculator</button></div>
<p class="modenote">The Simple calculator needs just your age, the age you want to retire, the income you want and what you have saved, and uses the usual assumptions for the rest. If you are in the NHS, teachers’, civil service or local government pension, it also asks for your pay. The Advanced calculator lets you change the growth, charges, inflation, State Pension and tax relief, add your employer’s payments, and set the age your work pension starts.</p>`,
    form: `<label for="age">Your age now<input id="age" type="number" step="1" min="16" max="84" inputmode="numeric" placeholder="e.g. 40" autocomplete="off"></label>
<label for="ret">Age you want to retire<input id="ret" type="number" step="1" min="17" max="85" inputmode="numeric" placeholder="e.g. 67" autocomplete="off"></label>
<div class="amtrow"><label for="want" class="amtl">Pension income you want</label><span class="ig"><i>£</i><input id="want" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 20000" autocomplete="off"></span><span class="per"><label for="per" class="sr">How often</label><select id="per"><option value="y">a year</option><option value="m">a month</option></select></span><span class="hint">Before tax, in today’s money.</span></div>
<label for="pot">Pension savings you have now (optional)<span class="ig"><i>£</i><input id="pot" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 30000" autocomplete="off"></span><span class="hint">All your pension pots added together, but not a work pension that pays a set income (choose that below). Leave empty if you have none.</span></label>
<h3 class="fgroup">Your work pension (optional)</h3>
<label for="sch">Are you in one of these pension schemes?<select id="sch"><option value="" selected>No, or not sure</option>${Object.keys(
      RATES.pen.sch
    )
      .map((k) => '<option value="' + k + '">' + RATES.pen.sch[k].label + '</option>')
      .join(
        ''
      )}<option value="other">Another pension that pays a set amount for life</option></select><span class="hint">These schemes pay an income for life that depends on your pay and how long you are in them. Choose yours and the calculator counts it, so you only save for the rest.</span></label>
<p id="schinfo" class="schinfo" role="note"></p>
<label for="spay" class="sch-n">Your pay before tax (a year)<span class="ig"><i>£</i><input id="spay" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 40000" autocomplete="off"></span><span class="hint">Your pay in the scheme, before tax. The pension you build from now on is worked out from it.</span></label>
<label for="sbuilt" class="sch-n">Pension you have built up so far (a year, optional)<span class="ig"><i>£</i><input id="sbuilt" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 5000" autocomplete="off"></span><span class="hint">From your latest annual benefit statement: the yearly pension built up to date, not the amount projected to retirement. Leave empty if you joined recently or do not know.</span></label>
<label for="sage" class="sch-n adv">Age the scheme pension starts (optional)<input id="sage" type="number" step="1" min="0" max="100" inputmode="numeric" placeholder="Your State Pension age" autocomplete="off"><span class="hint">Leave empty to use your State Pension age. Older parts of these schemes may pay from 60 or 65: check your statement.</span></label>
<label for="ofix" class="sch-o">Yearly pension it will pay<span class="ig"><i>£</i><input id="ofix" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 8000" autocomplete="off"></span><span class="hint">The yearly amount your statement shows, before tax, in today’s money. Add them together if you have more than one.</span></label>
<label for="oage" class="sch-o">Age it starts (optional)<input id="oage" type="number" step="1" min="0" max="100" inputmode="numeric" placeholder="Your State Pension age" autocomplete="off"><span class="hint">Leave empty to use your State Pension age.</span></label>
<h3 class="fgroup adv">Your pay and your employer</h3>
<label for="pay" class="adv">Your pay before tax (a year, optional)<span class="ig"><i>£</i><input id="pay" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 40000" autocomplete="off"></span><span class="hint">Only used to show the saving as a share of your pay.</span></label>
<label for="emp" class="adv">Your employer pays in (a month, optional)<span class="ig"><i>£</i><input id="emp" type="number" step="any" min="0" inputmode="decimal" placeholder="e.g. 100" autocomplete="off"></span><span class="hint">It counts towards the total, and the calculator shows how much of it you add.</span></label>
<label for="rel" class="adv">Tax relief on what you pay in<select id="rel"><option value="20" selected>20% (basic rate)</option><option value="40">40% (higher rate)</option><option value="45">45% (additional rate)</option><option value="0">None</option></select><span class="hint">Only used for what the saving costs you. Scotland’s rates are a little different.</span></label>
<h3 class="fgroup adv">State Pension</h3>
<label for="sp" class="adv">State Pension (a week)<span class="ig"><i>£</i><input id="sp" type="number" step="any" min="0" inputmode="decimal" value="${RATES.pen.sp.toFixed(2)}" autocomplete="off"></span><span class="hint">The full new State Pension for ${RATES.pen.taxYear}. Put 0 if you do not expect any.</span></label>
<label for="spa" class="adv">State Pension age (optional)<input id="spa" type="number" step="1" min="0" max="80" inputmode="numeric" placeholder="Worked out from your age" autocomplete="off"><span class="hint">Check yours on GOV.UK.</span></label>
<h3 class="fgroup adv">Growth, charges and length</h3>
<label for="grow" class="adv">Growth (% a year, before charges)<input id="grow" type="number" step="any" min="-10" max="30" inputmode="decimal" value="${RATES.pen.grow}" autocomplete="off"><span class="hint">The middle case. The table also shows ${RATES.pen.spread} points lower and higher.</span></label>
<label for="chg" class="adv">Charges (% a year)<input id="chg" type="number" step="any" min="0" max="10" inputmode="decimal" value="${RATES.pen.chg}" autocomplete="off"><span class="hint">Fund and provider charges come off the growth.</span></label>
<label for="infl" class="adv">Inflation (% a year)<input id="infl" type="number" step="any" min="-5" max="20" inputmode="decimal" value="${RATES.pen.infl}" autocomplete="off"><span class="hint">Keeps everything in today’s money. The Bank of England aims for 2%.</span></label>
<label for="end" class="adv">Income should last until age<input id="end" type="number" step="1" min="0" max="120" inputmode="numeric" value="${RATES.pen.end}" autocomplete="off"><span class="hint">A long retirement is safer to plan for than a short one.</span></label>`,
    info: `<h2>How the answer is worked out</h2>
<ol><li><b>The income you want</b> is paid every year from the age you retire until the age you choose (${RATES.pen.end} in the Simple calculator).</li>
<li><b>The State Pension</b> counts once it starts, so your pension pot only has to pay the rest. Until then, the pot pays all of it.</li>
<li><b>A work pension</b>, if you choose one, counts in the same way from the age it starts.</li>
<li><b>The pot you need</b> when you retire is the amount that, while it carries on growing, pays that income for that long.</li>
<li><b>What you have saved already</b> keeps growing until you retire, and the monthly saving covers the gap.</li></ol>
<p>Everything is in today’s money. Growth is worked out after charges and after inflation, so the pot you need and the saving are in the same money you spend now. That means the saving rises each year with inflation. If you pay the same cash amount every month and never increase it, you would need to start with more.</p>
<h2>How much income do I want?</h2>
<p>Think about what you spend each month now, and what would change when you stop work: a mortgage that has been paid off, and no travel to work, but perhaps more on travel and hobbies. The Pensions and Lifetime Savings Association publishes “Retirement Living Standards” that show what different yearly incomes could pay for. Put the figure in as today’s money, and the calculator works out the rest.</p>
<h2>Low, middle and high growth</h2>
<p>Nobody knows what investments will do, so the table shows three cases: the growth you chose (${RATES.pen.grow}% a year in the Simple calculator) and ${RATES.pen.spread} points lower and higher (${RATES.pen.grow - RATES.pen.spread}% and ${RATES.pen.grow + RATES.pen.spread}%). The same income needs far more saving if growth is low, so it is worth looking at all three. Investments can fall as well as rise, and nothing here is guaranteed.</p>
<h2>The State Pension</h2>
<p>The full new State Pension is ${gbp(RATES.pen.sp)} a week in ${RATES.pen.taxYear} (${gbp0(RATES.pen.sp * 52)} a year). You need enough years of National Insurance to get the full amount, usually 35, so <a href="https://www.gov.uk/check-state-pension" rel="noopener">check your own State Pension forecast on GOV.UK</a>. It is paid from your <a href="https://www.gov.uk/state-pension-age" rel="noopener">State Pension age</a>, which depends on when you were born: 66 if you were born before 6 April 1960, 67 if you were born from 6 March 1961 to 5 April 1977, and 68 if you were born on or after 6 April 1978, with some months added for people born in between. The Simple calculator works it out from your age, and the Advanced calculator lets you type yours. The government reviews the age from time to time, so it could change for younger people.</p>
<h2 id="work-pensions">Work pensions: NHS, teachers’, civil service and local government</h2>
<p>If you work for the NHS, a school, the civil service or a council, you probably have a pension that pays an income for life, and it may cover a big part of what you want. Choose your scheme under “Your work pension” and the calculator counts it, so you only save for the rest.</p>
<div class="tw" tabindex="0" role="region" aria-label="How the four work pensions build up"><table><thead><tr><th>Scheme</th><th>Built up each year</th><th>Increased each year while you work</th></tr></thead><tbody>${Object.keys(
      RATES.pen.sch
    )
      .map((k) => {
        const q = RATES.pen.sch[k];
        return (
          '<tr><td>' +
          q.label +
          '</td><td>' +
          q.txt +
          ' of your pay</td><td>Inflation' +
          (q.rev > 0 ? ' plus ' + q.rev + '%' : '') +
          '</td></tr>'
        );
      })
      .join('')}</tbody></table></div>
<p>In all four the pension is paid from your State Pension age, and never before age ${RATES.pen.schMin}. These are “career average” schemes: each year you build up a slice of pension from that year’s pay, and the slices are increased each year so they keep up with prices (the Consumer Prices Index, CPI). By 1 April 2022 everyone still working in them was building pension this way. Some members also have older “final salary” pension from before then, which is why the pension you have built up so far is best taken from your latest annual benefit statement.</p>
<h3>How the calculator counts it</h3>
<ul><li><b>What you have built up so far</b> is the figure you type in. It is kept as it is, with no extra increase.</li>
<li><b>What you will build from now on</b> is your pay times the rate above, for each year until you retire. Each year’s slice is then increased every year after it by inflation plus the extra in the table. Your pay is taken as staying the same in today’s money, so pay rises above inflation and promotions are not counted.</li>
<li><b>The pension is counted from its normal pension age</b>, which is your State Pension age (never under ${RATES.pen.schMin}), and it goes up with inflation once it is being paid. If you stop work before then, your pot pays the whole income until it starts.</li>
<li><b>Taking it earlier</b> is usually possible with a reduction, which the calculator does not work out. Ask your scheme for an estimate at the age you want, then type it under “Another pension” to compare.</li>
<li><b>Not included:</b> lump sums from the older parts of the schemes, extra pension you have bought, and what you pay into the scheme from your pay.</li></ul>
<h3>Your State Pension may be lower</h3>
<p>Most public service pensions were “contracted out” of the additional State Pension until 6 April 2016, and that can make your State Pension lower than the full amount. <a href="https://www.gov.uk/new-state-pension/youve-been-in-a-workplace-personal-or-stakeholder-pension" rel="noopener">GOV.UK explains how</a>, and you can <a href="https://www.gov.uk/check-state-pension" rel="noopener">check your own forecast</a> and type the weekly figure into the Advanced calculator.</p>
<p>The NHS, teachers’ and local government schemes are run separately in Scotland and Northern Ireland, and the Northern Ireland civil service has its own scheme. They work in a similar way but with their own details, so choose “Another pension” and type the yearly amount from your statement. The same goes for the police, fire and armed forces schemes. The rates above were last checked on ${RATES.pen.schChecked} against the schemes’ own websites and rules: <a href="https://www.nhsbsa.nhs.uk/information-about-nhs-pensions/about-nhs-pension-scheme" rel="noopener">NHS Pensions</a>, <a href="https://www.teacherspensions.co.uk/members/working-life/paying-in/how-your-pension-is-made-up" rel="noopener">Teachers’ Pensions</a>, <a href="https://www.civilservicepensionscheme.org.uk/knowledge-centre/pension-schemes/alpha-scheme-guide/alpha-scheme-guide-general-information-section-01/building-up-your-benefits-section-01b/" rel="noopener">Civil Service Pensions</a> and the <a href="https://www.legislation.gov.uk/uksi/2013/2356" rel="noopener">Local Government Pension Scheme Regulations</a>.</p>
<h2>Tax</h2>
<p>The income is before tax. Pension income is taxed like other income, and most people have a tax-free Personal Allowance (${gbp0(RATES.pa)} in ${RATES.pen.taxYear}). Most people can take up to 25% of their pension pot tax-free, and this calculator does not use that. Paying into a pension usually gets tax relief, so it costs you less than the amount that goes into the pension, and the calculator shows both.</p>
<h2>What this does not include</h2>
<ul><li><b>Tax</b> on the income you take.</li>
<li><b>Other income</b>, such as rent, savings or a partner’s pension. Only the State Pension and the work pension you choose are counted.</li>
<li><b>An annuity.</b> The calculator works as if you draw an income from the pot until the age you choose. An annuity pays for life, and what it pays depends on the rates when you buy it.</li>
<li><b>Fees for advice</b>, or changes to the rules.</li></ul>
<p>Free, impartial guidance on pensions is available from <a href="https://www.moneyhelper.org.uk/" rel="noopener">MoneyHelper</a>, and a regulated financial adviser can look at your whole picture.</p>`,
    faqs: [
      [
        'How much should I save each month for a pension?',
        'It depends on the income you want, when you retire, how much you have saved and how your investments grow. Enter those above and the calculator shows the monthly saving needed for a low, middle and high growth case. It is a guide, not a recommendation.'
      ],
      [
        'Does it include the State Pension?',
        `Yes. It counts the full new State Pension (${gbp(RATES.pen.sp)} a week in ${RATES.pen.taxYear}) from your State Pension age, and the pension pot only has to pay the rest. Your own State Pension may be less than the full amount, so check your forecast on GOV.UK and type it into the Advanced calculator.`
      ],
      [
        'I work for the NHS, a school, the civil service or a council. Does the calculator count my pension?',
        'Yes. Choose your scheme under “Your work pension”, type your pay and, if you know it, the pension you have built up so far. The calculator adds the pension you will build until you retire, counts it from its normal pension age, and shows the saving needed for the rest. It covers the NHS, Teachers’, Civil Service (alpha) and Local Government schemes. For any other pension that pays a set amount, choose “Another pension”.'
      ],
      [
        'How are NHS, teachers’ and civil service pensions worked out?',
        `They are career average schemes. Each year you build up a slice of pension from that year’s pay: ${Object.keys(
          RATES.pen.sch
        )
          .map(
            (k) =>
              RATES.pen.sch[k].txt +
              ' of pay in the ' +
              RATES.pen.sch[k].name.replace(' (alpha)', ' alpha scheme')
          )
          .join(', ')
          .replace(
            /, ([^,]*)$/,
            ' and $1'
          )}. Each year what has been built up so far is increased by inflation, plus ${RATES.pen.sch.nhs.rev}% in the NHS scheme and ${RATES.pen.sch.tps.rev}% in the Teachers’ scheme while you are still working. It is paid from your State Pension age, and then goes up with inflation.`
      ],
      [
        'Why could my State Pension be lower if I work in the public sector?',
        `Most public service pensions were “contracted out” of the additional State Pension until April 2016. If you were contracted out, the new State Pension you get may be less than the full amount (${gbp(RATES.pen.sp)} a week in ${RATES.pen.taxYear}). Check your forecast on GOV.UK and type the weekly figure into the Advanced calculator.`
      ],
      [
        'Are the answers in today’s money?',
        'Yes. Growth is worked out after charges and inflation, so the pot you need and the monthly saving are in the same money you spend today. The saving rises each year with inflation. If you pay a fixed amount that never goes up, you would need to start with more.'
      ],
      [
        'What growth does it assume?',
        `The Simple calculator uses ${RATES.pen.grow}% a year for the middle case before charges of ${RATES.pen.chg}%, and shows ${RATES.pen.grow - RATES.pen.spread}% and ${RATES.pen.grow + RATES.pen.spread}% as a low and a high case. Investments can fall as well as rise, so no growth figure is certain. The Advanced calculator lets you change all of these.`
      ],
      [
        'Does it include tax?',
        'The income you want is before tax, and the calculator does not take tax off it. It does show what the monthly saving costs you after tax relief on what you pay in.'
      ],
      [
        'Is this financial advice?',
        'No. It is a guide to help you plan, not advice or a promise of what you will get. Pensions are complicated, so for your own plans speak to MoneyHelper, which gives free guidance, or a regulated financial adviser.'
      ]
    ],
    fine: `The State Pension figure was last checked on <span id="checked">${RATES.pen.checked}</span>, and the work pension rules on ${RATES.pen.schChecked}. This calculator is a guide to help you plan and is not financial advice. Pension rules and rates change, so check the figures with GOV.UK, and speak to MoneyHelper or a regulated financial adviser about your own plans.`,
    cta: 'Helping clients plan their finances? Keep clients, cases and key dates in one place.'
  },
  {
    slug: 'budget-planner',
    key: 'budget',
    name: 'Household budget planner',
    title: 'Free household budget planner | MySimpleDesk',
    desc: 'A free monthly budget planner: add what comes in and goes out, weekly, monthly or yearly, and see what is left. Nothing to sign up for.',
    h1: 'Household budget planner',
    lead: 'Put in what comes in and what goes out, and see what is left over each month and each year. Weekly, monthly and yearly amounts are turned into monthly figures for you. Free, and nothing you type leaves your device.',
    form: '<div id="budget"></div>',
    info: `<h2>How to use it</h2>
<ol><li>Put in what comes in each month: pay, other income, benefits and pensions.</li>
<li>Go down the other groups and put in each bill and cost. Choose how often it is paid: weekly, every 4 weeks, monthly, every 3 months or yearly.</li>
<li>Look at what is left over, or what you are short. Change a line and the figures change straight away.</li></ol>
<h2>How the figures are worked out</h2>
<p>Everything is turned into a monthly amount so that it can be added up. A weekly amount is multiplied by 52 and divided by 12. An amount paid every 4 weeks is multiplied by 13 and divided by 12. A quarterly amount is divided by 3, and a yearly amount by 12.</p>
<h2>Your figures stay with you</h2>
<p>Everything is worked out in your browser. Nothing you type is sent to us. If you tick the box, your figures are kept in this browser only, and you can clear them with Start again.</p>`,
    faqs: [
      ['Is the budget planner free?', 'Yes. It is free to use here, with nothing to sign up for.'],
      [
        'Are my figures sent anywhere?',
        'No. The sums are done in your browser. Your figures are only kept on your device if you tick the box to remember them.'
      ],
      [
        'Why are weekly amounts multiplied by 52 and divided by 12?',
        'A year has 52 weeks, so a weekly bill is 52 payments a year. Dividing by 12 gives the amount to put aside each month.'
      ],
      [
        'Can I keep my budget with my home records?',
        'Yes. The MySimpleDesk app has the same budget planner for your own home, saved in your own OneDrive or Google Drive next to your mortgage, insurance and bills. It is free for home owners.'
      ]
    ],
    cta: 'Own your home? Keep your budget with your mortgage, insurance and bills, and be reminded before anything runs out.'
  }
];

for (const p of PAGES) {
  if (p.title.length > 60) throw new Error('title too long (' + p.title.length + '): ' + p.title);
  if (p.desc.length > 155) throw new Error('description too long (' + p.desc.length + '): ' + p.slug);
}
mkdirSync('calculators', { recursive: true });
for (const p of PAGES) {
  const url = SITE + '/calculators/' + p.slug;
  const others = PAGES.filter((o) => o !== p)
    .map((o) => `<a href="/calculators/${o.slug}">${o.name}</a>`)
    .join('');
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: p.name,
        url,
        description: p.desc,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any (web browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
        publisher: { '@type': 'Organization', name: 'MySimpleDesk', url: SITE + '/home' }
      },
      {
        '@type': 'FAQPage',
        mainEntity: p.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MySimpleDesk', item: SITE + '/home' },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Free tools and calculators',
            item: SITE + '/calculators/'
          },
          { '@type': 'ListItem', position: 3, name: p.name, item: url }
        ]
      }
    ]
  }).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${icons}<link rel="icon" href="/icon-192.png?v=3">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${ld}</script>
${configTag}
${style}
<link rel="stylesheet" href="/site/lively.css?v=1">
<link rel="stylesheet" href="/calculators/calc.css?v=202701020155">
</head>
<body data-calc="${p.key}"${p.key === 'btl' ? ' data-mode="simple" data-tab="btl"' : p.key === 'pen' ? ' data-mode="simple"' : ''}>
${header}
<main id="top">
<div class="wrap calcpage">
  <p class="crumbs"><a href="/home">MySimpleDesk</a> &rsaquo; <a href="/calculators/">Free tools and calculators</a></p>
  <h1>${p.h1}</h1>
  <p class="lead">${p.lead}</p>
  ${guideNote(false)}
  <section class="cbox cfig" style="--cols:${{ stamp: 3, mortgage: 4, aff: 3, btl: 3, pay: 3, pen: 3, budget: 1 }[p.key]}" aria-label="${esc(p.name)}">
    <h2 class="chead">Your figures</h2>
    <p id="ratesnote" class="ratesnote" role="status" hidden></p>
${p.before || ''}
    <form class="fields" aria-label="${esc(p.name)}">
${p.form}
    </form>
    <div class="rescol"><div class="res" id="out" aria-live="polite"></div>
    <div class="pdfbar"><button type="button" class="btn ghost" id="savepdf">Save as PDF</button><span class="muted">Opens your print window. Choose “Save as PDF” there.</span></div>
    ${disclaimer(false)}
    <div id="printsum" class="printonly"></div></div>
  </section>
  <div class="cinfo">
${p.info}
${EXTRA[p.slug]}
    <p class="fine">${p.fine || `Rates last checked on <span id="checked">${CHECKED}</span>. This calculator is a guide to help you plan and is not tax, legal or financial advice. Rates change, so check the figures with GOV.UK or a qualified adviser before you rely on them.`}</p>
    <h2>Questions</h2>
    <div class="faq">
${p.faqs.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </div>
    <div class="stamp"><div><h2>${esc(p.cta)}</h2><p>MySimpleDesk is a simple app for landlords, home owners and tradespeople. Your records are saved in your own OneDrive or Google Drive, and the first year is free.</p></div><a class="btn pri" href="/home">See how it works</a></div>
    <div class="more"><b>More free calculators:</b> ${others}</div>
  </div>
</div>
</main>
${footer}
${script}</script>
<script src="/calculators/calc.js?v=202701020155"></script>
<script src="/site/lively.js?v=1" defer></script>
</body>
</html>
`;
  writeFileSync('calculators/' + p.slug + '.html', html);
  console.log('calculators/' + p.slug + '.html', html.length);
}

/* the "Free calculators" section on the home page: written between the two markers in home.html, from the same list of calculators as the Free tools page,
   so the two can never list different tools. The words are here; run this file to change the home page. */
{
  const ICONS = {
    'stamp-duty':
      '<circle cx="12" cy="6" r="2.6"/><path d="M12 8.6V13"/><path d="M6 13h12v4H6z"/><path d="M5 21h14"/>',
    'mortgage-payment':
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15.5h6"/>',
    'mortgage-affordability':
      '<path d="M4.5 17a8 8 0 1 1 15 0"/><path d="M12 17l3.5-5"/><circle cx="12" cy="17" r="1"/>',
    'buy-to-let':
      '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><circle cx="9.5" cy="14.5" r="2"/><path d="M11.5 14.5H17M15 14.5v2"/>',
    'income-tax':
      '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
    'pension-calculator': '<path d="M3 17l6-6 4 4 7-8"/><path d="M15 7h5v5"/>',
    'budget-planner': '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'
  };
  const SHORT = {
    'stamp-duty': 'England, Northern Ireland, Scotland and Wales.',
    'mortgage-payment': 'Your monthly payment, and what a rate rise would add.',
    'mortgage-affordability': 'A guide to how much you might borrow.',
    'buy-to-let': 'Rent cover, the deposit you need and the cash to buy.',
    'income-tax': 'Your take-home pay, employed or self-employed.',
    'pension-calculator': 'How much to save each month for the income you want.',
    'budget-planner': 'What comes in and goes out each month, and what is left.'
  };
  for (const p of PAGES)
    if (!ICONS[p.slug] || !SHORT[p.slug]) throw new Error('home page: no icon or words for ' + p.slug);
  const cards = PAGES.map(
    (p) =>
      `<a class="card" href="/calculators/${p.slug}"><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[p.slug]}</svg></span><h3>${esc(p.name)}</h3><p>${esc(SHORT[p.slug])}</p><span class="go">Open &rarr;</span></a>`
  ).join('\n      ');
  const section = `<section id="tools" aria-labelledby="tools-h">
  <div class="wrap">
    <div class="kicker">Free tools</div>
    <h2 id="tools-h">Free calculators for buying, letting and planning</h2>
    <p class="intro">Stamp duty, mortgages, tax, pensions and a budget. Nothing to sign up for, and nothing you type leaves your device.</p>
    <div class="who tools">
      ${cards}
    </div>
    <p class="intro tmore" style="margin:26px 0 0"><a href="/calculators/">See all the free tools and calculators</a>. They are guides to help you plan, not financial advice, so speak to a regulated financial adviser before you make any financial decision.</p>
  </div>
</section>`;
  const a = home.indexOf('<!-- calcs:start -->'),
    b = home.indexOf('<!-- calcs:end -->');
  if (a < 0 || b < a) throw new Error('home.html has no <!-- calcs:start --> and <!-- calcs:end --> markers');
  writeFileSync('home.html', home.slice(0, a) + '<!-- calcs:start -->\n' + section + '\n' + home.slice(b));
  console.log('home.html: the Free calculators section has', PAGES.length, 'cards');
}

/* the "Free tools and calculators" page: a short list of the calculators */
{
  const url = SITE + '/calculators/';
  const title = 'Free tools and calculators | MySimpleDesk';
  const desc =
    'Free calculators for stamp duty, mortgage payments and affordability, buy to let, income tax and pensions, and a budget planner. Nothing to sign up for.';
  const blurbs = {
    'stamp-duty':
      'How much stamp duty you pay on a home in England, Northern Ireland, Scotland or Wales, for home movers, first-time buyers, second homes and companies.',
    'mortgage-payment':
      'Your monthly payment on a repayment or interest-only mortgage, and what it would be if the rate rose.',
    'mortgage-affordability':
      'A guide to how much a lender might offer from your income and debts, with the monthly payment and a check if rates rise.',
    'buy-to-let':
      'Rental yield, whether the rent passes a lender’s rent cover test, how much deposit you need, the cash to buy, and what is left each month.',
    'income-tax':
      'Your income tax, National Insurance, student loan and what you keep after pension in 2026/27, employed or self-employed.',
    'pension-calculator':
      'Say how much income you want in retirement and see how much to save each month to get it, with the State Pension counted, in a low, a middle and a high growth case. Your NHS, teachers’, civil service or council pension can be counted too.',
    'budget-planner':
      'What comes in and what goes out each month, in four groups, with what is left over each month and each year. Print it or keep it in your browser.'
  };
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Free tools and calculators',
        url,
        description: desc,
        hasPart: PAGES.map((p) => ({
          '@type': 'WebApplication',
          name: p.name,
          url: SITE + '/calculators/' + p.slug
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MySimpleDesk', item: SITE + '/home' },
          { '@type': 'ListItem', position: 2, name: 'Free tools and calculators', item: url }
        ]
      }
    ]
  }).replace(/</g, '\\u003c');
  const cards = PAGES.map(
    (p) =>
      `<a class="toolcard" href="/calculators/${p.slug}"><h2>${esc(p.name)}</h2><p>${esc(blurbs[p.slug])}</p><span>Open the calculator &rarr;</span></a>`
  ).join('\n      ');
  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${icons}<link rel="icon" href="/icon-192.png?v=3">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${ld}</script>
${configTag}
${style}
<link rel="stylesheet" href="/site/lively.css?v=1">
<link rel="stylesheet" href="/calculators/calc.css?v=202701020155">
</head>
<body>
${header}
<main id="top">
<div class="wrap calcpage">
  <p class="crumbs"><a href="/home">MySimpleDesk</a> &rsaquo; Free tools and calculators</p>
  <h1>Free tools and calculators</h1>
  <p class="lead">Simple calculators you can use straight away. There is nothing to sign up for, and nothing you type leaves your device.</p>
  ${guideNote(true)}
  <div class="toolgrid">
      ${cards}
  </div>
  ${disclaimer(true)}
  <p class="fine">These are guides to help you plan, not tax, legal or financial advice. Rates change, so check the figures with GOV.UK or a qualified adviser before you rely on them.</p>
  <div class="stamp"><div><h2>Looking after clients, jobs or properties?</h2><p>MySimpleDesk is a simple app for landlords, home owners and tradespeople. Your records are saved in your own OneDrive or Google Drive, and the first year is free.</p></div><a class="btn pri" href="/home">See how it works</a></div>
</div>
</main>
${footer}
${script}</script>
<script src="/site/lively.js?v=1" defer></script>
</body>
</html>
`;
  writeFileSync('calculators/index.html', html);
  console.log('calculators/index.html', html.length);
}
