'use strict';
/* The free calculators on the website (stamp duty, mortgage payment, income tax). Everything is worked out in the visitor's browser:
   nothing typed here is sent anywhere. The rates are all in the RATES block at the top, so a new Budget is one small edit here.
   These figures are the same as the ones inside the app (js/app-sdlt.js and js/app-taxcalc.js): tests/suites/sitecalcs.js checks that
   the two stay identical, so when a rate changes, change it in both places and run that test. */
var RATES = {
  checked: '12 December 2026',
  /* the rates below were checked on this date (yyyy-mm-dd) and the income tax year they cover ends on validTo; after either, the pages say so */
  checkedISO: '2026-12-12',
  validTo: '2027-04-05',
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
  /* student loan: yearly pay above the threshold, 9% (6% for a postgraduate loan) */
  sl: { p1: [26900, 9], p2: [29385, 9], p4: [33795, 9], p5: [25000, 9], pg: [21000, 6] },
  niLo: 12570,
  niHi: 50270,
  eeNI: [0.08, 0.02],
  ni4: [0.06, 0.02],
  /* buy to let: the rent test lenders use. Each lender sets its own, so these are only common starting points: the rent must cover the interest worked out at a
     higher "test" rate (here the higher of 5.5% and the pay rate plus 2 points, a usual rule for a 2 year fix) by a set percentage (125% is usual for a limited
     company or a basic-rate taxpayer, 140 to 145% for a higher-rate taxpayer) */
  btl: {
    checked: '31 December 2026',
    checkedISO: '2026-12-31',
    test: 5.5,
    add: 2,
    cover: 125,
    /* the deposit a buy to let usually needs, as a percentage of the price: lenders usually lend up to 75% */
    dep: 25
  },
  /* the fees the buy to let calculator starts with, and its Simple version always uses (pounds): the owner's usual figures */
  fees: { legal: 2000, adviser: 700, valuation: 300 },
  /* mortgage affordability, a guide only: lenders often lend about 4 to 4.5 times income and some go to 5.5 or more. Each lender sets its own
     rules, so these are only common starting points. A mortgage payment is weighed at the rate plus 'add' points, as a lender's stress test does
     (or at 'test' when no rate is typed) */
  aff: { checked: '31 December 2026', checkedISO: '2026-12-31', lo: 4, mid: 4.5, hi: 5.5, add: 3, test: 7 },
  /* pension, a guide only. sp: the full new State Pension a week in 2026/27 (GOV.UK, "The full rate of new State Pension is £241.30 a week");
     grow: the middle growth case in % a year before charges, with the low and high cases 'spread' points either side (a spread of 3 gives 2%, 5% and 8%);
     chg: charges in % a year; infl: inflation in % a year; end: the age the income should last to; rel: tax relief in % on what you pay in */
  pen: {
    checked: '1 January 2027',
    checkedISO: '2027-01-01',
    validTo: '2027-04-05',
    taxYear: '2026/27',
    sp: 241.3,
    grow: 5,
    spread: 3,
    chg: 0.75,
    infl: 2.5,
    end: 95,
    rel: 20,
    /* the work pensions the calculator knows: these four pay an income for life from a share of each year's pay ("career average" schemes, which everyone still
       working in them has built up in since 1 April 2022). rate: the part of each year's pay that becomes yearly pension; rev: the points added to inflation
       each year to what has been built up while you are still working; schMin: the lowest normal pension age (it is the State Pension age, never under 65).
       NHS, Teachers' and Local Government are the England and Wales schemes. Checked on 2 January 2027 against: NHSBSA (2015 Scheme: 1/54th, CPI + 1.5%),
       Teachers' Pensions (career average: 1/57th, CPI + 1.6%), Civil Service Pensions (alpha: 2.32%, CPI), Local Government Pension Scheme Regulations 2013
       (1/49th, CPI) and GOV.UK (State Pension for people who were contracted out) */
    schChecked: '2 January 2027',
    schMin: 65,
    sch: {
      nhs: {
        name: 'NHS Pension Scheme',
        label: 'NHS Pension Scheme (England and Wales)',
        rate: 1 / 54,
        txt: '1/54th',
        rev: 1.5
      },
      tps: {
        name: 'Teachers’ Pension Scheme',
        label: 'Teachers’ Pension Scheme (England and Wales)',
        rate: 1 / 57,
        txt: '1/57th',
        rev: 1.6
      },
      csps: {
        name: 'Civil Service Pension Scheme (alpha)',
        label: 'Civil Service Pension Scheme (alpha)',
        rate: 0.0232,
        txt: '2.32%',
        rev: 0
      },
      lgps: {
        name: 'Local Government Pension Scheme',
        label: 'Local Government Pension Scheme (England and Wales)',
        rate: 1 / 49,
        txt: '1/49th',
        rev: 0
      }
    }
  }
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
  var r = Math.round(n);
  return '£' + (r === 0 ? 0 : r).toLocaleString('en-GB');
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
  /* the answer says which buyer it is worked out for, so the first figure a visitor sees is never taken for a different buyer's */
  if (type === 'std')
    notes.push(
      'Worked out for someone moving home, who will own only that one home. Change “Who is buying?” if that is not you.'
    );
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
    '<div class="tw" tabindex="0" role="region" aria-label="How the tax is worked out"><table><thead><tr><th>Slice of the price</th><th>Working</th><th>Tax</th></tr></thead><tbody>' +
    rows
      .map(function (r) {
        return (
          '<tr><td>' +
          (r.ads ? 'Additional Dwelling Supplement, whole price' : gbp0(r.from) + ' to ' + gbp0(r.to)) +
          '</td><td>' +
          gbp0(r.amt) +
          ' × ' +
          r.rate +
          '%</td><td>' +
          gbp(r.tax) +
          '</td></tr>'
        );
      })
      .join('') +
    '<tr class="tot"><td colspan="2">Total (rounded down to the pound)</td><td>' +
    gbp(tot) +
    '</td></tr></tbody></table></div>' +
    '<p class="note sum"><b>Adding it up:</b> ' +
    rows
      .map(function (r) {
        return gbp(r.tax);
      })
      .join(' + ') +
    ' = ' +
    gbp(
      rows.reduce(function (t, r) {
        return t + r.tax;
      }, 0)
    ) +
    (Math.abs(
      rows.reduce(function (t, r) {
        return t + r.tax;
      }, 0) - tot
    ) > 0.004
      ? ', rounded down to ' + gbp(tot)
      : '') +
    '</p>' +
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

/* ---------- income tax and take-home pay ---------- */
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
/* a tax code: returns { ok, kind, allow, note } or { ok:false, msg }. Only the codes people really see are accepted. */
function parseCode(raw) {
  var c = String(raw || '')
    .replace(/\s+/g, '')
    .toUpperCase();
  if (!c) return { ok: true, kind: 'none' };
  var m = /^([SC])?(.*?)(W1|M1|X)?$/.exec(c),
    pre = m[1] || '',
    core = m[2],
    suf = m[3] || '';
  if (/^(BR|D0|D1)$/.test(core) && !suf) {
    if (pre === 'S')
      return {
        ok: false,
        msg: 'Scottish codes (starting with S) need Scottish tax bands, which this calculator does not have yet.'
      };
    return { ok: true, kind: core, code: c };
  }
  if (c === 'NT') return { ok: true, kind: 'NT', code: c };
  var n = /^(\d{1,4})[LMNT]$/.exec(core),
    k = /^K(\d{1,4})$/.exec(core);
  if (!n && !k)
    return {
      ok: false,
      msg: 'That is not a valid tax code. Examples: 1257L, K475, BR, D0, D1, NT or 0T.'
    };
  if (pre === 'S')
    return {
      ok: false,
      msg: 'Scottish codes (starting with S) need Scottish tax bands, which this calculator does not have yet.'
    };
  if (n) return { ok: true, kind: 'allow', allow: +n[1] * 10, code: c };
  return { ok: true, kind: 'K', extra: +k[1] * 10, code: c };
}
function taxByCode(income, cd) {
  if (cd.kind === 'NT') return { tax: 0, pa: 0 };
  if (cd.kind === 'BR' || cd.kind === 'D0' || cd.kind === 'D1')
    return { tax: (income * { BR: 20, D0: 40, D1: 45 }[cd.kind]) / 100, pa: 0 };
  var it = incomeTaxFixed(income + (cd.kind === 'K' ? cd.extra : 0), cd.kind === 'K' ? 0 : cd.allow);
  return { tax: it.tax, pa: it.pa };
}
/* the same bands as incomeTax, with the allowance set by the code instead of reduced above 100,000 */
function incomeTaxFixed(income, pa) {
  var t = Math.max(0, income - pa),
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
function studentLoan(pay, plan, pg) {
  var tot = 0;
  [plan, pg ? 'pg' : ''].forEach(function (k) {
    var r = RATES.sl[k];
    if (r) tot += Math.max(0, Math.floor(pay - r[0])) * (r[1] / 100);
  });
  return tot;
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
function takeHome(gross, kind, penPct, sac, opt) {
  opt = opt || {};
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
  var it = opt.code && opt.code.kind !== 'none' ? taxByCode(taxable, opt.code) : incomeTax(taxable, RATES.pa),
    sl = studentLoan(kind === 'self' ? gross : sac ? gross - pen : gross, opt.plan, opt.pg);
  return {
    sl: sl,
    gross: gross,
    pension: pen,
    tax: it.tax,
    ni: ni,
    pa: it.pa,
    net: gross - pen - it.tax - ni - sl
  };
}
function runPay() {
  var out = $('#out'),
    g = num('#gross'),
    kind = $('#kind').value,
    pp = num('#pen') || 0,
    sac = $('#sac').value === 'sac',
    cd = parseCode(($('#code') || {}).value),
    plan = ($('#loan') || {}).value || '',
    pg = !!($('#pgl') || {}).checked,
    cm = $('#codeMsg');
  $('#sacRow').hidden = kind === 'self';
  if (cm) {
    cm.textContent = cd.ok ? '' : cd.msg;
    $('#code').setAttribute('aria-invalid', cd.ok ? 'false' : 'true');
  }
  $('#penLbl').textContent =
    kind === 'self' ? 'Pension contribution (% of profit)' : 'Pension contribution (% of pay)';
  if (!cd.ok) {
    out.innerHTML = '<p class="empty">Check the tax code. ' + esc(cd.msg) + '</p>';
    return;
  }
  if (!(g > 0)) {
    out.innerHTML = '<p class="empty">Enter your yearly pay and your take-home pay appears here.</p>';
    return;
  }
  if (g > 1e9 || pp < 0 || pp > 100) {
    out.innerHTML =
      '<p class="empty">Check the figures: pay must be a sensible yearly amount and the pension between 0% and 100%.</p>';
    return;
  }
  var r = takeHome(g, kind, pp, sac, { code: cd, plan: plan, pg: pg }),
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
    (r.sl ? row('Student loan', -r.sl) : '') +
    row('Take-home pay', r.net, true) +
    '</tbody></table></div>' +
    '<p class="note">You keep <b>' +
    ((r.net / r.gross) * 100).toFixed(1) +
    '%</b> of what you earn. Tax and National Insurance take <b>' +
    (((r.tax + r.ni) / r.gross) * 100).toFixed(1) +
    '%</b>.' +
    (cd.kind === 'none' && r.pa < RATES.pa
      ? ' Your personal allowance is reduced to ' + gbp0(r.pa) + ' because you earn over £100,000.'
      : '') +
    '</p>' +
    '<p class="note">Based on the ' +
    esc(RATES.taxYear) +
    ' tax year, ' +
    (cd.kind === 'none' ? 'a standard tax code (1257L)' : 'tax code ' + esc(cd.code)) +
    ' and no other income. For England, Wales and Northern Ireland. Scotland has different income tax bands.</p>';
}

/* ---------- buy to let: yield, rent cover and cash flow ---------- */
/* the rate the lender tests the rent against: the one typed in, or the usual rule */
function btlTestRate(rate, given) {
  return given > 0 ? given : Math.max(RATES.btl.test, rate + RATES.btl.add);
}
/* the stamp duty (or LBTT or LTT) and the other costs of buying: i has price, country ('eng', 'sco' or 'wal'), buyer ('extra' another home, 'company', or 'std'),
   nonRes (not resident in the UK, England only), legal, adviser, valuation and buyOther (pounds) */
function btlBuyCosts(i) {
  var country = i.country || 'eng';
  return {
    stamp: sdTotal(sdBands(i.price, i.buyer || 'extra', !!i.nonRes && country === 'eng', country)),
    buy: (i.legal || 0) + (i.adviser || 0) + (i.valuation || 0) + (i.buyOther || 0)
  };
}
/* the buy to let deposit calculator: the deposit is a percentage of the price, then the stamp duty and the other costs of buying are added.
   i: price, pct (the deposit, % of the price), and the costs as for btlBuyCosts */
function btlDeposit(i) {
  var c = btlBuyCosts(i),
    dep = (i.price * i.pct) / 100;
  return { dep: dep, loan: i.price - dep, stamp: c.stamp, buy: c.buy, funds: dep + c.stamp + c.buy };
}
/* i: price, dep (deposit, pounds), rent (pounds a month), rate (% a year), kind ('io' interest only, 'rep' repayment), years (term),
   cover (the rent cover wanted, %), test (the lender's test rate, % a year, or empty for the usual rule), agent (% of rent), costs (running costs, pounds a year),
   voids (empty weeks a year); and for the cash needed to buy: country ('eng', 'sco' or 'wal'), buyer ('extra' another home, 'company', or 'std' no other property),
   nonRes (not resident in the UK, England only), legal, adviser, valuation and buyOther (pounds) */
function btlCalc(i) {
  var loan = Math.max(0, i.price - i.dep),
    test = btlTestRate(i.rate, i.test),
    yr = i.rent * 12,
    n = Math.round((i.years || 0) * 12),
    pay = loan <= 0 ? 0 : i.kind === 'rep' ? (n > 0 ? mPay(loan, i.rate, n) : NaN) : (loan * i.rate) / 1200,
    testInt = (loan * test) / 100,
    lost = (yr * (i.voids || 0)) / 52,
    fee = ((yr - lost) * (i.agent || 0)) / 100,
    net = yr - lost - fee - (i.costs || 0),
    cover = testInt > 0 ? (yr / testInt) * 100 : Infinity,
    maxLoan = (yr * 10000) / (i.cover * test),
    cost = btlBuyCosts(i),
    stamp = cost.stamp,
    buy = cost.buy;
  return {
    loan: loan,
    ltv: (loan / i.price) * 100,
    test: test,
    yr: yr,
    testInt: testInt,
    cover: cover,
    pass: loan <= 0 || cover + 1e-9 >= i.cover,
    maxLoan: maxLoan,
    rentNeeded: (loan * test * i.cover) / 120000,
    extraDep: Math.max(0, loan - maxLoan),
    gross: (yr / i.price) * 100,
    lost: lost,
    fee: fee,
    costs: i.costs || 0,
    net: net,
    netYield: (net / i.price) * 100,
    pay: pay,
    flow: net - pay * 12,
    month: (net - pay * 12) / 12,
    stamp: stamp,
    buy: buy,
    funds: i.dep + stamp + buy
  };
}
/* the Simple calculator (the starting point) or the Advanced one: the same on both tabs */
function btlSimple() {
  return document.body.getAttribute('data-mode') !== 'adv';
}
/* the tab on show: 'btl' (the buy to let calculator) or 'dep' (the buy to let deposit calculator) */
function btlTabNow() {
  return document.body.getAttribute('data-tab') === 'dep' ? 'dep' : 'btl';
}
/* what the Simple calculator assumes, in words: shown under its answer and on the printout */
function btlAssume() {
  var f = RATES.fees;
  return (
    'This is the Simple calculator. It assumes an interest-only mortgage, a property in England bought as an additional home, the usual lender test (' +
    RATES.btl.cover +
    '% rent cover, at the higher of ' +
    RATES.btl.test +
    '% and your rate plus ' +
    RATES.btl.add +
    ' points), and typical fees of ' +
    gbp0(f.legal) +
    ' for legal costs, ' +
    gbp0(f.adviser) +
    ' for the adviser and ' +
    gbp0(f.valuation) +
    ' for the valuation, with no letting or running costs.'
  );
}
function depAssume() {
  var f = RATES.fees;
  return (
    'This is the Simple calculator. It assumes a deposit of ' +
    RATES.btl.dep +
    '% of the price, a property in England bought as an additional home, and typical fees of ' +
    gbp0(f.legal) +
    ' for legal costs, ' +
    gbp0(f.adviser) +
    ' for the adviser and ' +
    gbp0(f.valuation) +
    ' for the valuation.'
  );
}
/* the address ends #deposit for the deposit tab and #advanced for the Advanced calculator (#deposit-advanced for both) */
function btlHash() {
  var h =
    (btlTabNow() === 'dep' ? 'deposit' : '') +
    (btlTabNow() === 'dep' && !btlSimple() ? '-' : '') +
    (btlSimple() ? '' : 'advanced');
  try {
    history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
  } catch (e) {}
}
function btlMode(m, quiet) {
  var adv = m === 'adv';
  document.body.setAttribute('data-mode', adv ? 'adv' : 'simple');
  [
    ['modeSimple', !adv],
    ['modeAdv', adv]
  ].forEach(function (b) {
    var e = $('#' + b[0]);
    if (e) e.setAttribute('aria-pressed', String(b[1]));
  });
  if (!quiet) btlHash();
  runBtlTab();
}
function btlTab(t, quiet) {
  var dep = t === 'dep';
  document.body.setAttribute('data-tab', dep ? 'dep' : 'btl');
  [
    ['tabBtl', !dep],
    ['tabDep', dep]
  ].forEach(function (b) {
    var e = $('#' + b[0]);
    if (e) {
      e.setAttribute('aria-selected', String(b[1]));
      e.tabIndex = b[1] ? 0 : -1;
    }
  });
  if (!quiet) btlHash();
  runBtlTab();
}
/* what is on show: the buy to let calculator or the deposit calculator */
function runBtlTab() {
  if (btlTabNow() === 'dep') runDep();
  else runBtl();
}
function btlHint(rate, given) {
  return given > 0
    ? 'Using your test rate.'
    : isNaN(rate)
      ? 'Leave empty to use the usual rule: the higher of ' +
        RATES.btl.test +
        '% and your rate plus ' +
        RATES.btl.add +
        ' points.'
      : 'Using ' +
        String(Math.round(btlTestRate(rate, 0) * 100) / 100) +
        '%: the higher of ' +
        RATES.btl.test +
        '% and your rate plus ' +
        RATES.btl.add +
        ' points.';
}
/* the "Total funds needed" block: the deposit, the stamp duty and the other costs of buying, and the total.
   o: dep, stamp, buy, funds, country, buyer, nonRes, legal, adv, val, bother */
function btlFundsHtml(o) {
  var one = function (l, v, b) {
    return '<tr' + (b ? ' class="tot"' : '') + '><td>' + l + '</td><td>' + gbp(v) + '</td></tr>';
  };
  return (
    '<h3 class="h3s">Total funds needed</h3><div class="big"><span>Cash to put in to buy</span><b>' +
    gbp0(o.funds) +
    '</b><span> deposit plus the costs of buying</span></div><div class="tw" tabindex="0" role="region" aria-label="The deposit and the costs of buying"><table><thead><tr><th></th><th>Amount</th></tr></thead><tbody>' +
    one('Deposit', o.dep) +
    one(
      {
        eng: 'Stamp duty (SDLT)',
        sco: 'Land and Buildings Transaction Tax (LBTT)',
        wal: 'Land Transaction Tax (LTT)'
      }[o.country] +
        ', ' +
        { extra: 'additional property', company: 'bought by a company', std: 'standard rates' }[o.buyer] +
        (o.nonRes ? ', non-UK resident' : ''),
      o.stamp
    ) +
    (o.legal ? one('Legal costs', o.legal) : '') +
    (o.adv ? one('Adviser fee', o.adv) : '') +
    (o.val ? one('Valuation fee', o.val) : '') +
    (o.bother ? one('Other costs of buying', o.bother) : '') +
    one('Total funds needed', o.funds, true) +
    '</tbody></table></div><p class="note">That is ' +
    gbp0(o.stamp + o.buy) +
    ' on top of the deposit. Stamp duty is worked out as on the <a href="/calculators/stamp-duty">stamp duty calculator</a>. The fees are typical figures: change them to match your quotes.</p>'
  );
}
function runBtl() {
  var out = $('#out'),
    price = num('#price'),
    dep = num('#dep'),
    rent = num('#rent'),
    rate = num('#rate'),
    kind = $('#kind').value,
    years = num('#years'),
    cover = num('#cover'),
    test = num('#test'),
    agent = num('#agent'),
    costs = num('#costs'),
    voids = num('#voids'),
    country = ($('#country') || {}).value || 'eng',
    buyer = ($('#buyer') || {}).value || 'extra',
    nonRes = country === 'eng' && !!($('#nonres') || {}).checked,
    legal = num('#legal'),
    adv = num('#adv'),
    val = num('#val'),
    bother = num('#bother'),
    hint = $('#testhint'),
    pc = function (x) {
      return (Math.round(x * 10) / 10).toFixed(1) + '%';
    };
  var simple = btlSimple();
  if (simple) {
    /* only the price, deposit, rent and rate are used: everything else takes the usual starting figure, whatever is in the hidden boxes */
    kind = 'io';
    years = NaN;
    cover = RATES.btl.cover;
    test = NaN;
    agent = NaN;
    costs = NaN;
    voids = NaN;
    country = 'eng';
    buyer = 'extra';
    nonRes = false;
    legal = RATES.fees.legal;
    adv = RATES.fees.adviser;
    val = RATES.fees.valuation;
    bother = NaN;
  }
  if (hint) hint.textContent = btlHint(rate, test);
  if (isNaN(dep)) dep = 0;
  if (isNaN(agent)) agent = 0;
  if (isNaN(costs)) costs = 0;
  if (isNaN(voids)) voids = 0;
  if (isNaN(legal)) legal = 0;
  if (isNaN(adv)) adv = 0;
  if (isNaN(val)) val = 0;
  if (isNaN(bother)) bother = 0;
  if (!(cover > 0)) cover = RATES.btl.cover;
  if (!(price > 0) || !(rent > 0) || isNaN(rate)) {
    out.innerHTML =
      '<p class="empty">Enter the price, the rent and the interest rate and the answers appear here.</p>';
    return;
  }
  if (
    price > 1e10 ||
    rent > 1e8 ||
    rate < 0 ||
    rate > 100 ||
    dep < 0 ||
    agent < 0 ||
    agent > 100 ||
    costs < 0 ||
    costs > 1e9 ||
    voids < 0 ||
    voids > 52 ||
    legal < 0 ||
    adv < 0 ||
    val < 0 ||
    bother < 0 ||
    legal > 1e9 ||
    adv > 1e9 ||
    val > 1e9 ||
    bother > 1e9 ||
    cover > 1000 ||
    test > 100 ||
    years > 100
  ) {
    out.innerHTML =
      '<p class="empty">Those figures are outside what this calculator can work out. Check them.</p>';
    return;
  }
  if (dep > price) {
    out.innerHTML = '<p class="empty">The deposit cannot be more than the price. Check the figures.</p>';
    return;
  }
  if (kind === 'rep' && !(years > 0) && price > dep) {
    out.innerHTML = '<p class="empty">Enter the term in years to work out a repayment mortgage.</p>';
    return;
  }
  var inp = {
      price: price,
      dep: dep,
      rent: rent,
      rate: rate,
      kind: kind,
      years: years,
      cover: cover,
      test: test,
      agent: agent,
      costs: costs,
      voids: voids,
      country: country,
      buyer: buyer,
      nonRes: nonRes,
      legal: legal,
      adviser: adv,
      valuation: val,
      buyOther: bother
    },
    r = btlCalc(inp),
    row = function (l, m, y, b) {
      return (
        '<tr' +
        (b ? ' class="tot"' : '') +
        '><td>' +
        l +
        '</td><td>' +
        gbp(m) +
        '</td><td>' +
        gbp(y) +
        '</td></tr>'
      );
    },
    top,
    verdict;
  var funds = btlFundsHtml({
    dep: dep,
    stamp: r.stamp,
    buy: r.buy,
    funds: r.funds,
    country: country,
    buyer: buyer,
    nonRes: nonRes,
    legal: legal,
    adv: adv,
    val: val,
    bother: bother
  });
  var simpleNote = simple
    ? '<p class="note simplenote">' +
      btlAssume() +
      ' <button type="button" class="linkbtn" data-mode-go="adv">Switch to the Advanced calculator</button> to change any of these.</p>'
    : '';
  var depLink =
    '<p class="note">Not sure how much deposit to put down? Use the <button type="button" class="linkbtn" data-tab-go="dep">Buy to let deposit calculator</button>.</p>';
  if (r.loan <= 0) {
    top = '<div class="big"><span>Rent cover</span><b>No mortgage</b></div>';
    verdict =
      '<p class="verdict ok"><b>No test to pass.</b> With no borrowing there is no rent cover test. The yields and cash flow are below.</p>';
  } else {
    top =
      '<div class="big"><span>Rent cover at the lender’s test</span><b>' +
      (r.cover > 9999 ? 'over 9,999%' : pc(r.cover)) +
      '</b><span> the lender wants ' +
      pc(cover) +
      '</span></div>';
    verdict = r.pass
      ? '<p class="verdict ok"><b>Meets the test.</b> The rent covers the interest at the ' +
        pc(r.test) +
        ' test rate by ' +
        (r.cover > 9999 ? 'a very wide margin' : pc(r.cover)) +
        ', and the lender wants ' +
        pc(cover) +
        '. The rent supports borrowing up to ' +
        gbp0(r.maxLoan) +
        '.</p>'
      : '<p class="verdict bad"><b>Falls short.</b> To borrow ' +
        gbp0(r.loan) +
        ' the rent would need to be ' +
        gbp(r.rentNeeded) +
        ' a month. Or borrow no more than ' +
        gbp0(r.maxLoan) +
        ', which means about ' +
        gbp0(r.extraDep) +
        ' more deposit.</p>';
  }
  var costRows =
    (r.lost ? row('Empty weeks (' + voids + ')', -r.lost / 12, -r.lost) : '') +
    (r.fee ? row('Letting agent fee (' + agent + '%)', -r.fee / 12, -r.fee) : '') +
    (r.costs ? row('Running costs', -r.costs / 12, -r.costs) : '');
  out.innerHTML =
    top +
    verdict +
    '<div class="two"><div class="card2"><h3>Yield</h3><p>Gross yield <b>' +
    pc(r.gross) +
    '</b></p><p class="note">A year’s rent of ' +
    gbp0(r.yr) +
    ' on a price of ' +
    gbp0(price) +
    '.</p>' +
    (simple
      ? '<p class="note">Net yield, after empty weeks, the agent’s fee and your other costs, is in the Advanced calculator.</p>'
      : '<p>Net yield <b>' +
        pc(r.netYield) +
        '</b></p><p class="note">After empty weeks, the agent’s fee and your other costs. Before the mortgage.</p>') +
    '</div>' +
    '<div class="card2"><h3>Mortgage</h3><p>Borrowing <b>' +
    gbp0(r.loan) +
    '</b> (' +
    pc(r.ltv) +
    ' of the price)</p><p>' +
    (r.loan <= 0
      ? 'No mortgage payment.'
      : 'Payment <b>' +
        gbp(r.pay) +
        '</b> a month, ' +
        (kind === 'rep' ? 'repayment' : 'interest only') +
        ' at ' +
        rate +
        '%') +
    '</p>' +
    (r.loan > 0
      ? '<p class="note">At the ' +
        pc(r.test) +
        ' test rate the interest is ' +
        gbp0(r.testInt) +
        ' a year.</p>'
      : '') +
    '</div></div>' +
    funds +
    depLink +
    '<h3 class="h3s">Cash flow</h3><div class="tw" tabindex="0" role="region" aria-label="Rent, costs and mortgage each month and year"><table><thead><tr><th></th><th>Month</th><th>Year</th></tr></thead><tbody>' +
    row('Rent', rent, r.yr) +
    costRows +
    (r.loan > 0
      ? row(
          kind === 'rep' ? 'Mortgage payment (repayment)' : 'Mortgage payment (interest only)',
          -r.pay,
          -r.pay * 12
        )
      : '') +
    row('Left over, before tax', r.month, r.flow, true) +
    '</tbody></table></div>' +
    '<p class="note">This is before income tax, which depends on how the property is owned, and before any repairs you have not entered. The stamp duty and the other costs of buying are in the total funds above, not in this monthly figure.</p>' +
    simpleNote +
    '<p class="note">Lenders set their own test rate and rent cover, and may look at more than the rent, so treat this as a guide, not a quote.</p>';
}

/* the buy to let deposit calculator tab: a percentage of the price (25% to start with), then the stamp duty and the other costs of buying */
function runDep() {
  var out = $('#out'),
    price = num('#price'),
    pct = num('#dpct'),
    country = ($('#country') || {}).value || 'eng',
    buyer = ($('#buyer') || {}).value || 'extra',
    nonRes = country === 'eng' && !!($('#nonres') || {}).checked,
    legal = num('#legal'),
    adv = num('#adv'),
    val = num('#val'),
    bother = num('#bother'),
    simple = btlSimple(),
    pc = function (x) {
      return (Math.round(x * 10) / 10).toFixed(1) + '%';
    };
  if (simple) {
    /* only the price is used: everything else takes the usual starting figure, whatever is in the hidden boxes */
    pct = NaN;
    country = 'eng';
    buyer = 'extra';
    nonRes = false;
    legal = RATES.fees.legal;
    adv = RATES.fees.adviser;
    val = RATES.fees.valuation;
    bother = NaN;
  }
  if (isNaN(legal)) legal = 0;
  if (isNaN(adv)) adv = 0;
  if (isNaN(val)) val = 0;
  if (isNaN(bother)) bother = 0;
  if (!(pct > 0)) pct = RATES.btl.dep;
  if (!(price > 0)) {
    out.innerHTML =
      '<p class="empty">Enter the purchase price and the deposit, the stamp duty and the cash you need appear here.</p>';
    return;
  }
  if (
    price > 1e10 ||
    pct > 100 ||
    legal < 0 ||
    adv < 0 ||
    val < 0 ||
    bother < 0 ||
    legal > 1e9 ||
    adv > 1e9 ||
    val > 1e9 ||
    bother > 1e9
  ) {
    out.innerHTML =
      '<p class="empty">Those figures are outside what this calculator can work out. Check them.</p>';
    return;
  }
  var r = btlDeposit({
      price: price,
      pct: pct,
      country: country,
      buyer: buyer,
      nonRes: nonRes,
      legal: legal,
      adviser: adv,
      valuation: val,
      buyOther: bother
    }),
    dl = String(Math.round(pct * 10) / 10) + '%',
    taxName = { eng: 'stamp duty', sco: 'LBTT', wal: 'LTT' }[country];
  out.innerHTML =
    '<div class="big"><span>Deposit at ' +
    dl +
    '</span><b>' +
    gbp0(r.dep) +
    '</b><span> of the ' +
    gbp0(price) +
    ' price</span></div><p>' +
    dl +
    ' of ' +
    gbp0(price) +
    ' is ' +
    gbp0(r.dep) +
    '. Add ' +
    gbp0(r.stamp) +
    ' of ' +
    taxName +
    (r.buy ? ' and ' + gbp0(r.buy) + ' of other costs' : '') +
    ' and you need <b>' +
    gbp0(r.funds) +
    '</b> in all.</p><p class="note">' +
    (r.loan > 0
      ? 'That leaves a mortgage of ' + gbp0(r.loan) + ', which is ' + pc(100 - pct) + ' of the price.'
      : 'That is the whole price, so there is no mortgage.') +
    '</p>' +
    btlFundsHtml({
      dep: r.dep,
      stamp: r.stamp,
      buy: r.buy,
      funds: r.funds,
      country: country,
      buyer: buyer,
      nonRes: nonRes,
      legal: legal,
      adv: adv,
      val: val,
      bother: bother
    }) +
    '<p class="note">The rent can change the answer: a lender also wants the rent to cover the interest, so a low rent may mean you need more than ' +
    dl +
    ' down. Check it on the <button type="button" class="linkbtn" data-tab-go="btl">Buy to let calculator</button>.</p>' +
    (simple
      ? '<p class="note simplenote">' +
        depAssume() +
        ' <button type="button" class="linkbtn" data-mode-go="adv">Switch to the Advanced calculator</button> to change any of these.</p>'
      : '') +
    '<p class="note">Fees and lenders’ rules vary, so treat this as a guide, not a quote.</p>';
}

/* ---------- mortgage affordability: a guide to what lenders might lend ---------- */
/* i: i1 and i2 (yearly pay before tax: the second can be 0), debts (monthly payments on loans, cards and the like, pounds), dep (deposit, pounds),
   rate (% a year, or NaN to leave the payments out) and years (term). The range is the income multiples lenders commonly use, less what the
   monthly debts use up when they are weighed as a mortgage payment at a test rate. Take-home pay is for England, Wales and Northern Ireland. */
function affCalc(i) {
  var inc = i.i1 + i.i2,
    n = Math.round(i.years * 12),
    hasRate = isFinite(i.rate),
    test = hasRate ? i.rate + RATES.aff.add : RATES.aff.test,
    used = i.debts > 0 ? i.debts / mPay(1, test, n) : 0,
    net = (takeHome(i.i1, 'emp', 0, false).net + (i.i2 > 0 ? takeHome(i.i2, 'emp', 0, false).net : 0)) / 12;
  return {
    inc: inc,
    test: test,
    used: used,
    net: net,
    cols: [RATES.aff.lo, RATES.aff.mid, RATES.aff.hi].map(function (m) {
      var loan = Math.max(0, inc * m - used),
        price = loan + i.dep,
        pay = hasRate && loan > 0 ? mPay(loan, i.rate, n) : 0;
      return {
        mult: m,
        loan: loan,
        price: price,
        ltv: price > 0 ? (loan / price) * 100 : 0,
        pay: pay,
        stress: hasRate && loan > 0 ? mPay(loan, i.rate + RATES.aff.add, n) : 0,
        share: net > 0 ? (pay / net) * 100 : 0
      };
    })
  };
}
function runAff() {
  var out = $('#out'),
    i1 = num('#inc1'),
    i2 = num('#inc2'),
    debts = num('#debts'),
    dep = num('#dep'),
    rate = num('#rate'),
    years = num('#years'),
    pc = function (x) {
      return (Math.round(x * 10) / 10).toFixed(1) + '%';
    },
    x = function (m) {
      return String(m) + '×';
    };
  if (isNaN(i1)) i1 = 0;
  if (isNaN(i2)) i2 = 0;
  if (isNaN(debts)) debts = 0;
  if (isNaN(dep)) dep = 0;
  if (!(years > 0)) years = 25;
  if (!(i1 + i2 > 0)) {
    out.innerHTML = '<p class="empty">Enter your yearly income before tax and the answers appear here.</p>';
    return;
  }
  if (
    i1 < 0 ||
    i2 < 0 ||
    i1 > 1e8 ||
    i2 > 1e8 ||
    debts < 0 ||
    debts > 1e6 ||
    dep < 0 ||
    dep > 1e10 ||
    rate < 0 ||
    rate > 100 ||
    years > 50
  ) {
    out.innerHTML =
      '<p class="empty">Those figures are outside what this calculator can work out. Check them.</p>';
    return;
  }
  var r = affCalc({ i1: i1, i2: i2, debts: debts, dep: dep, rate: rate, years: years }),
    hasRate = isFinite(rate),
    lo = r.cols[0],
    mid = r.cols[1],
    hi = r.cols[2];
  if (hi.loan <= 0) {
    out.innerHTML =
      '<div class="big"><span>Lenders might offer</span><b>Very little</b></div><p class="verdict bad"><b>On these figures, not much.</b> Your monthly debts of ' +
      gbp0(debts) +
      ' use up more than ' +
      x(hi.mult) +
      ' your income gives, when they are weighed at a test rate of ' +
      pc(r.test) +
      '. Paying the debts down first would help, and an adviser can look at your whole picture.</p>';
    return;
  }
  var cell = function (f) {
      return r.cols
        .map(function (c) {
          return '<td>' + f(c) + '</td>';
        })
        .join('');
    },
    rows =
      '<tr><td>You could borrow</td>' +
      cell(function (c) {
        return gbp0(c.loan);
      }) +
      '</tr>' +
      (dep > 0
        ? '<tr><td>Home price with your deposit</td>' +
          cell(function (c) {
            return gbp0(c.price);
          }) +
          '</tr><tr><td>Loan to value</td>' +
          cell(function (c) {
            return c.loan > 0 ? pc(c.ltv) : '—';
          }) +
          '</tr>'
        : '') +
      (hasRate
        ? '<tr><td>Monthly payment at ' +
          rate +
          '%</td>' +
          cell(function (c) {
            return c.loan > 0 ? gbp(c.pay) : '—';
          }) +
          '</tr><tr><td>If the rate rose to ' +
          String(Math.round((rate + RATES.aff.add) * 100) / 100) +
          '%</td>' +
          cell(function (c) {
            return c.loan > 0 ? gbp(c.stress) : '—';
          }) +
          '</tr><tr><td>Share of take-home pay at ' +
          rate +
          '%</td>' +
          cell(function (c) {
            return c.loan > 0 ? pc(c.share) : '—';
          }) +
          '</tr>'
        : ''),
    smallDep =
      dep > 0 &&
      r.cols.some(function (c) {
        return c.loan > 0 && c.ltv > 95;
      });
  out.innerHTML =
    '<div class="big"><span>Lenders might offer around</span><b>' +
    gbp0(mid.loan) +
    '</b><span> typical: ' +
    x(mid.mult) +
    ' your income' +
    (r.used > 0 ? ', less your debts' : '') +
    '</span></div><p>The range is <b>' +
    gbp0(lo.loan) +
    '</b> to <b>' +
    gbp0(hi.loan) +
    '</b>. Each lender sets its own limits, so a real offer can be above or below this.</p>' +
    (dep > 0
      ? '<p>With your ' +
        gbp0(dep) +
        ' deposit, that is a home of about <b>' +
        gbp0(mid.price) +
        '</b>, and up to <b>' +
        gbp0(hi.price) +
        '</b> at the higher figure.</p>'
      : '') +
    (r.used > 0
      ? '<p class="note">Your monthly debts of ' +
        gbp0(debts) +
        ' take about ' +
        gbp0(r.used) +
        ' off each figure. That is what a mortgage payment of the same size would borrow at a test rate of ' +
        pc(r.test) +
        ' over ' +
        years +
        ' years.</p>'
      : '') +
    '<h3 class="h3s">' +
    (hasRate ? 'What that means each month' : 'The three figures') +
    '</h3><div class="tw" tabindex="0" role="region" aria-label="What you could borrow at the lower, typical and higher figures"><table><thead><tr><th></th><th>Lower (' +
    x(lo.mult) +
    ')</th><th>Typical (' +
    x(mid.mult) +
    ')</th><th>Higher (' +
    x(hi.mult) +
    ')</th></tr></thead><tbody>' +
    rows +
    '</tbody></table></div>' +
    (hasRate
      ? '<p class="note">Payments are for a repayment mortgage over ' +
        years +
        ' years. Take-home pay is ' +
        gbp(r.net) +
        ' a month after income tax and National Insurance (2026/27 rates for England, Wales and Northern Ireland). Many people aim to keep the payment to around a third of take-home pay or less, but your own spending matters more than any rule of thumb.</p>'
      : '<p class="note">Add an interest rate to see the monthly payments, what they would be if rates rose, and how much of your take-home pay they take.</p>') +
    (smallDep
      ? '<p class="note">Most lenders want a deposit of at least 5% of the price, so with a deposit this small you may not be able to borrow the full amount.</p>'
      : '') +
    '<p class="note">This is a guide, not a mortgage offer or advice. Lenders set their own rules and also look at your credit record, your spending, the type of income you have and the property. A mortgage adviser can tell you what lenders would really offer.</p>';
}

/* ---------- pension: how much to save each month for the income you want ---------- */
/* Everything is in today's money (it goes up with inflation, so it keeps its buying power). A growth rate is turned into a real rate after charges and
   inflation. The pot needed at retirement pays the income (less the State Pension once that starts) at the start of each year until the end age; the
   monthly saving is what, with the pot you already have, builds that pot. State Pension age is a guess from your age: the GOV.UK timetable says 66 for
   those born before 6 April 1960, 67 from 6 March 1961 to 5 April 1977, and 68 from 6 April 1978 (the years between are phased in by months). */
function penSpa(age, year) {
  var born = year - age;
  return born <= 1960 ? 66 : born <= 1977 ? 67 : 68;
}
/* what 1 a year is worth now for n years paid at the start of each year, when money grows at the real rate r */
function penAnn(r, n) {
  if (!(n > 0)) return 0;
  if (Math.abs(r) < 1e-12) return n;
  var v = 1 / (1 + r);
  return (1 - Math.pow(v, n)) / (1 - v);
}
/* The yearly pension a work pension should pay at retirement, in today's money. What you have built up so far ('built') is kept as it is. Each year from now
   until you retire builds pay x rate, and that slice is increased every year after it by inflation plus 'rev' points; inflation itself drops out in today's
   money, so the real increase is (1 + infl + rev) / (1 + infl) - 1, and the slice built in the last year has had no increase yet. years: the years to go */
function penSch(id, pay, built, years, infl) {
  var s = RATES.pen.sch[id];
  if (!s) return { built: 0, future: 0, total: 0, g: 0, fac: 0 };
  var f = infl || 0,
    g = (1 + (f + s.rev) / 100) / (1 + f / 100) - 1,
    n = years > 0 ? years : 0,
    fac = Math.abs(g) < 1e-12 ? n : (Math.pow(1 + g, n) - 1) / g,
    b = built > 0 ? built : 0,
    fut = (pay > 0 ? pay : 0) * s.rate * fac;
  return { built: b, future: fut, total: b + fut, g: g, fac: fac };
}
/* The pot needed at retirement to pay the income 'want' a year for N years, when money grows at the real rate r. The State Pension (spYr a year) starts k0 years
   after retirement and a work pension (sch a year) starts k1 years after it. Every year is paid at its start. Between two start dates the amount the pot has to
   find is the same each year, so the years are added up in up to three pieces: from the start to the first start date, to the second, and to the end. */
function penNeed(r, want, spYr, k0, sch, k1, N) {
  var v = 1 / (1 + r),
    cuts = [0, Math.min(k0, k1), Math.max(k0, k1), N].map(function (c) {
      return Math.min(Math.max(c, 0), N);
    }),
    total = 0;
  for (var j = 0; j < 3; j++) {
    var a = cuts[j],
      b = cuts[j + 1];
    if (!(b > a)) continue;
    total +=
      Math.max(0, want - (a >= k0 ? spYr : 0) - (a >= k1 ? sch : 0)) * Math.pow(v, a) * penAnn(r, b - a);
  }
  return total;
}
/* The pot needed pays the whole income until the State Pension (and a work pension, if there is one) starts, then only what they do not cover (never less than nothing).
   i: age, ret (retirement age), want (income a year, today's money, before tax), pot (pounds now), sp (State Pension a week), spa (State Pension age),
   end (the age the income should last to), grow (middle growth, % a year before charges), chg, infl (% a year), emp (employer pays in, a month),
   rel (tax relief, %), pay (yearly pay, or 0), sch (a work pension, a year in today's money, or 0), schAge (the age it starts, or 0 for the State Pension age) */
function penCalc(i) {
  var T = i.ret - i.age,
    n = Math.round(T * 12),
    N = i.end - i.ret,
    spYr = i.sp * 52,
    k0 = Math.max(0, i.spa - i.ret),
    sch = i.sch > 0 ? i.sch : 0,
    k1 = sch > 0 ? Math.max(0, (i.schAge > 0 ? i.schAge : i.spa) - i.ret) : Infinity,
    pay = i.pay > 0 ? i.pay / 12 : 0;
  return {
    T: T,
    N: N,
    spYr: spYr,
    k0: k0,
    sch: sch,
    k1: sch > 0 ? k1 : null,
    cols: [-RATES.pen.spread, 0, RATES.pen.spread].map(function (d) {
      var g = i.grow + d,
        r = (1 + (g - i.chg) / 100) / (1 + i.infl / 100) - 1,
        m = Math.pow(1 + r, 1 / 12) - 1,
        need = penNeed(r, i.want, spYr, k0, sch, k1, N),
        fv = i.pot * Math.pow(1 + r, T),
        fac = Math.abs(m) < 1e-12 ? n : (Math.pow(1 + m, n) - 1) / m,
        total = Math.max(0, (need - fv) / fac),
        own = Math.max(0, total - i.emp);
      return {
        g: g,
        r: r,
        need: need,
        fv: fv,
        build: Math.max(0, need - fv),
        total: total,
        own: own,
        net: own * (1 - i.rel / 100),
        share: pay > 0 ? (total / pay) * 100 : 0
      };
    })
  };
}
/* the Simple calculator or the Advanced one */
function penSimple() {
  return document.body.getAttribute('data-mode') !== 'adv';
}
function penAssume() {
  var q = RATES.pen;
  return (
    'This is the Simple calculator. It assumes the full new State Pension (' +
    gbp0(q.sp * 52) +
    ' a year) from the State Pension age worked out from your age, growth of ' +
    q.grow +
    '% a year in the middle case (' +
    (q.grow - q.spread) +
    '% low, ' +
    (q.grow + q.spread) +
    '% high) before charges of ' +
    q.chg +
    '%, inflation of ' +
    q.infl +
    '%, income until age ' +
    q.end +
    ', and ' +
    q.rel +
    '% tax relief on what you pay in.'
  );
}
function penHash() {
  try {
    history.replaceState(null, '', location.pathname + location.search + (penSimple() ? '' : '#advanced'));
  } catch (e) {}
}
function penMode(m, quiet) {
  var adv = m === 'adv';
  document.body.setAttribute('data-mode', adv ? 'adv' : 'simple');
  [
    ['modeSimple', !adv],
    ['modeAdv', adv]
  ].forEach(function (b) {
    var e = $('#' + b[0]);
    if (e) e.setAttribute('aria-pressed', String(b[1]));
  });
  if (!quiet) penHash();
  runPen();
}
/* a copy of the figures with some changed */
function penWith(o, x) {
  var c = {},
    k;
  for (k in o) c[k] = o[k];
  for (k in x) c[k] = x[k];
  return c;
}
/* The work pension question: shows the boxes that belong to the choice (the page carries data-sch="n" for one of the four schemes, "o" for another pension)
   and says in a line what the scheme does. Gives back the choice: the scheme's short name, 'other', or '' for none. */
function syncSch() {
  var el = $('#sch'),
    v = el ? el.value : '',
    S = RATES.pen.sch[v],
    kind = S ? 'n' : v === 'other' ? 'o' : '',
    info = $('#schinfo');
  if (kind) document.body.setAttribute('data-sch', kind);
  else document.body.removeAttribute('data-sch');
  if (info)
    info.textContent = S
      ? 'You build up ' +
        S.txt +
        ' of your pay as yearly pension each year. What you have built up is increased each year by inflation' +
        (S.rev > 0 ? ' plus ' + S.rev + '%' : '') +
        ' while you are still working. It is paid from your State Pension age (never under ' +
        RATES.pen.schMin +
        '), and goes up with inflation once it is being paid.'
      : v === 'other'
        ? 'Use this for a police, fire, armed forces, Scottish or Northern Irish scheme, a company final salary pension, or to try an early-retirement figure your scheme has worked out. It is counted from the age you give, and goes up with inflation once it is being paid.'
        : '';
  return kind ? v : '';
}
function runPen() {
  var out = $('#out'),
    age = num('#age'),
    ret = num('#ret'),
    amt = num('#want'),
    per = ($('#per') || {}).value || 'y',
    pot = num('#pot'),
    pay = num('#pay'),
    emp = num('#emp'),
    rel = num('#rel'),
    sp = num('#sp'),
    spa = num('#spa'),
    grow = num('#grow'),
    chg = num('#chg'),
    infl = num('#infl'),
    end = num('#end'),
    sch = syncSch(),
    spay = num('#spay'),
    sbuilt = num('#sbuilt'),
    sage = num('#sage'),
    ofix = num('#ofix'),
    oage = num('#oage'),
    Q = RATES.pen,
    year = new Date().getFullYear(),
    up = function (x) {
      return Math.ceil(x - 1e-9) + 0;
    },
    pc = function (x) {
      return (Math.round(x * 10) / 10).toFixed(1) + '%';
    },
    rt = function (x) {
      return String(Math.round(x * 100) / 100) + '%';
    };
  if (penSimple()) {
    /* only the age, the age to retire, the income and the pot are used: everything else takes the usual starting figure, whatever is in the hidden boxes */
    pay = NaN;
    emp = NaN;
    rel = NaN;
    sp = NaN;
    spa = NaN;
    grow = NaN;
    chg = NaN;
    infl = NaN;
    end = NaN;
    sage = NaN;
  }
  if (isNaN(pot)) pot = 0;
  if (isNaN(pay)) pay = 0;
  if (isNaN(emp)) emp = 0;
  if (isNaN(rel)) rel = Q.rel;
  if (isNaN(sp)) sp = Q.sp;
  if (isNaN(grow)) grow = Q.grow;
  if (isNaN(chg)) chg = Q.chg;
  if (isNaN(infl)) infl = Q.infl;
  if (!(end > 0)) end = Q.end;
  if (!(age > 0) || !(ret > 0) || !(amt > 0)) {
    out.innerHTML =
      '<p class="empty">Enter your age, the age you want to retire and the pension income you want, and the answers appear here.</p>';
    return;
  }
  if (
    age < 16 ||
    age > 84 ||
    ret > 85 ||
    amt > 1e7 ||
    pot < 0 ||
    pot > 1e10 ||
    pay < 0 ||
    pay > 1e8 ||
    emp < 0 ||
    emp > 1e6 ||
    sp < 0 ||
    sp > 2000 ||
    spa > 80 ||
    grow < -10 ||
    grow > 30 ||
    chg < 0 ||
    chg > 10 ||
    infl < -5 ||
    infl > 20 ||
    end > 120 ||
    spay < 0 ||
    spay > 1e7 ||
    sbuilt < 0 ||
    sbuilt > 1e6 ||
    ofix < 0 ||
    ofix > 1e7 ||
    sage > 100 ||
    oage > 100 ||
    [0, 20, 40, 45].indexOf(rel) < 0
  ) {
    out.innerHTML =
      '<p class="empty">Those figures are outside what this calculator can work out. Check them.</p>';
    return;
  }
  if (ret <= age) {
    out.innerHTML = '<p class="empty">The age you want to retire must be later than your age now.</p>';
    return;
  }
  if (end <= ret) {
    out.innerHTML =
      '<p class="empty">The income has to last beyond the age you retire. Check the age it should last to.</p>';
    return;
  }
  var wantYr = per === 'm' ? amt * 12 : amt,
    spaUsed = spa > 0 ? spa : penSpa(age, year),
    S = Q.sch[sch],
    built = S ? penSch(sch, spay, sbuilt, ret - age, infl) : null,
    schYr = built ? built.total : sch === 'other' && ofix > 0 ? ofix : 0,
    schAge = S ? (sage > 0 ? sage : Math.max(Q.schMin, spaUsed)) : oage > 0 ? oage : spaUsed,
    payUsed = pay > 0 ? pay : S && spay > 0 ? spay : 0,
    base = {
      age: age,
      ret: ret,
      want: wantYr,
      pot: pot,
      sp: sp,
      spa: spaUsed,
      end: end,
      grow: grow,
      chg: chg,
      infl: infl,
      emp: emp,
      rel: rel,
      pay: payUsed
    },
    r = penCalc(penWith(base, { sch: schYr, schAge: schAge })),
    r0 = schYr > 0 ? penCalc(penWith(base, { sch: 0 })) : null,
    slow = r.cols[0],
    mid = r.cols[1],
    fast = r.cols[2],
    cell = function (f) {
      return r.cols
        .map(function (c) {
          return '<td>' + f(c) + '</td>';
        })
        .join('');
    },
    mpa = year + (ret - age) >= 2028 ? 57 : 55,
    asked = gbp0(amt) + (per === 'm' ? ' a month' : ' a year'),
    top =
      mid.need <= 0 || mid.total <= 0
        ? '<div class="big wide"><span>To get ' +
          asked +
          ' from age ' +
          ret +
          '</span><b>Nothing more</b><span>to save on the middle case</span></div><p class="verdict ok"><b>You are already covered.</b> ' +
          (mid.need <= 0
            ? schYr > 0
              ? 'The State Pension and ' +
                (S ? 'your ' + S.name : 'the pension you typed') +
                ' pay at least that much.'
              : 'The State Pension alone pays at least that much.'
            : 'The pot you have now, growing at ' + rt(mid.g) + ' a year, is enough.') +
          ' Try the low case in the table below to see how much you could need if growth is poor.</p>'
        : '<div class="big wide"><span>To get ' +
          asked +
          ' from age ' +
          ret +
          '</span><b>' +
          gbp0(up(mid.total)) +
          ' a month</b><span>into your pension: the middle case, in today’s money</span></div><p>That is the total going into the pension each month' +
          (rel > 0 ? ', including tax relief' : '') +
          (emp > 0 ? (rel > 0 ? ' and ' : ', including ') + 'your employer’s ' + gbp0(emp) : '') +
          '. ' +
          (emp > 0 ? 'You would add ' + gbp0(up(mid.own)) + ' of it. ' : '') +
          (rel > 0
            ? 'After ' + rel + '% tax relief it costs you about <b>' + gbp0(up(mid.net)) + '</b> a month'
            : 'With no tax relief it costs you about <b>' + gbp0(up(mid.net)) + '</b> a month') +
          (payUsed > 0 ? ', and the total is about ' + pc(mid.share) + ' of your pay' : '') +
          '.</p><p>If your investments grow more slowly (' +
          rt(slow.g) +
          ' a year) you would need about <b>' +
          gbp0(up(slow.total)) +
          '</b> a month, and if they grow faster (' +
          rt(fast.g) +
          ') ' +
          (fast.total > 0
            ? 'about <b>' + gbp0(up(fast.total)) + '</b>.'
            : 'you would not need to save anything more.') +
          '</p>';
  var schTop = '',
    schNote = '',
    without =
      r0 && r0.cols[1].total > mid.total + 0.5
        ? ' Without it the middle case would need about <b>' + gbp0(up(r0.cols[1].total)) + '</b> a month.'
        : '';
  if (S && schYr > 0) {
    schTop =
      '<p class="schnote">Your <b>' +
      S.name +
      '</b> pension is counted: about <b>' +
      gbp0(schYr) +
      ' a year</b> from age ' +
      schAge +
      ', in today’s money' +
      (built.built > 0 && built.future > 0
        ? ' (' +
          gbp0(built.built) +
          ' built up so far and about ' +
          gbp0(built.future) +
          ' from the years you still work)'
        : built.future > 0
          ? ' (built from the years you still work)'
          : ' (what you have built up so far; add your pay to count the years you still work)') +
      '.' +
      without +
      '</p>';
    schNote =
      '<p class="note">Your ' +
      S.name +
      ' pension is counted from age ' +
      schAge +
      (sage > 0 ? '' : ', your normal pension age') +
      '. Each year ' +
      S.txt +
      ' of your pay is built up as yearly pension, and what has been built up is increased each year by inflation' +
      (S.rev > 0 ? ' plus ' + S.rev + '%' : '') +
      ' while you are still working. Your pay is taken as staying the same in today’s money. Lump sums from older parts of the scheme, pension you have bought and early-retirement reductions are not worked out.</p>' +
      (ret < schAge
        ? '<p class="note">You plan to stop work before age ' +
          schAge +
          ', so your pot pays the whole income until the pension starts. These pensions can usually be taken earlier, with a reduction: ask your scheme for an estimate at your age and try it under “Another pension”.</p>'
        : '');
  } else if (S) {
    schTop =
      '<p class="schnote">Add your pay, and the pension you have built up so far if you know it, and the calculator will count your <b>' +
      S.name +
      '</b> pension.</p>';
  } else if (sch === 'other' && schYr > 0) {
    schTop =
      '<p class="schnote">The pension you typed is counted: <b>' +
      gbp0(schYr) +
      ' a year</b> from age ' +
      schAge +
      ', in today’s money.' +
      without +
      '</p>';
    schNote =
      '<p class="note">The pension you typed is counted from age ' +
      schAge +
      (oage > 0 ? '' : ', your State Pension age') +
      ', and is taken as going up with inflation once it is being paid.</p>';
  }
  if (S && sp >= Q.sp - 0.005)
    schNote +=
      '<p class="note">Most public service pensions were “contracted out” of the additional State Pension until April 2016, so your State Pension may be less than the full amount. <a href="https://www.gov.uk/check-state-pension" rel="noopener">Check your forecast on GOV.UK</a> and type the weekly figure into the Advanced calculator.</p>';
  out.innerHTML =
    top +
    schTop +
    '<h3 class="h3s">The three growth cases</h3><div class="tw" tabindex="0" role="region" aria-label="The pension you need and the monthly saving at low, middle and high growth"><table><thead><tr><th></th><th>Low (' +
    rt(r.cols[0].g) +
    ')</th><th>Middle (' +
    rt(r.cols[1].g) +
    ')</th><th>High (' +
    rt(r.cols[2].g) +
    ')</th></tr></thead><tbody><tr><td>Pot needed at ' +
    ret +
    '</td>' +
    cell(function (c) {
      return gbp0(c.need);
    }) +
    '</tr><tr><td>Your pot now, grown to ' +
    ret +
    '</td>' +
    cell(function (c) {
      return gbp0(c.fv);
    }) +
    '</tr><tr><td>Still to build</td>' +
    cell(function (c) {
      return gbp0(c.build);
    }) +
    '</tr><tr class="tot"><td>Saving needed a month</td>' +
    cell(function (c) {
      return gbp0(up(c.total));
    }) +
    '</tr>' +
    (emp > 0
      ? '<tr><td>Of which you add</td>' +
        cell(function (c) {
          return gbp0(up(c.own));
        }) +
        '</tr>'
      : '') +
    (rel > 0
      ? '<tr><td>Your cost after ' +
        rel +
        '% relief</td>' +
        cell(function (c) {
          return gbp0(up(c.net));
        }) +
        '</tr>'
      : '') +
    (payUsed > 0
      ? '<tr><td>Share of your pay</td>' +
        cell(function (c) {
          return pc(c.share);
        }) +
        '</tr>'
      : '') +
    '</tbody></table></div><p class="note">The income is before tax, and is paid from age ' +
    ret +
    ' until age ' +
    end +
    '. ' +
    (sp > 0
      ? 'It counts ' +
        gbp0(r.spYr) +
        ' a year of State Pension (' +
        gbp(sp) +
        ' a week, today’s money) from age ' +
        spaUsed +
        (spa > 0 ? '' : ', which is our guess from your age: check yours on GOV.UK') +
        '. '
      : 'It counts no State Pension. ') +
    'All the amounts are in today’s money: what you save goes up each year with inflation (' +
    rt(infl) +
    '), and charges of ' +
    rt(chg) +
    ' a year come off the growth.</p>' +
    schNote +
    (ret < mpa
      ? '<p class="note">Most pensions cannot be taken before age ' +
        mpa +
        (new Date() < new Date(2028, 3, 6) ? ' (it is 55 now and rises to 57 on 6 April 2028)' : '') +
        ', so check you can retire that early.</p>'
      : '') +
    (penSimple()
      ? '<p class="note simplenote">' +
        penAssume() +
        ' <button type="button" class="linkbtn" data-mode-go="adv">Switch to the Advanced calculator</button> to change any of these.</p>'
      : '') +
    '<p class="note">This is a guide, not advice. Investments can fall as well as rise, and nothing here is guaranteed. Free, impartial guidance is available from MoneyHelper, and a regulated adviser can look at your whole picture.</p>';
}

/* ---------- start ---------- */
function syncCountry() {
  var c = $('#country'),
    row = $('#nonresrow');
  if (c && row) row.style.display = c.value !== 'eng' ? 'none' : '';
}
/* Save as PDF: the browser's own print window, which has a Save as PDF choice. A summary of the figures typed in is shown on the printout only. */
function printSummary() {
  var rows = [];
  document.querySelectorAll('form.fields [id]').forEach(function (el) {
    if (!/^(INPUT|SELECT)$/.test(el.tagName) || el.type === 'hidden') return;
    var lab = document.querySelector('label[for="' + el.id + '"]');
    if (!lab || lab.offsetParent === null) return;
    var name = lab.cloneNode(true);
    name.querySelectorAll('input,select,span.hint,span.ig,option').forEach(function (n) {
      n.remove();
    });
    var v =
      el.type === 'checkbox'
        ? el.checked
          ? 'Yes'
          : 'No'
        : el.tagName === 'SELECT'
          ? el.selectedOptions[0].text
          : el.value;
    if (v === '') return;
    rows.push('<tr><td>' + esc(name.textContent.trim()) + '</td><td>' + esc(v) + '</td></tr>');
  });
  var box = $('#printsum');
  if (box)
    box.innerHTML =
      '<h2>MySimpleDesk: ' +
      esc(
        document.body.getAttribute('data-calc') === 'btl' && btlTabNow() === 'dep'
          ? 'Buy to let deposit calculator'
          : (document.querySelector('h1') || {}).textContent || 'Calculator'
      ) +
      '</h2><p>Worked out on ' +
      new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
      '. A guide only: not financial, mortgage, tax, legal or investment advice, and not a quote, an offer or a recommendation. Speak to a regulated financial adviser before you make any financial decision. Rates checked ' +
      esc(
        { btl: RATES.btl.checked, aff: RATES.aff.checked, pen: RATES.pen.checked }[
          document.body.getAttribute('data-calc')
        ] || RATES.checked
      ) +
      '.</p><h3>The figures you entered</h3><table>' +
      rows.join('') +
      '</table>' +
      (document.body.getAttribute('data-calc') === 'btl' && btlSimple()
        ? '<p>' + esc(btlTabNow() === 'dep' ? depAssume() : btlAssume()) + '</p>'
        : document.body.getAttribute('data-calc') === 'pen' && penSimple()
          ? '<p>' + esc(penAssume()) + '</p>'
          : '');
}
function savePdf() {
  if (document.body.getAttribute('data-calc') !== 'budget') printSummary();
  var old = document.title;
  document.title = (document.querySelector('h1') || {}).textContent + ' result';
  var back = function () {
    document.title = old;
    window.removeEventListener('afterprint', back);
  };
  window.addEventListener('afterprint', back);
  window.print();
}
/* a plain notice when the rates may be out of date, so the page never quietly shows old figures */
function staleNotice() {
  var el = $('#ratesnote'),
    which = document.body.getAttribute('data-calc'),
    now = new Date(),
    iso =
      now.getFullYear() +
      '-' +
      ('0' + (now.getMonth() + 1)).slice(-2) +
      '-' +
      ('0' + now.getDate()).slice(-2),
    msg = '';
  if (!el) return;
  if (which === 'pay' && iso > RATES.validTo)
    msg =
      'These figures are for the ' +
      RATES.taxYear +
      ' tax year, which has ended. The new tax year’s rates are being updated, so check GOV.UK before you rely on this.';
  else if (which === 'btl' && (now - new Date(RATES.btl.checkedISO)) / 864e5 > 200)
    msg =
      'The usual lender tests on this page were last checked on ' +
      RATES.btl.checked +
      '. Check your lender’s own rent cover and test rate before you rely on this.';
  else if (which === 'pen' && iso > RATES.pen.validTo)
    msg =
      'The State Pension figure on this page is for the ' +
      RATES.pen.taxYear +
      ' tax year, which has ended. The new figure is being updated, so check GOV.UK before you rely on this.';
  else if (which === 'aff' && (now - new Date(RATES.aff.checkedISO)) / 864e5 > 200)
    msg =
      'The usual lender figures on this page were last checked on ' +
      RATES.aff.checked +
      '. Lenders change their rules often, so treat this as a rough guide.';
  else if (which === 'stamp' && (now - new Date(RATES.checkedISO)) / 864e5 > 200)
    msg =
      'These rates were last checked on ' +
      RATES.checked +
      '. Please check GOV.UK, Revenue Scotland or the Welsh Revenue Authority before you rely on them.';
  el.textContent = msg;
  el.hidden = !msg;
}
/* ---------- household budget planner ---------- */
/* The same lines, groups and "how often" sums as the Budget planner inside the app (js/app-budget.js): tests/suites/sitebudget.js checks
   the two give the same figures. Nothing typed here leaves the device; the figures are only kept in this browser if the visitor ticks the box. */
var BUD = {
  key: 'mysimpledesk.budget.v1',
  freq: [
    ['m', 'Monthly', 1],
    ['w', 'Weekly', 52 / 12],
    ['f', 'Every 4 weeks', 13 / 12],
    ['q', 'Every 3 months', 1 / 3],
    ['y', 'Yearly', 1 / 12]
  ],
  groups: [
    ['inc', 'Money coming in'],
    ['house', 'Your home'],
    ['living', 'Living costs'],
    ['debt', 'Debts and savings']
  ],
  lines: [
    ['inc', 'Take-home pay'],
    ['inc', 'Other income'],
    ['inc', 'Benefits and pensions'],
    ['house', 'Mortgage or rent'],
    ['house', 'Council tax'],
    ['house', 'Home insurance'],
    ['house', 'Gas and electricity'],
    ['house', 'Water'],
    ['house', 'Broadband and phone'],
    ['house', 'TV licence'],
    ['house', 'Repairs and upkeep'],
    ['living', 'Food and household'],
    ['living', 'Transport and fuel'],
    ['living', 'Children and childcare'],
    ['living', 'Health and personal'],
    ['living', 'Leisure and holidays'],
    ['debt', 'Loans and credit cards'],
    ['debt', 'Savings']
  ]
};
function budMonthly(a, f) {
  var x = BUD.freq.filter(function (q) {
    return q[0] === f;
  })[0];
  return (isFinite(+a) ? +a : 0) * (x ? x[2] : 1);
}
function budRow(g, l, a, f) {
  return (
    '<div class="budrow"><input class="budl" value="' +
    esc(l) +
    '" aria-label="What it is" maxlength="60"><input class="buda" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(a === '' || a == null ? '' : a) +
    '" aria-label="Amount in pounds" placeholder="0.00"><select class="budf" aria-label="How often">' +
    BUD.freq
      .map(function (q) {
        return '<option value="' + q[0] + '"' + (q[0] === f ? ' selected' : '') + '>' + q[1] + '</option>';
      })
      .join('') +
    '</select><span class="budm"><span class="sr">A month: </span><span class="bv"></span></span></div>'
  );
}
function budSaved() {
  try {
    return JSON.parse(localStorage.getItem(BUD.key) || 'null');
  } catch (e) {
    return null;
  }
}
function buildBudget() {
  var box = $('#budget');
  if (!box) return;
  var saved = budSaved(),
    lines =
      saved && saved.lines && saved.lines.length
        ? saved.lines
        : BUD.lines.map(function (x) {
            return { g: x[0], l: x[1], a: '', f: 'm' };
          });
  var goals =
    saved && saved.goals && saved.goals.length ? saved.goals : [{ name: '', target: '', by: '', saved: '' }];
  box.innerHTML =
    '<div class="budtabs" role="tablist"><button type="button" role="tab" data-btab="plan" aria-selected="true">Budget</button><button type="button" role="tab" data-btab="goals" aria-selected="false">Savings goals</button></div><div id="budPlan">' +
    BUD.groups
      .map(function (g) {
        return (
          '<section class="budgrp" data-bg="' +
          g[0] +
          '"><div class="budgh"><h3>' +
          esc(g[1]) +
          '</h3><span class="budgt"></span></div>' +
          lines
            .filter(function (l) {
              return l.g === g[0];
            })
            .map(function (l) {
              return budRow(l.g, l.l, l.a, l.f);
            })
            .join('') +
          '<button type="button" class="btn ghost sm" data-badd="' +
          g[0] +
          '">Add a line</button></section>'
        );
      })
      .join('') +
    '<p class="budtools"><label class="chk" for="budkeep"><input id="budkeep" type="checkbox"' +
    (saved ? ' checked' : '') +
    '> Remember my figures in this browser (they are never sent anywhere)</label> <button type="button" class="btn ghost sm" data-breset="1">Start again</button></p></div><div id="budGoals" hidden>' +
    '<p class="muted">Say what you are saving for and by when. We work out how much to put aside each month.</p><div id="goalList">' +
    goals.map(goalRow).join('') +
    '</div><button type="button" class="btn ghost sm" id="goalAdd" data-gadd="1">Add another goal</button>' +
    '<div class="budgoal budavail"><label>You can save each month (£)<input id="goalAvail" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(saved && saved.avail !== '' && saved.avail != null ? saved.avail : '') +
    '"></label><small id="goalAvailNote"></small></div><div id="goalSum"></div></div>';
}
function goalRow(g) {
  return (
    '<div class="budgoal"><label class="full">What for<input class="gname" value="' +
    esc(g.name || '') +
    '" maxlength="60" placeholder="For example, new boiler"></label><label>Target (£)<input class="gtarget" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(g.target === '' || g.target == null ? '' : g.target) +
    '" placeholder="0.00"></label><label>Needed by<input class="gby" type="month" value="' +
    esc(g.by || '') +
    '"></label><label class="full">Saved so far (£)<input class="gsaved" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(g.saved === '' || g.saved == null ? '' : g.saved) +
    '" placeholder="0.00"></label><div class="gres full" role="status" aria-live="polite"></div></div>'
  );
}
function readGoals() {
  var out = [];
  document.querySelectorAll('#budGoals .budgoal:not(.budavail)').forEach(function (r) {
    out.push({
      name: r.querySelector('.gname').value,
      target: r.querySelector('.gtarget').value === '' ? '' : Math.max(0, +r.querySelector('.gtarget').value),
      by: r.querySelector('.gby').value,
      saved: r.querySelector('.gsaved').value === '' ? '' : Math.max(0, +r.querySelector('.gsaved').value)
    });
  });
  return out;
}
/* what is still to save, divided by the whole months left, is the amount to put aside each month */
function goalCalc(g, avail) {
  var target = +g.target || 0,
    saved = Math.max(0, +g.saved || 0),
    left = Math.max(0, target - saved),
    m = /^(\d{4})-(\d{2})$/.exec(g.by || ''),
    now = new Date(),
    months = m ? (+m[1] - now.getFullYear()) * 12 + (+m[2] - 1 - now.getMonth()) : null,
    r = {
      target: target,
      saved: saved,
      left: left,
      months: months,
      need: 0,
      state: 'none',
      pct: 0,
      eta: null
    };
  if (!(target > 0)) return r;
  r.pct = Math.min(100, Math.round((saved / target) * 100));
  if (left <= 0) r.state = 'done';
  else if (months === null) {
    r.state = 'nodate';
    r.eta = avail > 0 ? Math.ceil(left / avail) : null;
  } else if (months < 1) {
    r.state = 'late';
    r.need = left;
  } else {
    r.state = 'ok';
    r.need = left / months;
  }
  return r;
}
function runGoals(base) {
  var box = $('#budGoals');
  if (!box) return;
  var av = $('#goalAvail'),
    custom = av && av.value !== '',
    avail = custom ? Math.max(0, +av.value || 0) : Math.max(0, base),
    goals = readGoals(),
    need = 0,
    n = 0;
  if (av && !custom) av.placeholder = String(Math.round(Math.max(0, base) * 100) / 100);
  var note = $('#goalAvailNote');
  if (note)
    note.textContent = custom
      ? 'Your own figure. Empty the box to use what is left over from the Budget tab.'
      : 'Filled in from what is left over on the Budget tab. Type a different amount if you plan to save more or less.';
  document.querySelectorAll('#budGoals .budgoal:not(.budavail)').forEach(function (r, i) {
    var c = goalCalc(goals[i], avail),
      html = '';
    if (c.state === 'ok' || c.state === 'late') {
      need += c.need;
      n++;
    }
    if (c.state === 'none') html = '<small>Put in a target to see how much to put aside.</small>';
    else {
      html =
        '<div class="budbar" aria-hidden="true"><i style="width:' +
        c.pct +
        '%"></i></div><small>' +
        gbp(c.saved) +
        ' of ' +
        gbp(c.target) +
        ' (' +
        c.pct +
        '%)</small><br>';
      if (c.state === 'done') html += '<b class="budok">Goal reached</b>';
      else if (c.state === 'nodate')
        html += c.eta
          ? '<b>About ' +
            c.eta +
            (c.eta === 1 ? ' month' : ' months') +
            '</b> <small>if you put aside ' +
            gbp(avail) +
            ' a month. Or choose a date to see the monthly amount.</small>'
          : '<small>Choose a date to see how much to put aside each month.</small>';
      else if (c.state === 'late')
        html +=
          '<b>That date has passed.</b> <small>Still to save: ' +
          gbp(c.left) +
          '. Choose a later date.</small>';
      else
        html +=
          '<b>Put aside ' +
          gbp(c.need) +
          ' a month</b> <small>for ' +
          c.months +
          (c.months === 1 ? ' month' : ' months') +
          '</small>';
    }
    r.querySelector('.gres').innerHTML = html;
  });
  var msg = !n
    ? 'Put in a target and a date to see how much to put aside.'
    : need <= avail + 0.005
      ? '<span class="budok">Fits in the ' + gbp(avail) + ' a month you can save.</span>'
      : '<span class="budwarn">You would need ' +
        gbp(need - avail) +
        ' more a month. You can save ' +
        gbp(avail) +
        '.</span>';
  $('#goalSum').innerHTML =
    '<div class="budsum"><div><span>To put aside</span><b>' +
    gbp(need) +
    '</b><small>a month for all goals</small></div></div><p>' +
    msg +
    '</p>';
  return goals;
}
function readBudget() {
  var out = [];
  document.querySelectorAll('#budget .budgrp').forEach(function (sec) {
    sec.querySelectorAll('.budrow').forEach(function (r) {
      out.push({
        g: sec.getAttribute('data-bg'),
        l: r.querySelector('.budl').value,
        a: r.querySelector('.buda').value === '' ? '' : Math.max(0, +r.querySelector('.buda').value),
        f: r.querySelector('.budf').value
      });
    });
  });
  return out;
}
function runBudget() {
  var lines = readBudget(),
    g = { inc: 0, house: 0, living: 0, debt: 0 };
  lines.forEach(function (l) {
    g[l.g] += budMonthly(l.a, l.f);
  });
  document.querySelectorAll('#budget .budrow').forEach(function (r, i) {
    var m = budMonthly(lines[i].a, lines[i].f);
    r.querySelector('.budm .bv').textContent = lines[i].a > 0 ? gbp(m) : '';
  });
  document.querySelectorAll('#budget .budgrp').forEach(function (sec) {
    sec.querySelector('.budgt').textContent = gbp(g[sec.getAttribute('data-bg')]) + ' a month';
  });
  var inc = g.inc,
    out = g.house + g.living + g.debt,
    left = inc - out,
    any = lines.some(function (l) {
      return l.a > 0;
    }),
    res = $('#out');
  var pct = function (x) {
    return inc > 0 ? Math.round((x / inc) * 100) + '% of what comes in' : '';
  };
  if (res)
    res.innerHTML = !any
      ? '<p class="muted">Put in what comes in and what goes out, and you will see what is left over each month and each year.</p>'
      : '<div class="budsum"><div><span>Money coming in</span><b>' +
        gbp(inc) +
        '</b><small>a month</small></div><div><span>Going out</span><b>' +
        gbp(out) +
        '</b><small>a month</small></div><div class="budleft ' +
        (inc > 0 ? (left < 0 ? 'neg' : 'pos') : 'none') +
        '"><span>' +
        (inc > 0 && left < 0 ? 'Short' : 'Left over') +
        '</span><b>' +
        (inc > 0 ? gbp(Math.abs(left)) : '—') +
        '</b><small>' +
        (inc > 0 ? 'a month · ' + gbp(Math.abs(left) * 12) + ' a year' : 'put in what comes in') +
        '</small></div></div><table class="budtab"><thead><tr><th>Where it goes</th><th>A month</th><th>A year</th><th></th></tr></thead><tbody>' +
        BUD.groups
          .slice(1)
          .map(function (q) {
            return (
              '<tr><td>' +
              esc(q[1]) +
              '</td><td>' +
              gbp(g[q[0]]) +
              '</td><td>' +
              gbp(g[q[0]] * 12) +
              '</td><td>' +
              esc(pct(g[q[0]])) +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table>' +
        (left < 0
          ? '<p class="budnote">More goes out than comes in. Look at the biggest group above first.</p>'
          : '');
  /* the printout: a clear title, three boxes with the totals, then each group's lines in a table (nothing is printed as zeros when nothing is entered) */
  var ps = $('#printsum');
  if (ps)
    ps.innerHTML =
      '<div class="pbhead"><span class="pbbrand">MySimpleDesk</span><h2>Household budget planner</h2><p>Worked out on ' +
      new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
      '. A planning guide only.</p></div>' +
      (!any
        ? '<p class="pbnone">No figures have been entered yet.</p>'
        : '<div class="pbsum"><div><span>Money coming in</span><b>' +
          gbp(inc) +
          '</b><small>a month</small></div><div><span>Going out</span><b>' +
          gbp(out) +
          '</b><small>a month</small></div><div class="' +
          (left < 0 ? 'neg' : 'pos') +
          '"><span>' +
          (left < 0 ? 'Short' : 'Left over') +
          '</span><b>' +
          gbp(Math.abs(left)) +
          '</b><small>a month · ' +
          gbp(Math.abs(left) * 12) +
          ' a year</small></div></div>' +
          BUD.groups
            .map(function (q) {
              var rows = lines.filter(function (l) {
                return l.g === q[0] && l.a > 0;
              });
              return rows.length
                ? '<section class="pbgrp"><h3><span>' +
                    esc(q[1]) +
                    '</span><span>' +
                    gbp(g[q[0]]) +
                    ' a month</span></h3><table><thead><tr><th>What</th><th>Amount</th><th>A month</th></tr></thead><tbody>' +
                    rows
                      .map(function (l) {
                        var f = BUD.freq.filter(function (x) {
                          return x[0] === l.f;
                        })[0];
                        return (
                          '<tr><td>' +
                          esc(l.l) +
                          '</td><td>' +
                          gbp(l.a) +
                          ' <small>' +
                          esc(f ? f[1].toLowerCase() : '') +
                          '</small></td><td>' +
                          gbp(budMonthly(l.a, l.f)) +
                          '</td></tr>'
                        );
                      })
                      .join('') +
                    '</tbody></table></section>'
                : '';
            })
            .join(''));
  var goals = runGoals(left),
    gv = $('#goalAvail');
  /* the printout also lists the savings goals that have been filled in */
  if (ps && goals) {
    var gp = goals.filter(function (x) {
      return +x.target > 0;
    });
    if (gp.length)
      ps.innerHTML +=
        '<section class="pbgrp"><h3><span>Savings goals</span></h3><table><thead><tr><th>What for</th><th>Saved so far</th><th>To put aside</th></tr></thead><tbody>' +
        gp
          .map(function (x) {
            var c = goalCalc(x, 0);
            return (
              '<tr><td>' +
              esc(x.name || 'Goal') +
              '</td><td>' +
              gbp(c.saved) +
              ' of ' +
              gbp(c.target) +
              '</td><td>' +
              (c.state === 'ok' || c.state === 'late'
                ? gbp(c.need) + ' a month'
                : c.state === 'done'
                  ? 'Reached'
                  : '') +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table></section>';
  }
  /* only if the visitor ticked the box, the figures are kept in this browser */
  try {
    if ($('#budkeep') && $('#budkeep').checked)
      localStorage.setItem(
        BUD.key,
        JSON.stringify({ lines: lines, goals: goals || [], avail: gv ? gv.value : '' })
      );
    else localStorage.removeItem(BUD.key);
  } catch (e) {}
}
function budClick(e) {
  var t =
    e.target && e.target.closest
      ? e.target.closest('[data-badd],[data-breset],[data-btab],[data-gadd]')
      : null;
  if (!t) return;
  if (t.hasAttribute('data-btab')) {
    var gt = t.getAttribute('data-btab') === 'goals';
    $('#budPlan').hidden = gt;
    $('#budGoals').hidden = !gt;
    if ($('#out')) $('#out').hidden = gt;
    document.querySelectorAll('#budget [data-btab]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b === t));
    });
    return;
  }
  if (t.hasAttribute('data-gadd')) {
    if (document.querySelectorAll('#budGoals .budgoal:not(.budavail)').length < 5) {
      var gd = document.createElement('div');
      gd.innerHTML = goalRow({});
      $('#goalList').appendChild(gd.firstChild);
    }
    $('#goalAdd').hidden = document.querySelectorAll('#budGoals .budgoal:not(.budavail)').length >= 5;
    runBudget();
    return;
  }
  if (t.hasAttribute('data-badd')) {
    var sec = t.closest('.budgrp'),
      d = document.createElement('div');
    d.innerHTML = budRow(sec.getAttribute('data-bg'), '', '', 'm');
    sec.insertBefore(d.firstChild, t);
    sec.querySelectorAll('.budl')[sec.querySelectorAll('.budl').length - 1].focus();
  } else if (t.hasAttribute('data-breset')) {
    try {
      localStorage.removeItem(BUD.key);
    } catch (x) {}
    buildBudget();
  }
  runBudget();
}
function start() {
  var which = document.body.getAttribute('data-calc'),
    run = {
      stamp: runStamp,
      mortgage: runMortgage,
      pay: runPay,
      budget: runBudget,
      btl: runBtlTab,
      aff: runAff,
      pen: runPen
    }[which];
  if (!run) return;
  document.addEventListener('submit', function (e) {
    e.preventDefault();
  });
  if (which === 'budget') {
    buildBudget();
    document.addEventListener('click', budClick);
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#savepdf')) {
      if (which === 'budget') runBudget();
      savePdf();
    }
  });
  document.addEventListener('input', run);
  document.addEventListener('change', function () {
    syncCountry();
    run();
  });
  if (which === 'pen') {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#modeSimple, #modeAdv, [data-mode-go]') : null;
      if (!t) return;
      penMode(t.id === 'modeSimple' ? 'simple' : 'adv');
      if (t.hasAttribute('data-mode-go') && $('#pay')) $('#pay').focus();
    });
    var penFromAddress = function () {
      penMode(/advanced/.test(location.hash) ? 'adv' : 'simple', true);
    };
    window.addEventListener('hashchange', penFromAddress);
    penFromAddress();
  }
  if (which === 'btl') {
    document.addEventListener('click', function (e) {
      var t =
        e.target && e.target.closest
          ? e.target.closest('#modeSimple, #modeAdv, [data-mode-go], #tabBtl, #tabDep, [data-tab-go]')
          : null;
      if (!t) return;
      if (t.id === 'tabBtl' || t.id === 'tabDep' || t.hasAttribute('data-tab-go')) {
        btlTab(t.id === 'tabDep' || t.getAttribute('data-tab-go') === 'dep' ? 'dep' : 'btl');
        if (t.hasAttribute('data-tab-go') && $('#price')) $('#price').focus();
        return;
      }
      btlMode(t.id === 'modeSimple' ? 'simple' : 'adv');
      if (t.hasAttribute('data-mode-go')) {
        var f = $(btlTabNow() === 'dep' ? '#dpct' : '#kind');
        if (f) f.focus();
      }
    });
    /* the arrow keys move between the two tabs */
    document.addEventListener('keydown', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#tabBtl, #tabDep') : null;
      if (!t || !/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
      e.preventDefault();
      var next = e.key === 'Home' ? 'btl' : e.key === 'End' ? 'dep' : t.id === 'tabBtl' ? 'dep' : 'btl';
      btlTab(next);
      var nb = $(next === 'dep' ? '#tabDep' : '#tabBtl');
      if (nb) nb.focus();
    });
    var fromAddress = function () {
      btlTab(/deposit/.test(location.hash) ? 'dep' : 'btl', true);
      btlMode(/advanced/.test(location.hash) ? 'adv' : 'simple', true);
    };
    window.addEventListener('hashchange', fromAddress);
    fromAddress();
  }
  staleNotice();
  syncCountry();
  var chk = $('#checked');
  if (chk)
    chk.textContent =
      { btl: RATES.btl.checked, aff: RATES.aff.checked, pen: RATES.pen.checked }[which] || RATES.checked;
  run();
}
if (typeof document !== 'undefined' && document.body) start();
/* used by the tests */
if (typeof window !== 'undefined')
  window.SITECALC = {
    parseCode: parseCode,
    sdBands: sdBands,
    sdTotal: sdTotal,
    mPay: mPay,
    takeHome: takeHome,
    incomeTax: incomeTax,
    classOne: classOne,
    classFour: classFour,
    budMonthly: budMonthly,
    btlCalc: btlCalc,
    btlDeposit: btlDeposit,
    btlTestRate: btlTestRate,
    affCalc: affCalc,
    penCalc: penCalc,
    penSch: penSch,
    penNeed: penNeed,
    penSpa: penSpa,
    RATES: RATES
  };
