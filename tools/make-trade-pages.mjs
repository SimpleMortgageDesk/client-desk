/* Makes one landing page per trade (for/<slug>.html) and the sitemap from home.html and tools/trade-content.mjs.
   Run:  node tools/make-trade-pages.mjs   then commit the result. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { TRADES, COMMON_FAQS } from './trade-content.mjs';
const SITE = 'https://mysimpledesk.co.uk';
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
/* keep home.html's own link to the shared styles pointing at the current version */
{
  const v = createHash('sha1').update(baseCss).digest('hex').slice(0, 8);
  const fixed = home.replace(/href="site\/base\.css\?v=[0-9a-f]+"/, `href="site/base.css?v=${v}"`);
  if (fixed !== home) writeFileSync('home.html', fixed);
}
const configTag = home
  .match(/<script src="config\.js[^>]*><\/script>/)[0]
  .replace('src="config.js', 'src="/config.js');
const icons = home
  .match(/<meta name="theme-color"[^\n]*\n/)[0]
  .replace('href="manifest.webmanifest"', 'href="/manifest.webmanifest"')
  .replace('href="apple-touch-icon.png', 'href="/apple-touch-icon.png');
const header = cut('<header>', '</header>')
  .replace('href="#top"', 'href="/home"')
  .replace(
    /<nav class="links"[\s\S]*?<\/nav>/,
    '<nav class="links" aria-label="Page sections"><a class="ft" href="/calculators/">Free tools and calculators</a><a href="#help">What it keeps track of</a><a href="/home#privacy">Your data</a><a href="#faq">Questions</a></nav>'
  )
  .replace(/href="\.\/\?p=/g, 'href="/?p=');
const trust = cut('<div class="trustbar"', '</div>\n</div>').replace(
  'href="#privacy"',
  'href="/home#privacy"'
);
/* the "I am a" dropdown is copied from the home page; on each trade page that trade is already chosen */
const pickHtml = cut('<p class="pick">', '</p>');
const PICK_SLUG = { plumbers: 'builders', electricians: 'builders' };
const pickFor = (slug) =>
  pickHtml
    .replace(' selected>', '>')
    .replace(
      'value="/for/' + (PICK_SLUG[slug] || slug) + '">',
      'value="/for/' + (PICK_SLUG[slug] || slug) + '" selected>'
    );
const footer = cut('<footer>', '</footer>').replace('href="privacy.html"', 'href="/privacy"');
let script = cut('<script>\n(function () {', '})();\n')
  .replace(/\n  document\.title = [^\n]*/, '')
  .replace('a[href^="./?p="]', 'a[href^="/?p="]')
  .replace("a.href = './'", "a.href = '/'");
const slideOf = (name) => {
  const re = new RegExp(
    '<div class="slide[^"]*"[^>]*aria-label="\\d+ of \\d+: ' +
      name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
      '"[^>]*>'
  );
  const m = re.exec(home);
  if (!m) throw new Error('slide ' + name);
  let i = m.index,
    d = 0,
    k = i;
  const tag = /<div\b|<\/div>/g;
  tag.lastIndex = i;
  let t;
  while ((t = tag.exec(home))) {
    d += t[0] === '</div>' ? -1 : 1;
    if (!d) {
      k = tag.lastIndex;
      break;
    }
  }
  return home.slice(i, k);
};
const faqHtml = (f) =>
  f.map(([q, a]) => `    <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n');
const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o) + '</script>';
const app = (t) => ({
  '@type': 'SoftwareApplication',
  name: 'MySimpleDesk',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web browser, Android',
  url: SITE + '/for/' + t.slug,
  description: t.desc,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'GBP',
    description: 'First year free, no card needed'
  },
  audience: { '@type': 'Audience', audienceType: t.name }
});
mkdirSync('for', { recursive: true });
/* a small picture for each card, chosen from its heading */
const ICONS = [
  [
    /rent|invoice|quote|fee|payment|money|owed|income|price|stage pay/i,
    '<path d="M16 7a4 4 0 0 0-7 2.5V17M6.5 17H17M6.5 12h7.5"/>'
  ],
  [
    /safety|certificate|gas|eicr|test|inspect|compliance|check|id and|aml|conflict/i,
    '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path class="draw" d="m9 12 2.2 2.2L15.5 10"/>'
  ],
  [
    /renew|remind|insurance|dates|deadline|expir|mot|service/i,
    '<g class="bell"><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/></g>'
  ],
  [
    /diary|appointment|booking|calendar|lesson|viewing|rebook|schedule/i,
    '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/><path class="draw" d="m8.5 15 2.5 2.5 4.5-5"/>'
  ],
  [
    /customer|client|tenant|learner|people|contact|applicant|regular|team/i,
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.8 0 4.5 1.8 4.5 4.5"/>'
  ],
  [/report|accountant|tax|vat|year|figures|sheet|stat/i, '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  [
    /document|receipt|paper|file|letter|agreement|template|plans|photo|record|note/i,
    '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>'
  ]
];
const FALLBACK_ICON =
  '<path d="M10 6h11M10 12h11M10 18h11"/><path class="draw" d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>';
const iconFor = (h) => {
  const m = ICONS.find(([re]) => re.test(h));
  return `<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${m ? m[1] : FALLBACK_ICON}</svg></span>`;
};
const DATAVIZ = `<svg class="dataviz" viewBox="0 0 340 130" role="img" aria-label="Your phone or computer keeps a working copy and syncs it with a folder in your own cloud account. We keep no copy.">
  <rect x="14" y="30" width="62" height="72" rx="10" fill="#fff" stroke="#0A6B50" stroke-width="3"/><rect x="24" y="42" width="42" height="8" rx="3" fill="#9fd8c0"/><rect x="24" y="56" width="30" height="8" rx="3" fill="#CDEFF6"/><circle cx="45" cy="88" r="4" fill="#0A6B50"/>
  <path class="flowline" d="M86 66h82" stroke="#0A6B50" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M158 58l12 8-12 8" stroke="#0A6B50" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M214 96h72a24 24 0 0 0 2-47 34 34 0 0 0-64-6 28 28 0 0 0-10 53z" fill="#EAF6F1" stroke="#0A6B50" stroke-width="3" stroke-linejoin="round"/>
  <rect x="241" y="66" width="30" height="22" rx="5" fill="#0A6B50"/><path d="M247 66v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#0A6B50" stroke-width="3"/>
  <text x="170" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="#A3261F" font-family="system-ui,sans-serif">No copy is kept by us</text>
</svg>`;

for (const t of TRADES) {
  const url = SITE + '/for/' + t.slug,
    faqs = [...t.faqs, ...COMMON_FAQS];
  const raw = slideOf(t.slide);
  const slide = raw
    .replace(/ data-hold="2"/, '')
    .replace(/ aria-hidden="true"/, '')
    .replace(/class="slide[^"]*"/, 'class="slide on"')
    .replace(/aria-label="\d+ of \d+: /, 'aria-label="')
    .replace(' role="group" aria-roledescription="slide"', ' role="group"');
  const acc = /--acc:(#[0-9A-Fa-f]{6})/.exec(raw)[1],
    soft = /--soft:(#[0-9A-Fa-f]{6})/.exec(raw)[1];
  /* each link and the dot after it are one unbreakable box (see .oi in site/base.css) */
  const others = TRADES.filter((x) => x.slug !== t.slug)
    .map((x) => `<span class="oi"><a href="/for/${x.slug}">${esc(x.name)}</a>&nbsp;·</span>`)
    .join(' ');
  const title = t.title + ' | MySimpleDesk';
  const graph = [
    app(t),
    {
      '@type': 'FAQPage',
      mainEntity: faqs.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a }
      }))
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'MySimpleDesk', item: SITE + '/home' },
        { '@type': 'ListItem', position: 2, name: 'For ' + t.name, item: url }
      ]
    }
  ];
  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(t.desc)}">
${icons}<link rel="icon" href="/icon-192.png?v=3">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta name="twitter:card" content="summary">
${ld({ '@context': 'https://schema.org', '@graph': graph })}
${configTag}
${style}
<link rel="stylesheet" href="/site/lively.css?v=202701020400">
</head>
<body>
${header.replace('href="/?p=register"', `href="/?p=register&trade=${t.tid}"`)}
${trust}

<main id="top">
<div class="hero">
  <div class="wrap">
    <div>
      ${t.tid === 'landlord' ? '<div class="freebox" role="note" aria-label="Pricing"><span class="fb1"><b>Free forever</b> for home owners only</span><span class="fb2">Landlords: first year free, no card needed.</span></div>' : '<span class="pill"><b>First year free.</b> No card needed.</span>'}
      <h1>${t.h1}</h1>
      ${pickFor(t.slug)}
      <p class="lead">${esc(t.lead)}</p>
      <div class="cta">
        <a class="btn pri" href="/?p=register&trade=${t.tid}">Start free</a>
        <a class="btn sec" href="/home">See what else it does</a>
      </div>
    </div>
    <div class="show" style="--acc:${acc};--soft:${soft}" aria-label="How MySimpleDesk looks for ${esc(t.name)} (invented example)">
      <div class="mock">${slide}</div>
    </div>
  </div>
</div>
<section id="help" aria-labelledby="help-h">
  <div class="wrap">
    <div class="kicker">For ${esc(t.name)}</div>
    <h2 id="help-h">What it keeps track of for you</h2>
    <p class="intro">Add something once and the app does the reminding. You only see the screens you need.</p>
    <div class="who">
${t.cards.map(([h, li]) => `      <div class="card">${iconFor(h)}<h3>${esc(h)}</h3><ul>${li.map((x) => '<li>' + esc(x) + '</li>').join('')}</ul></div>`).join('\n')}
    </div>
  </div>
</section>
<section class="alt" aria-labelledby="day-h">
  <div class="wrap">
    <div class="kicker">An example day (invented)</div>
    <h2 id="day-h">What a day with MySimpleDesk can look like</h2>
    <div class="dayc"><h3>${esc(t.day.title)}</h3><ul class="day">
${t.day.rows.map(([tm, tx]) => `      <li><time>${esc(tm)}</time><span>${esc(tx)}</span></li>`).join('\n')}
    </ul></div>
  </div>
</section>
<section class="alt" aria-labelledby="priv-h">
  <div class="wrap" style="max-width:820px">
    <div class="kicker">Your data stays yours</div>
    <h2 id="priv-h">Your records never come to us</h2>
    <p class="intro">Everything you add is saved as files in a folder in your own <span data-store>OneDrive</span>. We run no database of your customers, and you can open the folder any time. <a href="/home#privacy">How it works</a></p>
    ${DATAVIZ}
  </div>
</section>
<section id="faq" aria-labelledby="faq-h">
  <div class="wrap" style="max-width:820px">
    <div class="kicker">Questions</div>
    <h2 id="faq-h">Good to know</h2>
${faqHtml(faqs)}
  </div>
</section>
<section class="alt" aria-labelledby="oth-h">
  <div class="wrap" style="max-width:820px">
    <h2 id="oth-h" style="font-size:20px">Other trades and professions</h2>
    <p class="olist">${others} <span class="oi"><a href="/home">home owners and families</a></span></p>
  </div>
</section>
<section style="padding-top:0">
  <div class="wrap">
    <div class="final">
      <h2>Start knowing nothing is missed</h2>
      <p>Sign in with your email account and start in a minute. ${t.tid === 'landlord' ? 'Free forever for home owners, and a free first year for landlords, with no card needed.' : 'The first year is free and needs no card.'}</p>
      <div class="cta">
        <a class="btn pri" href="/?p=register&trade=${t.tid}">Start free</a>
      </div>
    </div>
  </div>
</section>
</main>
${footer}
${script}</script>
<script src="/site/lively.js?v=202701020400" defer></script>
</body>
</html>
`;
  writeFileSync('for/' + t.slug + '.html', html);
  console.log('for/' + t.slug + '.html', html.length);
}
const today = new Date().toISOString().slice(0, 10);
const urls = [
  '/home',
  ...TRADES.map((t) => '/for/' + t.slug),
  '/calculators/',
  '/calculators/stamp-duty',
  '/calculators/mortgage-payment',
  '/calculators/mortgage-affordability',
  '/calculators/buy-to-let',
  '/calculators/income-tax',
  '/calculators/pension-calculator',
  '/calculators/budget-planner',
  '/about',
  '/download',
  '/support',
  '/security',
  '/terms',
  '/privacy',
  '/delete-account'
];
writeFileSync(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n'
);
