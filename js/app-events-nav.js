'use strict';
/* MySimpleDesk app: Clicks: menus, the top bar, reminders, the trade picker, new case, portfolio, backup and the task tray.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickNav(e) {
  if (e.target.closest && e.target.closest('.cwa, .cem')) return true;
  var cb = e.target.closest && e.target.closest('[data-coltoggle]');
  if (cb) {
    var ck = cb.getAttribute('data-coltoggle'),
      cf = cb.closest('fieldset');
    colOpen[ck] = !colOpen[ck];
    cf.classList.toggle('col-closed', !colOpen[ck]);
    cb.textContent = colOpen[ck] ? 'Hide' : 'Show';
    cb.blur();
    return true;
  }
  var sb = e.target.closest && e.target.closest('[data-sectoggle]');
  if (sb) {
    var k = sb.getAttribute('data-sectoggle'),
      fs = sb.closest('fieldset');
    secHidden[k] = !secHidden[k];
    fs.classList.toggle('sec-hidden', !!secHidden[k]);
    sb.textContent = secHidden[k] ? 'Show' : 'Hide';
    try {
      localStorage.setItem('cd.ui.secHidden', JSON.stringify(secHidden));
    } catch (x) {}
    return true;
  }
  var t = e.target;
  /* the More menu on a client page */
  var mmb = t.closest('#moreBtn'),
    mmp = $('#moreMenu');
  if (mmb && mmp) {
    mmp.hidden = !mmp.hidden;
    mmb.setAttribute('aria-expanded', mmp.hidden ? 'false' : 'true');
    if (!mmp.hidden) {
      /* placed under the button, kept inside the screen */
      var br = mmb.getBoundingClientRect(),
        pw = mmp.offsetWidth;
      mmp.style.top = br.bottom + 4 + 'px';
      mmp.style.left = Math.max(8, Math.min(br.right - pw, window.innerWidth - pw - 8)) + 'px';
    }
    return true;
  }
  if (mmp && !mmp.hidden) {
    mmp.hidden = true;
    var mb2 = $('#moreBtn');
    if (mb2) mb2.setAttribute('aria-expanded', 'false');
  }
  var rde = t.closest && t.closest('[data-remedit]');
  if (rde) {
    /* Edit on a reminder: a task opens in the Tasks list ready to change; a key date opens its record */
    var rpe = rde.getAttribute('data-remedit').split('|');
    if (rpe[2] === 'task') {
      openTray();
      editTk = rpe[0] + '|' + String(rpe[1]).replace(/^task:/, '');
      renderTray();
      setTimeout(function () {
        var x = document.querySelector('[data-tkf=text]');
        if (x) x.focus();
      }, 50);
    } else openDrawer(rpe[0]);
    return true;
  }
  var rdn = t.closest('[data-remdone]');
  if (rdn && rdn.getAttribute('data-remdone').indexOf('__car:') === 0) {
    e.stopPropagation();
    var cp = rdn.getAttribute('data-remdone').split('|'),
      cid = cp[0].slice(6);
    carSave(
      carItems.map(function (x) {
        if (x.id !== cid) return x;
        var nr = Object.assign({}, x.remDone || {});
        nr[cp[1]] = cp[2];
        return Object.assign({}, x, { remDone: nr });
      })
    );
    toast(
      rdn.hasAttribute('data-rep')
        ? 'OK, we will remind you again in 30 days. Update the date when it is renewed and the reminders start again from the new date.'
        : 'Reminder hidden. It comes back if you change that date.'
    );
    return true;
  }
  if (rdn && rdn.getAttribute('data-remdone').indexOf('__home|') === 0) {
    e.stopPropagation();
    var hp = rdn.getAttribute('data-remdone').split('|'),
      nh = Object.assign({}, HOME || {});
    nh.remDone = Object.assign({}, nh.remDone || {});
    nh.remDone[hp[1]] = hp[2];
    homeWrite(nh);
    toast(
      rdn.hasAttribute('data-rep')
        ? 'OK, we will remind you again in 30 days. Update the date when it is renewed and the reminders start again from the new date.'
        : 'Reminder hidden. It comes back if you change that date.'
    );
    return true;
  }
  if (rdn) {
    e.stopPropagation();
    var rp = rdn.getAttribute('data-remdone').split('|'),
      rc = cases.filter(function (x) {
        return x.id === rp[0];
      })[0];
    if (rc && rp[1].indexOf('task:') === 0) {
      var tid = rp[1].slice(5);
      patch(rc.id, {
        tasks: (rc.tasks || []).map(function (x) {
          return x.id === tid ? Object.assign({}, x, { done: true, doneAt: Date.now() }) : x;
        })
      });
      toast('Reminder done');
      return true;
    }
    if (rc) {
      var rm = {};
      Object.assign(rm, rc.remDone || {});
      rm[rp[1]] = rp[2];
      patch(rc.id, { remDone: rm });
      toast(
        rdn.hasAttribute('data-rep')
          ? 'OK, we will remind you again in 30 days. Update the date when it is renewed and the reminders start again from the new date.'
          : 'Reminder hidden. It comes back if you change that date.'
      );
    }
    return true;
  }
  var tpb = t.closest('[data-trade]');
  if (tpb && (tpb.disabled || (window.CD_tradeOpen && !window.CD_tradeOpen(tpb.getAttribute('data-trade')))))
    return true;
  if (tpb) {
    var tid2 = tpb.getAttribute('data-trade'),
      ix = tpSel.indexOf(tid2),
      tm = $('#tpMsg'),
      lk2 = !!document.querySelector('#tpOv[data-lk]');
    if (lk2 && tid2 === MAIN_TRADE) {
      if (tm) tm.textContent = 'Your trade is locked. You can change the second one.';
      return true;
    }
    if (lk2 && ix < 0) {
      /* the second trade is swapped for the one tapped */
      tpSel = [MAIN_TRADE, tid2];
    } else if (ix > -1) {
      if (lk2) {
        if (tm) tm.textContent = 'Tap the trade you want instead, to swap it.';
        return true;
      }
      tpSel.splice(ix, 1);
    } else if (tpSel.length >= (allTradesOn() ? 99 : 2)) {
      if (tm) tm.textContent = 'You can choose up to two. Take one off first.';
      return true;
    } else tpSel.push(tid2);
    if (tm) tm.textContent = '';
    document.querySelectorAll('#tpOv [data-trade]').forEach(function (b) {
      var on = tpSel.indexOf(b.getAttribute('data-trade')) > -1;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    var go = $('#tpGo');
    if (go) go.disabled = lk2 ? tpSel.length !== 2 : !tpSel.length;
    return true;
  }
  if (t.closest('[data-tpgo]')) {
    if (!tpSel.length) return true;
    if (document.querySelector('#tpOv[data-lk]') && (tpSel.length !== 2 || tpSel.indexOf(MAIN_TRADE) < 0))
      return true;
    saveTrades(tpSel.slice());
    var ov = $('#tpOv');
    if (ov) ov.remove();
    toast(
      'Set up for: ' +
        tpSel
          .map(function (id) {
            return (window.CD_TRADES.all[id] || {}).label;
          })
          .join(' and ')
    );
    return true;
  }
  var sw = t.closest('[data-trsw]');
  if (sw) {
    switchTrade(sw.getAttribute('data-trsw'));
    return true;
  }
  if (t.closest('[data-tpclose]')) {
    var ov2 = $('#tpOv');
    if (ov2) ov2.remove();
    return true;
  }
  var adv = t.closest('[data-adv]');
  if (adv) {
    e.stopPropagation();
    patch(adv.dataset.adv, { stage: adv.dataset.to });
    return true;
  }
  var o = t.closest('[data-open]');
  if (o && o.dataset.open === '__home') {
    e.preventDefault();
    homeOpen();
    return true;
  }
  if (o && String(o.dataset.open || '').indexOf('__car:') === 0) {
    e.preventDefault();
    carOpen(o.dataset.open.slice(6));
    return true;
  }
  if (o) {
    e.preventDefault();
    openDrawer(o.dataset.open);
    return true;
  }
  if (t.closest('.brand') && !t.closest('#navBack')) {
    nbFlush();
    view = landView();
    render();
    window.scrollTo(0, 0);
    return true;
  }
  if (t.closest && t.closest('[data-sideacct]')) {
    var sb2 = document.getElementById('settingsBtn');
    if (sb2) sb2.click();
    return true;
  }
  if (t.id === 'readDocBtn') {
    drStart();
    return true;
  }
  var nv = t.closest('#nav button,#nav2 button,#sideTools button[data-v],#mnuPanel button[data-v]');
  if (nv && nv.dataset.v === 'budget') {
    budOpen();
    return true;
  }
  if (nv && nv.dataset.v === 'bookappt') {
    apOpen(null, iso(TODAY));
    return true;
  }
  if (nv && nv.dataset.v === 'sharediary') {
    dsOpenWin();
    return true;
  }
  if (nv && nv.dataset.v === 'rcptnew') {
    rcptNewClient();
    return true;
  }
  if (nv && nv.dataset.v === 'readdoc') {
    drStart();
    return true;
  }
  if (nv && nv.dataset.v === 'gendocs') {
    gnOpen();
    return true;
  }
  if (nv && nv.dataset.v === 'logout') {
    var lb = $('#logoutBtn');
    if (lb) lb.click();
    return true;
  }
  if (nv && nv.dataset.v === 'acctset') {
    var sb3 = $('#settingsBtn');
    if (sb3) sb3.click();
    return true;
  }
  if (nv) {
    nbFlush();
    view = nv.dataset.v;
    render();
    return true;
  }
  if (t.closest('#newBtn') || t.closest('[data-act="new"]')) {
    if (T.tenancyMode) qaOpen();
    else if (T.id === 'mortgage')
      docAsk('Create a case', 'How do you want to start?', [
        {
          pri: true,
          label:
            '<b>Blank case</b><br><span style="font-size:12.5px;opacity:.8">Type the client and case details yourself.</span>',
          go: function () {
            openDrawer(null);
          }
        },
        {
          label:
            '<b>From a lender PDF</b><br><span style="font-size:12.5px;opacity:.8">Read a decision in principle or mortgage offer on this device and fill in the case. Documents are not stored.</span>',
          go: function () {
            docChoose(importPdfs);
          }
        },
        { label: 'Cancel', go: null }
      ]);
    else openDrawer(null);
    return true;
  }
  if (t.id === 'pfBtn') {
    var pc = currentCase();
    if (pc) openPortfolio(clientKey(pc));
    return true;
  }
  if (t.closest('[data-act="portfolio"]')) {
    openPortfolio();
    return true;
  }
  if (t.closest('[data-act="pdfnew"]')) {
    docChoose(importPdfs);
    return true;
  }
  if (t.closest('[data-act="dupes"]')) {
    dupOpen();
    return true;
  }
  if (t.closest('[data-act="dupsnooze"]')) {
    dupLS('cd.dupSnooze', String(Date.now() + 7 * 864e5));
    render();
    return true;
  }
  if (t.closest('[data-act="export"]')) {
    exportCsv();
    return true;
  }
  if (t.closest('#backupBtn')) {
    backupAll();
    return true;
  }
  if (t.closest('#trayBtn')) {
    if (trayOpen) closeTray();
    else openTray();
    return true;
  }
  if (t.closest('[data-trclose]')) {
    closeTray();
    return true;
  }
  if (t.closest('[data-clrf]')) {
    stageFilter = '';
    lenderFilter = '';
    revFilter = '';
    render();
    return true;
  }
  return false;
}
