'use strict';
/* MySimpleDesk app: Clicks: tasks and notes on a record: edit, save, delete.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickNotes(e, t) {
  var rtb = t.closest && t.closest('[data-rt]');
  if (rtb) {
    var rv = rtb.getAttribute('data-rt'),
      ix2 = rv.indexOf(':');
    if (ix2 > 0) nbExec(rv.slice(0, ix2), rv.slice(ix2 + 1));
    else nbExec(rv);
    return true;
  }
  var spr = t.closest && t.closest('[data-tkpri]');
  if (spr) {
    var sf = trFind(spr.getAttribute('data-tkpri'));
    try {
      spr.blur();
    } catch (e) {}
    if (sf) trSet(sf, { pri: !sf.t.pri });
    return true;
  }
  var sdt = t.closest && t.closest('[data-sidetoggle]');
  if (sdt) {
    sideOn = !sideOn;
    try {
      localStorage.setItem('cd.ui.sideOn', sideOn ? '1' : '0');
    } catch (x) {}
    applySide();
    try {
      sdt.blur();
    } catch (e) {}
    return true;
  }
  var tke = t.closest && t.closest('[data-tkedit]');
  if (tke) {
    editTk = tke.getAttribute('data-tkedit');
    rerenderTasks();
    setTimeout(function () {
      var x = document.querySelector('[data-tkf=text]');
      if (x) x.focus();
    }, 50);
    return true;
  }
  if (t.closest && t.closest('[data-tkecancel]')) {
    editTk = null;
    try {
      document.activeElement.blur();
    } catch (e) {}
    rerenderTasks();
    return true;
  }
  var tks = t.closest && t.closest('[data-tkesave]');
  if (tks) {
    var key = tks.getAttribute('data-tkesave'),
      bx = tks.closest('[data-tkbox]'),
      f = trFind(key);
    if (!f || !bx) return true;
    var tx5 = bx.querySelector('[data-tkf=text]').value.trim(),
      du5 = bx.querySelector('[data-tkf=due]').value,
      tm5 = bx.querySelector('[data-tkf=time]').value,
      pr5 = bx.querySelector('[data-tkf=pri]').checked;
    if (!tx5) {
      toast('Type the task first');
      return true;
    }
    if (tm5 && !du5) du5 = iso(TODAY);
    editTk = null;
    try {
      document.activeElement.blur();
    } catch (e) {}
    if (tx5 === f.t.text && du5 === (f.t.due || '') && tm5 === (f.t.time || '') && pr5 === !!f.t.pri) {
      rerenderTasks();
      return true;
    }
    trSet(f, { text: tx5, due: du5, time: tm5, pri: pr5, edited: Date.now() });
    toast('Task updated');
    return true;
  }
  /* delete a note (mortgage adviser): press Delete, then Confirm delete */
  var nd = t.closest && t.closest('[data-ndel]');
  if (nd) {
    if (!nd.classList.contains('armed')) {
      nd.classList.add('armed');
      nd.textContent = 'Confirm delete';
      setTimeout(function () {
        if (document.body.contains(nd)) {
          nd.classList.remove('armed');
          nd.textContent = 'Delete';
        }
      }, 4000);
      return true;
    }
    var dp = nd.getAttribute('data-ndel').split('|'),
      dc = currentCase();
    if (!dc) return true;
    var dobj = {};
    dobj[dp[0]] = (dc[dp[0]] || []).filter(function (x) {
      return String(x.ts) !== dp[1];
    });
    patch(openId, dobj);
    toast('Note deleted');
    return true;
  }
  var ne = t.closest && t.closest('[data-nedit]');
  if (ne) {
    var pp = ne.getAttribute('data-nedit').split('|');
    editNote = { list: pp[0], ts: +pp[1] };
    renderLive();
    setTimeout(function () {
      var x = $('#ntEdit');
      if (x) {
        x.focus();
        x.setSelectionRange(x.value.length, x.value.length);
      }
    }, 50);
    return true;
  }
  if (t.id === 'ntEditCancel') {
    editNote = null;
    renderLive();
    return true;
  }
  if (t.id === 'ntEditSave') {
    var ex = $('#ntEdit'),
      cc = currentCase();
    if (!ex || !editNote || !cc) return true;
    var en = editNote,
      val = ex.value.trim(),
      arr0 = cc[en.list] || [],
      cur2 = arr0.filter(function (x) {
        return x.ts === en.ts;
      })[0];
    if (!cur2) return true;
    if (!val && !cur2.table) {
      toast('A note cannot be empty');
      return true;
    }
    editNote = null;
    if (val === String(cur2.text || '').trim()) {
      renderLive();
      return true;
    }
    var narr = arr0.map(function (x) {
        return x.ts === en.ts ? Object.assign({}, x, { text: val, edited: Date.now() }) : x;
      }),
      oo = {};
    oo[en.list] = narr;
    patch(openId, oo);
    toast('Note updated');
    return true;
  }
  return false;
}
