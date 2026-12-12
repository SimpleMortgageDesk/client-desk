'use strict';
/* MySimpleDesk app: The Tax Calculator for accountants: VAT, a sole trader estimate and a limited company director planner,
   for the previous, current and next tax year. Rates are all in the TAXY table, so a new Budget is one small edit.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* Rates for England, Wales and Northern Ireland (Scotland sets its own income tax bands).
   2027/28 uses the rates announced so far and is shown as an estimate. */
var TAXY = {
  '2025-26': {
    pa: 12570,
    basic: 37700,
    add: 125140,
    divRates: [0.0875, 0.3375, 0.3935],
    divAllow: 500
  },
  '2026-27': {
    pa: 12570,
    basic: 37700,
    add: 125140,
    divRates: [0.1075, 0.3575, 0.3935],
    divAllow: 500
  },
  '2027-28': {
    pa: 12570,
    basic: 37700,
    add: 125140,
    divRates: [0.1075, 0.3575, 0.3935],
    divAllow: 500,
    est: true
  }
};
var TAXC = {
  rates: [0.2, 0.4, 0.45],
  taper: 100000,
  ni4: [0.06, 0.02],
  ni4lo: 12570,
  ni4hi: 50270,
  eeNI: [0.08, 0.02],
  erNI: 0.15,
  erSt: 5000,
  empAllow: 10500,
  class1A: 0.15,
  ctLo: 50000,
  ctHi: 250000,
  ctSmall: 0.19,
  ctMain: 0.25,
  ctMR: 3 / 200,
  pensionAA: 60000
};
/* allowable expenses: the usual headings, added up into one total */
var TC_EXP = [
  ['Office, premises and utilities', 'rent, rates, heat, light, home office'],
  ['Travel and vehicle', 'fuel, mileage, parking, repairs, van or car running costs'],
  ['Staff and subcontractors', 'wages, employer NI, pension, subcontractor costs'],
  ['Stock, materials and equipment', 'goods for resale, materials, tools, small equipment'],
  ['Insurance', 'public liability, professional indemnity, business insurance'],
  ['Professional fees', 'accountant, legal, bookkeeping, subscriptions, licences'],
  ['Advertising and marketing', 'website, adverts, leaflets, promotion'],
  ['Phone, internet and software', 'mobile, broadband, apps and subscriptions'],
  ['Finance and bank charges', 'bank fees, card fees, loan interest on business loans'],
  ['Training and other costs', 'courses, uniform, cleaning, anything else allowable']
];
var tcYear = 'cur',
  tcTab = 'vat',
  tcTips = false;
/* the tax year that starts on 6 April: 'cur' is today's, 'prev' the one before, 'next' the one after */
function tcKey(w) {
  var y = TODAY.getFullYear();
  if (TODAY < new Date(y, 3, 6)) y--;
  y += w === 'prev' ? -1 : w === 'next' ? 1 : 0;
  return y + '-' + String(y + 1).slice(2);
}
function tcRates(k) {
  if (TAXY[k]) return TAXY[k];
  var ks = Object.keys(TAXY).sort();
  var r = Object.assign({}, TAXY[k < ks[0] ? ks[0] : ks[ks.length - 1]]);
  r.est = true;
  return r;
}
function tcLabel(w) {
  return tcKey(w).replace('-', '/');
}
/* income tax: non-savings income first, then dividends on top. ext = pension and Gift Aid that widen the basic-rate band */
function tcIncomeTax(ns, div, ext, y) {
  ns = Math.max(0, ns);
  div = Math.max(0, div);
  ext = Math.max(0, ext || 0);
  var ani = ns + div - ext,
    pa = ani > TAXC.taper ? Math.max(0, y.pa - (ani - TAXC.taper) / 2) : y.pa,
    tns = Math.max(0, ns - pa),
    tdiv = Math.max(0, div - Math.max(0, pa - ns)),
    bands = [
      [0, y.basic + ext],
      [y.basic + ext, y.add],
      [y.add, Infinity]
    ],
    nsTax = 0,
    divTax = 0,
    allow = y.divAllow;
  bands.forEach(function (b, i) {
    nsTax += Math.max(0, Math.min(tns, b[1]) - b[0]) * TAXC.rates[i];
    var d = Math.max(0, Math.min(tns + tdiv, b[1]) - Math.max(tns, b[0])),
      free = Math.min(allow, d);
    allow -= free;
    divTax += (d - free) * y.divRates[i];
  });
  return { tax: nsTax + divTax, nsTax: nsTax, divTax: divTax, pa: pa };
}
function tcClass4(p) {
  return (
    Math.max(0, Math.min(p, TAXC.ni4hi) - TAXC.ni4lo) * TAXC.ni4[0] +
    Math.max(0, p - TAXC.ni4hi) * TAXC.ni4[1]
  );
}
function tcEeNI(s) {
  return (
    Math.max(0, Math.min(s, TAXC.ni4hi) - TAXC.ni4lo) * TAXC.eeNI[0] +
    Math.max(0, s - TAXC.ni4hi) * TAXC.eeNI[1]
  );
}
/* corporation tax with marginal relief; the limits are shared out between associated companies */
function tcCT(p, assoc) {
  if (p <= 0) return 0;
  var n = 1 + Math.max(0, assoc || 0),
    lo = TAXC.ctLo / n,
    hi = TAXC.ctHi / n;
  if (p <= lo) return p * TAXC.ctSmall;
  if (p >= hi) return p * TAXC.ctMain;
  return p * TAXC.ctMain - (hi - p) * TAXC.ctMR;
}
/* the whole director picture for one set of figures */
function tcDirector(o, y) {
  var erRaw = Math.max(0, o.S - TAXC.erSt) * TAXC.erNI,
    ea = o.ea ? Math.min(TAXC.empAllow, erRaw) : 0,
    er = erRaw - ea,
    c1a = o.B * TAXC.class1A,
    tp = o.P - o.S - er - o.E - c1a - o.C,
    ct = tcCT(tp, o.assoc),
    av = Math.max(0, tp - ct),
    d = o.D == null ? av : Math.min(o.D, av),
    sp = Math.min(100, Math.max(0, o.sp)) / 100,
    dSp = d * sp,
    dMe = d - dSp,
    ext = o.PP + o.GA,
    me = tcIncomeTax(o.S + o.B + o.O, dMe, ext, y),
    me0 = tcIncomeTax(o.O, 0, ext, y),
    sh = tcIncomeTax(o.SPO, dSp, 0, y),
    sh0 = tcIncomeTax(o.SPO, 0, 0, y),
    ee = tcEeNI(o.S),
    myTax = me.tax - me0.tax,
    spTax = sh.tax - sh0.tax,
    cash = o.S + dMe - myTax - ee - o.PP * 0.8 - o.GA * 0.8,
    spNet = dSp - spTax,
    tax = ct + er + c1a + ee + myTax + spTax;
  return {
    erRaw: erRaw,
    ea: ea,
    er: er,
    c1a: c1a,
    tp: tp,
    ct: ct,
    av: av,
    d: d,
    dMe: dMe,
    dSp: dSp,
    retained: av - d,
    myTax: myTax,
    spTax: spTax,
    ee: ee,
    cash: cash,
    spNet: spNet,
    tax: tax,
    pension: o.E + o.PP,
    kept: cash + spNet + (av - d) + o.E + o.PP,
    me: me,
    capped: o.D != null && o.D > av
  };
}
function tcNum(id) {
  var e = $('#' + id),
    v = e ? parseFloat(e.value) : NaN;
  return isNaN(v) ? 0 : v;
}
function tcDirIn() {
  var d = $('#dD'),
    dv = d && d.value.trim() !== '' ? parseFloat(d.value) : null;
  return {
    P: tcNum('dG') - tcExpTotal('de'),
    G: tcNum('dG'),
    X: tcExpTotal('de'),
    S: tcNum('dS'),
    E: tcNum('dE'),
    B: tcNum('dB'),
    C: tcNum('dC'),
    D: dv != null && !isNaN(dv) ? dv : null,
    O: tcNum('dO'),
    PP: tcNum('dPP'),
    GA: tcNum('dGA'),
    sp: tcNum('dSP'),
    SPO: tcNum('dSPO'),
    assoc: Math.round(tcNum('dAs')),
    ea: !!($('#dEA') && $('#dEA').checked)
  };
}
/* the expenses boxes for one calculator (prefix 'se' for the sole trader, 'de' for the company) */
function tcExpSection(pre) {
  /* the boxes are tucked away until asked for: the total stays in view, and anything typed in them still counts */
  return (
    '<div class="crow" style="margin-top:14px;align-items:center"><span><b>Allowable expenses</b> <span class="muted">total <b id="' +
    pre +
    'Tot">£0.00</b></span></span><button type="button" class="btn ghost sm" data-tcexp="' +
    pre +
    '" aria-expanded="false">Show</button></div><div id="' +
    pre +
    'Box" hidden><p class="muted" style="font-size:12.5px;margin:6px 0 8px">Only costs wholly and exclusively for the business. Leave blank what does not apply.</p><div class="grid">' +
    TC_EXP.map(function (e, i) {
      return tcMoneyField(pre + i, e[0], '0', e[1]);
    }).join('') +
    '</div></div>'
  );
}
function tcExpTotal(pre) {
  var t = 0;
  for (var i = 0; i < TC_EXP.length; i++) t += tcNum(pre + i);
  var e = $('#' + pre + 'Tot');
  if (e) e.textContent = gbp2(t);
  return t;
}
function tcRow(l, v, bold) {
  return '<div class="crow"><span>' + (bold ? '<b>' + l + '</b>' : l) + '</span><b>' + v + '</b></div>';
}
function tcMoneyField(id, label, ph, hint) {
  return (
    '<label class="f">' +
    label +
    '<span class="ig"><i>£</i><input id="' +
    id +
    '" type="number" step="any" min="0" inputmode="decimal" placeholder="' +
    (ph || '0') +
    '"></span>' +
    (hint ? '<small class="muted">' + hint + '</small>' : '') +
    '</label>'
  );
}
var TC_TIPS = [
  [
    'Pay a small salary, then dividends',
    'A salary near the National Insurance threshold keeps the state pension year and is a company cost, then the rest comes out as dividends, which are taxed at lower rates and carry no National Insurance. The "best salary" column below tries every salary and shows the one that leaves you most.'
  ],
  [
    'Employer pension contributions',
    'The company can pay into your pension. It is a company cost, so it saves corporation tax, and there is no income tax or National Insurance on it. The yearly limit is the pension annual allowance (£60,000, less if you are a high earner), and carry forward from the last three years may add to it.'
  ],
  [
    'Share dividends with a spouse or partner',
    'If your spouse or partner owns real shares in the company and has a lower tax rate, dividends paid to them are taxed less. It must be a genuine shareholding. Dividends are paid in proportion to shares, and the "settlements" rules can catch arrangements that are not genuine, so take advice first.'
  ],
  [
    'Use the dividend allowance and basic-rate band',
    'The first £500 of dividends are tax free, and dividends within the basic-rate band are taxed at the lowest rate. Spreading dividends across years, or between two people, keeps more of them in the lower bands.'
  ],
  [
    'Leave profit in the company',
    'Profit you do not need now can stay in the company and be taken in a later, lower-income year, or when you close the business, which may be taxed as capital gains instead.'
  ],
  [
    'Watch the corporation tax marginal band',
    'Company profit between £50,000 and £250,000 is effectively taxed at 26.5%. A pension contribution or equipment purchase that brings profit down through this band saves tax at that higher rate. The limits are shared if you control other companies.'
  ],
  [
    'Equipment, vehicles and the Annual Investment Allowance',
    'Equipment and vans the company buys for the business can usually be claimed in full against profit in the year (Annual Investment Allowance, or full expensing for companies). Only buy what the business really needs.'
  ],
  [
    'Electric company car',
    'An electric car provided by the company has a low benefit-in-kind rate, far lower than a petrol or diesel car, and the company can claim the cost. Compare it with using your own car and claiming mileage.'
  ],
  [
    'Tax-free benefits the company can provide',
    'Mileage at 45p a mile for the first 10,000 business miles, £6 a week for working from home, trivial benefits up to £50 each (with limits for directors), an annual party up to £150 a head, a mobile phone, health screening, workplace eye tests, cycle to work and work-related training.'
  ],
  [
    'Employment Allowance',
    'A company with employer National Insurance to pay can claim up to £10,500 off it, but not if the only person on the payroll is the director. Employing a family member for real work can open it up.'
  ],
  [
    'Pay a spouse or family member for real work',
    'A reasonable wage for genuine work is a company cost. Keep records, pay it through payroll, and make sure the pay matches the work.'
  ],
  [
    'Personal pension and Gift Aid',
    'Pension payments and Gift Aid donations made personally widen your basic-rate band, so more of your income is taxed at the lower rate. They are most useful if your income is just over the higher-rate threshold, or between £100,000 and £125,140.'
  ],
  [
    'Avoid the £100,000 and £60,000 traps',
    'Between £100,000 and £125,140 you lose the personal allowance, which makes the effective rate about 60%. Between £60,000 and £80,000 the High Income Child Benefit Charge claws back child benefit. Pension payments can bring your income back below these points.'
  ],
  [
    'Keep the director loan account tidy',
    'A loan to a director that is not repaid within nine months of the year end brings a 33.75% charge on the company (section 455 tax), and loans over £10,000 are a taxable benefit. Repay it, or vote a dividend or salary to clear it, in time.'
  ],
  [
    'Rent a room or equipment to the company',
    'If you own something the company really uses, such as a room at home or your own equipment, the company can pay you a fair price. Check how it affects your home, and take advice on any capital gains.'
  ],
  [
    'Claim all allowable expenses',
    'Accountancy fees, insurance, software, professional subscriptions, training, the proportion of home costs used for work and travel for the business all reduce profit. Keep receipts.'
  ],
  [
    'Time the year end and the payment of dividends',
    'Dividends are taxed in the year they are paid, not the year they are earned. A year end just after 5 April and careful timing of dividends can move income into a lower-rate year.'
  ],
  [
    'Use ISAs, and the capital gains allowance',
    'Money you take out can go into ISAs (£20,000 a year) so growth and income are tax free. When selling shares or the company, the capital gains annual exempt amount and Business Asset Disposal Relief may apply.'
  ]
];
function tcShell() {
  var y = function (w, l) {
      var e = tcRates(tcKey(w)).est ? ' (estimate)' : '';
      return (
        '<button type="button" data-tcyear="' +
        w +
        '" aria-pressed="' +
        (tcYear === w) +
        '">' +
        l +
        ' ' +
        tcLabel(w) +
        e +
        '</button>'
      );
    },
    tab = function (k, l) {
      return (
        '<button type="button" data-tctab="' + k + '" aria-pressed="' + (tcTab === k) + '">' + l + '</button>'
      );
    };
  return (
    '<div class="pagehead"><h1>Tax Calculator</h1><span class="muted">VAT, sole traders and limited company directors</span></div>' +
    '<div id="calcMain" class="calc taxcalc" style="max-width:920px">' +
    '<div class="chips" role="group" aria-label="Tax year" style="margin-bottom:10px">' +
    y('prev', 'Previous') +
    y('cur', 'Current') +
    y('next', 'Next') +
    '</div>' +
    '<div class="chips" role="group" aria-label="Calculator" style="margin-bottom:12px">' +
    tab('vat', 'VAT') +
    tab('sole', 'Sole trader') +
    tab('dir', 'Limited company director') +
    '</div><div id="tcBody"></div></div>'
  );
}
function tcBody() {
  var b = $('#tcBody');
  if (!b) return;
  var vat =
      '<div class="calcin"><h2 style="font-size:16px;margin:0 0 8px">VAT</h2><div class="grid">' +
      '<label class="f">Amount<span class="ig"><i>£</i><input id="tcVat" type="number" step="any" inputmode="decimal" placeholder="e.g. 120.00"></span></label>' +
      '<label class="f">VAT rate<select id="tcRate"><option value="20">Standard 20%</option><option value="5">Reduced 5%</option><option value="0">Zero 0%</option></select></label>' +
      '<label class="f">The amount is<select id="tcMode"><option value="net">Without VAT (add it)</option><option value="gross">With VAT (take it out)</option></select></label></div><div id="tcVatOut"></div></div>',
    sole =
      '<div class="calcin"><h2 style="font-size:16px;margin:0 0 8px">Sole trader tax estimate</h2><div class="grid">' +
      tcMoneyField('tcGross', 'Gross income (turnover) for the year', 'e.g. 60000', 'Before any expenses') +
      tcMoneyField('tcOther', 'Other taxable income (optional)', '0') +
      '</div>' +
      tcExpSection('se') +
      '<div id="tcTaxOut"></div></div>',
    dir =
      '<div class="calcin"><h2 style="font-size:16px;margin:0 0 4px">Limited company director</h2>' +
      '<p class="muted" style="font-size:13px;margin:0 0 10px">Enter the company figures and your own. Leave anything that does not apply empty.</p>' +
      '<h3 style="font-size:14px;margin:8px 0">The company</h3><div class="grid">' +
      tcMoneyField('dG', 'Gross income (turnover)', 'e.g. 120000', 'Before any expenses') +
      tcMoneyField('dS', "Director's salary", 'e.g. 12570') +
      tcMoneyField('dE', 'Employer pension payment', '0', 'Paid by the company into your pension') +
      tcMoneyField('dB', 'Benefits in kind (taxable value)', '0', 'Company car, private medical, etc.') +
      tcMoneyField('dC', 'Equipment or vehicles bought', '0', 'Claimed in full against profit') +
      '<label class="f">Other companies you control<input id="dAs" type="number" step="1" min="0" inputmode="numeric" placeholder="0"><small class="muted">They share the corporation tax limits</small></label>' +
      '</div>' +
      tcExpSection('de') +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" id="dEA"> The company claims the Employment Allowance (not possible if the director is the only employee)</label>' +
      '<h3 style="font-size:14px;margin:14px 0 8px">Dividends</h3><div class="grid">' +
      tcMoneyField('dD', 'Dividends to take', 'Blank = all profit') +
      '<label class="f">Spouse or partner share (%)<input id="dSP" type="number" step="any" min="0" max="100" inputmode="decimal" placeholder="0"><small class="muted">They must really own those shares</small></label>' +
      tcMoneyField('dSPO', 'Their other taxable income', '0') +
      '</div><h3 style="font-size:14px;margin:14px 0 8px">You personally</h3><div class="grid">' +
      tcMoneyField('dO', 'Your other taxable income', '0', 'Rent, another job, interest') +
      tcMoneyField(
        'dPP',
        'Personal pension payment',
        '0',
        'Total the pension receives, with basic-rate tax relief'
      ) +
      tcMoneyField('dGA', 'Gift Aid donations', '0', 'Total the charity receives, with Gift Aid') +
      '</div></div><div id="tcDirOut"></div>' +
      '<div class="calcin" style="margin-top:14px"><button type="button" class="btn ghost" id="tcTipBtn" aria-expanded="' +
      tcTips +
      '">' +
      (tcTips ? 'Hide' : 'Show') +
      ' all the ways a director can be more tax efficient</button><div id="tcTips">' +
      (tcTips ? tcTipsHTML() : '') +
      '</div></div>';
  b.innerHTML = (tcTab === 'vat' ? vat : tcTab === 'sole' ? sole : dir) + calcDomBtns('tax');
  taxCalcUpdate();
}
function tcTipsHTML() {
  return (
    '<ol style="margin:12px 0 0;padding-left:20px">' +
    TC_TIPS.map(function (t) {
      return '<li style="margin:0 0 10px"><b>' + esc(t[0]) + '.</b> ' + esc(t[1]) + '</li>';
    }).join('') +
    '</ol><p class="muted" style="font-size:12.5px;margin:6px 0 0">General information, not advice. The right mix depends on the director’s whole situation, so confirm it before acting.</p>'
  );
}
function tcNote(y, k) {
  return (
    '<p class="muted" style="font-size:12.5px;margin:10px 0 0">An estimate for ' +
    k.replace('-', '/') +
    ' for England, Wales and Northern Ireland (Scotland has different income tax bands): personal allowance £' +
    y.pa.toLocaleString('en-GB') +
    ', income tax 20%, 40% and 45%' +
    (y.est
      ? '. This year uses the rates announced so far, so it will change if a Budget changes them.'
      : '.') +
    ' It leaves out student loans, savings and anything else not entered. Always confirm the final figure.</p>'
  );
}
function taxCalcShell() {
  return tcShell();
}
function taxCalcUpdate() {
  var tb0 = $('#tcBody');
  if (tb0 && !tb0.firstChild) {
    tcBody();
    return;
  }
  var k = tcKey(tcYear),
    y = tcRates(k);
  var vo = $('#tcVatOut');
  if (vo) {
    var a = parseFloat($('#tcVat').value),
      r = parseFloat($('#tcRate').value) / 100,
      g = $('#tcMode').value === 'gross';
    vo.innerHTML =
      a >= 0
        ? (function () {
            var net = g ? a / (1 + r) : a,
              vat = g ? a - net : a * r,
              gross = g ? a : a + vat;
            return (
              '<div class="calcbox" style="margin-top:10px">' +
              tcRow('Without VAT', gbp2(net)) +
              tcRow('VAT', gbp2(vat)) +
              tcRow('With VAT', gbp2(gross)) +
              '</div>'
            );
          })()
        : '<p class="muted" style="margin:10px 0 0">Enter an amount to work out the VAT.</p>';
  }
  var to = $('#tcTaxOut');
  if (to) {
    var gr = tcNum('tcGross'),
      ex = tcExpTotal('se'),
      p = gr - ex,
      o = parseFloat($('#tcOther').value) || 0;
    if (!(gr > 0)) {
      to.innerHTML =
        '<p class="muted" style="margin:10px 0 0">Enter your gross income to see an estimate.</p>';
    } else if (p < 0) {
      to.innerHTML =
        '<p class="muted" style="margin:10px 0 0">The expenses are more than the income, so there is a loss and no tax on the business this year.</p>';
    } else {
      var it = tcIncomeTax(p + o, 0, 0, y),
        n4 = tcClass4(p),
        tot = it.tax + n4;
      to.innerHTML =
        '<div class="calcbox" style="margin-top:10px">' +
        tcRow('Gross income', gbp2(gr)) +
        tcRow('Allowable expenses', gbp2(ex)) +
        tcRow('Taxable profit', gbp2(p), true) +
        tcRow('Personal allowance used', gbp2(it.pa)) +
        tcRow('Income tax', gbp2(it.tax)) +
        tcRow('Class 4 National Insurance', gbp2(n4)) +
        tcRow('Total tax and NI', gbp2(tot), true) +
        tcRow('Set aside each month', gbp2(tot / 12)) +
        tcRow('Left from the profit', gbp2(p - tot)) +
        '</div>' +
        tcNote(y, k);
    }
  }
  var dout = $('#tcDirOut');
  if (dout) dout.innerHTML = tcDirHTML(y, k);
}
function tcDirHTML(y, k) {
  var o = tcDirIn();
  if (!(o.G > 0))
    return '<p class="muted" style="margin:10px 0 0">Enter the company\u2019s gross income to see the figures.</p>';
  if (!(o.P > 0))
    return '<p class="muted" style="margin:10px 0 0">The expenses are more than the income, so there is no profit to pay out.</p>';
  var r = tcDirector(o, y),
    notes = [];
  if (r.capped)
    notes.push(
      'The dividends you entered are more than the company has left after tax, so they are shown at the most it can pay.'
    );
  if (r.tp < 0)
    notes.push(
      'The company would make a loss after these costs, so there is no corporation tax and nothing to pay as dividends.'
    );
  if (o.E + o.PP > TAXC.pensionAA)
    notes.push(
      'The pension payments are over the £' +
        TAXC.pensionAA.toLocaleString('en-GB') +
        ' yearly allowance, unless carry forward applies.'
    );
  if (o.S > o.P) notes.push('The salary is more than the company profit.');
  if (o.ea && o.S <= TAXC.erSt)
    notes.push(
      'No employer National Insurance is due at this salary, so the Employment Allowance is not used.'
    );
  /* scenarios: your figures, the best salary, extra pension, sharing dividends */
  var best = { S: o.S, v: r.kept },
    top = Math.min(o.P, 60000);
  for (var s = 0; s <= top; s += 100) {
    var t = tcDirector(Object.assign({}, o, { S: s }), y).kept;
    if (t > best.v + 0.5) best = { S: s, v: t };
  }
  var bestR = tcDirector(Object.assign({}, o, { S: best.S }), y),
    extra = 10000,
    pensR = tcDirector(Object.assign({}, o, { E: o.E + extra }), y),
    spR = o.sp < 50 ? tcDirector(Object.assign({}, o, { sp: 50 }), y) : null,
    cols = [
      ['Your figures', r, o.S],
      ['Best salary', bestR, best.S],
      ['+ ' + gbp2(extra).replace('.00', '') + ' employer pension', pensR, o.S]
    ];
  if (spR) cols.push(['Dividends shared 50/50', spR, o.S]);
  var th = cols
      .map(function (c) {
        return '<th>' + c[0] + '</th>';
      })
      .join(''),
    line = function (l, f, bold) {
      return (
        '<tr><td>' +
        (bold ? '<b>' + l + '</b>' : l) +
        '</td>' +
        cols
          .map(function (c) {
            var v = f(c[1], c[2]);
            return '<td>' + (bold ? '<b>' + v + '</b>' : v) + '</td>';
          })
          .join('') +
        '</tr>'
      );
    },
    m = function (n) {
      return gbp2(n);
    };
  return (
    '<div class="calcbox" style="margin-top:12px"><h3 style="font-size:14px;margin:0 0 6px">The company, ' +
    k.replace('-', '/') +
    '</h3>' +
    tcRow('Gross income', m(o.G)) +
    tcRow('Allowable expenses', m(o.X)) +
    tcRow('Profit before paying the director', m(o.P), true) +
    tcRow("Director's salary", m(o.S)) +
    tcRow('Employer National Insurance' + (r.ea ? ' (after Employment Allowance)' : ''), m(r.er)) +
    (o.E ? tcRow('Employer pension payment', m(o.E)) : '') +
    (o.B ? tcRow('Class 1A National Insurance on benefits', m(r.c1a)) : '') +
    (o.C ? tcRow('Equipment or vehicles bought', m(o.C)) : '') +
    tcRow('Taxable profit', m(Math.max(0, r.tp))) +
    tcRow('Corporation tax', m(r.ct)) +
    tcRow('Profit left after tax', m(r.av), true) +
    tcRow('Dividends paid', m(r.d)) +
    tcRow('Kept in the company', m(r.retained)) +
    '</div><div class="calcbox" style="margin-top:12px"><h3 style="font-size:14px;margin:0 0 6px">You</h3>' +
    tcRow('Salary', m(o.S)) +
    tcRow('Your dividends', m(r.dMe)) +
    tcRow('Income tax (on the salary, dividends and benefits)', m(r.myTax)) +
    tcRow('Employee National Insurance', m(r.ee)) +
    tcRow('Cash you take home', m(r.cash), true) +
    (r.dSp > 0
      ? tcRow('Your spouse or partner: dividends after their tax', m(r.spNet)) +
        tcRow('Their tax on those dividends', m(r.spTax))
      : '') +
    tcRow('Total tax and National Insurance, company and personal', m(r.tax), true) +
    tcRow('Share of the profit that goes in tax', ((r.tax / o.P) * 100).toFixed(1) + '%') +
    '</div>' +
    notes
      .map(function (n) {
        return '<p style="font-size:13px;margin:8px 0;color:#9a5b00">' + esc(n) + '</p>';
      })
      .join('') +
    '<h3 style="font-size:14px;margin:16px 0 6px">Could it be more tax efficient?</h3>' +
    '<div class="tw" tabindex="0" role="region" aria-label="Table: comparing ways of paying yourself"><table><thead><tr><th></th>' +
    th +
    '</tr></thead><tbody>' +
    line('Salary', function (c, s) {
      return m(s);
    }) +
    line('Cash you take home', function (c) {
      return m(c.cash + c.spNet);
    }) +
    line('Into pensions', function (c) {
      return m(c.pension);
    }) +
    line('Kept in the company', function (c) {
      return m(c.retained);
    }) +
    line('Total tax and NI', function (c) {
      return m(c.tax);
    }) +
    line(
      'Total you keep',
      function (c) {
        return m(c.kept);
      },
      true
    ) +
    '</tbody></table></div>' +
    '<p class="muted" style="font-size:12.5px;margin:8px 0 0">"Total you keep" adds the cash you and a spouse or partner take home, the pension payments and the profit left in the company. ' +
    (best.S !== o.S
      ? 'A salary of ' +
        gbp2(best.S).replace('.00', '') +
        ' leaves ' +
        m(bestR.kept - r.kept) +
        ' more than yours.'
      : 'Your salary is already the best of those tried.') +
    ' The pension column shows that paying ' +
    gbp2(extra).replace('.00', '') +
    ' more into a pension from the company changes the total by ' +
    m(pensR.kept - r.kept) +
    ' (it is locked in the pension until retirement).</p>' +
    (y.est
      ? '<p class="muted" style="font-size:12.5px;margin:6px 0 0">This tax year is an estimate, using the rates announced so far.</p>'
      : '') +
    '<p class="muted" style="font-size:12.5px;margin:6px 0 0">For England, Wales and Northern Ireland. It leaves out student loans, savings income, capital gains and anything not entered, and it is a planning guide, not advice.</p>'
  );
}
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target : null;
  if (!t) return;
  var xb = t.closest('[data-tcexp]');
  if (xb) {
    var box = document.getElementById(xb.getAttribute('data-tcexp') + 'Box');
    if (box) {
      box.hidden = !box.hidden;
      xb.setAttribute('aria-expanded', String(!box.hidden));
      xb.textContent = box.hidden ? 'Show' : 'Hide';
    }
    return;
  }
  var yb = t.closest('[data-tcyear]'),
    tb = t.closest('[data-tctab]'),
    tp = t.closest('#tcTipBtn');
  if (yb) {
    tcYear = yb.getAttribute('data-tcyear');
    document.querySelectorAll('[data-tcyear]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === yb));
    });
    taxCalcUpdate();
  } else if (tb) {
    tcTab = tb.getAttribute('data-tctab');
    document.querySelectorAll('[data-tctab]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === tb));
    });
    tcBody();
  } else if (tp) {
    tcTips = !tcTips;
    tp.setAttribute('aria-expanded', String(tcTips));
    tp.textContent = (tcTips ? 'Hide' : 'Show') + ' all the ways a director can be more tax efficient';
    $('#tcTips').innerHTML = tcTips ? tcTipsHTML() : '';
  }
});
['input', 'change'].forEach(function (n) {
  document.addEventListener(n, function (e) {
    var el = e.target;
    if (el && el.closest && el.closest('.taxcalc') && /^((tc|d)[A-Za-z]+|(se|de)\d)$/.test(el.id || ''))
      taxCalcUpdate();
  });
});
