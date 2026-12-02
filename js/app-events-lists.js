'use strict';
/* MySimpleDesk app: Clicks: filters, sorting, columns, the task tray list and the notebook buttons.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickLists(e, t) {
  var sl = t.closest('[data-sidelater]');
  if (sl) {
    sideLater = !sideLater;
    renderRem();
    return true;
  }
  var tg = t.closest('[data-trtog]');
  if (tg) {
    var kk = tg.getAttribute('data-trtog');
    trOpen[kk] = !trOpen[kk];
    renderTray();
    return true;
  }
  var tb = t.closest('[data-trbulk]');
  if (tb) {
    trBulk(tb.getAttribute('data-trbulk'));
    return true;
  }
  var tf = t.closest('[data-trf]');
  if (tf) {
    trFilter = tf.dataset.trf;
    renderTray();
    return true;
  }
  var sz = t.closest('[data-snz]');
  if (sz) {
    var f1 = trFind(sz.dataset.snz);
    if (f1) {
      var base = f1.t.due && diff(f1.t.due) >= 0 ? f1.t.due : iso(TODAY);
      trSet(f1, { due: addDays(base, f1.n) });
    }
    return true;
  }
  if (t.id === 'trAdd') {
    trAddTask();
    return true;
  }
  if (t.id === 'nbNew') {
    nbNew();
    return true;
  }
  var nbm = t.closest('[data-nbmove]');
  if (nbm) {
    if (!nbm.disabled) nbMove(nbm.getAttribute('data-nbmove'));
    return true;
  }
  var ns1 = t.closest('[data-nbsel]');
  if (ns1) {
    nbFlush();
    nbSel = ns1.dataset.nbsel;
    renderNotebook();
    return true;
  }
  var mva = t.closest && t.closest('[data-nbmvall]');
  if (mva) {
    nbToTradeAsk(mva.getAttribute('data-nbmvall'));
    return true;
  }
  var mv1 = t.closest && t.closest('[data-nbmv]');
  if (mv1) {
    nbToTrade([nbShown], mv1.getAttribute('data-nbmv'));
    return true;
  }
  if (t.id === 'nbDel') {
    if (!t.classList.contains('armed')) {
      t.classList.add('armed');
      t.textContent = 'Confirm delete';
      return true;
    }
    nbDelete(nbShown);
    return true;
  }
  return false;
}
