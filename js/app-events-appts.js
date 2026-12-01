'use strict';
/* MySimpleDesk app: Clicks: the appointment calendar: pick a day, move, add, save, delete.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickAppts(e, t) {
  var hmt = t.closest && t.closest('[data-hmtog]');
  if (hmt) {
    homeMonth = hmt.getAttribute('data-hmtog') === '1';
    var hc3 = $('#homeCal');
    if (hc3) hc3.innerHTML = apHome();
    return true;
  }
  var apd = t.closest && t.closest('[data-apday]');
  if (apd) {
    apSel = apd.getAttribute('data-apday');
    var pq = apSel.split('-');
    apMonth = { y: +pq[0], m: +pq[1] - 1 };
    render();
    return true;
  }
  var apm = t.closest && t.closest('[data-apmonth]');
  if (apm) {
    var dm = +apm.getAttribute('data-apmonth');
    if (dm === 0) {
      apMonth = { y: TODAY.getFullYear(), m: TODAY.getMonth() };
      apSel = iso(TODAY);
    } else {
      var nd0 = new Date(apMonth.y, apMonth.m + dm, 1);
      apMonth = { y: nd0.getFullYear(), m: nd0.getMonth() };
    }
    render();
    return true;
  }
  if (t.closest && t.closest('[data-apnew]')) {
    apOpen(null, apSel);
    return true;
  }
  var ape = t.closest && t.closest('[data-apedit]');
  if (ape) {
    apOpen(ape.getAttribute('data-apedit'));
    return true;
  }
  var apk = t.closest && t.closest('[data-apdone]');
  if (apk) {
    var ak = apk.getAttribute('data-apdone'),
      aa = appts.filter(function (x) {
        return x.id === ak;
      })[0];
    if (aa) {
      write('ap-' + ak, function () {
        return apCol
          .doc(ak)
          .update({ status: aa.status === 'done' ? 'booked' : 'done', updatedAt: Date.now() });
      });
      setTimeout(function () {
        if (view === 'appointments' || view === 'tasks') render();
        renderNav();
      }, 30);
    }
    return true;
  }
  if (t.closest && t.closest('[data-apdm]')) {
    var dmb = t.closest('[data-apdm]'),
      dn = +dmb.getAttribute('data-apdm');
    apDpM = new Date(apDpM.y, apDpM.m + dn, 1);
    apDpM = { y: apDpM.getFullYear(), m: apDpM.getMonth() };
    apDpRender();
    return true;
  }
  if (t.closest && t.closest('[data-apdd]')) {
    var ddb = t.closest('[data-apdd]'),
      dv2 = ddb.getAttribute('data-apdd'),
      q2 = dv2.split('-');
    $('#apDate').value = dv2;
    apDpM = { y: +q2[0], m: +q2[1] - 1 };
    apClash = false;
    apDpRender();
    return true;
  }
  if (t.closest && t.closest('[data-apts]')) {
    $('#apTime').value = t.closest('[data-apts]').getAttribute('data-apts');
    apClash = false;
    apDpRender();
    return true;
  }
  if (t.closest && t.closest('[data-apclose]')) {
    apClose();
    return true;
  }
  if (t.id === 'apSave') {
    apSave();
    return true;
  }
  if (t.id === 'apDel') {
    if (!t.classList.contains('armed')) {
      t.classList.add('armed');
      t.textContent = 'Confirm delete';
      return true;
    }
    var did2 = apEditId;
    apClose();
    if (did2) {
      write('ap-' + did2, function () {
        return apCol.doc(did2).delete();
      });
      toast('Appointment deleted');
      setTimeout(function () {
        if (view === 'appointments' || view === 'tasks') render();
        renderNav();
      }, 30);
    }
    return true;
  }
  return false;
}
