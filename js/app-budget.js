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
var budTimer = 0,
  budDirty = false,
  budData = null,
  budTab = 'plan',
  budGoals = [],
  budCount = false,
  budAvail = '';
var BUD_MAXGOALS = 5;
/* the figures that come from the residential home: which budget line takes which figure, and how often it is paid */
var BUD_SRC = {
  'Mortgage or rent': 'pay',
  'Council tax': 'council',
  'Home insurance': 'ins',
  'Gas and electricity': 'energy',
  'Broadband and phone': 'comms'
};
function budSource(src) {
  var h = HOME || {},
    n = function (k) {
      return +h[k] > 0 ? +h[k] : 0;
    };
  if (src === 'pay') return n('payment') ? { a: n('payment'), f: 'm' } : null;
  if (src === 'council') return n('councilTax') ? { a: n('councilTax'), f: 'y' } : null;
  if (src === 'ins') return n('insCost') ? { a: n('insCost'), f: 'y' } : null;
  if (src === 'energy') return n('energyCost') ? { a: n('energyCost'), f: 'm' } : null;
  if (src === 'comms')
    return n('phoneCost') + n('bbandCost') ? { a: n('phoneCost') + n('bbandCost'), f: 'm' } : null;
  return null;
}
/* the lines for this home: what was saved, or the starting list; lines that match a figure on the home page are filled in from it until the person changes them */
function budLines() {
  var b = budData || (HOME && HOME.budget),
    lines =
      b && b.lines && b.lines.length
        ? JSON.parse(JSON.stringify(b.lines))
        : BUD_DEFAULT.map(function (x, i) {
            return { id: 'b' + i, g: x[0], l: x[1], a: '', f: 'm' };
          });
  lines.forEach(function (l) {
    if (!l.src && BUD_SRC[l.l]) l.src = BUD_SRC[l.l];
    var s = l.src ? budSource(l.src) : null;
    if (s && (l.auto || l.a === '' || l.a == null)) {
      l.a = s.a;
      l.f = s.f;
      l.auto = true;
    } else if (l.auto && !s) {
      l.a = '';
      l.auto = false;
    }
  });
  return lines;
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
  t.base = t.inc - t.out;
  t.goals = budGoalsMonthly();
  if (budCount) t.out += t.goals;
  t.left = t.inc - t.out;
  return t;
}
/* Savings goals: what is still to save, divided by the whole months left, gives the amount to put aside each month */
function budMonthsLeft(by) {
  var m = /^(\d{4})-(\d{2})$/.exec(by || '');
  if (!m) return null;
  var d = new Date();
  return (+m[1] - d.getFullYear()) * 12 + (+m[2] - 1 - d.getMonth());
}
function budGoalCalc(g) {
  var target = +g.target || 0,
    saved = Math.max(0, +g.saved || 0),
    left = Math.max(0, target - saved),
    months = budMonthsLeft(g.by),
    r = { target: target, saved: saved, left: left, months: months, need: 0, state: 'none', pct: 0 };
  if (!(target > 0)) return r;
  r.pct = Math.min(100, Math.round((saved / target) * 100));
  if (left <= 0) r.state = 'done';
  else if (months === null) {
    var av = budAvailable();
    r.state = 'nodate';
    r.eta = av > 0 ? Math.ceil(left / av) : null;
  } else if (months < 1) {
    r.state = 'late';
    r.need = left;
  } else {
    r.state = 'ok';
    r.need = left / months;
  }
  return r;
}
/* what can be saved each month: the left over from the Budget tab, unless the person typed their own figure */
function budAvailable() {
  if (budAvail !== '' && budAvail != null) return Math.max(0, +budAvail || 0);
  return Math.max(0, budBase());
}
/* income less spending from the Budget tab lines only (no goals), so the goal sums can use it without going round in circles */
function budBase() {
  return (budDraft || []).reduce(function (n, l) {
    return n + (l.g === 'inc' ? 1 : -1) * budMonthly(l);
  }, 0);
}
function budGoalsMonthly() {
  return budGoals.reduce(function (n, g) {
    return n + budGoalCalc(g).need;
  }, 0);
}
function budMoney(n) {
  n = Math.round((+n || 0) * 100) / 100;
  return (
    (n < 0 ? '-£' : '£') +
    Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}
function budSummary(t) {
  var none = !(t.inc > 0);
  return (
    '<div class="budsum"><div><span>Money coming in</span><b>' +
    esc(budMoney(t.inc)) +
    '</b><small>a month</small></div><div><span>Going out</span><b>' +
    esc(budMoney(t.out)) +
    '</b><small>a month</small></div><div class="budleft ' +
    (none ? 'none' : t.left < 0 ? 'neg' : 'pos') +
    '"><span>' +
    (none ? 'Left over' : t.left < 0 ? 'Short' : 'Left over') +
    '</span><b>' +
    (none ? '—' : esc(budMoney(Math.abs(t.left)))) +
    '</b><small>' +
    (none ? 'put in what comes in' : 'a month · ' + esc(budMoney(Math.abs(t.left) * 12)) + ' a year') +
    '</small></div></div>'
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
    '</select><span class="budm"><span class="sr">A month: </span><span class="bv">' +
    (+l.a > 0 ? esc(budMoney(budMonthly(l))) : '') +
    '</span>' +
    (l.auto ? '<small class="budsrc">from My home</small>' : '') +
    '</span></div>'
  );
}
/* when the figures were last saved, so it is clear which device wrote them */
function budStamp() {
  var b = budData || (HOME && HOME.budget),
    at = b && +b.at;
  if (!at) return '';
  var d = new Date(at);
  return (
    'Last saved ' +
    esc(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })) +
    ' at ' +
    esc(d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))
  );
}
var budDraft = null;
function budGoalHtml(g) {
  return (
    '<div class="budgoal" data-gid="' +
    esc(g.id) +
    '"><div class="budgf full"><label>What for<input data-gf="name" value="' +
    esc(g.name || '') +
    '" maxlength="60" placeholder="For example, new boiler"></label></div><div class="budgf"><label>Target (£)<input data-gf="target" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(g.target === '' || g.target == null ? '' : g.target) +
    '" placeholder="0.00"></label></div><div class="budgf"><label>Needed by<input data-gf="by" type="month" value="' +
    esc(g.by || '') +
    '"></label></div><div class="budgf full"><label>Saved so far (£)<input data-gf="saved" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(g.saved === '' || g.saved == null ? '' : g.saved) +
    '" placeholder="0.00"></label></div><div class="budgres" role="status" aria-live="polite"></div></div>'
  );
}
function budGoalText(g) {
  var c = budGoalCalc(g),
    bar = '';
  if (c.state === 'none') return '<small>Put in a target to see how much to put aside.</small>';
  bar =
    '<div class="budbar" aria-hidden="true"><i style="width:' +
    c.pct +
    '%"></i></div><small>' +
    esc(budMoney(c.saved)) +
    ' of ' +
    esc(budMoney(c.target)) +
    ' (' +
    c.pct +
    '%)</small><br>';
  if (c.state === 'done') return bar + '<b class="budok">Goal reached</b>';
  if (c.state === 'nodate')
    return (
      bar +
      (c.eta
        ? '<b>About ' +
          c.eta +
          (c.eta === 1 ? ' month' : ' months') +
          '</b> <small>if you put aside ' +
          esc(budMoney(budAvailable())) +
          ' a month. Or choose a date to see the monthly amount.</small>'
        : '<small>Choose a date to see how much to put aside each month.</small>')
    );
  if (c.state === 'late')
    return (
      bar +
      '<b>That date has passed.</b> <small>Still to save: ' +
      esc(budMoney(c.left)) +
      '. Choose a later date.</small>'
    );
  return (
    bar +
    '<b>Put aside ' +
    esc(budMoney(c.need)) +
    ' a month</b> <small>for ' +
    c.months +
    (c.months === 1 ? ' month' : ' months') +
    '</small>'
  );
}
function budGoalsSummary() {
  var t = budTotals(budDraft),
    need = t.goals,
    av = budAvailable(),
    n = budGoals.filter(function (g) {
      var st = budGoalCalc(g).state;
      return st === 'ok' || st === 'late';
    }).length,
    msg;
  if (!n)
    msg = budGoals.length
      ? 'Put in a target and a date to see how much to put aside.'
      : 'Add a goal below to see how much to put aside.';
  else if (need <= av + 0.005)
    msg = '<span class="budok">Fits in the ' + esc(budMoney(av)) + ' a month you can save.</span>';
  else
    msg =
      '<span class="budwarn">You would need ' +
      esc(budMoney(need - av)) +
      ' more a month. You can save ' +
      esc(budMoney(av)) +
      '.</span>';
  return (
    '<div class="budsum"><div><span>To put aside</span><b>' +
    esc(budMoney(need)) +
    '</b><small>a month for all goals</small></div></div><p class="budfit" style="margin:0 0 10px">' +
    msg +
    '</p>'
  );
}
function budAvailHtml() {
  var t = budTotals(budDraft),
    custom = budAvail !== '' && budAvail != null;
  return (
    '<div class="budgoal budavail"><div class="budgf full"><label>You can save each month (£)<input id="budAvail" type="number" inputmode="decimal" min="0" step="0.01" value="' +
    esc(custom ? budAvail : Math.max(0, Math.round(t.base * 100) / 100)) +
    '"></label></div><div class="full" id="budAvailNote"><small>' +
    (custom
      ? 'Your own figure. <button type="button" class="btn ghost sm" data-availreset="1">Use what is left over from the Budget tab</button>'
      : t.inc > 0
        ? 'Taken from what is left over on the Budget tab. Change it if you plan to save a different amount.'
        : 'Put in what comes in on the Budget tab and this fills in by itself, or type your own figure.') +
    '</small></div></div>'
  );
}
function budGoalsHtml() {
  return (
    '<p class="muted" style="margin:4px 0 10px">Say what you are saving for and by when. We work out how much to put aside each month.</p>' +
    budGoals.map(budGoalHtml).join('') +
    (budGoals.length < BUD_MAXGOALS
      ? '<button type="button" class="btn ghost sm" data-gadd="1">Add another goal</button>'
      : '') +
    '<div style="margin-top:14px">' +
    budAvailHtml() +
    '</div><div id="budGSum">' +
    budGoalsSummary() +
    '</div>' +
    '<p style="margin:12px 0 0"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="budCount"' +
    (budCount ? ' checked' : '') +
    ' style="margin-top:3px"> <span>Count these goals as money going out, so the Budget tab shows what is left after saving</span></label></p>'
  );
}
function budGoalsRefresh() {
  var e = $('#budGSum');
  if (e) e.innerHTML = budGoalsSummary();
  budGoals.forEach(function (g) {
    var r = document.querySelector('#budOv [data-gid="' + g.id + '"] .budgres');
    if (r) r.innerHTML = budGoalText(g);
  });
}
function budDraw() {
  var t = budTotals(budDraft);
  var tabs =
    '<div class="budtabs" role="tablist"><button type="button" role="tab" data-budtab="plan" aria-selected="' +
    (budTab === 'plan') +
    '">Budget</button><button type="button" role="tab" data-budtab="goals" aria-selected="' +
    (budTab === 'goals') +
    '">Savings goals</button></div>';
  if (budTab === 'goals') {
    overlay(
      'budOv',
      '<div class="budhd"><h2>Budget planner' +
        (HOME && HOME.addr1 ? ' · ' + esc(String(HOME.addr1).split(/[\n,]/)[0]) : '') +
        '</h2><button type="button" class="btn ghost" data-budx="1">Done</button></div>' +
        tabs +
        budGoalsHtml() +
        '<div class="budfoot"><span id="budSaved" class="muted" role="status" aria-live="polite">' +
        budStamp() +
        '</span></div>',
      true
    );
    budGoalsRefresh();
    return;
  }
  overlay(
    'budOv',
    '<div class="budhd"><h2>Budget planner' +
      (HOME && HOME.addr1 ? ' · ' + esc(String(HOME.addr1).split(/[\n,]/)[0]) : '') +
      '</h2><button type="button" class="btn ghost" data-budx="1">Done</button></div>' +
      tabs +
      '<p class="muted" style="margin:4px 0 10px">Put in each amount and how often it is paid. Everything is turned into a monthly figure for you. It saves by itself.</p><div id="budSum">' +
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
      '<div class="budfoot"><span id="budSaved" class="muted" role="status" aria-live="polite">' +
      budStamp() +
      '</span><button type="button" class="btn ghost" data-budprint="1">Print</button></div>',
    true
  );
}
/* save now: used by the half-second timer, and straight away when the window is closed or the app is put away, so nothing typed is lost */
function budFlush() {
  clearTimeout(budTimer);
  budTimer = 0;
  if (!budDraft) return;
  budData = { lines: budDraft, goals: budGoals, count: budCount, avail: budAvail, at: Date.now() };
  if (typeof setCol !== 'undefined' && setCol)
    write('set-budget', function () {
      return setCol.doc('budget').set(budData);
    });
  var s = $('#budSaved');
  if (s) s.textContent = 'Saved';
}
function budSave() {
  budDirty = true;
  clearTimeout(budTimer);
  budTimer = setTimeout(budFlush, 500);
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
    var r = document.querySelector('#budOv [data-bid="' + l.id + '"] .budm .bv'),
      sr = document.querySelector('#budOv [data-bid="' + l.id + '"] .budsrc');
    if (r) r.textContent = +l.a > 0 ? budMoney(budMonthly(l)) : '';
    if (sr && !l.auto) sr.remove();
  });
}
function budOpen() {
  budDraft = JSON.parse(JSON.stringify(budLines()));
  var b = budData || (HOME && HOME.budget) || {};
  budGoals = JSON.parse(JSON.stringify(b.goals || []));
  budCount = !!b.count;
  budAvail = b.avail === '' || b.avail == null ? '' : +b.avail;
  budTab = 'plan';
  budDirty = false;
  budDraw();
}
/* the figures arrive from the person's storage (this device may still have been fetching them when the planner was opened): if nothing has been typed yet, show them */
function budSyncIn() {
  if (!$('#budOv') || budDirty || !budData || !budData.lines) return;
  budDraft = JSON.parse(JSON.stringify(budLines()));
  budGoals = JSON.parse(JSON.stringify(budData.goals || []));
  budCount = !!budData.count;
  budAvail = budData.avail === '' || budData.avail == null ? '' : +budData.avail;
  budDraw();
}
function budGoalsPrint() {
  var rows = budGoals.filter(function (g) {
    return budGoalCalc(g).state !== 'none';
  });
  if (!rows.length) return '';
  return (
    '<section style="margin:0 0 22px;break-inside:avoid"><h3 style="font-size:17px;margin:0 0 6px;padding:6px 0;border-bottom:2px solid #0A6B50">Savings goals</h3><table style="width:100%;border-collapse:collapse;font-size:15px">' +
    rows
      .map(function (g) {
        var c = budGoalCalc(g);
        return (
          '<tr><td style="padding:8px;border-bottom:1px solid #e3e3e3">' +
          esc(g.name || 'Goal') +
          '</td><td style="padding:8px;border-bottom:1px solid #e3e3e3;text-align:right">' +
          esc(budMoney(c.saved)) +
          ' of ' +
          esc(budMoney(c.target)) +
          '</td><td style="padding:8px;border-bottom:1px solid #e3e3e3;text-align:right;font-weight:700">' +
          (c.state === 'ok' || c.state === 'late'
            ? esc(budMoney(c.need)) + ' a month'
            : c.state === 'done'
              ? 'Reached'
              : '') +
          '</td></tr>'
        );
      })
      .join('') +
    '</table></section>'
  );
}
function budPrint() {
  var t = budTotals(budDraft),
    st = 'style="',
    box = function (l, v, sm, c) {
      return (
        '<div style="border:1.5px solid ' +
        (c === 'neg' ? '#C62828' : '#bbb') +
        ';' +
        (c === 'neg' ? 'background:#FDECEA;' : '') +
        'border-radius:10px;padding:12px 14px"><div style="font-size:13px;color:#555">' +
        l +
        '</div><div style="font-size:24px;font-weight:700;margin:2px 0;color:' +
        (c === 'neg' ? '#A3261F' : c === 'pos' ? '#1b7a46' : '#1b2a35') +
        '">' +
        esc(v) +
        '</div><div style="font-size:12px;color:#555">' +
        sm +
        '</div></div>'
      );
    },
    groups = BUD_GROUPS.map(function (g) {
      var rows = budDraft.filter(function (l) {
        return l.g === g[0] && +l.a > 0;
      });
      return rows.length
        ? '<section style="margin:0 0 22px;break-inside:avoid"><h3 style="display:flex;justify-content:space-between;align-items:baseline;font-size:17px;margin:0 0 6px;padding:6px 0;border-bottom:2px solid #0A6B50"><span>' +
            esc(g[1]) +
            '</span><span>' +
            esc(budMoney(t.g[g[0]])) +
            ' a month</span></h3><table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr><th style="text-align:left;font-size:12px;text-transform:uppercase;color:#666;padding:6px 8px;border-bottom:1px solid #ccc">What</th><th style="text-align:right;font-size:12px;text-transform:uppercase;color:#666;padding:6px 8px;border-bottom:1px solid #ccc">Amount</th><th style="text-align:right;font-size:12px;text-transform:uppercase;color:#666;padding:6px 8px;border-bottom:1px solid #ccc">A month</th></tr></thead><tbody>' +
            rows
              .map(function (l) {
                var f = BUD_FREQ.filter(function (x) {
                  return x[0] === l.f;
                })[0];
                return (
                  '<tr><td style="padding:8px;border-bottom:1px solid #e3e3e3">' +
                  esc(l.l) +
                  '</td><td style="padding:8px;border-bottom:1px solid #e3e3e3;text-align:right">' +
                  esc(budMoney(l.a)) +
                  ' <small style="color:#666">' +
                  esc(f ? f[1].toLowerCase() : '') +
                  '</small></td><td style="padding:8px;border-bottom:1px solid #e3e3e3;text-align:right;font-weight:700">' +
                  esc(budMoney(budMonthly(l))) +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table></section>'
        : '';
    }).join('');
  printHtml(
    '<div ' +
      st +
      'font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:14mm 10mm;color:#1b2a35;background:#fff"><div style="border-bottom:3px solid #0A6B50;padding-bottom:10px;margin-bottom:18px"><div style="font-size:13px;font-weight:700;color:#0A6B50">MySimpleDesk</div><h1 style="font-size:28px;margin:2px 0">Budget planner · ' +
      esc(String((HOME && HOME.addr1) || '').split(/[\n,]/)[0]) +
      '</h1><div style="font-size:13px;color:#555">Printed on ' +
      esc(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })) +
      '. A planning guide only.</div></div>' +
      (groups
        ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 22px">' +
          box('Money coming in', budMoney(t.inc), 'a month') +
          box('Going out', budMoney(t.out), 'a month') +
          box(
            t.left < 0 ? 'Short' : 'Left over',
            budMoney(Math.abs(t.left)),
            'a month · ' + esc(budMoney(Math.abs(t.left) * 12)) + ' a year',
            t.left < 0 ? 'neg' : 'pos'
          ) +
          '</div>' +
          groups +
          budGoalsPrint()
        : '<p style="font-size:16px;color:#555;margin:30px 0">No figures have been entered yet.</p>') +
      '</div>'
  );
}
document.addEventListener('click', function (e) {
  var t = e.target.closest
    ? e.target.closest(
        '[data-budopen],#budOv [data-budx],#budOv [data-badd],#budOv [data-budprint],#budOv [data-budtab],#budOv [data-gadd],#budOv [data-availreset]'
      )
    : null;
  if (!t) return;
  if (t.hasAttribute('data-budopen')) return budOpen();
  if (t.hasAttribute('data-budx')) {
    if (budTimer) budFlush();
    return closeOv('budOv');
  }
  if (t.hasAttribute('data-budprint')) return budPrint();
  if (t.hasAttribute('data-budtab')) {
    budTab = t.getAttribute('data-budtab');
    /* the Savings goals tab always starts with one goal ready to fill in, so "What for" is at the top */
    if (budTab === 'goals' && !budGoals.length)
      budGoals.push({
        id: 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
        name: '',
        target: '',
        by: '',
        saved: ''
      });
    budDraw();
    return;
  }
  if (t.hasAttribute('data-availreset')) {
    budAvail = '';
    budDraw();
    budSave();
    return;
  }
  if (t.hasAttribute('data-gadd')) {
    if (budGoals.length < BUD_MAXGOALS)
      budGoals.push({
        id: 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
        name: '',
        target: '',
        by: '',
        saved: ''
      });
    budDraw();
    budSave();
    var gi = document.querySelectorAll('#budOv [data-gf="name"]');
    if (gi.length) gi[gi.length - 1].focus();
    return;
  }
  if (t.hasAttribute('data-badd')) {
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
  if (el && el.closest && el.closest('#budOv') && el.hasAttribute('data-gf')) {
    var gr = el.closest('[data-gid]'),
      g = budGoals.filter(function (x) {
        return x.id === gr.getAttribute('data-gid');
      })[0],
      gk = el.getAttribute('data-gf');
    if (!g) return;
    g[gk] = gk === 'target' || gk === 'saved' ? (el.value === '' ? '' : Math.max(0, +el.value)) : el.value;
    budGoalsRefresh();
    budSave();
    return;
  }
  if (el && el.id === 'budAvail') {
    budAvail = el.value === '' ? '' : Math.max(0, +el.value);
    var nt = $('#budAvailNote');
    if (nt && budAvail !== '')
      nt.innerHTML =
        '<small>Your own figure. <button type="button" class="btn ghost sm" data-availreset="1">Use what is left over from the Budget tab</button></small>';
    budGoalsRefresh();
    budSave();
    return;
  }
  if (el && el.id === 'budCount') {
    budCount = el.checked;
    budGoalsRefresh();
    budSave();
    return;
  }
  if (!el || !el.closest || !el.closest('#budOv') || !el.hasAttribute('data-bf')) return;
  var row = el.closest('[data-bid]'),
    l = budDraft.filter(function (x) {
      return x.id === row.getAttribute('data-bid');
    })[0];
  if (!l) return;
  var k = el.getAttribute('data-bf');
  l[k] = k === 'a' ? (el.value === '' ? '' : Math.max(0, +el.value)) : el.value;
  if (k === 'a') l.auto = false;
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
      l.auto = false;
      budRefresh();
      budSave();
    }
  }
});

/* typing then leaving at once (switching app, locking the phone, closing the tab): save what is pending */
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden' && budTimer) budFlush();
});
window.addEventListener('pagehide', function () {
  if (budTimer) budFlush();
});
