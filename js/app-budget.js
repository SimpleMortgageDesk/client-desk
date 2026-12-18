'use strict';
/* MySimpleDesk app: the Budget planner for a residential home.
   Money coming in and going out, in four groups. Every line has an amount and how often it is paid; each is turned into a monthly figure,
   and the person sees what is left over each month and each year. It is saved with the home (the "budget" part of settings/home), so it
   lives in the person's own storage like everything else. All the app-*.js files share one page and use each other's functions. */
var BUD_FREQ = [
  ['m', 'Monthly', 1],
  ['w', 'Weekly', 52 / 12],
  ['f', 'Every 4 weeks', 13 / 12],
  ['q', 'Every 3 months', 1 / 3],
  ['y', 'Yearly', 1 / 12]
];
var BUD_GROUPS = [
  ['inc', 'Money coming in'],
  ['house', 'Your home'],
  ['living', 'Living costs'],
  ['debt', 'Debts and savings']
];
var BUD_DEFAULT = [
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
];
var budTimer = 0;
/* the lines for this home: what was saved, or the starting list (with the mortgage payment filled in from the home's details) */
function budLines() {
  var b = HOME && HOME.budget;
  if (b && b.lines && b.lines.length) return b.lines;
  return BUD_DEFAULT.map(function (x, i) {
    var pay = x[1] === 'Mortgage or rent' && HOME && +HOME.payment > 0 ? +HOME.payment : '';
    return { id: 'b' + i, g: x[0], l: x[1], a: pay, f: 'm' };
  });
}
function budMonthly(l) {
  var f = BUD_FREQ.filter(function (x) {
    return x[0] === l.f;
  })[0];
  return (+l.a || 0) * (f ? f[2] : 1);
}
function budTotals(lines) {
  var t = { inc: 0, out: 0, g: { inc: 0, house: 0, living: 0, debt: 0 } };
  (lines || []).forEach(function (l) {
    var m = budMonthly(l);
    t.g[l.g] = (t.g[l.g] || 0) + m;
    if (l.g === 'inc') t.inc += m;
    else t.out += m;
  });
  t.left = t.inc - t.out;
  return t;
}
function budMoney(n) {
  n = Math.round((+n || 0) * 100) / 100;
  return (
    (n < 0 ? '-£' : '£') +
    Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}
/* the card on the home page */
function budCard() {
  var set = !!(
      HOME &&
      HOME.budget &&
      (HOME.budget.lines || []).some(function (l) {
        return +l.a > 0;
      })
    ),
    t = budTotals(budLines()),
    body = set
      ? '<div class="hrow"><span>Money coming in</span><b>' +
        esc(budMoney(t.inc)) +
        ' a month</b></div><div class="hrow"><span>Going out</span><b>' +
        esc(budMoney(t.out)) +
        ' a month</b></div><div class="hrow"><span>' +
        (t.left < 0 ? 'Short each month' : 'Left over each month') +
        '</span><b class="budleft ' +
        (t.left < 0 ? 'neg' : 'pos') +
        '">' +
        esc(budMoney(Math.abs(t.left))) +
        '</b></div>'
      : '<p class="muted" style="margin:0">Plan what comes in and what goes out each month, and see what is left over. Your mortgage payment is filled in for you.</p>';
  return (
    '<section class="hcard"><div class="hcardhd"><h3>Budget planner</h3><button type="button" class="btn sm" data-budopen="1">' +
    (set ? 'Open' : 'Plan my budget') +
    '</button></div>' +
    body +
    '</section>'
  );
}
function budSummary(t) {
  return (
    '<div class="budsum"><div><span>Money coming in</span><b>' +
    esc(budMoney(t.inc)) +
    '</b><small>a month</small></div><div><span>Going out</span><b>' +
    esc(budMoney(t.out)) +
    '</b><small>a month</small></div><div class="budleft ' +
    (t.left < 0 ? 'neg' : 'pos') +
    '"><span>' +
    (t.left < 0 ? 'Short' : 'Left over') +
    '</span><b>' +
    esc(budMoney(Math.abs(t.left))) +
    '</b><small>a month · ' +
    esc(budMoney(Math.abs(t.left) * 12)) +
    ' a year</small></div></div>'
  );
}
function budRow(l) {
  return (
    '<div class="budrow" data-bid="' +
    esc(l.id) +
    '"><input class="budl" data-bf="l" value="' +
    esc(l.l) +
    '" aria-label="What it is" maxlength="60"><input class="buda" data-bf="a" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(l.a === '' || l.a == null ? '' : l.a) +
    '" aria-label="Amount in pounds" placeholder="0.00"><select class="budf" data-bf="f" aria-label="How often">' +
    BUD_FREQ.map(function (f) {
      return '<option value="' + f[0] + '"' + (l.f === f[0] ? ' selected' : '') + '>' + f[1] + '</option>';
    }).join('') +
    '</select><span class="budm" aria-label="A month">' +
    (+l.a > 0 ? esc(budMoney(budMonthly(l))) : '') +
    '</span><button type="button" class="btn ghost sm" data-bdel="' +
    esc(l.id) +
    '" aria-label="Remove ' +
    esc(l.l || 'this line') +
    '">&times;</button></div>'
  );
}
var budDraft = null;
function budDraw() {
  var t = budTotals(budDraft);
  overlay(
    'budOv',
    '<div class="budhd"><h2>Budget planner' +
      (HOME && HOME.addr1 ? ' · ' + esc(String(HOME.addr1).split(/[\n,]/)[0]) : '') +
      '</h2><button type="button" class="btn ghost" data-budx="1">Done</button></div><p class="muted" style="margin:4px 0 10px">Put in each amount and how often it is paid. Everything is turned into a monthly figure for you. It saves by itself.</p><div id="budSum">' +
      budSummary(t) +
      '</div>' +
      BUD_GROUPS.map(function (g) {
        return (
          '<section class="budgrp" data-bg="' +
          g[0] +
          '"><div class="budgh"><h3>' +
          esc(g[1]) +
          '</h3><span class="budgt" id="bt-' +
          g[0] +
          '">' +
          esc(budMoney(t.g[g[0]])) +
          ' a month</span></div>' +
          budDraft
            .filter(function (l) {
              return l.g === g[0];
            })
            .map(budRow)
            .join('') +
          '<button type="button" class="btn ghost sm" data-badd="' +
          g[0] +
          '">Add a line</button></section>'
        );
      }).join('') +
      '<div class="budfoot"><span id="budSaved" class="muted" role="status" aria-live="polite"></span><button type="button" class="btn ghost" data-budprint="1">Print</button></div>',
    true
  );
}
function budSave() {
  clearTimeout(budTimer);
  budTimer = setTimeout(function () {
    if (!HOME || !budDraft) return;
    homeWrite(Object.assign({}, HOME, { budget: { lines: budDraft, at: Date.now() } }));
    var s = $('#budSaved');
    if (s) s.textContent = 'Saved';
  }, 500);
  var s = $('#budSaved');
  if (s) s.textContent = 'Saving…';
}
/* the totals change as the person types, without redrawing the boxes they are typing in */
function budRefresh() {
  var t = budTotals(budDraft),
    e = $('#budSum');
  if (e) e.innerHTML = budSummary(t);
  Object.keys(t.g).forEach(function (k) {
    var x = $('#bt-' + k);
    if (x) x.textContent = budMoney(t.g[k]) + ' a month';
  });
  budDraft.forEach(function (l) {
    var r = document.querySelector('#budOv [data-bid="' + l.id + '"] .budm');
    if (r) r.textContent = +l.a > 0 ? budMoney(budMonthly(l)) : '';
  });
}
function budOpen() {
  if (!HOME || !HOME.addr1) return;
  budDraft = JSON.parse(JSON.stringify(budLines()));
  budDraw();
}
function budPrint() {
  var t = budTotals(budDraft),
    rows = BUD_GROUPS.map(function (g) {
      return (
        '<h3>' +
        esc(g[1]) +
        ' · ' +
        esc(budMoney(t.g[g[0]])) +
        ' a month</h3><table style="width:100%;border-collapse:collapse">' +
        budDraft
          .filter(function (l) {
            return l.g === g[0] && +l.a > 0;
          })
          .map(function (l) {
            var f = BUD_FREQ.filter(function (x) {
              return x[0] === l.f;
            })[0];
            return (
              '<tr><td style="padding:3px 0">' +
              esc(l.l) +
              '</td><td style="text-align:right">' +
              esc(budMoney(l.a)) +
              ' ' +
              esc(f ? f[1].toLowerCase() : '') +
              '</td><td style="text-align:right">' +
              esc(budMoney(budMonthly(l))) +
              ' a month</td></tr>'
            );
          })
          .join('') +
        '</table>'
      );
    }).join('');
  printHtml(
    '<div style="font:14px system-ui,sans-serif;max-width:720px;margin:0 auto"><h1 style="font-size:22px">Budget planner · ' +
      esc(String((HOME && HOME.addr1) || '').split(/[\n,]/)[0]) +
      '</h1><p><b>Money coming in:</b> ' +
      esc(budMoney(t.inc)) +
      ' a month<br><b>Going out:</b> ' +
      esc(budMoney(t.out)) +
      ' a month<br><b>' +
      (t.left < 0 ? 'Short' : 'Left over') +
      ':</b> ' +
      esc(budMoney(Math.abs(t.left))) +
      ' a month (' +
      esc(budMoney(Math.abs(t.left) * 12)) +
      ' a year)</p>' +
      rows +
      '</div>'
  );
}
document.addEventListener('click', function (e) {
  var t = e.target.closest
    ? e.target.closest(
        '[data-budopen],#budOv [data-budx],#budOv [data-bdel],#budOv [data-badd],#budOv [data-budprint]'
      )
    : null;
  if (!t) return;
  if (t.hasAttribute('data-budopen')) return budOpen();
  if (t.hasAttribute('data-budx')) return closeOv('budOv');
  if (t.hasAttribute('data-budprint')) return budPrint();
  if (t.hasAttribute('data-bdel')) {
    var id = t.getAttribute('data-bdel');
    budDraft = budDraft.filter(function (l) {
      return l.id !== id;
    });
    budDraw();
    budSave();
  } else if (t.hasAttribute('data-badd')) {
    budDraft.push({
      id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      g: t.getAttribute('data-badd'),
      l: '',
      a: '',
      f: 'm'
    });
    budDraw();
    budSave();
    var ins = document.querySelectorAll('#budOv [data-bg="' + t.getAttribute('data-badd') + '"] .budl');
    if (ins.length) ins[ins.length - 1].focus();
  }
});
document.addEventListener('input', function (e) {
  var el = e.target;
  if (!el || !el.closest || !el.closest('#budOv') || !el.hasAttribute('data-bf')) return;
  var row = el.closest('[data-bid]'),
    l = budDraft.filter(function (x) {
      return x.id === row.getAttribute('data-bid');
    })[0];
  if (!l) return;
  var k = el.getAttribute('data-bf');
  l[k] = k === 'a' ? (el.value === '' ? '' : Math.max(0, +el.value)) : el.value;
  budRefresh();
  budSave();
});
document.addEventListener('change', function (e) {
  if (e.target && e.target.matches && e.target.matches('#budOv select[data-bf]')) {
    var row = e.target.closest('[data-bid]'),
      l = budDraft.filter(function (x) {
        return x.id === row.getAttribute('data-bid');
      })[0];
    if (l) {
      l.f = e.target.value;
      budRefresh();
      budSave();
    }
  }
});
