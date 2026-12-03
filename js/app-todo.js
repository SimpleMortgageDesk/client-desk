'use strict';
/* MySimpleDesk app: The To do list and the page that opens first.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* ---------- To do: the person's own daily tasks. Open ones due today are the first thing seen when the app opens. ---------- */
/* each trade has its own Today list: an item belongs to the trade it was added in, and an older one with no trade to the main trade.
   tdAll holds the items of every trade (they are saved together), tdItems the current trade's */
var tdAll = [],
  tdItems = [],
  tdUserNav = false,
  tdLanded = false,
  tdEdit = null;
function tdToday() {
  return iso(new Date());
}
/* due today or overdue and still to do */
function tdIsDue(x, t) {
  if (x.daily) return (x.date || '0000') <= t && x.doneOn !== t;
  return !x.done && (x.date || t) <= t;
}
function tdDue() {
  var t = tdToday();
  return tdItems.filter(function (x) {
    return tdIsDue(x, t);
  }).length;
}
function tdTrade(x) {
  return x.tr || MAIN_TRADE || T.id;
}
function setTodo() {
  tdItems = tdAll.filter(function (x) {
    return tdTrade(x) === T.id;
  });
}
/* items: this trade's list after the change; the other trade's items are kept as they are */
function tdSave(items) {
  var cut = iso(new Date(Date.now() - 30 * 864e5));
  tdAll = tdAll
    .filter(function (x) {
      return tdTrade(x) !== T.id;
    })
    .concat(items)
    .filter(function (x) {
      return x.daily || !x.done || (x.doneOn || x.date || '9999') >= cut;
    });
  setTodo();
  if (setCol)
    write('set-todo', function () {
      return setCol.doc('todo').set({ items: tdAll, updatedAt: Date.now() });
    });
  if (view === 'todo' || (view === 'tasks' && $('#tdPanel'))) render();
  renderNav();
}
function tdRow(x, t) {
  if (tdEdit === x.id)
    return (
      '<li class="tdrow tdedit" data-tdbox="' +
      esc(x.id) +
      '"><div class="tdadd">' +
      '<label class="f tdtext">What needs doing?<input data-tdf="text" maxlength="140" spellcheck="true" lang="en-GB" value="' +
      esc(x.text) +
      '"></label>' +
      '<label class="f">Day<input data-tdf="date" type="date" value="' +
      esc(x.date || '') +
      '"></label>' +
      '<label class="f">Time<input data-tdf="time" type="time" value="' +
      esc(x.time || '') +
      '"></label>' +
      '<label class="tdrep"><input data-tdf="daily" type="checkbox"' +
      (x.daily ? ' checked' : '') +
      '> Repeat every day</label>' +
      '<div class="add" style="margin:0;align-self:end"><button type="button" class="btn" data-tdsave="' +
      esc(x.id) +
      '">Save</button><button type="button" class="btn ghost" data-tdcancel="1">Cancel</button></div></div></li>'
    );
  var done = x.daily ? x.doneOn === t : !!x.done,
    over = !x.daily && !x.done && (x.date || t) < t;
  var meta = x.daily
    ? (x.date || t) > t
      ? 'Every day from ' + fd(x.date)
      : 'Every day'
    : x.done
      ? 'Done'
      : over
        ? 'Overdue since ' + fd(x.date)
        : x.date && x.date > t
          ? 'Due ' + fd(x.date)
          : 'Due today';
  if (x.time && !x.done) meta += ' at ' + x.time;
  return (
    '<li class="tdrow' +
    (done ? ' done' : '') +
    '"><button type="button" class="tdchk" data-tdtog="' +
    esc(x.id) +
    '" role="checkbox" aria-checked="' +
    done +
    '" aria-label="' +
    (done ? 'Mark not done: ' : 'Mark done: ') +
    esc(x.text) +
    '">' +
    (done ? '&#10003;' : '') +
    '</button>' +
    '<div class="tdtxt"><span>' +
    esc(x.text) +
    '</span><small' +
    (over ? ' class="tdover"' : '') +
    '>' +
    esc(meta) +
    (x.cid ? ' · ' + esc(tdClientName(x)) : '') +
    '</small></div>' +
    '<button type="button" class="btn ghost sm" data-tdedit="' +
    esc(x.id) +
    '" aria-label="Edit ' +
    esc(x.text) +
    '">Edit</button>' +
    '<button type="button" class="btn ghost sm danger" data-tddel="' +
    esc(x.id) +
    '" aria-label="Delete ' +
    esc(x.text) +
    '">Delete</button></li>'
  );
}
function tdParts() {
  var t = tdToday(),
    open = tdItems.filter(function (x) {
      return tdIsDue(x, t);
    }),
    later = tdItems.filter(function (x) {
      return (x.daily || !x.done) && (x.date || t) > t;
    }),
    dn = tdItems
      .filter(function (x) {
        return x.daily ? x.doneOn === t && (x.date || '0000') <= t : x.done;
      })
      .sort(function (a, b) {
        return String(b.doneOn || '').localeCompare(String(a.doneOn || ''));
      });
  open.sort(function (a, b) {
    return (
      (a.daily ? 1 : 0) - (b.daily ? 1 : 0) ||
      String(a.date || '').localeCompare(String(b.date || '')) ||
      String(a.time || '99:99').localeCompare(String(b.time || '99:99'))
    );
  });
  later.sort(function (a, b) {
    return (
      String(a.date).localeCompare(String(b.date)) ||
      String(a.time || '99:99').localeCompare(String(b.time || '99:99'))
    );
  });
  var sec = function (h, l, id, empty) {
    return (
      '<h2 class="tdh" id="' +
      id +
      '">' +
      h +
      (l.length ? ' <span class="tdn">' + l.length + '</span>' : '') +
      '</h2>' +
      (l.length
        ? '<ul class="tdlist" aria-labelledby="' +
          id +
          '">' +
          l
            .map(function (x) {
              return tdRow(x, t);
            })
            .join('') +
          '</ul>'
        : empty
          ? '<p class="muted tdempty">' + empty + '</p>'
          : '')
    );
  };
  var head =
    '<div class="pagehead"><h1>' +
    (T.tenancyMode ? 'To do' : 'Today') +
    '</h1><span class="muted">' +
    (open.length ? open.length + ' to do today' : 'Nothing left for today') +
    '</span></div>';
  var form =
    '<form id="tdForm" class="tdadd" novalidate><label class="f tdtext">What needs doing?<input id="td-text" maxlength="140" autocomplete="off" placeholder="For example: ' +
    esc(
      T.tenancyMode || !T.taskHint
        ? 'Call the tenant about the boiler'
        : T.taskHint.charAt(0).toUpperCase() + T.taskHint.slice(1)
    ) +
    '"></label>' +
    '<label class="f">Day<input id="td-date" type="date" value="' +
    t +
    '"></label>' +
    '<label class="f">Time<input id="td-time" type="time" aria-label="Time (optional)"></label>' +
    '<label class="tdrep"><input id="td-daily" type="checkbox"> Repeat every day</label>' +
    '<div class="add" style="margin:0;align-self:end"><button type="submit" class="btn">Add</button></div></form>' +
    '<p id="tdMsg" role="alert" class="tmmsg"></p>';
  /* the lists first, and the form to add something at the bottom of the To do */
  var main =
    '<div class="tdpage">' +
    sec(
      'Today',
      open,
      'tdH1',
      'Nothing to do today. Add something below and it will be the first thing you see when you open the app.'
    ) +
    (later.length ? sec('Coming up', later, 'tdH2') : '') +
    (dn.length ? sec('Done', dn, 'tdH3') : '') +
    '<h2 class="tdh" style="margin-top:14px">Add a task or to do</h2>' +
    form +
    '</div>';
  return { head: head, main: main };
}
function tdHTML() {
  var p = tdParts();
  return (
    p.head +
    '<div class="tdhome"><div class="tdmain">' +
    p.main +
    '</div>' +
    '<aside class="hp hrem" id="homeRem" aria-label="Upcoming reminders"></aside>' +
    '<section class="hp tdcal" id="homeCal" aria-label="Appointments calendar"></section></div>'
  );
}
/* the To do list as a panel on the landing page (accountants have no client tasks, so it sits where the Tasks list is for others) */
function tdPanelHtml() {
  var p = tdParts();
  return p.head.replace('<h1>Today</h1>', '<h1>To do</h1>') + p.main;
}
/* the landing page also carries the Reminders and the Calendar, drawn after the page is in place */
function tdFill() {
  var hc = $('#homeCal');
  if (hc && !$('#apOv')) hc.innerHTML = apHome();
  renderRem();
}
document.addEventListener('submit', function (e) {
  if (!e.target || e.target.id !== 'tdForm') return;
  e.preventDefault();
  var tx = ($('#td-text').value || '').trim().replace(/\s+/g, ' '),
    dt = $('#td-date').value || tdToday(),
    msg = $('#tdMsg');
  if (!tx) {
    msg.textContent = 'Write what needs doing.';
    $('#td-text').focus();
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) {
    msg.textContent = 'Choose a day.';
    return;
  }
  var daily = !!$('#td-daily').checked;
  /* the page is not redrawn while you are typing in the box, so let go of it first: the new item must show at once, also when Enter was pressed */
  var ae0 = document.activeElement;
  if (ae0 && ae0.id === 'td-text') ae0.blur();
  tdSave(
    tdItems.concat([
      tagTr({
        id: 'td' + uid() + Date.now().toString(36),
        text: tx.slice(0, 140),
        date: dt,
        time: $('#td-time').value || '',
        daily: daily,
        done: false,
        created: Date.now()
      })
    ])
  );
  var f = $('#td-text');
  if (f) {
    f.value = '';
    f.focus();
  }
  toast(daily ? 'Added. It repeats every day.' : 'Added');
});
document.addEventListener(
  'click',
  function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b;
    if (t.closest('[data-v],.brand,[data-mnuset],[data-mnulogout]')) tdUserNav = true;
    if ((b = t.closest('[data-tdtog]'))) {
      var id = b.getAttribute('data-tdtog'),
        td = tdToday();
      tdSave(
        tdItems.map(function (x) {
          if (x.id !== id) return x;
          if (x.daily) return Object.assign({}, x, { doneOn: x.doneOn === td ? null : td });
          var nd = !x.done;
          return Object.assign({}, x, { done: nd, doneOn: nd ? td : null });
        })
      );
      return;
    }
    if ((b = t.closest('[data-tdedit]'))) {
      tdEdit = b.getAttribute('data-tdedit');
      render();
      setTimeout(function () {
        var x = document.querySelector('[data-tdf=text]');
        if (x) x.focus();
      }, 50);
      return;
    }
    if (t.closest('[data-tdcancel]')) {
      tdEdit = null;
      render();
      return;
    }
    if ((b = t.closest('[data-tdsave]'))) {
      var sid = b.getAttribute('data-tdsave'),
        bx = b.closest('[data-tdbox]'),
        tx = bx.querySelector('[data-tdf=text]').value.trim().replace(/\s+/g, ' '),
        dt = bx.querySelector('[data-tdf=date]').value,
        tm = bx.querySelector('[data-tdf=time]').value,
        dl = bx.querySelector('[data-tdf=daily]').checked;
      if (!tx) {
        toast('Type what needs doing first');
        return;
      }
      tdEdit = null;
      tdSave(
        tdItems.map(function (x) {
          return x.id === sid
            ? Object.assign({}, x, { text: tx, date: dt || x.date || tdToday(), time: tm, daily: dl })
            : x;
        })
      );
      toast('Updated');
      return;
    }
    if ((b = t.closest('[data-tddel]'))) {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed');
        b.textContent = 'Delete?';
        return;
      }
      var di = b.getAttribute('data-tddel');
      tdSave(
        tdItems.filter(function (x) {
          return x.id !== di;
        })
      );
      toast('Deleted');
    }
  },
  true
);
window.CD_tdLand = function () {
  tdLanded = false;
  tdUserNav = false;
  tdLand();
};
/* opening the app: if something is due today, the To do page is what shows first (unless they have already clicked somewhere) */
function tdLand(n) {
  if (tdLanded) return;
  if (!loaded) {
    if ((n || 0) < 20)
      setTimeout(function () {
        tdLand((n || 0) + 1);
      }, 400);
    return;
  }
  tdLanded = true;
  if (tdUserNav || openId !== undefined) return;
  if (view === 'tasks' || view === undefined) {
    view = landView();
    render();
  }
}

/* ---------- a to do for one client, added from the client's own page (shows in the To do list with the client's name) ---------- */
function tdClientName(x) {
  var c = casesAll.filter(function (k) {
    return k.id === x.cid;
  })[0];
  return c ? names(c) : x.cname || 'client';
}
function tdClientOn() {
  return !!(T.noTasks && !T.tenancyMode);
}
function tdClientFs(c) {
  var t = tdToday(),
    mine = tdItems
      .filter(function (x) {
        return x.cid === c.id;
      })
      .sort(function (a, b) {
        return (
          Number(!!a.done) - Number(!!b.done) || String(a.date || '').localeCompare(String(b.date || ''))
        );
      });
  return (
    '<fieldset id="ctdFs"><legend>Tasks and to do (' +
    mine.filter(function (x) {
      return !x.done;
    }).length +
    ')</legend>' +
    (mine.length
      ? mine
          .map(function (x) {
            return (
              '<div class="ctdrow' +
              (x.done ? ' done' : '') +
              '"><input type="checkbox" data-ctdtog="' +
              esc(x.id) +
              '"' +
              (x.done ? ' checked' : '') +
              ' aria-label="Done"><span class="t">' +
              esc(x.text) +
              '</span>' +
              (x.date
                ? '<span class="chip ' +
                  (x.done ? '' : tone(x.date)) +
                  '">' +
                  fd(x.date) +
                  (x.time ? ' · ' + esc(x.time) : '') +
                  '</span>'
                : '') +
              '<button type="button" class="x" data-ctddel="' +
              esc(x.id) +
              '" aria-label="Delete">×</button></div>'
            );
          })
          .join('')
      : '<span class="muted">Nothing to do for this client yet.</span>') +
    '<div class="add"><input type="text" id="ctText" maxlength="140" spellcheck="true" lang="en-GB" placeholder="Add a task or to do for this client" aria-label="New task or to do"><input type="date" id="ctDate" value="' +
    t +
    '" aria-label="Day"><input type="time" id="ctTime" aria-label="Time"><button type="button" class="btn" id="ctAdd">Add</button></div></fieldset>'
  );
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var b;
  if (t.id === 'ctAdd') {
    var tx = ($('#ctText').value || '').trim().replace(/\s+/g, ' ');
    if (!tx || openId == null) {
      $('#ctText').focus();
      return;
    }
    var c = currentCase();
    tdSave(
      tdItems.concat([
        tagTr({
          id: 'td' + uid() + Date.now().toString(36),
          text: tx.slice(0, 140),
          date: $('#ctDate').value || tdToday(),
          time: $('#ctTime').value || '',
          done: false,
          created: Date.now(),
          cid: openId,
          cname: c ? names(c) : ''
        })
      ])
    );
    renderLive();
    toast('Added to your To do');
    return;
  }
  if ((b = t.closest('[data-ctddel]'))) {
    var di = b.getAttribute('data-ctddel');
    tdSave(
      tdItems.filter(function (x) {
        return x.id !== di;
      })
    );
    renderLive();
  }
});
document.addEventListener('change', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-ctdtog]');
  if (!b) return;
  var id = b.getAttribute('data-ctdtog'),
    td = tdToday();
  tdSave(
    tdItems.map(function (x) {
      return x.id === id ? Object.assign({}, x, { done: b.checked, doneOn: b.checked ? td : null }) : x;
    })
  );
  renderLive();
});
