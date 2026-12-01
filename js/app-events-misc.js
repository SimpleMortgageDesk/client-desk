'use strict';
/* MySimpleDesk app: Clicks: tables in notes, duplicates, delete, adding tasks and notes.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickMisc(e, t) {
  var tbb = t.closest && t.closest('[data-tb]');
  if (tbb) {
    var act = tbb.getAttribute('data-tb');
    if (act === 'dropnt') {
      ntTable = null;
      showPend('nt');
      return true;
    }
    if (act === 'droppr') {
      prTable = null;
      showPend('pr');
      return true;
    }
    if (act === 'nbdel') {
      var tw0 = tbb.closest('.tblwrap'),
        i0 = tw0 && readRows(tw0);
      if (!i0) return true;
      nbSetTables(
        i0.arr.filter(function (x, i) {
          return i !== i0.idx;
        })
      );
      return true;
    }
    var tw = tbb.closest('.tblwrap'),
      info = tw && readRows(tw);
    if (!info) return true;
    var rws = info.rows,
      wd = rws[0] ? rws[0].length : 1;
    if (act === 'addrow') {
      var nr = [];
      for (var q = 0; q < wd; q++) nr.push({ v: '' });
      rws.push(nr);
    } else if (act === 'addcol') {
      rws.forEach(function (r) {
        r.push({ v: '' });
      });
    } else if (act === 'delrow') {
      if (rws.length > 1) rws.pop();
    } else if (act === 'delcol') {
      if (wd > 1)
        rws.forEach(function (r) {
          r.pop();
        });
    }
    commitTbl(info, rws);
    return true;
  }
  if (t.id === 'dupBtn') {
    var sc = cases.filter(function (x) {
      return x.id === openId;
    })[0];
    if (sc) {
      autoSave();
      startFrom(sc);
    }
    return true;
  }
  if (t.id === 'delBtn') {
    if (!t.classList.contains('armed')) {
      t.classList.add('armed');
      t.textContent = 'Confirm delete';
      return true;
    }
    var id = openId;
    closeDrawer();
    write(id, function () {
      return col.doc(id).delete();
    }).then(function () {
      toast(T.noun[0] + ' deleted');
    });
    return true;
  }
  if (t.id === 'tkAdd') {
    var tx = $('#tkText').value.trim();
    if (!tx) return true;
    var c2 = currentCase();
    var arr = (c2.tasks || []).concat([
      {
        id: uid(),
        text: tx,
        due: $('#tkDue').value || ($('#tkTime').value ? iso(TODAY) : ''),
        time: $('#tkTime').value || '',
        done: false,
        created: Date.now(),
        pri: !!$('#tkPri').checked
      }
    ]);
    patch(openId, { tasks: arr });
    return true;
  }
  var rt = t.closest('[data-rmtk]');
  if (rt) {
    var c3 = currentCase();
    patch(openId, {
      tasks: (c3.tasks || []).filter(function (x) {
        return x.id !== rt.dataset.rmtk;
      })
    });
    return true;
  }
  if (t.id === 'prAll') {
    var pa = $('#prText');
    if (pa) prDraft = pa.value;
    protAll = !protAll;
    renderLive();
    return true;
  }
  if (t.id === 'prHide') {
    var ph = $('#prText');
    if (ph) prDraft = ph.value;
    protHidden = !protHidden;
    try {
      localStorage.setItem('cd.ui.protHidden', protHidden ? '1' : '0');
    } catch (x) {}
    renderLive();
    return true;
  }
  if (t.id === 'prStamp') {
    var px = $('#prText'),
      ps2 = stampOf(Date.now()) + ' - ';
    px.value = px.value.trim() ? px.value.replace(/\s*$/, '') + '\n' + ps2 : ps2;
    px.focus();
    px.setSelectionRange(px.value.length, px.value.length);
    return true;
  }
  if (t.id === 'prAdd') {
    var pt = $('#prText').value.trim();
    if (!pt && !prTable) return true;
    prDraft = '';
    var c6 = currentCase();
    lastPD = '';
    var pn = { ts: Date.now(), text: pt };
    if (prTable) {
      pn.table = { rows: prTable.rows };
      prTable = null;
    }
    patch(openId, { protection: (c6.protection || []).concat([pn]), protDraft: '' });
    return true;
  }
  if (t.id === 'ntAll') {
    var ta2 = $('#ntText');
    if (ta2) ntDraft = ta2.value;
    notesAll = !notesAll;
    renderLive();
    return true;
  }
  if (t.id === 'ntHide') {
    var ta = $('#ntText');
    if (ta) ntDraft = ta.value;
    notesHidden = !notesHidden;
    try {
      localStorage.setItem('cd.ui.notesHidden', notesHidden ? '1' : '0');
    } catch (e) {}
    renderLive();
    return true;
  }
  if (t.id === 'ntStamp') {
    var tx2 = $('#ntText'),
      st = stampOf(Date.now()) + ' - ';
    tx2.value = tx2.value.trim() ? tx2.value.replace(/\s*$/, '') + '\n' + st : st;
    tx2.focus();
    tx2.setSelectionRange(tx2.value.length, tx2.value.length);
    return true;
  }
  if (t.id === 'ntAdd') {
    var nt = $('#ntText').value.trim();
    if (!nt && !ntTable) return true;
    ntDraft = '';
    var c4 = currentCase();
    lastND = '';
    var nn = { ts: Date.now(), text: nt };
    if (ntTable) {
      nn.table = { rows: ntTable.rows };
      ntTable = null;
    }
    noteSug = T.id === 'mortgage' && nt ? noteSuggest(nt, c4) : null;
    patch(openId, { notes: (c4.notes || []).concat([nn]), noteDraft: '' });
    return true;
  }
  return false;
}
