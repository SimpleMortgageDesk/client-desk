'use strict';
/* ---------- The Calculators page (mortgage advisers): a standard calculator, the payment calculator and an affordability guide ---------- */
var calcTab = 'pay',
  CALC_TABS = [
    ['std', 'Calculator (Standard)'],
    ['pay', 'Payment calculator'],
    ['aff', 'Affordability calculator'],
    ['sdlt', 'Stamp duty calculator']
  ];
function calcTabsBar() {
  return (
    '<div class="calctabs" role="tablist" aria-label="Calculators">' +
    CALC_TABS.filter(function (t) {
      return t[0] !== 'sdlt' || T.id === 'mortgage';
    })
      .map(function (t) {
        return (
          '<button type="button" role="tab" data-calctab="' +
          t[0] +
          '" aria-selected="' +
          (calcTab === t[0]) +
          '">' +
          t[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function calcBodyShow() {
  var b = $('#calcBody');
  if (!b) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-calctab]'), function (x) {
    x.setAttribute('aria-selected', String(x.getAttribute('data-calctab') === calcTab));
  });
  if (calcTab === 'sdlt' && T.id !== 'mortgage') calcTab = 'pay';
  if (calcTab === 'std') {
    b.innerHTML = stdHTML();
    stdShow();
    stdLogShow();
  } else if (calcTab === 'sdlt') {
    b.innerHTML = sdlBodyHTML();
    sdlUpdate();
  } else if (calcTab === 'aff') {
    b.innerHTML = affHTML();
    affUpdate();
    affCmpShow();
  } else {
    b.innerHTML = calcPayHTML();
    calcUpdate();
  }
}
/* ---- the standard calculator ---- */
var stdS = { cur: '0', acc: null, op: '', fresh: true, hist: '' };
function stdFmt(x) {
  if (typeof x === 'string') {
    var neg = x.charAt(0) === '-',
      body = neg ? x.slice(1) : x,
      pt = body.indexOf('.'),
      ip = pt < 0 ? body : body.slice(0, pt),
      fp = pt < 0 ? '' : body.slice(pt);
    return (neg ? '-' : '') + ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + fp;
  }
  return stdFmt(String(parseFloat(x.toPrecision(12))));
}
function stdHTML() {
  var keys = [
    ['C', 'clear', 'fn'],
    ['⌫', 'back', 'fn'],
    ['%', 'pct', 'fn'],
    ['÷', '/', 'op'],
    ['7', '7'],
    ['8', '8'],
    ['9', '9'],
    ['×', '*', 'op'],
    ['4', '4'],
    ['5', '5'],
    ['6', '6'],
    ['−', '-', 'op'],
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
    ['+', '+', 'op'],
    ['±', 'neg', 'fn'],
    ['0', '0'],
    ['.', '.'],
    ['=', '=', 'eq']
  ];
  return (
    '<div class="stdlay"><div class="calc stdwrap" id="stdMain"><div class="stdscr"><div class="stdhist" id="stdHist"></div><div class="stdnum" id="stdDisp" aria-live="polite">0</div></div>' +
    '<div class="stdkeys">' +
    keys
      .map(function (k) {
        return (
          '<button type="button" class="stdk ' +
          (k[2] || '') +
          '" data-std="' +
          k[1] +
          '">' +
          k[0] +
          '</button>'
        );
      })
      .join('') +
    '</div><p class="muted stdtip">You can also type the numbers and signs on your keyboard.</p></div>' +
    '<aside class="stdlog" aria-label="Your calculations from the last 7 days"><div class="stdlogh"><b>Last 7 days</b> <button type="button" class="btn ghost sm" id="stdLogClear">Clear</button></div><div id="stdLog"></div></aside></div>'
  );
}
/* the last 7 days of sums, kept on this device only */
var STD_LOG_KEY = 'msd_stdlog';
function stdLogGet() {
  try {
    var a = JSON.parse(localStorage.getItem(STD_LOG_KEY) || '[]'),
      from = Date.now() - 7 * 864e5;
    return Array.isArray(a)
      ? a.filter(function (x) {
          return x && x.t > from && typeof x.e === 'string' && typeof x.r === 'string';
        })
      : [];
  } catch (x) {
    return [];
  }
}
function stdLogPut(a) {
  try {
    localStorage.setItem(STD_LOG_KEY, JSON.stringify(a.slice(0, 300)));
  } catch (x) {
    /* private window: the list just will not be kept */
  }
}
function stdLogAdd(e, r) {
  var a = stdLogGet();
  a.unshift({ t: Date.now(), e: e, r: r });
  stdLogPut(a);
  stdLogShow();
}
function stdLogShow() {
  var b = $('#stdLog');
  if (!b) return;
  var a = stdLogGet(),
    day = '',
    h = '';
  a.forEach(function (x) {
    var d = new Date(x.t),
      dl = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    if (dl !== day) {
      day = dl;
      h += '<div class="stdlogd">' + esc(dl) + '</div>';
    }
    h +=
      '<div class="stdlogr"><span class="muted">' +
      esc(d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })) +
      '</span><span class="stdloge">' +
      esc(x.e) +
      ' =</span><b>' +
      esc(x.r) +
      '</b></div>';
  });
  b.innerHTML = h || '<p class="muted">Your sums will appear here, and stay for 7 days on this device.</p>';
  var c = $('#stdLogClear');
  if (c) c.hidden = !a.length;
}
function stdShow() {
  var d = $('#stdDisp'),
    h = $('#stdHist');
  if (d) d.textContent = stdFmt(stdS.cur);
  if (h) h.textContent = stdS.hist;
}
function stdCalc(a, op, b) {
  var r = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : b === 0 ? NaN : a / b;
  return r;
}
function stdPress(k) {
  var s = stdS;
  if (s.cur === 'Error') {
    s.cur = '0';
    s.acc = null;
    s.op = '';
    s.hist = '';
    s.fresh = true;
  }
  if (/^[0-9]$/.test(k)) {
    if (s.fresh) {
      s.cur = k;
      s.fresh = false;
    } else if (s.cur.replace(/[-.]/g, '').length < 15) s.cur = s.cur === '0' ? k : s.cur + k;
  } else if (k === '.') {
    if (s.fresh) {
      s.cur = '0.';
      s.fresh = false;
    } else if (s.cur.indexOf('.') < 0) s.cur += '.';
  } else if (k === 'back') {
    if (!s.fresh)
      s.cur = s.cur.length > 1 && !(s.cur.length === 2 && s.cur.charAt(0) === '-') ? s.cur.slice(0, -1) : '0';
  } else if (k === 'clear') {
    s.cur = '0';
    s.acc = null;
    s.op = '';
    s.hist = '';
    s.fresh = true;
  } else if (k === 'neg') {
    if (s.cur !== '0') s.cur = s.cur.charAt(0) === '-' ? s.cur.slice(1) : '-' + s.cur;
  } else if (k === 'pct') {
    var v = parseFloat(s.cur);
    v = s.acc !== null && (s.op === '+' || s.op === '-') ? (s.acc * v) / 100 : v / 100;
    s.cur = String(parseFloat(v.toPrecision(12)));
    s.fresh = false;
  } else if (k === '=' || /^[-+*/]$/.test(k)) {
    var cur = parseFloat(s.cur);
    if (s.op && !s.fresh) {
      var r = stdCalc(s.acc, s.op, cur);
      if (isNaN(r)) {
        s.cur = 'Error';
        s.acc = null;
        s.op = '';
        s.hist = 'Cannot divide by zero';
        s.fresh = true;
        stdShow();
        return;
      }
      var ex = stdFmt(s.acc) + ' ' + stdSign(s.op) + ' ' + stdFmt(cur);
      s.hist = ex + (k === '=' ? ' =' : '');
      s.acc = r;
      s.cur = String(parseFloat(r.toPrecision(12)));
      stdLogAdd(ex, stdFmt(s.cur));
    } else if (!s.op) s.acc = cur;
    if (k === '=') {
      s.op = '';
      s.acc = null;
    } else {
      s.op = k;
      if (s.acc === null) s.acc = cur;
      s.hist = stdFmt(s.acc) + ' ' + stdSign(k);
    }
    s.fresh = true;
  }
  stdShow();
}
function stdSign(o) {
  return o === '*' ? '×' : o === '/' ? '÷' : o === '-' ? '−' : '+';
}
/* ---- the affordability calculator: a guide, not a lender's decision ---- */
function affMoney(n) {
  return '£' + Math.round(n).toLocaleString('en-GB');
}
function affNum(id) {
  var e = $('#' + id),
    v = e ? parseFloat(e.value) : NaN;
  return isNaN(v) ? 0 : v;
}
function affHTML() {
  function money(id, label, ph, hint) {
    return (
      '<label class="f">' +
      label +
      (hint ? ' <span class="muted">' + hint + '</span>' : '') +
      '<span class="ig"><i>£</i><input id="' +
      id +
      '" type="number" step="any" min="0" inputmode="decimal" placeholder="' +
      ph +
      '"></span></label>'
    );
  }
  function num(id, label, val, step) {
    return (
      '<label class="f">' +
      label +
      '<input id="' +
      id +
      '" type="number" step="' +
      step +
      '" min="0" inputmode="decimal" value="' +
      val +
      '"></label>'
    );
  }
  return (
    '<div class="calc affwrap" id="affMain"><div class="calcin"><div class="afsecs">' +
    '<div class="afsec"><h3 class="afh">Income a year</h3><div class="calcgrid">' +
    money('afI1', 'Applicant 1 salary', 'e.g. 45000') +
    money('afI2', 'Applicant 2 salary', 'e.g. 30000', '(optional)') +
    money(
      'afOth',
      'Other income the lender will count',
      'e.g. 5000',
      "(bonus, overtime, rent, after the lender's share)"
    ) +
    '</div></div><div class="afsec"><h3 class="afh">Spending each month</h3><div class="calcgrid">' +
    money('afDebt', 'Loans, cards and car finance', 'e.g. 250') +
    money('afChild', 'Childcare', 'e.g. 400') +
    money('afOthC', 'Other regular commitments', 'e.g. 0') +
    '</div></div><div class="afsec"><h3 class="afh">Deposit</h3><div class="calcgrid">' +
    money('afDep', 'Deposit', 'e.g. 40000', '(optional, to show the most they could buy)') +
    '</div></div><div class="afsec afrules"><h3 class="afh">The lender\'s rules <span class="muted">(change these to match the lender)</span></h3><div class="calcgrid">' +
    num('afMult', 'Most they lend, times income', '4.5', '0.05') +
    num('afRate', 'Interest rate (% a year)', '4.5', '0.01') +
    num('afStress', 'Test rate (% a year)', '7.5', '0.01') +
    num('afTerm', 'Term (years)', '25', '1') +
    num('afPct', 'Most of gross income the mortgage can take (%)', '35', '1') +
    '</div></div></div></div><div id="affCmp"></div><div id="affOut"></div></div>' +
    calcDomBtns('aff')
  );
}
/* ---- compare lenders: each lender's own rules, kept by the adviser, and a link to the lender's own calculator ---- */
function affRulesGet() {
  var a = (BIZ || {}).afford;
  return a && typeof a === 'object' ? a : {};
}
function affRulesPut(o) {
  var nb = Object.assign({}, BIZ, { afford: o });
  BIZ = nb;
  if (typeof setCol !== 'undefined' && setCol)
    write('set-biz', function () {
      return setCol.doc('business').set(nb);
    });
}
function affRuleNum(v, max) {
  var x = parseFloat(v);
  return isNaN(x) || x < 0 || x > max ? '' : String(x);
}
function affClean(o) {
  var r = {};
  o = o && typeof o === 'object' ? o : {};
  Object.keys(o)
    .slice(0, 600)
    .forEach(function (k) {
      var d = o[k] && typeof o[k] === 'object' ? o[k] : {},
        c = {
          m: affRuleNum(d.m, 20),
          s: affRuleNum(d.s, 30),
          y: affRuleNum(d.y, 60),
          p: affRuleNum(d.p, 100),
          ac: typeof d.ac === 'string' ? lenUrl(d.ac.slice(0, 300)) : ''
        };
      if (k.trim() && k.length <= 60) r[k.trim()] = c;
    });
  return r;
}
function affCmpHTML() {
  var rules = affRulesGet(),
    names = Object.keys(rules).sort(),
    free = LENDERS.map(function (l) {
      return l[0];
    }).filter(function (n) {
      return !rules[n];
    });
  function box(n, f, v, ph, w) {
    return (
      '<input class="afci" type="number" step="any" min="0" inputmode="decimal" data-afr="' +
      esc(n) +
      '" data-f="' +
      f +
      '" value="' +
      esc(v || '') +
      '" placeholder="' +
      esc(ph) +
      '" aria-label="' +
      w +
      ' for ' +
      esc(n) +
      '">'
    );
  }
  return (
    '<div class="calcbox afcmp"><h3 class="afh">Compare lenders</h3>' +
    '<p class="muted">Add a lender and type in its own rules from its published criteria, then the box shows what it would lend on the figures above. A box left empty uses the rule in "The lender\'s rules". Paste the link to the lender\'s own affordability calculator to open it in one click. Nothing is filled in for you, because each lender sets and changes its own rules.</p>' +
    '<div class="afcadd"><select id="afcPick" aria-label="Lender to add">' +
    free
      .map(function (n) {
        return '<option>' + esc(n) + '</option>';
      })
      .join('') +
    '</select> <button type="button" class="btn ghost sm" id="afcAdd">Add lender</button></div>' +
    (names.length
      ? '<div class="tw" tabindex="0" role="region" aria-label="Table: lender rules"><table class="afctbl"><thead><tr><th>Lender and its calculator link</th><th>Times income</th><th>Test rate %</th><th>Term (years)</th><th>Most of income %</th><th>Could borrow</th><th></th></tr></thead><tbody>' +
        names
          .map(function (n) {
            var d = rules[n],
              href = d.ac ? lenHref(d.ac) : '';
            return (
              '<tr><td class="afcn"><b>' +
              esc(n) +
              '</b><br><input class="afci afcl" type="text" data-afr="' +
              esc(n) +
              '" data-f="ac" value="' +
              esc(d.ac || '') +
              '" placeholder="paste link" aria-label="Link to the calculator for ' +
              esc(n) +
              '">' +
              (href
                ? ' <a class="afco" href="' +
                  esc(href) +
                  '" target="_blank" rel="noopener noreferrer">Open</a>'
                : '') +
              '</td><td>' +
              box(n, 'm', d.m, 'same', 'Times income') +
              '</td><td>' +
              box(n, 's', d.s, 'same', 'Test rate') +
              '</td><td>' +
              box(n, 'y', d.y, 'same', 'Term') +
              '</td><td>' +
              box(n, 'p', d.p, 'same', 'Most of income') +
              '</td><td class="afcb" data-afb="' +
              esc(n) +
              '"></td><td><button type="button" class="lendel" data-afcdel="' +
              esc(n) +
              '" aria-label="Remove ' +
              esc(n) +
              '">×</button></td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>'
      : '<p class="muted">No lenders added yet.</p>') +
    '<p class="muted" style="font-size:12px;margin:10px 0 0">An estimate from the rules you typed in, not the lender\'s decision. Check it with the lender before relying on it.</p></div>'
  );
}
function affCmpShow() {
  var c = $('#affCmp');
  if (!c) return;
  c.innerHTML = affCmpHTML();
  affCmpNums();
}
function affCmpNums() {
  var inc = affNum('afI1') + affNum('afI2') + affNum('afOth'),
    spend = affNum('afDebt') + affNum('afChild') + affNum('afOthC'),
    rules = affRulesGet();
  Array.prototype.forEach.call(document.querySelectorAll('[data-afb]'), function (td) {
    var d = rules[td.getAttribute('data-afb')] || {};
    if (!(inc > 0)) {
      td.textContent = '–';
      return;
    }
    var b = affBorrow(
      inc,
      spend,
      d.m ? parseFloat(d.m) : affNum('afMult'),
      d.s ? parseFloat(d.s) : affNum('afStress'),
      d.y ? parseFloat(d.y) : affNum('afTerm'),
      d.p ? parseFloat(d.p) : affNum('afPct')
    );
    td.textContent = affMoney(b.shown);
  });
}
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('#afcAdd, [data-afcdel]') : null;
  if (!t) return;
  var r = Object.assign({}, affRulesGet());
  if (t.id === 'afcAdd') {
    var p = $('#afcPick');
    if (!p || !p.value) return;
    r[p.value] = { m: '', s: '', y: '', p: '', ac: '' };
  } else delete r[t.getAttribute('data-afcdel')];
  affRulesPut(r);
  affCmpShow();
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || !t.getAttribute || !t.getAttribute('data-afr')) return;
  var n = t.getAttribute('data-afr'),
    f = t.getAttribute('data-f'),
    r = Object.assign({}, affRulesGet()),
    d = Object.assign({ m: '', s: '', y: '', p: '', ac: '' }, r[n] || {});
  if (f === 'ac') {
    d.ac = t.value.trim() ? lenUrl(t.value) : '';
    if (t.value.trim() && !d.ac) toast('That is not a web address');
  } else d[f] = affRuleNum(t.value, { m: 20, s: 30, y: 60, p: 100 }[f]);
  r[n] = d;
  affRulesPut(r);
  /* update the row where it stands: drawing the table again while a box is being left can fail */
  t.value = f === 'ac' ? d.ac : d[f];
  if (f === 'ac') {
    var cell = t.parentNode,
      old = cell.querySelector('.afco');
    if (old) cell.removeChild(old);
    if (d.ac) {
      var a = document.createElement('a');
      a.className = 'afco';
      a.href = lenHref(d.ac);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Open';
      cell.appendChild(document.createTextNode(' '));
      cell.appendChild(a);
    }
  } else affCmpNums();
});
/* the most one set of rules lets them borrow: the income multiple, or what the test rate leaves room for, whichever is smaller */
function affBorrow(inc, spend, mult, st, yrs, pct) {
  var n = Math.max(1, Math.round(yrs)) * 12,
    byMult = inc * mult,
    room = (inc / 12) * (pct / 100) - spend,
    r = st / 1200,
    byTest = room > 0 ? (r === 0 ? room * n : (room * (1 - Math.pow(1 + r, -n))) / r) : 0;
  return {
    byMult: byMult,
    room: room,
    byTest: byTest,
    shown: Math.floor(Math.max(0, Math.min(byMult, byTest)) / 100) * 100
  };
}
function affUpdate() {
  var out = $('#affOut');
  if (!out) return;
  var inc = affNum('afI1') + affNum('afI2') + affNum('afOth');
  if (!(inc > 0)) {
    out.innerHTML =
      '<div class="calcempty">Enter the income and the most they could borrow appears here.</div>';
    return;
  }
  var mult = affNum('afMult'),
    rate = affNum('afRate'),
    st = affNum('afStress'),
    yrs = Math.max(1, Math.round(affNum('afTerm'))),
    pct = affNum('afPct'),
    spend = affNum('afDebt') + affNum('afChild') + affNum('afOthC'),
    dep = affNum('afDep'),
    n = yrs * 12,
    bw = affBorrow(inc, spend, mult, st, yrs, pct),
    byMult = bw.byMult,
    room = bw.room,
    byTest = bw.byTest,
    shown = bw.shown,
    why =
      byTest < byMult
        ? 'The test rate of ' + st + '% is what limits it.'
        : 'The income multiple of ' + mult + ' is what limits it.',
    pay = shown > 0 ? calcPay(shown, rate, n) : 0;
  out.innerHTML =
    '<div class="calcres"><div class="calcbox"><div class="ct">They could borrow about</div><div class="cbig">' +
    affMoney(shown) +
    '</div>' +
    '<div class="crow"><span>Monthly payment at ' +
    rate +
    '% over ' +
    yrs +
    ' years</span><b>' +
    gbp2(pay) +
    '</b></div>' +
    (dep > 0
      ? '<div class="crow"><span>With the deposit, they could buy up to</span><b>' +
        affMoney(shown + dep) +
        '</b></div>'
      : '') +
    '<div class="crow"><span>' +
    esc(why) +
    '</span><b></b></div></div>' +
    '<div class="calcbox io"><div class="ct">How it was worked out</div>' +
    '<div class="crow"><span>Total income a year</span><b>' +
    affMoney(inc) +
    '</b></div>' +
    '<div class="crow"><span>Income multiple (' +
    mult +
    ' times income)</span><b>' +
    affMoney(byMult) +
    '</b></div>' +
    '<div class="crow"><span>Room each month after spending (' +
    pct +
    '% of income less ' +
    affMoney(spend) +
    ')</span><b>' +
    (room > 0 ? affMoney(room) : '£0') +
    '</b></div>' +
    '<div class="crow"><span>Most that room covers at ' +
    st +
    '%</span><b>' +
    affMoney(byTest) +
    '</b></div></div></div>' +
    '<p class="muted" style="font-size:12px;margin:10px 0">A guide only. Every lender has its own rules, so the lender\'s own calculator and decision come first.</p>';
}
document.addEventListener('input', function (e) {
  if (e.target && /^af[A-Z]/.test(e.target.id || '')) {
    affUpdate();
    affCmpNums();
  }
});
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('[data-calctab], [data-std]') : null;
  if (!t) return;
  if (t.hasAttribute('data-calctab')) {
    calcTab = t.getAttribute('data-calctab');
    calcBodyShow();
  } else stdPress(t.getAttribute('data-std'));
});
document.addEventListener('click', function (e) {
  if (e.target && e.target.closest && e.target.closest('#stdLogClear')) {
    stdLogPut([]);
    stdLogShow();
  }
});
/* keyboard for the standard calculator, only while it is on screen and no box is being typed in */
document.addEventListener('keydown', function (e) {
  if (!$('#stdMain') || e.ctrlKey || e.metaKey || e.altKey) return;
  var tg = e.target && e.target.tagName;
  if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
  var k = e.key;
  if (/^[0-9.+\-*/]$/.test(k)) stdPress(k);
  else if (k === 'Enter' || k === '=') stdPress('=');
  else if (k === 'Backspace') stdPress('back');
  else if (k === 'Escape' || k === 'c' || k === 'C') stdPress('clear');
  else if (k === '%') stdPress('pct');
  else return;
  e.preventDefault();
});
