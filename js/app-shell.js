'use strict';
/* MySimpleDesk app: Main screen: menus, the list pages (cases, reminders) and the record drawer.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* ---------- render shell ---------- */
/* landlords: Notebook and Book appointment sit under More, in the top menu (phone) and the side menu (computer) */
/* the little count beside a menu name (overdue, today) - one place, used by the top menu and the left menu */
function navBadge(k, side) {
  var dc = k === 'reminders' ? dueCount() : 0,
    t;
  if (k === 'reminders') return dc ? '<span class="badge">' + dc + ' overdue</span>' : '';
  if (k === 'tasks' && !side) {
    t = allTasks().filter(function (x) {
      return trBucket(x) === 'over';
    }).length;
    return t ? '<span class="badge">' + t + ' overdue</span>' : '';
  }
  if (k === 'todo') return tdDue() ? '<span class="badge">' + tdDue() + ' today</span>' : '';
  if (k === 'birthdays') {
    t = bdCounts(bdPeople().list).today;
    return t ? '<span class="badge" style="background:#fde4ee;color:#c2185b">' + t + ' today</span>' : '';
  }
  if (k === 'appointments')
    return apTodayN()
      ? '<span class="badge" style="background:var(--accent-soft,#dbe9f8);color:var(--side-ink,var(--accent))">' +
          apTodayN() +
          ' today</span>'
      : '';
  return '';
}
function renderNav() {
  renderSwitch();
  rcptBar();
  updTrayBtn();
  var items = toolItems(
    T.calTab
      ? [
          ['cases', 'Clients'],
          ['reminders', 'Reminders'],
          ['appointments', 'Appointments'],
          ['clients', CL()],
          ['tasks', 'Calendar'],
          ['calculator', 'Tax Calculator'],
          ['invoices', 'Quotes & invoices'],
          ['notebook', 'Notebook'],
          ['birthdays', 'Birthdays'],
          ['marketing', 'Marketing']
        ]
      : [
          ['clients', CL()],
          ['cases', T.tenancyMode ? 'Buy to let properties' : 'All ' + NS()],
          ['appointments', 'Appointments'],
          ['tasks', T.tenancyMode ? 'Calendar' : 'Tasks'],
          ['reminders', 'Reminders'],
          ['invoices', 'Quotes & invoices'],
          ['calculator', 'Calculators'],
          ['notebook', 'Notebook'],
          ['birthdays', 'Birthdays'],
          ['marketing', 'Marketing']
        ]
  );
  if (T.tenancyMode)
    items = items.map(function (i) {
      return i[0] === 'cases' ? ['assets', 'My Properties and Cars'] : i;
    });
  var mgNav = T.id === 'mortgage';
  if (mgNav)
    /* the mortgage adviser's menu: All cases and Tasks across the top; the tools down the side */
    items = [
      ['cases', 'All ' + NS()],
      ['recent', 'Recent cases'],
      ['tasks', 'To Do'],
      ['calculator', 'Calculators'],
      ['lenders', 'Lenders'],
      ['appointments', 'Calendar'],
      ['notebook', 'Notebook'],
      ['birthdays', 'Birthdays'],
      ['marketing', 'Marketing'],
      ['myrecords', 'My Records and Receipts']
    ];
  /* accountants and mortgage advisers: ask a new client for documents straight from the top menu */
  if (rcptOn(T.id) && !T.tenancyMode && !mgNav) items.push(['rcptnew', 'Request Documents']);
  var tdIx = items
      .map(function (i) {
        return i[0];
      })
      .indexOf('tasks'),
    tdAnch = 'tasks';
  if (tdIx < 0) {
    tdIx = items
      .map(function (i) {
        return i[0];
      })
      .indexOf('appointments');
    tdAnch = 'appointments';
  }
  if (!mgNav) {
    items.splice(tdIx < 0 ? 0 : tdIx + 1, 0, ['todo', 'To do']);
    items = items.filter(function (i) {
      return i[0] !== 'reminders';
    });
    items.splice(
      items
        .map(function (i) {
          return i[0];
        })
        .indexOf('todo') + 1,
      0,
      ['reminders', 'Reminders']
    );
  }
  if (!T.tenancyMode && !mgNav)
    items.unshift(['assets', 'My Properties and Cars'], ['myrecords', 'My Records and Receipts']);
  /* the Budget planner is for home owners only (the Home owner / Landlord trade): a tool in the left menu */
  if (T.tenancyMode) items.push(['budget', 'Budget planner']);
  var tools = {
    budget: 1,
    assets: T.tenancyMode ? 0 : 1,
    myrecords: T.tenancyMode ? 0 : 1,
    logout: 1,
    tradesmen: 1,
    invoices: 1,
    calculator: 1,
    lenders: 1,
    notebook: 1,
    birthdays: 1,
    marketing: 1,
    bookappt: 1,
    sharediary: 1,
    gendocs: 1,
    acctset: 1,
    myhome: 1,
    more: 1
  };
  if (mgNav) {
    tools.appointments = 0;
    tools.calculator = 0;
    tools.lenders = 0;
  }
  if (T.calTab) tools.tasks = 1;
  if (T.calTab && tdAnch === 'tasks') {
    tools.todo = 1;
    tools.reminders = 1;
  }
  /* every other trade: the top menu is just Today, the main list and (where it has one) Appointments;
     everything else is in the tools menu (the side menu on a computer, the same Menu button on a phone) */
  if (!T.tenancyMode && !mgNav) {
    var topKeep = {
        tasks: 1,
        cases: 1,
        rcptnew: 1,
        todo: 1,
        reminders: 1,
        appointments: 1,
        calculator: T.calTab ? 1 : 0
      },
      ORD = [
        'tasks',
        'cases',
        'rcptnew',
        'todo',
        'reminders',
        'appointments',
        'clients',
        'invoices',
        'calculator',
        'notebook',
        'birthdays',
        'marketing',
        'assets',
        'myrecords'
      ],
      rank = function (i) {
        var x = ORD.indexOf(i[0]);
        return x < 0 ? 99 : x;
      };
    items.forEach(function (i) {
      tools[i[0]] = topKeep[i[0]] ? 0 : 1;
    });
    items = items
      .map(function (i) {
        return i[0] === 'tasks'
          ? ['tasks', 'Today']
          : i[0] === 'appointments'
            ? ['appointments', 'Calendar']
            : i;
      })
      .sort(function (a, b) {
        return rank(a) - rank(b);
      });
  }
  /* landlords: To do, Reminders, My Properties and Cars, then My Records and Receipts */
  if (T.tenancyMode) {
    items = items.concat([['myrecords', 'My Records and Receipts']]);
    var LRK = { todo: 0, reminders: 1, tasks: 2, assets: 3, myrecords: 4, budget: 9 };
    items = items
      .map(function (i, ix) {
        return { i: i, r: i[0] in LRK ? LRK[i[0]] : 5, ix: ix };
      })
      .sort(function (a, b) {
        return a.r - b.r || a.ix - b.ix;
      })
      .map(function (x) {
        return x.i;
      });
  }
  if (T.tenancyMode)
    items = items
      .filter(function (i) {
        return i[0] !== 'invoices' && i[0] !== 'marketing' && i[0] !== 'notebook' && i[0] !== 'readdoc';
      })
      .concat(
        [
          ['tradesmen', 'My tradesmen'],
          ['gendocs', 'Reports and agreements'],
          ['notebook', 'Notebook']
        ]
          .concat([['acctset', 'Settings']])
          .concat(NAV_MQ && NAV_MQ.matches ? [['logout', 'Log out']] : [])
      );
  /* the person's own choices (Settings > Customise menu): top menu, left menu or hidden for each tab, and any other tab the app holds */
  navLast = { items: items.slice(), tools: tools, dflt: Object.assign({}, tools), vis: [] };
  items = items.filter(function (i) {
    return menuPos[i[0]] !== 'off' || MENU_KEEP.indexOf(i[0]) > -1;
  });
  menuExtras(items).forEach(function (x) {
    if (menuPos[x[0]] === 'top' || menuPos[x[0]] === 'side') items.push(x);
  });
  items.forEach(function (i) {
    if (menuPos[i[0]] === 'top') tools[i[0]] = 0;
    else if (menuPos[i[0]] === 'side') tools[i[0]] = 1;
  });
  navLast.vis = items.slice();
  var mk = function (list) {
    return list
      .map(function (i) {
        return (
          '<button data-v="' +
          i[0] +
          '"' +
          (tabTip(i[0]) ? ' title="' + esc(tabTip(i[0])) + '"' : '') +
          (view === i[0] || (view === 'mycar' && i[0] === 'assets') ? ' aria-current="page"' : '') +
          '>' +
          i[1] +
          (i[0] === 'myhome' ? homeSmall(true) : '') +
          navBadge(i[0], false) +
          '</button>'
        );
      })
      .join('');
  };
  var hideRem = false,
    n1 = $('#nav'),
    n2 = $('#nav2'),
    one = T.tenancyMode && NAV_MQ && NAV_MQ.matches;
  /* landlords on a phone: every menu item in one row that swipes sideways, Settings last */
  n1.classList.toggle('onerow', !!one);
  n1.classList.toggle('dk', !!T.tenancyMode);
  if (one) {
    var keep = n1.scrollLeft,
      ord = items.slice(),
      mi = ord
        .map(function (i) {
          return i[0];
        })
        .indexOf('myhome');
    if (mi > 0) ord.unshift(ord.splice(mi, 1)[0]);
    n1.innerHTML = mk(
      ord.filter(function (i) {
        return !(hideRem && i[0] === 'reminders');
      })
    );
    if (n2) n2.innerHTML = '';
    n1.scrollLeft = keep;
    var cur = n1.querySelector('[aria-current="page"]');
    if (
      cur &&
      (cur.offsetLeft < n1.scrollLeft || cur.offsetLeft + cur.offsetWidth > n1.scrollLeft + n1.clientWidth)
    )
      n1.scrollLeft = Math.max(0, cur.offsetLeft - 12);
    phoneMenu();
    return;
  }
  n1.innerHTML = mk(
    items.filter(function (i) {
      return !tools[i[0]] && !(hideRem && i[0] === 'reminders');
    })
  );
  if (n2)
    n2.innerHTML = mk(
      items.filter(function (i) {
        return tools[i[0]];
      })
    );
  phoneMenu();
}
/* phones and small screens: the menu rows fold into one drop-down menu button, for every trade */
function phoneMenu() {
  var host = document.querySelector('header.top .in');
  if (!host) return;
  var b = $('#mnuBtn'),
    pn = $('#mnuPanel');
  if (!b) {
    b = document.createElement('button');
    b.id = 'mnuBtn';
    b.type = 'button';
    b.className = 'btn mnubtn';
    b.setAttribute('aria-haspopup', 'true');
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', 'mnuPanel');
    var br = host.querySelector('.brand');
    if (br) br.insertAdjacentElement('afterend', b);
    else host.insertBefore(b, host.firstChild);
  }
  if (!pn) {
    pn = document.createElement('div');
    pn.id = 'mnuPanel';
    pn.className = 'mnupanel';
    pn.setAttribute('role', 'menu');
    pn.hidden = true;
    document.body.appendChild(pn);
  }
  var seen = {},
    rows = [];
  [].slice.call(document.querySelectorAll('#nav button[data-v], #nav2 button[data-v]')).forEach(function (x) {
    var v = x.dataset.v;
    if (v === 'more' || v === 'logout' || v === 'acctset' || seen[v]) return;
    seen[v] = 1;
    rows.push({
      v: v,
      h: x.innerHTML,
      cur: x.getAttribute('aria-current') === 'page',
      tip: x.getAttribute('title') || ''
    });
  });
  if (T && T.tenancyMode) {
    if (!seen.notebook) rows.push({ v: 'notebook', h: 'Notebook', cur: view === 'notebook' });
  }
  var cur = rows.filter(function (r) {
    return r.cur;
  })[0];
  b.innerHTML = '<span aria-hidden="true" class="mnuic">&#9776;</span> <span>Menu</span>';
  b.setAttribute('aria-label', 'Menu' + (cur ? ', now on ' + String(cur.h).replace(/<[^>]*>/g, '') : ''));
  /* a phone hides the "Logged in as" bar when there is only one trade, so the Menu says which trade you are in */
  var who = '';
  if (typeof TRADES !== 'undefined' && TRADES.length === 1 && window.CD_TRADES && window.CD_TRADES.all) {
    var tx = window.CD_TRADES.all[T.id] || {};
    who = '<div class="mnuwho">Logged in as <b>' + esc(tx.short || tx.label || T.id) + '</b></div>';
  }
  pn.innerHTML =
    who +
    rows
      .map(function (r) {
        return (
          '<button type="button" role="menuitem" data-v="' +
          r.v +
          '"' +
          (r.cur ? ' aria-current="page"' : '') +
          '>' +
          r.h +
          '</button>'
        );
      })
      .join('') +
    '<div class="mnusep"></div><button type="button" role="menuitem" data-mnuset="1">Settings</button><button type="button" role="menuitem" ' +
    'data-mnulogout="1" class="mnulo">Log out</button>';
}
function mnuClose() {
  var pn = $('#mnuPanel'),
    b = $('#mnuBtn');
  if (pn) pn.hidden = true;
  if (b) b.setAttribute('aria-expanded', 'false');
}
document.addEventListener(
  'click',
  function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('#mnuBtn'),
      pn = $('#mnuPanel');
    if (b && pn) {
      var open = pn.hidden;
      pn.hidden = !open;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var h = document.querySelector('header.top');
        var tp = h ? h.getBoundingClientRect().bottom : 56;
        pn.style.top = tp + 'px';
        pn.style.maxHeight = Math.max(200, window.innerHeight - tp - 12) + 'px';
      }
      return;
    }
    if (t.closest('#mnuPanel')) {
      var st = t.closest('[data-mnuset]');
      mnuClose();
      if (st) {
        var sb = $('#settingsBtn');
        if (sb) sb.click();
      }
      return;
    }
    if (pn && !pn.hidden) mnuClose();
  },
  true
);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') mnuClose();
});
window.addEventListener('resize', mnuClose);
var NAV_MQ = window.matchMedia ? window.matchMedia('(max-width:759px)') : null;
if (NAV_MQ) {
  var navMqFn = function () {
    if (T && appReady) renderNav();
  };
  if (NAV_MQ.addEventListener) NAV_MQ.addEventListener('change', navMqFn);
  else if (NAV_MQ.addListener) NAV_MQ.addListener(navMqFn);
}

function toolItems(l) {
  /* the Document reader is not in the menus: it is on the client (or new client) window */
  return toolItems0(l);
}
function toolItems0(l) {
  return l.filter(function (i) {
    return (
      !(i[0] === 'appointments' && T.tenancyMode) &&
      !(i[0] === 'calculator' && !T.calculator) &&
      !(i[0] === 'lenders' && T.id !== 'mortgage') &&
      !(i[0] === 'birthdays' && !dobAny()) &&
      !(T.hideTabs && T.hideTabs.indexOf(i[0]) > -1)
    );
  });
}
function gbp2(n) {
  n = +n || 0;
  return (
    (n < 0 ? '-£' : '£') +
    Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}
/* the Birthdays page is there for trades that ask for a date of birth, and for any trade once someone's date of birth has been saved (it is an optional box for everyone) */
function dobAny() {
  return (
    !!T.dob ||
    (typeof cases !== 'undefined' ? cases : []).some(function (c) {
      return (c.applicants || []).some(function (a) {
        return !!a.dob;
      });
    })
  );
}
function calcPay(P, rate, n) {
  var r = rate / 1200;
  return r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n));
}
function calcShell() {
  if (T.calcKind === 'tax') return taxCalcShell();
  calcWho = '';
  return (
    '<div class="calcwrap"><div class="calchead"><h1>Calculators</h1>' +
    '<p class="muted">A standard calculator, mortgage payments, and how much a client could borrow.</p></div>' +
    calcTabsBar() +
    '<div id="calcBody"></div></div>'
  );
}
/* the mortgage payment calculator: it is one of the tabs on the Calculators page */
function calcPayHTML() {
  return (
    '<div id="calcMain" class="calc"><div class="calcin">' +
    '<label class="f">Fill from a case <span class="muted">(optional)</span><input id="calcQ" type="search" autocomplete="off" placeholder="Search by name, client number or address" aria-label="Search for a case to fill in the figures"></label>' +
    '<div id="calcRes" class="calcpick" aria-live="polite"></div>' +
    '<div class="calcgrid">' +
    '<label class="f">Mortgage amount<span class="ig"><i>£</i><input id="calcAmt" type="number" step="any" inputmode="decimal" placeholder="e.g. 250000"></span></label>' +
    '<label class="f">Interest rate (% a year)<input id="calcRate" type="number" step="any" inputmode="decimal" placeholder="e.g. 4.5"></label>' +
    '<label class="f">Term (years)<input id="calcYrs" type="number" step="1" inputmode="numeric" placeholder="e.g. 25"></label>' +
    '<label class="f">Extra months <span class="muted">(optional)</span><input id="calcMon" type="number" step="1" min="0" max="11" inputmode="numeric" placeholder="0"></label>' +
    '</div></div><div id="calcOut"></div></div>'
  );
}
var calcWho = '';
/* mortgage calculator: search for a case instead of scrolling a long list */
function calcHay(c) {
  var p = [names(c), c.clientNo, c.propertyAddress, c.postcode];
  (c.applicants || []).forEach(function (a) {
    p.push(a && a.name, a && a.phone, a && a.email);
  });
  (c.securities || []).forEach(function (x) {
    p.push(x && x.address, x && x.propertyAddress, x && x.postcode);
  });
  return p.filter(Boolean).join(' ').toLowerCase();
}
function calcFind(q) {
  var box = $('#calcRes');
  if (!box) return;
  q = String(q || '')
    .toLowerCase()
    .trim();
  if (!q) {
    box.innerHTML = '';
    return;
  }
  var words = q.split(/\s+/),
    hits = cases
      .filter(function (c) {
        var h = calcHay(c);
        return words.every(function (w) {
          return h.indexOf(w) > -1;
        });
      })
      .sort(function (a, b) {
        return names(a).toLowerCase() < names(b).toLowerCase() ? -1 : 1;
      });
  box.innerHTML = hits.length
    ? hits
        .slice(0, 8)
        .map(function (x) {
          return (
            '<button type="button" class="calcopt" data-calcpick="' +
            esc(x.id) +
            '"><b>' +
            esc(names(x)) +
            '</b>' +
            '</button>'
          );
        })
        .join('') +
      (hits.length > 8
        ? '<p class="muted" style="margin:6px 0 0">' +
          (hits.length - 8) +
          ' more. Type a little more to narrow it down.</p>'
        : '')
    : '<p class="muted" style="margin:6px 0 0">No case found. You can still type the figures below.</p>';
}
function calcPick(id) {
  var cc = cases.filter(function (x) {
    return x.id === id;
  })[0];
  if (!cc) return;
  $('#calcAmt').value = cc.loanAmount || '';
  $('#calcYrs').value = cc.termLeft || cc.termYears || '';
  $('#calcMon').value = '';
  $('#calcRate').value = cc.rate || '';
  calcWho = names(cc);
  $('#calcQ').value = calcWho;
  $('#calcRes').innerHTML = '';
  calcUpdate();
}
document.addEventListener('input', function (e) {
  if (e.target && e.target.id === 'calcQ') {
    if (e.target.value !== calcWho) calcWho = '';
    calcFind(e.target.value);
  }
});
document.addEventListener('keydown', function (e) {
  if (!e.target || e.target.id !== 'calcQ') return;
  if (e.key === 'Enter') {
    var f = $('#calcRes [data-calcpick]');
    if (f) {
      e.preventDefault();
      calcPick(f.getAttribute('data-calcpick'));
    }
  } else if (e.key === 'Escape') {
    e.target.value = '';
    calcFind('');
  }
});
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-calcpick]');
  if (b) calcPick(b.getAttribute('data-calcpick'));
});
/* the buttons under the answer: save it as a PDF, share it (phones), or start again */
function calcActions() {
  var share = false;
  try {
    share = !!(
      navigator.canShare &&
      navigator.canShare({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] })
    );
  } catch (e) {}
  return (
    '<div class="calcact"><button type="button" class="btn" id="calcPdf">Save as PDF</button>' +
    (share ? '<button type="button" class="btn ghost" id="calcShare">Share</button>' : '') +
    '<button type="button" class="btn ghost" id="calcClear">Start again</button></div>'
  );
}
/* the figures on the page, or nothing if they are not complete */
function calcRead() {
  var P = parseFloat($('#calcAmt').value),
    y = parseFloat($('#calcYrs').value) || 0,
    m = parseFloat($('#calcMon').value) || 0,
    R = parseFloat($('#calcRate').value),
    n = Math.round(y * 12 + m);
  return !(P > 0) || !(n > 0) || isNaN(R) || R < 0 ? null : { P: P, R: R, n: n };
}
function calcPdfBytes(v) {
  var P = new Pdf(),
    G = [0.35, 0.41, 0.47],
    A = [0.18, 0.29, 0.25],
    rp = calcPay(v.P, v.R, v.n),
    io = (v.P * v.R) / 1200,
    term = Math.floor(v.n / 12) + ' years' + (v.n % 12 ? ' ' + (v.n % 12) + ' months' : ''),
    rate = String(+v.R.toFixed(3)) + '%',
    lh = 0;
  if (okLogo(BIZ.logo) && BIZ.logoW) {
    var sc = Math.min(170 / BIZ.logoW, 70 / BIZ.logoH);
    P.image(BIZ.logo, BIZ.logoW, BIZ.logoH, 40, 40, BIZ.logoW * sc, BIZ.logoH * sc);
    lh = BIZ.logoH * sc;
  }
  P.t(555, 40, 'MORTGAGE ILLUSTRATION', 20, true, 'r', A);
  P.t(555, 68, 'Prepared ' + fd(iso(TODAY)), 9, false, 'r', G);
  var y = Math.max(40 + lh, 90) + 16;
  if (calcWho) {
    P.t(40, y, 'Prepared for', 9, false, 'l', G);
    P.t(120, y, calcWho, 11, true);
    y += 22;
  }
  P.line(40, y, 555);
  y += 14;
  [
    ['Mortgage amount', gbp2(v.P)],
    ['Interest rate', rate + ' a year'],
    ['Term', term]
  ].forEach(function (r) {
    P.t(40, y, r[0], 10, false, 'l', G);
    P.t(200, y, r[1], 11, true);
    y += 18;
  });
  y += 8;
  var box = function (x, title, big, rows, tint) {
    P.rect(x, y, 250, 150, tint);
    P.t(x + 14, y + 14, title, 9, true, 'l', G);
    P.t(x + 14, y + 32, big + ' a month', 20, true, 'l', A);
    rows.forEach(function (r, i) {
      P.t(x + 14, y + 72 + i * 22, r[0], 9, false, 'l', G);
      P.t(x + 236, y + 72 + i * 22, r[1], 10, true, 'r');
    });
  };
  box(
    40,
    'REPAYMENT',
    gbp2(rp),
    [
      ['Total interest over ' + term, gbp2(rp * v.n - v.P)],
      ['Total repaid', gbp2(rp * v.n)],
      ['Mortgage left at the end', gbp2(0)]
    ],
    [0.93, 0.96, 0.94]
  );
  box(
    305,
    'INTEREST ONLY',
    gbp2(io),
    [
      ['Total interest over ' + term, gbp2(io * v.n)],
      ['Total paid by you', gbp2(io * v.n)],
      ['Mortgage left at the end', gbp2(v.P)]
    ],
    [0.94, 0.93, 0.97]
  );
  y += 168;
  P.t(40, y, 'If the rate rises', 11, true);
  y += 20;
  ['Rate', 'Repayment', 'Change', 'Interest only'].forEach(function (h, i) {
    P.t([40, 200, 320, 440][i], y, h, 9, true, 'l', G);
  });
  y += 8;
  P.line(40, y + 6, 555);
  y += 14;
  [1, 2, 3].forEach(function (d) {
    var p2 = calcPay(v.P, v.R + d, v.n);
    P.t(40, y, String(+(v.R + d).toFixed(3)) + '% (+' + d + '%)', 10);
    P.t(200, y, gbp2(p2), 10);
    P.t(320, y, gbp2(p2 - rp) + ' more', 10);
    P.t(440, y, gbp2(((v.R + d) * v.P) / 1200), 10);
    y += 18;
  });
  y += 12;
  wrapT(
    'Monthly payments are worked out with the rate compounded monthly. The figures are an illustration, not a quote or a mortgage offer. A lender may calculate slightly differently, and the rate you are offered will depend on your circumstances.',
    515,
    8
  ).forEach(function (l) {
    P.t(40, y, l, 8, false, 'l', G);
    y += 11;
  });
  return P.bytes(bizFooter());
}
function calcSave(how) {
  var v = calcRead();
  if (!v) {
    toast('Enter the amount, rate and term first');
    return;
  }
  var nm =
    'Mortgage-illustration' +
    (calcWho ? '-' + calcWho.replace(/\s*\(.*$/, '').replace(/[^A-Za-z0-9]+/g, '-') : '') +
    '.pdf';
  fileOut(calcPdfBytes(v), nm.replace(/-+/g, '-').replace(/-\.pdf$/, '.pdf'), how);
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('#calcPdf, #calcShare, #calcClear');
  if (!b) return;
  if (b.id === 'calcClear') {
    ['calcQ', 'calcAmt', 'calcYrs', 'calcMon', 'calcRate'].forEach(function (id) {
      $('#' + id).value = '';
    });
    calcWho = '';
    calcFind('');
    calcUpdate();
    $('#calcQ').focus();
  } else calcSave(b.id === 'calcShare' ? 'share' : '');
});

/* Save as PDF for the other calculators (stamp duty, affordability, tax): the figures on the screen are written out as they are shown */
function calcDomBtns(kind) {
  var share = false;
  try {
    share = !!(
      navigator.canShare &&
      navigator.canShare({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] })
    );
  } catch (e) {}
  return (
    '<div class="calcact"><button type="button" class="btn" data-calcdom="' +
    kind +
    '">Save as PDF</button>' +
    (share
      ? '<button type="button" class="btn ghost" data-calcdom="' + kind + '" data-how="share">Share</button>'
      : '') +
    '</div>'
  );
}
function calcDomSpec(kind) {
  if (kind === 'sdlt')
    return {
      title: 'STAMP DUTY ILLUSTRATION',
      file: 'Stamp-duty-illustration.pdf',
      inputs: '#sdMain .calcin',
      out: '#sdOut'
    };
  if (kind === 'aff')
    return {
      title: 'AFFORDABILITY ILLUSTRATION',
      file: 'Affordability-illustration.pdf',
      inputs: '#calcBody .calcin',
      out: '#affOut'
    };
  var o = { vat: '#tcVatOut', sole: '#tcTaxOut', dir: '#tcDirOut' }[tcTab];
  return {
    title: { vat: 'VAT CALCULATION', sole: 'SOLE TRADER TAX ESTIMATE', dir: 'DIRECTOR TAX ESTIMATE' }[tcTab],
    file: 'Tax-estimate.pdf',
    inputs: '#tcBody',
    out: o
  };
}
function calcDomBytes(sp, inRoot, outRoot) {
  var P = new Pdf(),
    G = [0.35, 0.41, 0.47],
    A = [0.18, 0.29, 0.25],
    lh = 0,
    y;
  if (okLogo(BIZ.logo) && BIZ.logoW) {
    var sc = Math.min(170 / BIZ.logoW, 70 / BIZ.logoH);
    P.image(BIZ.logo, BIZ.logoW, BIZ.logoH, 40, 40, BIZ.logoW * sc, BIZ.logoH * sc);
    lh = BIZ.logoH * sc;
  }
  P.t(555, 40, sp.title, 20, true, 'r', A);
  P.t(555, 68, 'Prepared ' + fd(iso(TODAY)), 9, false, 'r', G);
  y = Math.max(40 + lh, 90) + 16;
  var room = function (h) {
    if (y + h > 842 - 60) {
      P.page();
      y = 40;
    }
  };
  var txt = function (e) {
    return (e.textContent || '').replace(/\s+/g, ' ').trim();
  };
  P.line(40, y, 555);
  y += 14;
  P.t(40, y, 'The figures entered', 11, true);
  y += 20;
  inRoot.querySelectorAll('label').forEach(function (lb) {
    var c = lb.querySelector('input,select'),
      v;
    if (!c || lb.offsetParent === null) return;
    if (c.type === 'checkbox') v = c.checked ? 'Yes' : '';
    else if (c.tagName === 'SELECT') v = c.selectedOptions[0] ? c.selectedOptions[0].text : '';
    else v = c.value;
    if (c.type === 'search' || v === '' || v == null) return;
    var cl = lb.cloneNode(true);
    cl.querySelectorAll('input,select,.ig,.muted,button').forEach(function (n) {
      n.remove();
    });
    var name = txt(cl) || (c.type === 'checkbox' ? txt(lb) : '');
    if (!name) return;
    if (c.type === 'number' && /^-?[\d.]+$/.test(v) && c.closest('.ig')) v = gbp2(parseFloat(v));
    var ln = wrapT(name, 300, 10);
    room(ln.length * 13 + 6);
    ln.forEach(function (l, i) {
      P.t(40, y + i * 13, l, 10, false, 'l', G);
    });
    P.t(555, y, v, 10, true, 'r');
    y += ln.length * 13 + 5;
  });
  y += 8;
  P.line(40, y, 555);
  y += 14;
  var box = function (b) {
    var t = b.querySelector('.ct'),
      big = b.querySelector('.cbig'),
      rows = [].slice.call(b.querySelectorAll('.crow'));
    room(60);
    if (t) {
      P.t(40, y, txt(t).toUpperCase(), 9, true, 'l', G);
      y += 15;
    }
    if (big) {
      P.t(40, y, txt(big), 20, true, 'l', A);
      y += 30;
    }
    rows.forEach(function (r) {
      var sp2 = r.querySelector('span'),
        bb = r.querySelector('b:last-child'),
        ln = wrapT(sp2 ? txt(sp2) : '', 360, 10);
      room(ln.length * 13 + 6);
      ln.forEach(function (l, i) {
        P.t(40, y + i * 13, l, 10, false, 'l', G);
      });
      if (bb && txt(bb)) P.t(555, y, txt(bb), 10, true, 'r');
      y += ln.length * 13 + 5;
    });
    y += 10;
  };
  var table = function (tb) {
    var heads = [].slice.call(tb.querySelectorAll('thead th')).map(txt),
      n = Math.max(heads.length, 1),
      xs = [];
    for (var i = 0; i < n; i++) xs.push(40 + (i * 515) / n);
    room(40);
    heads.forEach(function (h, i) {
      P.t(i === 0 ? xs[i] : xs[i] + 30, y, h, 9, true, 'l', G);
    });
    y += 8;
    P.line(40, y + 6, 555);
    y += 14;
    tb.querySelectorAll('tbody tr').forEach(function (tr) {
      var cs = [].slice.call(tr.children),
        bold = !!tr.querySelector('b');
      room(18);
      if (cs.length === 1 || (cs.length === 2 && n > 2)) {
        P.t(40, y, txt(cs[0]), 10, bold);
        if (cs[1]) P.t(555, y, txt(cs[1]), 10, bold, 'r');
      } else if (cs.length < n) {
        P.t(40, y, txt(cs[0]), 10, bold);
        P.t(555, y, txt(cs[cs.length - 1]), 10, bold, 'r');
      } else
        cs.forEach(function (c, i) {
          P.t(i === 0 ? xs[i] : xs[i] + 30, y, txt(c), 10, bold);
        });
      y += 18;
    });
    y += 8;
  };
  [].slice.call(outRoot.children).forEach(function (e) {
    if (e.classList.contains('calcres'))
      e.querySelectorAll('.calcbox').forEach(function (b) {
        box(b);
      });
    else if (e.classList.contains('calcbox')) box(e);
    else if (e.querySelector && e.querySelector('table')) table(e.querySelector('table'));
    else if (e.tagName === 'P' && txt(e)) {
      var ln = wrapT(txt(e), 515, 8);
      room(ln.length * 11 + 6);
      ln.forEach(function (l) {
        P.t(40, y, l, 8, false, 'l', G);
        y += 11;
      });
      y += 4;
    }
  });
  return P.bytes(bizFooter());
}
function calcDomSave(kind, how) {
  var sp = calcDomSpec(kind),
    ir = $(sp.inputs),
    or = sp.out ? $(sp.out) : null;
  if (!ir || !or || !or.querySelector('.calcbox,table')) {
    toast('Fill in the figures first');
    return;
  }
  fileOut(calcDomBytes(sp, ir, or), sp.file, how);
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-calcdom]');
  if (b) calcDomSave(b.getAttribute('data-calcdom'), b.getAttribute('data-how') || '');
});
function calcUpdate() {
  if (T.calcKind === 'tax') {
    taxCalcUpdate();
    return;
  }
  var out = $('#calcOut');
  if (!out) return;
  var P = parseFloat($('#calcAmt').value),
    y = parseFloat($('#calcYrs').value) || 0,
    m = parseFloat($('#calcMon').value) || 0,
    R = parseFloat($('#calcRate').value),
    n = Math.round(y * 12 + m);
  if (!(P > 0) || !(n > 0) || isNaN(R) || R < 0) {
    out.innerHTML =
      '<div class="calcempty">Enter the mortgage amount, interest rate and term and the monthly payments appear here.</div>';
    return;
  }
  var rp = calcPay(P, R, n),
    io = (P * R) / 1200,
    tr = rp * n,
    ti = io * n,
    t = Math.floor(n / 12) + ' years' + (n % 12 ? ' ' + (n % 12) + ' months' : '');
  var rises = [1, 2, 3]
    .map(function (d) {
      var p2 = calcPay(P, R + d, n);
      return (
        '<tr><td>Rate ' +
        (R + d).toFixed(2).replace(/\.?0+$/, '') +
        '% (+' +
        d +
        '%)</td><td>' +
        gbp2(p2) +
        '</td><td>' +
        gbp2(p2 - rp) +
        ' more</td><td>' +
        gbp2(((R + d) * P) / 1200) +
        '</td></tr>'
      );
    })
    .join('');
  out.innerHTML =
    '<div class="calcres"><div class="calcbox"><div class="ct">Repayment</div><div class="cbig">' +
    gbp2(rp) +
    '<span> a month</span></div>' +
    '<div class="crow"><span>Total interest over ' +
    t +
    '</span><b>' +
    gbp2(tr - P) +
    '</b></div><div class="crow"><span>Total repaid</span><b>' +
    gbp2(tr) +
    '</b></div><div class="crow"><span>Mortgage left at the end</span><b>£0.00</b></div></div>' +
    '<div class="calcbox io"><div class="ct">Interest only</div><div class="cbig">' +
    gbp2(io) +
    '<span> a month</span></div>' +
    '<div class="crow"><span>Total interest over ' +
    t +
    '</span><b>' +
    gbp2(ti) +
    '</b></div><div class="crow"><span>Total paid by you</span><b>' +
    gbp2(ti) +
    '</b></div><div class="crow"><span>Mortgage left at the end</span><b>' +
    gbp2(P) +
    '</b></div></div></div>' +
    '<div class="calcdiff">Interest only is <b>' +
    gbp2(rp - io) +
    '</b> a month cheaper, but the full <b>' +
    gbp2(P) +
    '</b> is still owed at the end of the term.</div>' +
    '<div class="calcrise"><b>If the rate rises</b><table><thead><tr><th></th><th>Repayment</th><th>Change</th><th>Interest only</th></tr></thead><tbody>' +
    rises +
    '</tbody></table></div>' +
    '<p class="muted" style="font-size:12px">Monthly payments are worked out with the rate compounded monthly. Figures are an illustration, not a quote. A lender may calculate slightly differently.</p>' +
    calcActions();
}
function render() {
  document.body.setAttribute('data-view', view);
  renderNav();
  ckRender();
  applySide();
  if (typeof rmRefresh === 'function') rmRefresh();
  var v = $('#view');
  if (!db) {
    v.innerHTML = '<div class="banner">Saving is not available. Sign in to store your ' + NS() + '.</div>';
    return;
  }
  if (!loaded) {
    v.innerHTML = '<div class="empty">Loading your ' + NS() + '…</div>';
    return;
  }
  if (
    (view === 'lenders' && T.id !== 'mortgage' && !menuOn('lenders')) ||
    (view === 'calculator' && !T.calculator && !menuOn('calculator')) ||
    (view === 'birthdays' && !dobAny() && !menuOn('birthdays')) ||
    (view === 'recent' && T.id !== 'mortgage')
  )
    view = 'tasks';
  if (T.hideTabs && T.hideTabs.indexOf(view) > -1) view = T.landing || 'tasks';
  if (view === 'pipeline') view = T.id === 'mortgage' ? 'cases' : T.landing || 'tasks';
  if (
    T.tenancyMode &&
    ((view === 'invoices' && !menuOn('invoices')) || (view === 'marketing' && !menuOn('marketing')))
  )
    view = 'cases';
  if (!T.tenancyMode && view === 'tradesmen' && !menuOn('tradesmen')) view = T.landing || 'tasks';
  if (T.tenancyMode && view === 'cases') view = 'assets';
  if (view === 'tasks') {
    var CALV = T.tenancyMode,
      TDP = T.noTasks && !T.tenancyMode;
    if (
      (!CALV && !TDP && (!$('#trList') || !v.contains($('#trList')))) ||
      (TDP && !$('#tdPanel')) ||
      (CALV && !$('#homeCal'))
    ) {
      v.innerHTML =
        '<div class="homesplit' +
        (CALV ? ' nocal' : ' calfull') +
        '"><section class="hp" id="homeCal" aria-label="Appointments calendar"></section>' +
        (CALV
          ? ''
          : TDP
            ? '<section class="hp htk" id="tdPanel" aria-label="To do"></section>'
            : '<section class="hp htk" aria-label="Tasks"><div class="pagehead"><h1>' +
              (T.id === 'mortgage' ? 'To Do' : 'Tasks') +
              '</h1><span class="muted">Due today first, then overdue, then soonest</span></div><div class="tpage">' +
              taskShell() +
              '</div></section>') +
        '<aside class="hp hrem" id="homeRem" aria-label="Upcoming reminders"></aside></div>';
    }
    var hc = $('#homeCal');
    if (hc && !$('#apOv')) hc.innerHTML = apHome();
    var tp = $('#tdPanel'),
      tae = document.activeElement;
    if (tp && !(tae && /^(INPUT|TEXTAREA|SELECT)$/.test(tae.tagName) && tp.contains(tae)))
      tp.innerHTML = tdPanelHtml();
    if (!CALV && !TDP) renderTray();
    renderRem();
  } else if (view === 'notebook') {
    if (!$('#nbMain') || !v.contains($('#nbMain'))) {
      v.innerHTML = nbShell();
      nbShown = null;
    }
    renderNotebook();
  } else if (view === 'lenders') {
    if (!$('#lenList') || !v.contains($('#lenList'))) {
      v.innerHTML = lenShell();
      lenUpdate();
    }
  } else if (view === 'calculator') {
    var cmk = T.calcKind === 'tax' ? '#calcMain' : '#calcBody';
    if (!$(cmk) || !v.contains($(cmk))) {
      v.innerHTML = calcShell();
      if (T.calcKind === 'tax') calcUpdate();
      else calcBodyShow();
    }
  } else if (view === 'marketing') {
    var mr = $('#mkRoot');
    if (!mr || !v.contains(mr) || mr.getAttribute('data-tab') !== mkTab) v.innerHTML = mkShell();
    mkList();
  } else if (view === 'birthdays') {
    if (!$('#bdList') || !v.contains($('#bdList'))) {
      v.innerHTML = bdShell();
      bdTplRender();
    }
    bdRender();
  } else if (view === 'myrecords') v.innerHTML = mrHtml();
  else if (view === 'appointments') v.innerHTML = apHTML();
  else if (view === 'clients') {
    if (!$('#clList') || !v.contains($('#clList'))) v.innerHTML = clShell();
    clRender();
  } else if (view === 'invoices') v.innerHTML = invoicesHTML();
  else if (view === 'cases') v.innerHTML = casesHTML();
  else if (view === 'recent') v.innerHTML = recentHTML();
  else if (view === 'assets') v.innerHTML = assetsHTML();
  else if (view === 'mycar') {
    v.innerHTML = carPageHTML();
    carVehShow();
  } else if (view === 'tradesmen') v.innerHTML = tmHTML();
  else if (view === 'todo') {
    if (
      !(
        document.activeElement &&
        document.activeElement.id === 'td-text' &&
        v.contains(document.activeElement)
      ) ||
      !$('#homeCal')
    ) {
      v.innerHTML = tdHTML();
      tdFill();
    }
  } else if (view === 'myhome')
    v.innerHTML =
      '<div class="pagehead"><h1>Residential property</h1><button type="button" class="btn backbtn" data-asback="1">&larr; Back to My Properties and Cars</button></div>' +
      homeCard(true);
  else v.innerHTML = remindersHTML();
}
function emptyHTML() {
  return (
    '<div class="empty"><h2>No ' +
    NS() +
    ' yet</h2>Add your first ' +
    N1() +
    ' to track it from enquiry to the end, with ' +
    (T.tenancyMode || T.noTasks
      ? 'notes, appointments and reminders for key dates.'
      : 'tasks, notes, appointments and reminders for key dates.') +
    '<br><button class="btn" data-act="new">Add your first ' +
    N1() +
    '</button>' +
    (imKind()
      ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Bringing in an existing list? Use Settings › Your records and backup › Import.</p>'
      : '') +
    '</div>'
  );
}

/* ---------- cases table ---------- */
var colsHide = (function () {
  try {
    return JSON.parse(localStorage.getItem('cd.ui.colsHide') || '[]');
  } catch (e) {
    return [];
  }
})();
/* a short "what does it do" note for each menu tab, shown when the pointer rests on it (and read out by screen readers) */
function tabTip(v) {
  var mg = T.id === 'mortgage',
    tips = {
      tasks: mg
        ? 'Your to-do list: tasks due today, overdue and coming up, with your appointments diary.'
        : 'Your day at a glance: today’s tasks, appointments and reminders.',
      todo: 'Your own to-do list: what needs doing today and in the days ahead.',
      reminders: 'Dates coming up that you should not miss, such as renewals, reviews and deadlines.',
      cases: 'Every ' + N1() + ' in one list. Search, sort and open any of them.',
      recent: 'The last 20 cases you worked on, newest first.',
      assets: 'Your own home and cars, with insurance, MOT and service dates and documents.',
      appointments: 'Book and manage appointments, and send reminders by WhatsApp, text or email.',
      clients: 'The people and businesses you deal with, and their contact details.',
      invoices: 'Make quotes and invoices, and see what has been paid.',
      calculator:
        T.calcKind === 'tax'
          ? 'Quick tax calculations for a client: VAT, sole trader and company director.'
          : 'A standard calculator, mortgage payments for different amounts, rates and terms, and how much a client could borrow.',
      lenders: "One tap to a lender's own website.",
      notebook: 'Your own notes, not linked to any client.',
      birthdays: 'See whose birthday is coming up and send a message with one tap.',
      marketing: 'Messages and contact lists for keeping in touch with your clients.',
      rcptnew: 'Get a link to send a new client, so they can photograph and send you their documents.',
      tradesmen: 'The tradespeople you use for repairs and jobs.',
      gendocs: 'Make tenancy agreements and reports.',
      bookappt: 'Book an appointment.',
      myrecords: 'Receipts and records you photograph or upload, each with a name, kept in your own storage.',
      sharediary: 'Let people see when you are free and book a time with you.',
      budget: 'Plan what comes in and goes out each month, and see what is left over.',
      readdoc: 'Read a document or a photo of one on this device.',
      acctset: 'Your details, business settings and security.',
      logout: 'Sign out of this device.'
    };
  if (T.tenancyMode) {
    tips.tasks = 'A calendar of your appointments and key dates.';
    tips.cases = 'Your properties in one list.';
    tips.assets = 'Your properties and cars, with certificates, tenants, rent and documents.';
  }
  return tips[v] || '';
}
/* the Stage column and the stage filter are for the mortgage adviser only */
function caseCols() {
  return T.cols.filter(function (x) {
    return x[0] !== 'stage' || T.id === 'mortgage';
  });
}
function colOn(k) {
  return colsHide.indexOf(k) < 0;
}
function lenderSelHTML() {
  if (!T.filter) return '';
  var fk = T.filter.k,
    ls = {};
  cases.forEach(function (c) {
    if (c[fk]) ls[c[fk]] = 1;
  });
  return (
    '<select id="lenderSel" aria-label="Filter by ' +
    esc(T.filter.l) +
    '"><option value="">All ' +
    esc(T.filter.l) +
    '</option>' +
    Object.keys(ls)
      .sort()
      .map(function (l) {
        return (
          '<option value="' +
          esc(l) +
          '"' +
          (lenderFilter === l ? ' selected' : '') +
          '>' +
          esc(l) +
          '</option>'
        );
      })
      .join('') +
    '</select>'
  );
}
function revSelHTML() {
  var ms = {};
  cases.forEach(function (c) {
    var r = reviewOf(c);
    if (r) ms[r.slice(0, 7)] = 1;
  });
  return (
    '<select id="revSel" aria-label="Filter by key date month"><option value="">Any ' +
    esc(T.reviewWord.toLowerCase()) +
    ' month</option>' +
    Object.keys(ms)
      .sort()
      .map(function (m) {
        return (
          '<option value="' +
          m +
          '"' +
          (revFilter === m ? ' selected' : '') +
          '>' +
          new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) +
          '</option>'
        );
      })
      .join('') +
    '<option value="none"' +
    (revFilter === 'none' ? ' selected' : '') +
    '>No ' +
    esc(T.reviewWord.toLowerCase()) +
    ' date</option></select>'
  );
}
/* one row of the cases table (also used to list a company's directors' own properties) */
function caseRowHTML(c, ing) {
  var mg = T.id === 'mortgage',
    shown = caseCols().filter(function (x) {
      return colOn(x[0]);
    });
  var ad = T.tenancyMode
    ? [c.type, c.bedrooms ? c.bedrooms + ' bed' : ''].filter(Boolean).join(' · ')
    : short(fv(c, T.addr)) || short(((c.applicants || [])[0] || {}).address);
  var rv0 = mg ? reviewOf(c) : '',
    rd0 = rv0 ? diff(rv0) : 9999;
  return (
    '<tr class="click' +
    (mg
      ? ' stc st-' +
        esc(stageOf(c) || 'enquiry') +
        (rd0 <= 30 ? ' rend-red' : rd0 <= 90 ? ' rend-amb' : '') +
        (ing ? ' ing' : '')
      : '') +
    '" data-open="' +
    c.id +
    '">' +
    (mg ? '<td class="cnocol"></td>' : '') +
    '<td><b>' +
    esc(names(c)) +
    '</b>' +
    (mg ? propTag(c) : cno(c)) +
    (mg && isSpv(c) && pnames(c) !== 'Unnamed client'
      ? '<div class="muted" style="font-size:12px">Directors: ' + esc(pnames(c)) + '</div>'
      : '') +
    '<div class="muted" style="font-size:12px">' +
    esc(ad) +
    '</div></td>' +
    (T.tenancyMode
      ? ''
      : '<td class="cwtd">' + (cwaHTML(c.applicants) || '<span class="muted">—</span>') + '</td>') +
    (T.id === 'accountant'
      ? '<td>' + (cemHTML(c.applicants) || '<span class="muted">—</span>') + '</td>'
      : '') +
    shown
      .map(function (x) {
        var k = x[0];
        if (k === 'type') return '<td>' + esc(c.type || '') + '</td>';
        if (k === 'tenants')
          return (
            '<td>' +
            (tnCurrent(c)
              .map(function (tn) {
                return esc(tnNames(tn) || 'Unnamed tenant') + cwaHTML(tn.people);
              })
              .join('<br>') || '<span class="muted">None</span>') +
            '</td>'
          );
        if (k === 'rentSum') {
          var rs = rentSum(c);
          return '<td class="num">' + (rs ? money(Math.round(rs * 100) / 100) : '—') + '</td>';
        }
        if (k === 'occ') return '<td>' + occChip(c) + '</td>';
        if (k === 'legal') return '<td>' + lgChip(c) + '</td>';
        if (k === 'rentSt') return '<td>' + rentStatusCell(c) + '</td>';
        if (k === 'stage')
          return '<td><span class="chip">' + esc(STAGE_LABEL[stageOf(c)] || '') + '</span></td>';
        if (k === 'task') return taskCell(c);
        if (k === 'review') {
          var rv = reviewOf(c);
          return (
            '<td>' +
            (rv
              ? '<span class="chip ' + tone(rv) + '">' + fd(rv) + '</span>'
              : '<span class="muted">—</span>') +
            '</td>'
          );
        }
        if (k === 'note') return '<td class="ntc">' + latestNoteCell(c) + '</td>';
        if (k === 'prot') return '<td class="ntc">' + latestNoteCell(c, 'protection') + '</td>';
        var sub =
          T.sub === k && T.subRef
            ? '<div class="muted num" style="font-size:12px">' + esc(fmtField(c, T.subRef)) + '</div>'
            : '';
        return '<td>' + esc(fmtField(c, k)) + sub + '</td>';
      })
      .join('') +
    '</tr>'
  );
}
/* colour key for the stage colours on the rows, and the red and amber edge for a review or rate end that is close */
function stLegendHTML() {
  return (
    '<div class="stlegend" aria-label="Colour key">' +
    STAGES.concat([{ id: 'lost', label: 'Closed lost' }])
      .map(function (x) {
        return '<span class="stl st-' + x.id + '">' + esc(x.label) + '</span>';
      })
      .join('') +
    '<span class="stlnote"><i class="rbar red"></i> review or rate end within 30 days <i class="rbar amb"></i> within 90 days</span></div>'
  );
}
function casesHTML(embed) {
  var CASE_COLS = caseCols();
  if (T.id !== 'mortgage') stageFilter = '';
  var list = sortList(visible());
  var opts =
    '<option value="">All stages</option>' +
    STAGES.concat([{ id: 'lost', label: 'Closed lost' }])
      .map(function (s) {
        return (
          '<option value="' +
          s.id +
          '"' +
          (stageFilter === s.id ? ' selected' : '') +
          '>' +
          s.label +
          '</option>'
        );
      })
      .join('');
  var llSum = T.tenancyMode
    ? (function () {
        var let_ = cases.filter(function (c) {
            return c.stage !== 'lost' && tnCurrent(c).length;
          }).length,
          roll = cases.reduce(function (a, c) {
            return a + rentSum(c);
          }, 0);
        return (
          '<div class="stats"><div class="stat"><b>' +
          cases.length +
          '</b><span>Properties</span></div><div class="stat"><b>' +
          let_ +
          '</b><span>Let</span></div><div class="stat"><b>' +
          (cases.length - let_) +
          '</b><span>Vacant</span></div><div class="stat"><b>' +
          money(Math.round(roll * 100) / 100) +
          '</b><span>Rent a month</span></div></div>'
        );
      })()
    : '';
  var h =
    '<div class="pagehead"><h1>' +
    (embed ? 'Investment properties' : T.tenancyMode ? 'Buy to let properties' : 'All ' + NS()) +
    '</h1>' +
    llSum +
    '</div>' +
    dupBar() +
    '<!--F--><div class="filters">' +
    (T.tenancyMode || T.id !== 'mortgage'
      ? ''
      : '<select id="stageSel" aria-label="Filter by stage">' + opts + '</select> ') +
    '<select id="sortSel" aria-label="Sort clients">' +
    [
      ['updated', 'Sort: recently updated'],
      ['first', 'Sort: first name A–Z'],
      ['review', 'Sort: next ' + T.reviewWord.toLowerCase() + ' date'],
      ['task', T.tenancyMode || T.noTasks ? 'Sort: next reminder or to-do date' : 'Sort: next task due date']
    ]
      .map(function (o) {
        return (
          '<option value="' + o[0] + '"' + (sortBy === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'
        );
      })
      .join('') +
    '</select>' +
    lenderSelHTML() +
    revSelHTML() +
    '<details class="colpick"><summary class="btn ghost">Columns</summary><div class="colbox">' +
    CASE_COLS.map(function (c) {
      return (
        '<label><input type="checkbox" data-colk="' +
        c[0] +
        '"' +
        (colOn(c[0]) ? ' checked' : '') +
        '> ' +
        c[1] +
        '</label>'
      );
    }).join('') +
    '</div></details>' +
    (stageFilter || lenderFilter || revFilter
      ? ' <button type="button" class="btn ghost" data-clrf="1">Clear filters</button>'
      : '') +
    '</div><!--/F-->';
  /* nothing to filter or sort yet: leave those boxes out */
  if (!cases.length) h = h.replace(/<!--F-->[\s\S]*<!--\/F-->/, '');
  h = '<div class="caseswrap">' + h;
  var mg = T.id === 'mortgage';
  if (!cases.length) return h + emptyHTML() + (mg ? '' : mtdCard()) + '</div>';
  var shown = CASE_COLS.filter(function (x) {
    return colOn(x[0]);
  });
  h +=
    (mg ? stLegendHTML() : '') +
    '<div class="tw" tabindex="0" role="region" aria-label="Table: scroll sideways to see more"><table><thead><tr>' +
    (mg ? '<th class="cnoh"></th>' : '') +
    '<th>' +
    esc(
      T.tenancyMode
        ? 'Property'
        : T.person[0] === 'Applicant' || T.person[0] === 'Contact'
          ? 'Client'
          : T.person[0]
    ) +
    '</th>' +
    (T.tenancyMode ? '' : '<th>Phone no</th>') +
    (T.id === 'accountant' ? '<th>Email</th>' : '') +
    shown
      .map(function (x) {
        return '<th>' + esc(x[1]) + '</th>';
      })
      .join('') +
    '</tr></thead><tbody>';
  if (!list.length)
    h += '<tr><td colspan="' + (shown.length + 3) + '" class="muted">No ' + NS() + ' match.</td></tr>';
  var rowOf = function (c, ing) {
    h += caseRowHTML(c, ing);
  };
  if (mg) {
    var grp = {},
      done = {};
    list.forEach(function (c) {
      var k = clientKey(c);
      (grp[k] = grp[k] || []).push(c);
    });
    list.forEach(function (c0) {
      var k0 = clientKey(c0),
        g = grp[k0];
      if (done[k0]) return;
      done[k0] = 1;
      if (g.length > 1)
        h +=
          '<tr class="cg"><td colspan="' +
          (shown.length + 3) +
          '"><b>' +
          esc(names(c0)) +
          '</b> <span class="muted">' +
          (isSpv(c0) && c0.companyNumber ? '· Company no. ' + esc(c0.companyNumber) + ' ' : '') +
          '· ' +
          g.length +
          ' properties</span></td></tr>';
      g.forEach(function (c) {
        rowOf(c, g.length > 1);
      });
    });
  } else
    list.forEach(function (c) {
      rowOf(c, false);
    });
  return h + '</tbody></table></div>' + (mg ? resHTML(list) + dirPropsHTML(list) : mtdCard()) + '</div>';
}

/* ---------- reminders ---------- */
function remindersHTML() {
  var ev = reviewEvents(),
    q = query.trim().toLowerCase();
  if (q)
    ev = ev.filter(function (e) {
      return (e.who + ' ' + e.label).toLowerCase().indexOf(q) > -1;
    });
  var g = [
    [
      'Overdue',
      'bad',
      function (n) {
        return n < 0;
      }
    ],
    [
      'Next 7 days',
      '',
      function (n) {
        return n >= 0 && n <= 7;
      }
    ],
    [
      'Next 30 days',
      '',
      function (n) {
        return n > 7 && n <= 30;
      }
    ],
    [
      'Later this year and beyond',
      '',
      function (n) {
        return n > 30;
      }
    ]
  ];
  var h =
    '<div class="pagehead"><h1>Reminders</h1><span class="muted">' +
    (T.tenancyMode || T.noTasks
      ? 'Key dates, to-dos and appointments from your calendar'
      : 'Key dates from your ' +
        NS() +
        '. Tasks are in the ' +
        (T.id === 'mortgage' ? 'To Do' : 'Tasks') +
        ' tab') +
    '</span></div>' +
    msgDueHtml();
  if (!ev.length)
    return (
      h +
      '<div class="empty"><h2>Nothing due</h2>Key dates you enter on your ' +
      NS() +
      ' (for example ' +
      esc(
        T.reminders
          .slice(0, 2)
          .map(function (r) {
            return r.l.toLowerCase();
          })
          .join(' or ')
      ) +
      ') appear here.</div>'
    );
  g.forEach(function (x) {
    var items = ev.filter(function (e) {
      return x[2](diff(e.date));
    });
    if (!items.length) return;
    h += '<div class="group"><h2 class="' + x[1] + '">' + x[0] + ' · ' + items.length + '</h2>';
    items.forEach(function (e) {
      var rowH =
        '<div class="evrow"><button class="ev" ' +
        (e.kind === 'appt' ? 'data-apedit="' + esc(e.id) + '"' : 'data-open="' + e.id + '"') +
        '><div class="d">' +
        fd(e.date) +
        '<small>' +
        rel(e.date) +
        '</small></div><div><b>' +
        esc(e.label) +
        '</b><div class="who">' +
        esc(e.who) +
        '</div></div><span class="chip ' +
        tone(e.date) +
        '">' +
        esc(e.kind === 'appt' ? 'Appointment' : e.kind === 'task' ? 'To do' : T.reviewWord) +
        '</span></button><button type="button" class="btn ghost sm" ' +
        (e.kind === 'appt'
          ? 'data-apedit="' + esc(e.id) + '"'
          : 'data-remedit="' + e.id + '|' + esc(e.key) + '|' + e.kind + '"') +
        '>Edit</button><button type="button" class="btn ghost sm" data-remdone="' +
        e.id +
        '|' +
        esc(e.key) +
        '|' +
        e.date +
        '"' +
        (e.rep
          ? ' data-rep="1" title="Remind me again in 30 days. Update the date when it is renewed.">In 30 days'
          : ' title="Hide this reminder">Done') +
        '</button></div>';
      h +=
        e.kind === 'appt'
          ? rowH.replace(/<button type="button" class="btn ghost sm" data-remdone.*$/, '</div>')
          : rowH;
    });
    h += '</div>';
  });
  return h;
}

/* ---------- drawer ---------- */
function fld(name, label, val, type, extra) {
  type = type || 'text';
  var inp =
    '<input id="f-' +
    name +
    '" data-f="' +
    name +
    '" type="' +
    type +
    '" value="' +
    esc(val == null ? '' : val) +
    '"' +
    (type === 'number' ? ' step="any" inputmode="decimal"' : '') +
    '>';
  if (extra && extra.gbp) inp = '<span class="ig"><i>£</i>' + inp + '</span>';
  return '<label class="f' + (extra && extra.wide ? ' wide' : '') + '">' + label + inp + '</label>';
}
function sel(name, label, val, opts) {
  return (
    '<label class="f">' +
    label +
    '<select id="f-' +
    name +
    '" data-f="' +
    name +
    '">' +
    opts
      .map(function (o) {
        var v = o[0],
          l = o[1];
        return '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(l) + '</option>';
      })
      .join('') +
    '</select></label>'
  );
}
function contactLinks(t) {
  t = String(t || '');
  var ph = /(?:\+44\s?|\b0)(?:\d[\s-]?){9,10}\b/.exec(t),
    em = /[^\s@,;()]+@[^\s@,;()]+\.[A-Za-z]{2,}/.exec(t);
  return (ph ? plinks(ph[0]) : '') + (em ? elinks(em[0]) : '');
}
function elinks(m) {
  m = String(m || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return '';
  return '<a href="mailto:' + esc(m) + '" target="_blank" rel="noopener">Send email</a>';
}
/* a phone number with a one-tap WhatsApp button, shown next to a client's name in the lists */
function cwaOne(name, phone) {
  var d = String(phone || '').replace(/[^\d+]/g, '');
  if (d.replace(/\D/g, '').length < 7) return '';
  var intl = d.charAt(0) === '+' ? d.slice(1) : d.charAt(0) === '0' ? '44' + d.slice(1) : d;
  return (
    '<span class="cwa"><a class="cwph" href="tel:' +
    esc(d) +
    '" title="Call ' +
    esc(name || 'this client') +
    '">' +
    esc(String(phone).trim()) +
    '</a><a class="cwab" href="https://wa.me/' +
    esc(intl) +
    '" target="_blank" rel="noopener" aria-label="Send ' +
    esc(name || 'this client') +
    ' a WhatsApp message" title="Send a WhatsApp message">WhatsApp</a></span>'
  );
}
/* accountants: the email addresses shown in their own column, each one a link that opens a new email */
function cemHTML(list) {
  var out = [];
  (list || []).forEach(function (p) {
    var e = String((p && p.email) || '').trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && out.length < 2)
      out.push('<a class="cem" href="mailto:' + esc(e) + '">' + esc(e) + '</a>');
  });
  return out.length ? '<div class="cwal">' + out.join('') + '</div>' : '';
}
function cwaHTML(list) {
  var out = [];
  (list || []).forEach(function (p) {
    var h = cwaOne(p && p.name, p && p.phone);
    if (h && out.length < 2) out.push(h);
  });
  return out.length ? '<div class="cwal">' + out.join('') + '</div>' : '';
}
function plinks(p) {
  var d = String(p || '').replace(/[^\d+]/g, '');
  if (d.replace(/\D/g, '').length < 7) return '';
  var intl = d.charAt(0) === '+' ? d.slice(1) : d.charAt(0) === '0' ? '44' + d.slice(1) : d;
  return '<a href="https://wa.me/' + intl + '" target="_blank" rel="noopener">Send WhatsApp message</a>';
}
var secCollapsed = {};
function secSumText(x) {
  var rv = x.reviewDate || (x.fixedUntil ? addMonths(x.fixedUntil, -REVM) : '');
  var parts = [x.lender, x.rate ? x.rate + '%' : '', rv ? 'Review ' + fd(rv) : ''].filter(Boolean);
  return parts.join(' · ') || 'No lender details yet';
}
function secRow(x, i) {
  x = x || {};
  var sid = x.id || 's' + Math.random().toString(36).slice(2, 9);
  return (
    '<div class="sec2" data-sid="' +
    sid +
    '"><div class="top2"><span>Security address ' +
    (i + 1) +
    '</span><span><button type="button" class="btn ghost sm" data-rmsec="' +
    sid +
    '">Remove</button></span></div>' +
    '<div class="grid"><label class="f wide">Security address<input data-s="address" value="' +
    esc(x.address) +
    '" placeholder="Full address and postcode"></label></div></div>'
  );
}
function updSRev() {
  updStrip();
}
function stripVal(c, k) {
  if (k === 'rentSum') {
    var rs = rentSum(c);
    return rs ? money(Math.round(rs * 100) / 100) : '—';
  }
  if (k === 'occ') return occOf(c);
  if (k === 'ltv') {
    var l = ltv(c);
    return l ? l.toFixed(1) + '%' : '—';
  }
  if (k === 'next') {
    var r = reviewOf(c);
    return r ? fd(r) : '—';
  }
  return fmtField(c, k) || '—';
}
function stripHtml(c) {
  return (
    '<div class="strip">' +
    T.strip
      .map(function (s, i) {
        return (
          '<div><b data-strip="' +
          i +
          '">' +
          esc(stripVal(c, s[0])) +
          '</b><span>' +
          esc(s[1]) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function updStrip() {
  if (!$('#caseForm')) return;
  var c = Object.assign({}, currentCase() || {}, collectForm());
  T.strip.forEach(function (s, i) {
    var b = document.querySelector('[data-strip="' + i + '"]');
    if (b) b.textContent = stripVal(c, s[0]);
  });
  if (T.tenancyMode) lgRefresh(c);
}
/* the job type list for trades that let people type their own: the ready-made jobs, then "Other (type your own)" with a box for the name.
   The real value is a hidden box (so saving works as usual); the list and the name box only set it. */
function typeOtherHtml(c) {
  var cur = c.type || '',
    list = TYPES.filter(function (t) {
      return t !== 'Other';
    }),
    own = !!cur && list.indexOf(cur) < 0,
    opts = list
      .map(function (t) {
        return '<option value="' + esc(t) + '"' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>';
      })
      .join('');
  return (
    '<label class="f">Type<select id="f-typeSel">' +
    opts +
    '<option value="__other"' +
    (own ? ' selected' : '') +
    '>Other (type your own)</option></select></label><label class="f" id="f-typeOtherWrap"' +
    (own ? '' : ' hidden') +
    '>Name of the job<input id="f-typeOther" type="text" maxlength="60" autocomplete="off" placeholder="For example, Cam belt and water pump" value="' +
    esc(own && cur !== 'Other' ? cur : '') +
    '"></label><input type="hidden" id="f-type" data-f="type" value="' +
    esc(cur) +
    '">'
  );
}
function typeOtherSync() {
  var s = $('#f-typeSel'),
    t = $('#f-type'),
    w = $('#f-typeOtherWrap'),
    o = $('#f-typeOther');
  if (!s || !t) return;
  var own = s.value === '__other';
  if (w) w.hidden = !own;
  t.value = own ? (o && o.value.trim()) || 'Other' : s.value;
  t.dispatchEvent(new Event('input', { bubbles: true }));
}
document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'f-typeSel') {
    typeOtherSync();
    if (e.target.value === '__other') {
      var o = $('#f-typeOther');
      if (o) o.focus();
    }
  }
});
document.addEventListener('input', function (e) {
  if (e.target && e.target.id === 'f-typeOther') typeOtherSync();
});
function typeOpts(cur) {
  var l = TYPES.slice();
  if (cur && l.indexOf(cur) < 0) l.push(cur);
  return l.map(function (t) {
    return [t, t];
  });
}
/* "Does the property have a mortgage?" (landlord): the mortgage fields show only when the answer is Yes.
   A property saved before this question existed counts as Yes when any mortgage detail is filled in. */
function mortKeys() {
  var out = [];
  (T.sections || []).forEach(function (s) {
    s.fields.forEach(function (f) {
      if (f.mort) out.push(f.k);
    });
  });
  return out;
}
function mortVal(c) {
  if (c && c.hasMortgage) return c.hasMortgage;
  return mortKeys().some(function (k) {
    return c && c[k];
  })
    ? 'Yes'
    : '';
}
function fieldHtml(f, c) {
  if (f.k === 'hasMortgage') {
    var c2 = Object.assign({}, c);
    c2.hasMortgage = mortVal(c);
    return fieldHtml0(f, c2);
  }
  var h = fieldHtml0(f, c);
  if (f.mort)
    h = h.replace(
      '<label class="f',
      '<label data-mort="1"' + (mortVal(c) === 'Yes' ? '' : ' style="display:none"') + ' class="f'
    );
  return h;
}
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || t.id !== 'f-hasMortgage' || !t.closest('#caseForm')) return;
  var els = [].slice.call(document.querySelectorAll('#caseForm [data-mort]')),
    ins = els
      .map(function (l) {
        return l.querySelector('[data-f]');
      })
      .filter(Boolean);
  if (
    t.value === 'No' &&
    ins.some(function (i) {
      return i.value;
    })
  ) {
    if (!confirm('Choosing No clears the mortgage details saved for this property. Continue?')) {
      t.value = 'Yes';
      t.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    ins.forEach(function (i) {
      i.value = '';
    });
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }
  els.forEach(function (l) {
    l.style.display = t.value === 'Yes' ? '' : 'none';
  });
  if (t.value === 'Yes' && ins[0]) ins[0].focus();
});
function fieldHtml0(f, c) {
  var v = c[f.k],
    wc = f.w ? ' wide' : '';
  if (f.t === 'sel') {
    var opts = (f.o || []).map(function (x) {
      return Array.isArray(x) ? x : [x, x === '' ? 'Choose…' : x];
    });
    if (
      v &&
      !opts.some(function (o) {
        return o[0] === v;
      })
    )
      opts.push([v, v]);
    return sel(f.k, esc(f.l), v == null ? '' : v, opts).replace(
      '<label class="f">',
      '<label class="f' + wc + '">'
    );
  }
  if (f.t === 'area')
    return (
      '<label class="f wide">' +
      esc(f.l) +
      '<textarea id="f-' +
      f.k +
      '" data-f="' +
      f.k +
      '" rows="3">' +
      esc(v || '') +
      '</textarea></label>'
    );
  if (f.t === 'date' && f.auto)
    return (
      '<label class="f' +
      wc +
      '">' +
      esc(f.l) +
      '<input id="f-' +
      f.k +
      '" data-f="' +
      f.k +
      '" type="date" data-auto="' +
      (v ? '0' : '1') +
      '" data-from="' +
      (f.auto.from || '') +
      '" value="' +
      esc(fv(c, f.k)) +
      '"></label>'
    );
  var h = fld(
    f.k,
    esc(f.l),
    v,
    f.t === 'money' || f.t === 'num' || f.t === 'pct' ? 'number' : f.t === 'date' ? 'date' : 'text',
    { gbp: f.t === 'money', wide: f.w }
  );
  if (f.t === 'text')
    h = h.replace(/<\/label>$/, '<span class="pl cl">' + contactLinks(v) + '</span></label>');
  if (f.doc && T.tenancyMode) h = h.replace(/<\/label>$/, dzSpan(c, f) + '</label>');
  return h;
}
function sectionsHtml(c) {
  return T.sections
    .map(function (s, i) {
      var odd = c.stage && !STAGE_LABEL[c.stage],
        so = STAGES.map(function (x) {
          return [x.id, x.label];
        }).concat([['lost', 'Closed lost']]);
      if (odd) so.unshift([c.stage, c.stage + ' (from your earlier trade)']);
      return (
        secFs(s.id, esc(s.title)) +
        (i === 0
          ? sel('stage', 'Stage', odd ? c.stage : stageOf(c), so) +
            (T.typeOther ? typeOtherHtml(c) : sel('type', 'Type', c.type, typeOpts(c.type)))
          : '') +
        s.fields
          .map(function (f) {
            return fieldHtml(f, c);
          })
          .join('') +
        (T.motLink && i === 0 ? '<div class="full" style="grid-column:1/-1">' + motLink() + '</div>' : '') +
        '</div></fieldset>'
      );
    })
    .join('');
}
/* mortgage advisers: the client's age is shown next to the date of birth and follows it as it is typed */
function ageOf(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return '';
  var y = +d.slice(0, 4),
    m = +d.slice(5, 7) - 1,
    dd = +d.slice(8, 10),
    n = TODAY.getFullYear() - y;
  if (TODAY.getMonth() < m || (TODAY.getMonth() === m && TODAY.getDate() < dd)) n--;
  return n >= 0 && n <= 120 ? String(n) : '';
}
function ageTag(d) {
  var n = ageOf(d);
  return ' <b class="dobage" aria-live="polite">' + (n ? 'Age ' + n : '') + '</b>';
}
document.addEventListener('input', function (e) {
  var el = e.target;
  if (!el || !el.matches || !el.matches('[data-a="dob"]') || T.id !== 'mortgage') return;
  var tag = el.parentNode && el.parentNode.querySelector('.dobage');
  if (tag) tag.textContent = ageOf(el.value) ? 'Age ' + ageOf(el.value) : '';
});
function appRow(a, i) {
  a = a || {};
  return (
    '<div class="app" data-app="' +
    i +
    '"><div class="top2"><span>' +
    esc(dirMode && (T.id === 'mortgage' || T.id === 'accountant') ? 'Director' : T.person[0]) +
    ' ' +
    (i + 1) +
    '</span><button type="button" class="btn ghost sm" data-rmapp="' +
    i +
    '">Remove</button></div><div class="grid">' +
    '<label class="f">Full name<input data-a="name" value="' +
    esc(a.name) +
    '"></label>' +
    (T.id === 'mortgage'
      ? '<div class="f"><input data-a="cno" type="hidden" value="' +
        esc(a.cno || '') +
        '">' +
        (a.cno
          ? '<button type="button" class="btn ghost sm" data-prf="' +
            esc(a.cno) +
            '" style="margin-top:22px">Open client profile</button>'
          : '') +
        '</div>'
      : '') +
    '<label class="f">Date of birth' +
    (T.dob ? '' : ' (optional)') +
    '<input data-a="dob" type="date" value="' +
    esc(a.dob) +
    '">' +
    (T.id === 'mortgage' ? ageTag(a.dob) : '') +
    '</label>' +
    '<label class="f">Phone<input data-a="phone" type="tel" value="' +
    esc(a.phone) +
    '"><span class="pl">' +
    plinks(a.phone) +
    '</span></label>' +
    '<label class="f">Email<input data-a="email" type="email" value="' +
    esc(a.email) +
    '"><span class="pl el">' +
    elinks(a.email) +
    '</span></label>' +
    '<label class="f wide">' +
    (T.id === 'mortgage' ? 'Current address' : 'Address') +
    '<input data-a="address" value="' +
    esc(a.address) +
    '"></label>' +
    (T.id === 'mortgage' ? resFieldsHTML(a) + '</div>' : '</div></div>')
  );
}
var pendingNotes = [];
