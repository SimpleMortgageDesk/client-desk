'use strict';
/* MySimpleDesk app: Going back a step.
   The browser's Back button (and the swipe-back on an iPhone or iPad, and Back on Android) goes back one step inside the app:
   close the window that is open, or leave the record, or return to the page you were on, instead of leaving the app.
   The Back button at the top does the same, for the home-screen app on iOS where there is no browser Back button.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var navStk = [],
  navBusy = false,
  navTimer = 0,
  navSettle = 0;
/* the sign-in, lock, PIN, verify and loading screens: no Back button, and Back must never lead from them into the app */
var NAV_AUTH = ['mdSign', 'mdLock', 'mdQpin', 'mdVerify', 'mdLoad', 'mdGone'];
function navAuth() {
  return NAV_AUTH.some(function (id) {
    var e = document.getElementById(id);
    return e && !e.hidden && e.getClientRects().length;
  });
}
/* what is on screen now: the page, the record, the task tray and any window on top (not bars, toasts or the screens above) */
function navOverlay() {
  var kids = [].slice.call(document.body.children).filter(function (e) {
    return (
      e.nodeType === 1 &&
      /^(DIV|DIALOG|SECTION|ASIDE)$/.test(e.tagName) &&
      !/^(app|drawer|tray|toast|qSug|mdTest|mnuPanel|mdToast|cdGBar|syncBar|mdOffBar|resumeBar|mdTrial|cdUpd|mirAsk|mirPerm)$/.test(
        e.id
      ) &&
      NAV_AUTH.indexOf(e.id) < 0 &&
      !e.hidden &&
      e.getClientRects().length &&
      getComputedStyle(e).position === 'fixed' &&
      e.getBoundingClientRect().height > 150
    );
  });
  return kids.length ? kids[kids.length - 1] : null;
}
function navNow() {
  var d = $('#drawer'),
    o = navOverlay();
  return {
    v: String(view),
    d: d && !d.hidden ? String(openId || 'new') : '',
    t: typeof trayOpen !== 'undefined' && trayOpen ? '1' : '',
    o: o ? o.id || String(o.className).split(' ')[0] || 'window' : ''
  };
}
function navKey(s) {
  return [s.v, s.d, s.t, s.o].join('|');
}
function navParts(k) {
  var p = String(k).split('|');
  return { v: p[0], d: p[1], t: p[2], o: p[3] };
}
/* the same red Back button at the top of every window that opens over the page (settings, document reader, appointment, questions, task list) */
function navAddBack() {
  var tr = $('#tray'),
    list = [navOverlay()];
  if (tr && !tr.hidden) list.push(tr);
  list.forEach(function (o) {
    if (!o) return;
    var card =
      o.id === 'tray'
        ? o.querySelector('.th')
        : o.querySelector('[role="dialog"],.cds,.apm') || o.firstElementChild;
    if (!card || card.querySelector('.navback-in')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn backbtn navback-in';
    b.setAttribute('data-navwin', '1');
    b.innerHTML = '&larr; Back';
    card.insertBefore(b, card.firstChild);
  });
}
/* the landing page (Today, or Today and next 7 days for a mortgage adviser, or My Properties for a landlord) never has a Back button */
function navLanding() {
  var n = navNow();
  return n.v === landView() && !n.d && !n.t && !n.o;
}
function navBtn() {
  var b = $('#navBack');
  if (b) b.hidden = navStk.length < 2 || navAuth() || navLanding();
}
function navFree() {
  navBusy = false;
  clearTimeout(navTimer);
}
/* the Back button follows the page, so it is brought up to date after every check */
function navSync() {
  navSync0();
  navBtn();
}
/* called after anything may have changed: remember a new step, or tidy the history when something was closed */
function navSync0() {
  if (!appReady) return;
  if (navAuth()) {
    /* signed out or locked: forget the steps, so nothing here can lead back into the app */
    navStk = [];
    navBtn();
    return;
  }
  navAddBack();
  if (navBusy) return;
  var k = navKey(navNow()),
    top = navStk[navStk.length - 1];
  if (top === undefined) {
    navStk = [k];
    try {
      history.replaceState({ nk: k, n: 0 }, '', location.href);
    } catch (e) {}
    navBtn();
    return;
  }
  if (k === top) return;
  var a = navParts(top),
    b = navParts(k),
    prev = navStk[navStk.length - 2],
    closing = (a.d && !b.d) || (a.t && !b.t) || (a.o && !b.o),
    opening = (b.d && !a.d) || (b.t && !a.t) || (b.o && !a.o) || (b.d && b.d !== a.d);
  /* the first moments after the app opens are only it settling on its first page, not steps the person took */
  if (Date.now() < navSettle) {
    navStk[navStk.length - 1] = k;
    try {
      history.replaceState({ nk: k, n: navStk.length - 1 }, '', location.href);
    } catch (e) {}
    return;
  }
  if (closing && !opening && prev === k) {
    /* something was closed by its own button: take its entry out of the history too */
    navBusy = true;
    navTimer = setTimeout(navFree, 400);
    history.back();
    return;
  }
  if (opening || a.v !== b.v) {
    navStk.push(k);
    if (navStk.length > 60) navStk.shift();
    try {
      history.pushState({ nk: k, n: navStk.length - 1 }, '', location.href);
    } catch (e) {}
  } else {
    navStk[navStk.length - 1] = k;
    try {
      history.replaceState({ nk: k, n: navStk.length - 1 }, '', location.href);
    } catch (e) {}
  }
  navBtn();
}
function navCloseWindow(o) {
  var b = o.querySelector(
    '[data-a="close"],.cds-x,[data-i="x"],#pfX,[data-close],[aria-label^="Close"],[data-docx],[data-dx="x"]'
  );
  if (o.id === 'mnuPanel') {
    o.hidden = true;
    var mb = $('#mnuBtn');
    if (mb) mb.setAttribute('aria-expanded', 'false');
    return;
  }
  if (b) b.click();
  if (document.body.contains(o) && !o.hidden) o.remove();
}
/* the browser's Back (or the Back button): step back by closing what is open, or returning to the earlier page */
window.addEventListener('popstate', function (e) {
  if (!appReady) return;
  if (navAuth()) {
    navFree();
    return;
  }
  var st = e.state;
  if (!st || !st.nk) {
    navFree();
    return;
  }
  navBusy = true;
  navStk = navStk.slice(0, Math.min(navStk.length, st.n + 1));
  if (navStk[navStk.length - 1] !== st.nk) navStk.push(st.nk);
  var want = navParts(st.nk),
    now = navNow(),
    ov = navOverlay();
  try {
    if (ov && want.o !== now.o) navCloseWindow(ov);
    else if (now.t && !want.t) closeTray();
    else if (now.d && !want.d) {
      var bb = $('#backBtn');
      if (bb) bb.click();
      else closeDrawer();
      if (!$('#drawer').hidden) closeDrawer();
      render();
    } else if (!now.d && !now.t && !now.o && want.v !== now.v) {
      var nb = document.querySelector('[data-v="' + want.v + '"]');
      if (nb && nb.getClientRects().length) nb.click();
      else {
        view = want.v;
        render();
      }
    }
  } catch (err) {}
  setTimeout(function () {
    navFree();
    navBtn();
    navSync();
  }, 120);
});
document.addEventListener('click', function (e) {
  var w = e.target && e.target.closest && e.target.closest('[data-navwin]');
  if (w) {
    e.preventDefault();
    /* a window: step back (which closes it), or close it straight away when there is no step to go back to */
    var ov = navOverlay(),
      tr = $('#tray');
    if (navStk.length > 1) history.back();
    else if (ov) navCloseWindow(ov);
    else if (tr && !tr.hidden) closeTray();
    return;
  }
  var b = e.target && e.target.closest && e.target.closest('#navBack');
  if (!b) return;
  e.preventDefault();
  if (history.length > 1 && navStk.length > 1) history.back();
});
/* watch for pages, records and windows opening and closing */
(function () {
  var t = 0;
  function later() {
    clearTimeout(t);
    t = setTimeout(navSync, 80);
  }
  function start() {
    navSettle = Date.now() + 3000;
    new MutationObserver(later).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden']
    });
    document.addEventListener('click', later, true);
    later();
  }
  var n = 0;
  (function wait() {
    if (typeof appReady !== 'undefined' && appReady) start();
    else if (n++ < 400) setTimeout(wait, 250);
  })();
})();
