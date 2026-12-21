'use strict';
/* MySimpleDesk app: Clicks: the record window: close, save, add applicants or sections, book an appointment.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickRecord(e, t) {
  if (t.closest('[data-close]')) {
    closeDrawer();
    return true;
  }
  if (t.id === 'saveBtn') {
    saveCase();
    return true;
  }
  if (t.id === 'addApp') {
    var n = document.querySelectorAll('#apps .app').length;
    $('#apps').insertAdjacentHTML('beforeend', appRow({}, n));
    apBarLabels();
    return true;
  }
  if (t.id === 'addAppDoc') {
    drAddPeople();
    return true;
  }
  if (t.id === 'addEmp') {
    var en = document.querySelectorAll('#emps .emp').length;
    $('#emps').insertAdjacentHTML('beforeend', empRow({}, en));
    var ne = $('#emps .emp:last-child [data-e="name"]');
    if (ne) ne.focus();
    return true;
  }
  var rme = t.closest('[data-rmemp]');
  if (rme) {
    rme.closest('.emp').remove();
    document.querySelectorAll('#emps .emp').forEach(function (c2, j) {
      var h = c2.querySelector('.top2>span');
      if (h) h.textContent = 'Employee ' + (j + 1);
    });
    return true;
  }
  if (t.id === 'addSec') {
    var sn = document.querySelectorAll('#secs .sec2').length;
    $('#secs').insertAdjacentHTML('beforeend', secRow({}, sn));
    var na = $('#secs .sec2:last-child [data-s="address"]');
    if (na) na.focus();
    return true;
  }
  var rms = t.closest('[data-rmsec]');
  if (rms) {
    var cd = rms.closest('.sec2');
    cd.remove();
    document.querySelectorAll('#secs .sec2').forEach(function (c2, j) {
      var h = c2.querySelector('.top2>span');
      if (h) h.textContent = 'Security address ' + (j + 1);
    });
    updSRev();
    return true;
  }
  var sg = t.closest('[data-sectog]');
  if (sg) {
    var cd2 = sg.closest('.sec2'),
      isC = cd2.classList.toggle('sec2-collapsed');
    secCollapsed[cd2.getAttribute('data-sid')] = isC;
    sg.textContent = isC ? 'Show lender details' : 'Hide lender details';
    return true;
  }
  var rm2 = t.closest('[data-rmapp]');
  if (rm2) {
    var row = rm2.closest('.app');
    if (document.querySelectorAll('#apps .app').length > 1) {
      row.remove();
      apBarLabels();
    }
    return true;
  }
  if (t.id === 'apOv') {
    apClose();
    return true;
  }
  if (t.id === 'jobSheetBtn') {
    jobSheetPrint();
    return true;
  }
  if (t.id === 'bookBtn') {
    apOpen(null, iso(TODAY), openId);
    return true;
  }
  if (t.id === 'tkBook') {
    var tdue = document.getElementById('tkDue');
    apOpen(null, (tdue && tdue.value) || iso(TODAY), openId);
    return true;
  }
  return false;
}
