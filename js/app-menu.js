'use strict';
/* MySimpleDesk app: Customise menu.
   Settings > Customise menu lets each person choose, for every tab, whether it sits in the top menu or the left menu.
   The choices are saved in the person's own storage (the "menu" document), so they follow them to every device.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var menuPos = {},
  navLast = null,
  MENU_NO = ['more', 'logout', 'acctset', 'readdoc'],
  /* these can be moved but never hidden, so the person cannot lose their way home */
  MENU_KEEP = ['tasks', 'cases', 'assets'];
/* every other page the app holds, offered to every trade (hidden until the person picks where it goes) */
function menuExtras(have) {
  var ids = (have || []).map(function (i) {
    return i[0];
  });
  return [
    ['todo', 'To do'],
    ['recent', 'Recent cases'],
    ['reminders', 'Reminders'],
    ['appointments', 'Calendar'],
    ['notebook', 'Notebook'],
    ['invoices', 'Quotes & invoices'],
    ['marketing', 'Marketing'],
    ['birthdays', 'Birthdays'],
    ['calculator', T.calcKind === 'tax' ? 'Tax Calculator' : 'Calculators'],
    ['lenders', 'Lenders'],
    ['myrecords', 'My Records and Receipts'],
    ['assets', 'My Properties and Cars'],
    ['tradesmen', 'My tradesmen'],
    ['gendocs', 'Reports and agreements'],
    ['clients', CL()],
    ['rcptnew', 'Request Documents'],
    ['bookappt', 'Book appointment'],
    ['sharediary', 'Share your diary']
  ].filter(function (x) {
    return (
      ids.indexOf(x[0]) < 0 &&
      !(T.hideTabs && T.hideTabs.indexOf(x[0]) > -1) &&
      !(x[0] === 'todo' && T.id === 'mortgage') &&
      !(x[0] === 'recent' && T.id !== 'mortgage') &&
      !(x[0] === 'appointments' && T.tenancyMode)
    );
  });
}
/* true when the person has put this page in a menu themselves */
function menuOn(id) {
  return menuPos[id] === 'top' || menuPos[id] === 'side';
}
/* every tab that can be placed: this trade's own menu plus every other page the app holds */
function menuEntries() {
  if (!navLast) renderNav();
  if (!navLast) return [];
  var base = navLast.items.filter(function (i) {
    return MENU_NO.indexOf(i[0]) < 0;
  });
  return base.concat(menuExtras(navLast.items));
}
function menuWhere(id) {
  if (menuPos[id] === 'top' || menuPos[id] === 'side' || menuPos[id] === 'off') return menuPos[id];
  if (
    !navLast ||
    !navLast.items.some(function (i) {
      return i[0] === id;
    })
  )
    return 'off';
  if (id === 'clients') return 'off';
  return navLast.dflt[id] ? 'side' : 'top';
}
function menuDefault(id) {
  var was = menuPos[id];
  delete menuPos[id];
  var w = menuWhere(id);
  if (was) menuPos[id] = was;
  return w;
}
function menuSave(pos) {
  menuPos = pos;
  if (typeof setCol !== 'undefined' && setCol)
    write('set-menu', function () {
      return setCol.doc('menu').set({ pos: pos, updatedAt: Date.now() });
    });
  renderNav();
  renderSide();
}
function menuOpen() {
  var rows = menuEntries()
    .map(function (i) {
      var w = menuWhere(i[0]),
        n = 'mw_' + i[0],
        radio = function (v, t, off) {
          return (
            '<label class="mwopt"><input type="radio" name="' +
            n +
            '" data-mw="' +
            esc(i[0]) +
            '" value="' +
            v +
            '"' +
            (w === v ? ' checked' : '') +
            (off ? ' disabled' : '') +
            '> ' +
            t +
            '</label>'
          );
        };
      return (
        '<div class="mwrow"><span class="mwname">' +
        i[1] +
        '</span>' +
        radio('top', 'Top menu') +
        radio('side', 'Left menu') +
        radio('off', 'Hidden', MENU_KEEP.indexOf(i[0]) > -1) +
        '</div>'
      );
    })
    .join('');
  overlay(
    'menuOv',
    '<div class="mwhead"><h2>Customise menu</h2><button type="button" class="btn ghost" data-mwx="1">Close</button></div>' +
      '<p class="muted">Every page in the app is here. Choose where each one sits: along the top, down the left side, or hidden. Settings and Log out always stay on the left. On a phone every tab is in the Menu button.</p>' +
      '<div class="mwlist">' +
      rows +
      '</div><div class="mwfoot"><button type="button" class="btn ghost" data-mwreset="1">Restore defaults</button><button type="button" class="btn" data-mwx="1">Done</button></div>'
  );
}
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || !t.matches || !t.matches('#menuOv input[data-mw]')) return;
  var p = Object.assign({}, menuPos);
  p[t.getAttribute('data-mw')] = t.value;
  /* a tab left in its usual place needs no saved choice */
  if (menuDefault(t.getAttribute('data-mw')) === t.value) delete p[t.getAttribute('data-mw')];
  menuSave(p);
});
document.addEventListener('click', function (e) {
  var t = e.target.closest ? e.target.closest('#menuOv [data-mwx],#menuOv [data-mwreset]') : null;
  if (!t) return;
  if (t.hasAttribute('data-mwreset')) {
    menuSave({});
    menuOpen();
  } else closeOv('menuOv');
});
window.CD_menuCustom = menuOpen;
/* every page needs a main heading for screen readers: when the page being shown has none of its own, a hidden one names it */
(function () {
  var v = document.getElementById('view'),
    h = document.getElementById('pageH1');
  if (!v || !h || !window.MutationObserver) return;
  var timer = 0,
    title = function () {
      var n = (navLast && navLast.items) || [];
      for (var i = 0; i < n.length; i++) if (n[i][0] === view) return String(n[i][1]).replace(/<[^>]*>/g, '');
      return document.title || 'MySimpleDesk';
    };
  new MutationObserver(function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var own = v.querySelector('h1');
      h.hidden = !!own;
      if (!own) h.textContent = title();
    }, 50);
  }).observe(v, { childList: true, subtree: false });
})();
