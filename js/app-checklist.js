'use strict';
/* MySimpleDesk app: the "Get started" checklist.
   A short list at the top of the first screens for new accounts: add the first client, add business details, book a first appointment,
   share the diary, set up Safety copies. Each line ticks itself when it is done. It can be hidden, and is hidden for accounts that are
   already in use (three or more records). The choice to hide it is saved in the person's own storage (the "checklist" document).
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var ckOff = false,
  ckSafe = null,
  ckSafeAt = 0;
/* on a phone the card shows only the next step until "All steps" is pressed (the choice is remembered on this device) */
function ckOpenGet() {
  try {
    return localStorage.getItem('cd.ckOpen') === '1';
  } catch (e) {
    return false;
  }
}
function ckOpenSet(v) {
  try {
    if (v) localStorage.setItem('cd.ckOpen', '1');
    else localStorage.removeItem('cd.ckOpen');
  } catch (e) {}
}
/* the lines, in order, for this trade */
function ckItems() {
  var out = [];
  out.push({
    id: 'client',
    t: 'Add your first ' + (T.tenancyMode ? 'property' : N1()),
    s: 'Press the green button to add one.',
    done: cases.length > 0
  });
  if (!T.tenancyMode)
    out.push({
      id: 'biz',
      t: 'Add your business details',
      s: 'Your name, address and logo appear on your invoices and quotes.',
      done: !!bizName()
    });
  out.push({
    id: 'appt',
    t: 'Book your first appointment',
    s: 'It shows in your calendar, and the app reminds you the day before.',
    done: (typeof apAll !== 'undefined' ? apAll : []).length > 0
  });
  out.push({
    id: 'share',
    t: 'Share your diary',
    s: 'Let people see your free times and book, without a phone call.',
    done: !!(dsCfg && dsCfg.key && (dsCfg.members || []).length)
  });
  out.push({
    id: 'safety',
    t: 'Set up Safety copies',
    s: 'A folder on your computer and locked backups, so nothing is ever lost.',
    done: !!(ckSafe && (ckSafe.mir || ckSafe.last))
  });
  /* a home owner has their own "Set up your home" list on the My home page: here only the backup line is useful */
  if (isHomeOnly())
    out = out.filter(function (x) {
      return x.id === 'safety';
    });
  return out;
}
function ckSave() {
  ckOff = true;
  if (typeof setCol !== 'undefined' && setCol)
    write('set-checklist', function () {
      return setCol.doc('checklist').set({ off: true, updatedAt: Date.now() });
    });
  ckRender();
}
function ckRender() {
  var b = document.getElementById('ckBox');
  if (!b) return;
  var show =
    !ckOff &&
    loaded &&
    ['tasks', 'cases', 'assets'].indexOf(view) > -1 &&
    cases.length < 3 &&
    !window.CD_NO_CHECKLIST;
  if (!show) {
    b.hidden = true;
    b.innerHTML = '';
    return;
  }
  /* what Safety copies looks like now (read in the background, then the list is drawn again if it changed) */
  if (window.CD_safety && Date.now() - ckSafeAt > 15000) {
    ckSafeAt = Date.now();
    window.CD_safety.info().then(function (i) {
      var was = !!(ckSafe && (ckSafe.mir || ckSafe.last));
      ckSafe = i;
      if (was !== !!(i.mir || i.last)) ckRender();
    });
  }
  var it = ckItems(),
    n = it.filter(function (x) {
      return x.done;
    }).length,
    all = n === it.length;
  b.hidden = false;
  var open = all || ckOpenGet(),
    nextId = (
      it.filter(function (x) {
        return !x.done;
      })[0] || {}
    ).id;
  b.innerHTML =
    '<section class="ckcard' +
    (open ? ' ckopen' : '') +
    '" aria-label="Get started"><div class="ckhead"><h2>' +
    (all ? 'You are all set' : 'Get started') +
    '</h2><span class="ckn">' +
    n +
    ' of ' +
    it.length +
    ' done</span><button type="button" class="btn ghost sm" data-ckhide="1">' +
    (all ? 'Close' : 'Hide') +
    '</button></div><div class="ckbar" aria-hidden="true"><i style="width:' +
    Math.round((n / it.length) * 100) +
    '%"></i></div><ul class="cklist">' +
    it
      .map(function (x) {
        return (
          '<li class="' +
          (x.done ? 'ckdone' : '') +
          (x.id === nextId ? ' cknext' : '') +
          '"><span class="ckdot" aria-hidden="true">' +
          (x.done ? '&#10003;' : '') +
          '</span><span class="cktxt"><b>' +
          esc(x.t) +
          '</b><small>' +
          esc(x.s) +
          '</small></span>' +
          (x.done
            ? '<span class="sr">Done</span>'
            : '<button type="button" class="btn sm" data-ck="' + x.id + '">Do it now</button>') +
          '</li>'
        );
      })
      .join('') +
    '</ul>' +
    (all
      ? ''
      : '<button type="button" class="btn ghost sm ckmore" data-ckmore="1" aria-expanded="' +
        open +
        '">' +
        (open ? 'Show fewer steps' : 'Show all steps') +
        '</button>') +
    '</section>';
}
document.addEventListener('click', function (e) {
  var t = e.target.closest
    ? e.target.closest('#ckBox [data-ck],#ckBox [data-ckhide],#ckBox [data-ckmore]')
    : null;
  if (!t) return;
  if (t.hasAttribute('data-ckhide')) return ckSave();
  if (t.hasAttribute('data-ckmore')) {
    ckOpenSet(!ckOpenGet());
    return ckRender();
  }
  var k = t.getAttribute('data-ck');
  if (k === 'client') {
    var nb = document.getElementById('newBtn');
    if (T.tenancyMode) qaOpen();
    else if (nb) nb.click();
  } else if (k === 'biz') {
    if (window.CD_openBiz) window.CD_openBiz();
  } else if (k === 'appt') apOpen(null, iso(TODAY));
  else if (k === 'share') dsOpenWin();
  else if (k === 'safety' && window.CD_safetyOpen) window.CD_safetyOpen();
});
