'use strict';
/* MySimpleDesk app: Click, keyboard and form handling for the whole page.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* ---------- events ---------- */
document.addEventListener('click', function (e) {
  if (evClickNav(e)) return;
  var t = e.target;
  if (
    evClickLists(e, t) ||
    evClickRecord(e, t) ||
    evClickMarketing(e, t) ||
    evClickAppts(e, t) ||
    evClickNotes(e, t) ||
    evClickMisc(e, t)
  )
    return;
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.id === 'trSel') {
    switchTrade(t.value);
    return;
  }
  if (t.id === 'mkTpl') {
    mkTplId = t.value;
    mkList();
    return;
  }
  if (t.id === 'mkConsent') {
    mkConsent = t.value;
    mkList();
    return;
  }
  if (t.id === 'mkGroup') {
    mkGroup = t.value;
    mkList();
    return;
  }
  if (t.id === 'mkImp') {
    if (t.files && t.files[0]) mkImport(t.files[0]);
    t.value = '';
    return;
  }
  if (t.matches('[data-trk]')) {
    var f2 = trFind(t.dataset.trk);
    if (f2) trSet(f2, { done: t.checked });
    return;
  }
  if (t.matches('[data-eidchk]')) {
    eidMark(t.getAttribute('data-eidchk'), t.checked);
    return;
  }
  if (t.matches('[data-eidaud]')) {
    eidAud[t.getAttribute('data-eidaud')] = t.checked;
    eidRender();
    return;
  }
  if (t.matches('[data-bdchk]')) {
    var cp2 = bdFind(t.getAttribute('data-bdchk'));
    if (cp2) bdSetSent(cp2, t.checked);
    return;
  }
  if (t.matches('[data-rtsel]')) {
    if (t.value) {
      nbExec(t.getAttribute('data-rtsel') === 'font' ? 'fontName' : 'fontSize', t.value);
    }
    t.selectedIndex = 0;
    return;
  }
  if (t.matches('[data-rtinput]')) {
    nbExec(t.getAttribute('data-rtinput'), t.value);
    return;
  }
  if (t.matches('[data-trt]')) {
    var f4 = trFind(t.dataset.trt);
    if (f4) trSet(f4, t.value && !f4.t.due ? { time: t.value, due: iso(TODAY) } : { time: t.value });
    return;
  }
  if (t.matches('[data-trd]')) {
    var f3 = trFind(t.dataset.trd);
    if (f3) trSet(f3, { due: t.value });
    return;
  }
  if (t.matches('[data-tk]')) {
    var c = currentCase();
    patch(openId, {
      tasks: (c.tasks || []).map(function (x) {
        return x.id === t.dataset.tk ? Object.assign({}, x, { done: t.checked }) : x;
      })
    });
    return;
  }
  if (t.id === 'stageSel') {
    stageFilter = t.value;
    render();
  }
  if (t.id === 'lenderSel') {
    lenderFilter = t.value;
    render();
  }
  if (t.id === 'revSel') {
    revFilter = t.value;
    render();
  }
  if (t.getAttribute && t.getAttribute('data-colk')) {
    var ck = t.getAttribute('data-colk');
    colsHide = colsHide.filter(function (x) {
      return x !== ck;
    });
    if (!t.checked) colsHide.push(ck);
    try {
      localStorage.setItem('cd.ui.colsHide', JSON.stringify(colsHide));
    } catch (e) {}
    render();
    var dp = document.querySelector('.colpick');
    if (dp) dp.open = true;
  }
  if (t.id === 'sortSel') {
    sortBy = t.value;
    try {
      localStorage.setItem('cd.ui.sortBy', sortBy);
    } catch (e) {}
    render();
  }
  if (t.id === 'fromClient' && t.value) {
    var s2 = cases.filter(function (x) {
      return x.id === t.value;
    })[0];
    if (s2) startFrom(s2);
  }
});
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t.getAttribute && t.getAttribute('data-f') && t.closest && t.closest('#caseForm')) {
    if (t.hasAttribute('data-from')) {
      var af = T.byKey[t.getAttribute('data-f')];
      if (t.value) t.setAttribute('data-auto', '0');
      else {
        t.setAttribute('data-auto', '1');
        var src = $('#f-' + af.auto.from);
        t.value = src && src.value ? autoDate(src.value, af.auto) : '';
      }
    }
    autoChain(t.getAttribute('data-f'), 0);
    updStrip();
  }
  if (t.getAttribute && t.getAttribute('data-f') && t.closest) {
    var lb = t.closest('label'),
      cl = lb && lb.querySelector('.cl');
    if (cl) cl.innerHTML = contactLinks(t.value);
  }
  if (t.getAttribute && t.getAttribute('data-a') === 'email') {
    var el = t.parentNode.querySelector('.el');
    if (el) el.innerHTML = elinks(t.value);
  }
  if (t.getAttribute && t.getAttribute('data-a') === 'phone') {
    var pl = t.parentNode.querySelector('.pl');
    if (pl) pl.innerHTML = plinks(t.value);
  }
  if (t.getAttribute && t.getAttribute('data-s')) {
    var scd = t.closest('.sec2'),
      sk = t.getAttribute('data-s');
    if (scd) {
      if (sk === 'fixedUntil') {
        var sr = scd.querySelector('[data-s="reviewDate"]');
        if (sr && sr.getAttribute('data-auto') === '1') sr.value = t.value ? addMonths(t.value, -REVM) : '';
      }
      if (sk === 'reviewDate') t.setAttribute('data-auto', '0');
      var gv = function (k) {
        var q = scd.querySelector('[data-s="' + k + '"]');
        return q ? q.value.trim() : '';
      };
      var sm = scd.querySelector('.secsum');
      if (sm)
        sm.textContent = secSumText({
          lender: gv('lender'),
          rate: gv('rate'),
          fixedUntil: gv('fixedUntil'),
          reviewDate: gv('reviewDate')
        });
      updSRev();
    }
  }
  if (t.id === 'f-oneDriveLink') {
    var od = $('#odl');
    if (od) od.innerHTML = odLink(t.value);
  }
  if (
    t.id === 'tcVat' ||
    t.id === 'tcRate' ||
    t.id === 'tcMode' ||
    t.id === 'tcProfit' ||
    t.id === 'tcOther'
  ) {
    taxCalcUpdate();
    return;
  }
  if (t.id === 'calcAmt' || t.id === 'calcYrs' || t.id === 'calcMon' || t.id === 'calcRate') calcUpdate();
  if (SEARCH_BOXES[t.id]) {
    /* the list changes when Enter is pressed (or the box is cleared), not on every key */
    if (!t.value.trim()) searchApply(t);
    return;
  }
  if (t.id === 'eidMsg') {
    eidLs('cd.eid.msg.' + eidOcc, t.value === EID_MSGS[eidOcc] ? null : t.value);
    return;
  }
  if (t.id === 'trQ') {
    trQuery = t.value;
    renderTray();
  }
  if (t.id === 'nbTitle' || t.id === 'nbBody') {
    nbSched();
  }
  if (t.id === 'nbQ') {
    nbQuery = t.value;
    nbList();
  }
});
var SEARCH_BOXES = { q: 1, mkQ: 1, clQ: 1, eidQ: 1 };
function searchApply(t) {
  if (t.id === 'q') {
    query = t.value;
    render();
  } else if (t.id === 'mkQ') {
    mkQuery = t.value;
    mkList();
  } else if (t.id === 'clQ') {
    clQuery = t.value;
    clRender();
  } else if (t.id === 'eidQ') {
    eidQuery = t.value;
    eidRender();
  }
}
/* the search key on a phone keyboard, Enter, and the cross that clears the box */
document.addEventListener('search', function (e) {
  if (SEARCH_BOXES[e.target.id]) searchApply(e.target);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer();
  else if (e.key === 'Escape' && trayOpen) closeTray();
  if (e.key === 'Enter' && SEARCH_BOXES[e.target.id]) {
    e.preventDefault();
    searchApply(e.target);
    return;
  }
  if (e.key === 'Enter' && e.target.id === 'tkText') {
    e.preventDefault();
    $('#tkAdd').click();
  }
});
function autoChain(k, depth) {
  if (depth > 5) return;
  var srcEl = $('#f-' + k);
  if (!srcEl) return;
  var v = srcEl.value;
  document.querySelectorAll('#caseForm [data-from="' + k + '"]').forEach(function (dep) {
    if (dep.getAttribute('data-auto') !== '1') return;
    var f = T.byKey[dep.getAttribute('data-f')];
    if (!f) return;
    dep.value = v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? autoDate(v, f.auto) : '';
    autoChain(f.k, depth + 1);
  });
}
