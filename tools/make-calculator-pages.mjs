/* Makes the free calculator pages (calculators/*.html) from home.html (for the header, footer and look) and the words below.
   The sums themselves are in calculators/calc.js. Run:  node tools/make-calculator-pages.mjs   then commit the result.
   The sitemap is written by tools/make-trade-pages.mjs (it lists these pages too). */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
  '<nav class="links" aria-label="Free tools"><a class="ft" href="/calculators/">Free tools</a><a href="/calculators/stamp-duty">Stamp duty</a><a href="/calculators/mortgage-payment">Mortgage payment</a><a href="/calculators/income-tax">Income tax</a><a href="/calculators/budget-planner">Budget planner</a></nav>';
const header = cut('<header>', '</header>')
  .replace('href="#top"', 'href="/home"')
  .replace(/<nav class="links"[\s\S]*?<\/nav>/, NAV)
  .replace(/href="\.\/\?p=/g, 'href="/?p=');
const footer = cut('<footer>', '</footer>')
  .replace('href="privacy.html"', 'href="/privacy"')
  .replace('The examples on this page are invented.', '');
const script = cut('<script>\n(function () {', '})();\n')
  .replace(/\n  document\.title = [^\n]*/, '')
  .replace('a[href^="./?p="]', 'a[href^="/?p="]')
  .replace("a.href = './'", "a.href = '/'");

const SC =
  '<span class="fine">Scotland and Wales have their own taxes, so this is not for properties there.</span>';
const PAGES = [
  {
    slug: 'stamp-duty',
    key: 'stamp',
    name: 'Stamp duty calculator',
    title: 'Stamp duty calculator: England, Scotland, Wales and Northern Ireland | MySimpleDesk',
    desc: 'Work out the stamp duty (SDLT), Scottish LBTT or Welsh LTT on a home: home movers, first-time buyers, second homes and buy to let, and non-UK residents. Free, nothing to sign up for.',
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
    title: 'Mortgage payment calculator: monthly repayment and interest only | MySimpleDesk',
    desc: 'Work out your monthly mortgage payment, repayment and interest only, and see what happens if the interest rate rises. Free, nothing to sign up for.',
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
    slug: 'income-tax',
    key: 'pay',
    name: 'Income tax calculator',
    title: 'Income tax calculator 2026/27: tax, National Insurance and take-home pay | MySimpleDesk',
    desc: 'Work out your income tax and National Insurance for 2026/27, with an optional tax code and student loan, and see your take-home pay, employed or self-employed. Free, nothing to sign up for.',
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
    slug: 'budget-planner',
    key: 'budget',
    name: 'Household budget planner',
    title: 'Household budget planner: what comes in, what goes out, what is left | MySimpleDesk',
    desc: 'A free monthly budget planner for your home. Put in what comes in and what goes out, weekly, monthly or yearly, and see what is left over each month and each year. Free, nothing to sign up for.',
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
          { '@type': 'ListItem', position: 2, name: 'Free tools', item: SITE + '/calculators/' },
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
<link rel="stylesheet" href="/calculators/calc.css?v=202612182000">
</head>
<body data-calc="${p.key}">
${header}
<main id="top">
<div class="wrap calcpage">
  <p class="crumbs"><a href="/home">MySimpleDesk</a> &rsaquo; <a href="/calculators/">Free tools</a></p>
  <h1>${p.h1}</h1>
  <p class="lead">${p.lead}</p>
  <section class="cbox cfig" style="--cols:${{ stamp: 3, mortgage: 4, pay: 3, budget: 1 }[p.key]}" aria-label="${esc(p.name)}">
    <h2 class="chead">Your figures</h2>
    <p id="ratesnote" class="ratesnote" role="status" hidden></p>
    <form class="fields" aria-label="${esc(p.name)}">
${p.form}
    </form>
    <div class="rescol"><div class="res" id="out" aria-live="polite"></div>
    <div class="pdfbar"><button type="button" class="btn ghost" id="savepdf">Save as PDF</button><span class="muted">Opens your print window. Choose “Save as PDF” there.</span></div>
    <div id="printsum" class="printonly"></div></div>
  </section>
  <div class="cinfo">
${p.info}
    <p class="fine">Rates last checked on <span id="checked">${CHECKED}</span>. This calculator is a guide to help you plan and is not tax, legal or financial advice. Rates change, so check the figures with GOV.UK or a qualified adviser before you rely on them.</p>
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
<script src="/calculators/calc.js?v=202612181300"></script>
<script src="/site/lively.js?v=1" defer></script>
</body>
</html>
`;
  writeFileSync('calculators/' + p.slug + '.html', html);
  console.log('calculators/' + p.slug + '.html', html.length);
}

/* the "Free tools" page: a short list of the calculators */
{
  const url = SITE + '/calculators/';
  const title =
    'Free tools: stamp duty, mortgage payment, income tax and household budget planner | MySimpleDesk';
  const desc =
    'Free calculators for stamp duty, mortgage payments and income tax and take-home pay, and a household budget planner. Nothing to sign up for, and nothing you type leaves your device.';
  const blurbs = {
    'stamp-duty':
      'How much stamp duty you pay on a home in England, Northern Ireland, Scotland or Wales, for home movers, first-time buyers, second homes and companies.',
    'mortgage-payment':
      'Your monthly payment on a repayment or interest-only mortgage, and what it would be if the rate rose.',
    'income-tax':
      'Your income tax, National Insurance, student loan and what you keep after pension in 2026/27, employed or self-employed.',
    'budget-planner':
      'What comes in and what goes out each month, in four groups, with what is left over each month and each year. Print it or keep it in your browser.'
  };
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Free tools',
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
          { '@type': 'ListItem', position: 2, name: 'Free tools', item: url }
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
<link rel="stylesheet" href="/calculators/calc.css?v=202612182000">
</head>
<body>
${header}
<main id="top">
<div class="wrap calcpage">
  <p class="crumbs"><a href="/home">MySimpleDesk</a> &rsaquo; Free tools</p>
  <h1>Free tools</h1>
  <p class="lead">Simple calculators you can use straight away. There is nothing to sign up for, and nothing you type leaves your device.</p>
  <div class="toolgrid">
      ${cards}
  </div>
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
