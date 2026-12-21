'use strict';
/* MySimpleDesk app: Clicks: the appointment calendar: pick a day, move, add, save, delete.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* what a finished appointment changes on the customer's record, by trade. Returns a short message about what changed ('' for nothing, null
   if the appointment was already counted before). Dates only move forward; the lesson count goes up once per appointment. */
function apRecordUpdate(a) {
  var c =
    a && a.caseId
      ? cases.filter(function (x) {
          return x.id === a.caseId;
        })[0]
      : null;
  if (!c || !a.date) return '';
  var o = {},
    d = a.date,
    ty = String(a.type || ''),
    msg = '',
    later = function (k) {
      return T.byKey[k] && (!c[k] || c[k] < d);
    };
  if (T.id === 'beauty') {
    if (later('lastVisit')) {
      o.lastVisit = d;
      msg = 'Last visit updated';
    }
  } else if (T.id === 'driving') {
    if (/lesson|refresher|pass plus/i.test(ty) && !a.counted && T.byKey.lessonsDone) {
      o.lessonsDone = (+c.lessonsDone || 0) + 1;
      msg = 'Lessons taken is now ' + o.lessonsDone;
      if (later('lastLesson')) {
        o.lastLesson = d;
        msg += ' and the last lesson is updated';
      }
    }
  } else if (T.id === 'gas') {
    if (ty === 'Service' && later('lastService')) {
      o.lastService = d;
      msg = 'Last service updated';
    }
  } else if (T.id === 'garage') {
    if (ty === 'Collection' && later('completedDate')) {
      o.completedDate = d;
      msg = 'Completed on is updated';
    }
  }
  if (!Object.keys(o).length) return '';
  /* a date worked out from another date follows it, unless the person has typed their own */
  T.fields.forEach(function (f) {
    if (f.auto && o[f.auto.from] !== undefined && !o[f.k]) {
      var old = c[f.k],
        was = c[f.auto.from] ? autoDate(c[f.auto.from], f.auto) : '';
      if (!old || old === was) o[f.k] = '';
    }
  });
  patch(c.id, o);
  if (openId === c.id && $('#caseForm')) {
    Object.keys(o).forEach(function (k) {
      var e = $('#f-' + k);
      if (e) e.value = o[k];
    });
  }
  return (
    msg +
    (T.byKey.nextVisit || T.byKey.rebookBy || T.byKey.nextService
      ? '. The next date is worked out for you.'
      : '.')
  );
}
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
      /* marking it done also brings the customer's record up to date (last visit, last lesson, last service) */
      var upd = { status: aa.status === 'done' ? 'booked' : 'done', updatedAt: Date.now() },
        said = '';
      if (upd.status === 'done') {
        said = apRecordUpdate(aa);
        if (said !== null && !aa.counted) upd.counted = true;
      }
      write('ap-' + ak, function () {
        return apCol.doc(ak).update(upd);
      });
      if (said) toast(said);
      setTimeout(function () {
        if (view === 'appointments' || view === 'tasks') render();
        renderNav();
      }, 30);
    }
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
