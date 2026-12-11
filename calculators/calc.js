'use strict';
/* The free calculators on the website (stamp duty, mortgage payment, take-home pay). Everything is worked out in the visitor's browser:
   nothing typed here is sent anywhere. The rates are all in the RATES block at the top, so a new Budget is one small edit here.
   These figures are the same as the ones inside the app (js/app-sdlt.js and js/app-taxcalc.js): tests/suites/sitecalcs.js checks that
   the two stay identical, so when a rate changes, change it in both places and run that test. */
var RATES = {
  checked: '11 December 2026',
  /* stamp duty land tax, England and Northern Ireland, purchases completing on or after 1 April 2025 */
  sd: {
    std: [
      [125000, 0],
      [250000, 2],
      [925000, 5],
      [1500000, 10],
      [Infinity, 12]
    ],
    ftb: [
      [300000, 0],
      [500000, 5]
    ],
    ftbMax: 500000,
    extra: 5,
    nonRes: 2
  },
  /* Scotland: Land and Buildings Transaction Tax (LBTT), residential, with the 8% Additional Dwelling Supplement (ADS) on the whole price */
  lbtt: {
    std: [
      [145000, 0],
      [250000, 2],
      [325000, 5],
      [750000, 10],
      [Infinity, 12]
    ],
    ftbNil: 175000,
    ads: 8,
    adsMin: 40000
  },
  /* Wales: Land Transaction Tax (LTT), residential main rates and higher rates (from 11 December 2024) */
  ltt: {
    std: [
      [225000, 0],
      [400000, 6],
      [750000, 7.5],
      [1500000, 10],
      [Infinity, 12]
    ],
    higher: [
      [180000, 5],
      [250000, 8.5],
      [400000, 10],
      [750000, 12.5],
      [1500000, 15],
      [Infinity, 17]
    ],
    higherMin: 40000
  },
  /* income tax and National Insurance for England, Wales and Northern Ireland */
  taxYear: '2026/27',
  pa: 12570,
  basic: 37700,
  add: 125140,
  taper: 100000,
  rates: [0.2, 0.4, 0.45],
  niLo: 12570,
  niHi: 50270,
  eeNI: [0.08, 0.02],
  ni4: [0.06, 0.02]
};
var $ = function (s) {
  return document.querySelector(s);
};
var gbp = function (n) {
  var a = Math.abs(Math.round(n * 100) / 100);
  return (
    (n < 0 && a > 0 ? '-' : '') +
    '£' +
    a.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
};
var gbp0 = function (n) {
  return '£' + Math.round(n).toLocaleString('en-GB');
};
var esc = function (s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
};
var num = function (id) {
  var v = parseFloat(($(id) || {}).value);
  return isFinite(v) ? v : NaN;
};

/* ---------- stamp duty ---------- */
function sliceRows(tbl, price, add) {
  var from = 0,
    rows = [];
  for (var i = 0; i < tbl.length && from < price; i++) {
    var to = Math.min(tbl[i][0], price),
      amt = to - from,
      rate = tbl[i][1] + (add || 0);
    rows.push({ from: from, to: to, rate: rate, amt: amt, tax: (amt * rate) / 100 });
    from = tbl[i][0];
  }
  return rows;
}
function sdBands(price, type, nonRes, country) {
  var extra = type === 'extra' || type === 'company';
  if (country === 'sco') {
    var L = RATES.lbtt,
      ads = extra && price >= L.adsMin,
      tbl =
        type === 'ftb' && !ads
          ? [[L.ftbNil, 0]].concat(
              L.std.filter(function (b) {
                return b[0] > L.ftbNil;
              })
            )
          : L.std,
      rows = sliceRows(tbl, price, 0);
    if (ads)
      rows.push({
        from: 0,
        to: price,
        rate: L.ads,
        amt: price,
        tax: (price * L.ads) / 100,
        ads: true
      });
    return rows;
  }
  if (country === 'wal') {
    var W = RATES.ltt;
    return sliceRows(extra && price >= W.higherMin ? W.higher : W.std, price, 0);
  }
  var S = RATES.sd,
    t = type === 'ftb' && price <= S.ftbMax ? S.ftb : S.std;
  return sliceRows(t, price, (extra ? S.extra : 0) + (nonRes ? S.nonRes : 0));
}
function sdTotal(rows) {
  return Math.floor(
    rows.reduce(function (s, r) {
      return s + r.tax;
    }, 0) + 1e-6
  );
}
function runStamp() {
  var out = $('#out'),
    price = num('#price'),
    type = $('#type').value,
    country = ($('#country') || {}).value || 'eng',
    nr = country === 'eng' && $('#nonres').checked;
  if (!(price > 0)) {
    out.innerHTML = '<p class="empty">Enter the purchase price and the stamp duty appears here.</p>';
    return;
  }
  if (price > 1e10) {
    out.innerHTML = '<p class="empty">That price is too large to work out. Check the amount.</p>';
    return;
  }
  var rows = sdBands(price, type, nr, country),
    tot = sdTotal(rows),
    notes = [],
    tax = { eng: 'stamp duty', sco: 'LBTT', wal: 'LTT' }[country];
  if (country === 'sco') {
    if (type === 'ftb')
      notes.push(
        'First-time buyer relief raises the zero-rate band to ' +
          gbp0(RATES.lbtt.ftbNil) +
          '. Every buyer must be a first-time buyer, and the relief is lost if the Additional Dwelling Supplement applies.'
      );
    if (type === 'extra' || type === 'company')
      notes.push(
        price >= RATES.lbtt.adsMin
          ? 'This includes the ' +
              RATES.lbtt.ads +
              '% Additional Dwelling Supplement (ADS), charged on the whole price. If you are replacing your main home and sell the old one within 18 months, the ADS can be claimed back.'
          : 'The Additional Dwelling Supplement only applies when the price is ' +
              gbp0(RATES.lbtt.adsMin) +
              ' or more.'
      );
  } else if (country === 'wal') {
    if (type === 'ftb') notes.push('Wales has no first-time buyer relief, so the main rates are used.');
    if (type === 'extra' || type === 'company')
      notes.push(
        price >= RATES.ltt.higherMin
          ? 'This uses the higher residential rates, which apply to additional homes and to companies buying a home.'
          : 'The higher rates only apply when the price is ' + gbp0(RATES.ltt.higherMin) + ' or more.'
      );
  } else {
    if (type === 'ftb' && price > RATES.sd.ftbMax)
      notes.push(
        'First-time buyer relief is not available above ' +
          gbp0(RATES.sd.ftbMax) +
          ', so the standard rates are used.'
      );
    if (type === 'ftb')
      notes.push('Every buyer on the purchase must be a first-time buyer for the relief to apply.');
    if (type === 'extra')
      notes.push(
        'This includes the 5% higher rate for an additional home. If you are replacing your main home and sell the old one within 3 years, part of it can be claimed back.'
      );
    if (type === 'company') {
      notes.push('A company pays the 5% higher rate on every band.');
      if (price > RATES.sd.ftbMax)
        notes.push(
          'Above ' +
            gbp0(RATES.sd.ftbMax) +
            ' a company buying a home can face a flat 17% unless a relief applies (for example a property rental business). Ask a solicitor or accountant.'
        );
    }
  }
  out.innerHTML =
    '<div class="big"><span>' +
    (country === 'eng' ? 'Stamp duty' : tax) +
    ' to pay</span><b>' +
    gbp(tot) +
    '</b></div><div class="sub"><span>Share of the price</span><b>' +
    ((tot / price) * 100).toFixed(2) +
    '%</b></div>' +
    '<div class="tw" tabindex="0" role="region" aria-label="How the tax is worked out"><table><thead><tr><th>Slice of the price</th><th>In the slice</th><th>Rate</th><th>Tax</th></tr></thead><tbody>' +
    rows
      .map(function (r) {
        return (
          '<tr><td>' +
          (r.ads ? 'Additional Dwelling Supplement, whole price' : gbp0(r.from) + ' to ' + gbp0(r.to)) +
          '</td><td>' +
          gbp0(r.amt) +
          '</td><td>' +
          r.rate +
          '%</td><td>' +
          gbp(r.tax) +
          '</td></tr>'
        );
      })
      .join('') +
    '<tr class="tot"><td colspan="3">Total (rounded down to the pound)</td><td>' +
    gbp(tot) +
    '</td></tr></tbody></table></div>' +
    notes
      .map(function (n) {
        return '<p class="note">' + esc(n) + '</p>';
      })
      .join('');
}

/* ---------- mortgage payment ---------- */
function mPay(P, R, n) {
  if (R === 0) return P / n;
  var r = R / 1200;
  return (P * r) / (1 - Math.pow(1 + r, -n));
}
function runMortgage() {
  var out = $('#out'),
    P = num('#amt'),
    R = num('#rate'),
    y = num('#years') || 0,
    m = num('#months') || 0,
    n = Math.round(y * 12 + m);
  if (!(P > 0) || !(n > 0) || isNaN(R) || R < 0) {
    out.innerHTML =
      '<p class="empty">Enter the mortgage amount, interest rate and term and the monthly payments appear here.</p>';
    return;
  }
  if (P > 1e10 || n > 12 * 100 || R > 100) {
    out.innerHTML =
      '<p class="empty">Those figures are outside what this calculator can work out. Check them.</p>';
    return;
  }
  var rp = mPay(P, R, n),
    io = (P * R) / 1200,
    tr = rp * n,
    t = Math.floor(n / 12) + ' years' + (n % 12 ? ' ' + (n % 12) + ' months' : '');
  var rises = [1, 2, 3]
    .map(function (d) {
      var p2 = mPay(P, R + d, n);
      return (
        '<tr><td>' +
        (R + d).toFixed(2).replace(/\.?0+$/, '') +
        '% (+' +
        d +
        '%)</td><td>' +
        gbp(p2) +
        '</td><td>' +
        gbp(p2 - rp) +
        ' more</td><td>' +
        gbp(((R + d) * P) / 1200) +
        '</td></tr>'
      );
    })
    .join('');
  out.innerHTML =
    '<div class="two"><div class="card2"><h3>Repayment</h3><div class="big"><b>' +
    gbp(rp) +
    '</b><span> a month</span></div><p>Total interest over ' +
    t +
    ': <b>' +
    gbp(tr - P) +
    '</b></p><p>Total repaid: <b>' +
    gbp(tr) +
    '</b></p><p>Left to pay at the end: <b>£0.00</b></p></div>' +
    '<div class="card2"><h3>Interest only</h3><div class="big"><b>' +
    gbp(io) +
    '</b><span> a month</span></div><p>Total interest over ' +
    t +
    ': <b>' +
    gbp(io * n) +
    '</b></p><p>Total paid: <b>' +
    gbp(io * n) +
    '</b></p><p>Left to pay at the end: <b>' +
    gbp(P) +
    '</b></p></div></div>' +
    '<p class="note">Interest only is <b>' +
    gbp(rp - io) +
    '</b> a month cheaper, but the full <b>' +
    gbp(P) +
    '</b> is still owed at the end of the term and has to be repaid another way.</p>' +
    '<h3 class="h3s">If the rate rises</h3><div class="tw" tabindex="0" role="region" aria-label="Payments if the interest rate rises"><table><thead><tr><th>Rate</th><th>Repayment</th><th>Change</th><th>Interest only</th></tr></thead><tbody>' +
    rises +
    '</tbody></table></div>' +
    '<p class="note">Payments are worked out with the rate compounded monthly. A lender may calculate slightly differently, so treat the figures as a guide, not a quote.</p>';
}

/* ---------- take-home pay ---------- */
/* income tax on one slice of income (all income is non-savings, non-dividend) */
function incomeTax(income, pa0) {
  var ani = income,
    pa = ani > RATES.taper ? Math.max(0, pa0 - (ani - RATES.taper) / 2) : pa0,
    t = Math.max(0, income - pa),
    bands = [
      [0, RATES.basic],
      [RATES.basic, RATES.add],
      [RATES.add, Infinity]
    ],
    tax = 0;
  bands.forEach(function (b, i) {
    tax += Math.max(0, Math.min(t, b[1]) - b[0]) * RATES.rates[i];
  });
  return { tax: tax, pa: pa };
}
function classOne(s) {
  return (
    Math.max(0, Math.min(s, RATES.niHi) - RATES.niLo) * RATES.eeNI[0] +
    Math.max(0, s - RATES.niHi) * RATES.eeNI[1]
  );
}
function classFour(p) {
  return (
    Math.max(0, Math.min(p, RATES.niHi) - RATES.niLo) * RATES.ni4[0] +
    Math.max(0, p - RATES.niHi) * RATES.ni4[1]
  );
}
/* kind: 'emp' (employed) or 'self'; pen: pension as a percentage of pay; sac: true when it is a salary sacrifice */
function takeHome(gross, kind, penPct, sac) {
  var pen = (gross * Math.max(0, Math.min(100, penPct || 0))) / 100,
    taxable,
    ni;
  if (kind === 'self') {
    taxable = Math.max(0, gross - pen);
    ni = classFour(gross);
  } else {
    taxable = Math.max(0, gross - pen);
    ni = classOne(sac ? gross - pen : gross);
  }
  var it = incomeTax(taxable, RATES.pa);
  return {
    gross: gross,
    pension: pen,
    tax: it.tax,
    ni: ni,
    pa: it.pa,
    net: gross - pen - it.tax - ni
  };
}
function runPay() {
  var out = $('#out'),
    g = num('#gross'),
    kind = $('#kind').value,
    pp = num('#pen') || 0,
    sac = $('#sac').value === 'sac';
  $('#sacRow').hidden = kind === 'self';
  $('#penLbl').textContent =
    kind === 'self' ? 'Pension contribution (% of profit)' : 'Pension contribution (% of pay)';
  if (!(g > 0)) {
    out.innerHTML = '<p class="empty">Enter your yearly pay and your take-home pay appears here.</p>';
    return;
  }
  if (g > 1e9 || pp < 0 || pp > 100) {
    out.innerHTML =
      '<p class="empty">Check the figures: pay must be a sensible yearly amount and the pension between 0% and 100%.</p>';
    return;
  }
  var r = takeHome(g, kind, pp, sac),
    row = function (l, v, b) {
      return (
        '<tr' +
        (b ? ' class="tot"' : '') +
        '><td>' +
        l +
        '</td><td>' +
        gbp(v) +
        '</td><td>' +
        gbp(v / 12) +
        '</td><td>' +
        gbp(v / 52) +
        '</td></tr>'
      );
    };
  out.innerHTML =
    '<div class="big"><span>Your take-home pay</span><b>' +
    gbp(r.net / 12) +
    '</b><span> a month</span></div><div class="sub"><span>That is ' +
    gbp(r.net) +
    ' a year, or ' +
    gbp(r.net / 52) +
    ' a week</span></div>' +
    '<div class="tw" tabindex="0" role="region" aria-label="Where the money goes"><table><thead><tr><th></th><th>Year</th><th>Month</th><th>Week</th></tr></thead><tbody>' +
    row(kind === 'self' ? 'Profit' : 'Gross pay', r.gross) +
    (r.pension ? row('Pension', -r.pension) : '') +
    row('Income tax', -r.tax) +
    row(kind === 'self' ? 'Class 4 National Insurance' : 'National Insurance', -r.ni) +
    row('Take-home pay', r.net, true) +
    '</tbody></table></div>' +
    '<p class="note">You keep <b>' +
    ((r.net / r.gross) * 100).toFixed(1) +
    '%</b> of what you earn. Tax and National Insurance take <b>' +
    (((r.tax + r.ni) / r.gross) * 100).toFixed(1) +
    '%</b>.' +
    (r.pa < RATES.pa
      ? ' Your personal allowance is reduced to ' + gbp0(r.pa) + ' because you earn over £100,000.'
      : '') +
    '</p>' +
    '<p class="note">Based on the ' +
    esc(RATES.taxYear) +
    ' tax year, a standard tax code (1257L) and no other income. For England, Wales and Northern Ireland. Scotland has different income tax bands.</p>';
}

/* ---------- start ---------- */
function syncCountry() {
  var c = $('#country'),
    row = $('#nonresrow');
  if (c && row) row.style.display = c.value !== 'eng' ? 'none' : '';
}
function start() {
  var which = document.body.getAttribute('data-calc'),
    run = { stamp: runStamp, mortgage: runMortgage, pay: runPay }[which];
  if (!run) return;
  document.addEventListener('submit', function (e) {
    e.preventDefault();
  });
  document.addEventListener('input', run);
  document.addEventListener('change', function () {
    syncCountry();
    run();
  });
  syncCountry();
  var chk = $('#checked');
  if (chk) chk.textContent = RATES.checked;
  run();
}
if (typeof document !== 'undefined' && document.body) start();
/* used by the tests */
if (typeof window !== 'undefined')
  window.SITECALC = {
    sdBands: sdBands,
    sdTotal: sdTotal,
    mPay: mPay,
    takeHome: takeHome,
    incomeTax: incomeTax,
    classOne: classOne,
    classFour: classFour,
    RATES: RATES
  };
