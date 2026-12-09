'use strict';
/* MySimpleDesk app: the mortgage adviser's home page (Tasks).
   Four number cards across the top, the month calendar on the left, and on the right the To do, Upcoming
   and Overdue lists (tasks and review reminders together). The full task list sits underneath. */
var mgdTab = 'todo';
function mgdItems() {
  var t = iso(TODAY),
    out = [];
  allTasks().forEach(function (x) {
    if (x.t.done || !x.t.due) return;
    out.push({
      kind: 'task',
      date: x.t.due,
      time: x.t.time || '',
      text: x.t.text,
      c: x.c,
      k: x.c.id + '|' + x.t.id + '|' + 0,
      pri: !!x.t.pri
    });
  });
  allEvents().forEach(function (e) {
    if (e.kind === 'review') out.push({ kind: 'review', date: e.date, e: e });
  });
  out.sort(function (a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '99:99') < (b.time || '99:99') ? -1 : 1;
  });
  return { all: out, today: t };
}
function mgdSplit() {
  var m = mgdItems(),
    r = { todo: [], up: [], over: [] };
  m.all.forEach(function (x) {
    var n = diff(x.date);
    if (n < 0) r.over.push(x);
    else if (n === 0) r.todo.push(x);
    else if (n <= 30) r.up.push(x);
  });
  return r;
}
function mgdCards() {
  var s = mgdSplit(),
    open = allTasks().filter(function (x) {
      return !x.t.done;
    }),
    dated = open.filter(function (x) {
      return x.t.due;
    }).length,
    rv6 = allEvents().filter(function (e) {
      var n = diff(e.date);
      return e.kind === 'review' && n >= 0 && n <= 183;
    }).length,
    ap7 = appts.filter(function (a) {
      var n = diff(a.date);
      return (a.status || 'booked') === 'booked' && n >= 0 && n <= 7;
    }).length,
    card = function (cls, h, n, sub, go) {
      return (
        '<button type="button" class="mgc ' +
        cls +
        '" data-mgdgo="' +
        go +
        '"><b>' +
        h +
        '</b><span class="mgn">' +
        n +
        '</span><small>' +
        sub +
        '</small></button>'
      );
    };
  return (
    '<div class="mgcards">' +
    card('c1', 'Reviews due', rv6, 'Next 6 months', 'up') +
    card('c2', 'Appointments', ap7, 'Next 7 days', 'cal') +
    card(
      'c3',
      'Open tasks',
      open.length,
      dated + ' dated &middot; ' + (open.length - dated) + ' without a due date',
      'todo'
    ) +
    card('c4', 'Overdue', s.over.length, s.over.length ? 'Needs attention' : 'Nothing overdue', 'over') +
    '</div>'
  );
}
function mgdRow(x) {
  var n = diff(x.date),
    when =
      n < 0
        ? 'Overdue since ' + fd(x.date)
        : n === 0
          ? 'Today'
          : fd(x.date) + ' &middot; ' + esc(rel(x.date));
  if (x.kind === 'review') return sideItem(x.e, n < 0 ? 'over' : 'x');
  return (
    '<div class="si' +
    (n < 0 ? ' over' : '') +
    '"><input type="checkbox" class="mgchk" data-trk="' +
    esc(x.k) +
    '" aria-label="Mark done: ' +
    esc(x.text) +
    '"><div style="min-width:0;flex:1"><button type="button" class="lnk st" data-open="' +
    esc(x.c.id) +
    '">' +
    esc(names(x.c)) +
    '</button><div class="sc">' +
    esc(x.text) +
    '</div><div class="sd">' +
    when +
    (x.time ? ' at ' + esc(x.time) : '') +
    '</div></div></div>'
  );
}
function mgdTabs() {
  var s = mgdSplit(),
    tab = function (id, l) {
      return (
        '<button type="button" role="tab" class="mgt' +
        (mgdTab === id ? ' on' : '') +
        '" aria-selected="' +
        (mgdTab === id) +
        '" data-mgdtab="' +
        id +
        '">' +
        l +
        ' <span class="mgtn">' +
        s[id].length +
        '</span></button>'
      );
    },
    l = s[mgdTab],
    empty = {
      todo: ['You are all caught up', 'Nothing is due today.'],
      up: ['Nothing coming up', 'No tasks or reviews are due in the next 30 days.'],
      over: ['Nothing overdue', 'Everything is up to date.']
    }[mgdTab];
  return (
    '<div class="mgtabs" role="tablist" aria-label="Tasks and reviews">' +
    tab('todo', 'To do') +
    tab('up', 'Upcoming') +
    tab('over', 'Overdue') +
    '</div><div class="mgbody">' +
    (l.length
      ? l.map(mgdRow).join('')
      : '<div class="mgempty"><div class="mgtick">&#10003;</div><b>' +
        empty[0] +
        '</b><p class="muted">' +
        empty[1] +
        '</p></div>') +
    '</div>'
  );
}
function mgdFill() {
  var a = $('#mgCards'),
    b = $('#mgTabs');
  if (a) a.innerHTML = mgdCards();
  if (b) b.innerHTML = mgdTabs();
}
document.addEventListener(
  'click',
  function (e) {
    var t = e.target && e.target.closest ? e.target : null,
      b;
    if (!t) return;
    if ((b = t.closest('[data-mgdtab]'))) {
      mgdTab = b.getAttribute('data-mgdtab');
      mgdFill();
      return;
    }
    if ((b = t.closest('[data-mgdgo]'))) {
      var g = b.getAttribute('data-mgdgo'),
        el = g === 'cal' ? $('#homeCal') : $('#mgTabs');
      if (g !== 'cal') {
        mgdTab = g;
        mgdFill();
      }
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },
  true
);
