'use strict';
/* MySimpleDesk app: Mortgage adviser: Recent cases.
   The last 20 cases the adviser worked on, newest first. "Worked on" means the case was last changed (a note, a task, a document ticked, a field edited).
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var RECENT_N = 20;
function recentTime(c) {
  var u = c.updatedAt || c.createdAt || 0;
  return +u || (u && u.seconds ? u.seconds * 1000 : 0);
}
function recentList() {
  return (cases || [])
    .filter(function (c) {
      return c && c.id && recentTime(c);
    })
    .sort(function (a, b) {
      return recentTime(b) - recentTime(a);
    })
    .slice(0, RECENT_N);
}
/* "Today 14:05", "Yesterday", or the date */
function recentWhen(ts) {
  var d = new Date(ts),
    z = function (n) {
      return String(n).padStart(2, '0');
    },
    day = iso(d);
  if (day === iso(TODAY)) return 'Today ' + z(d.getHours()) + ':' + z(d.getMinutes());
  if (day === addDays(iso(TODAY), -1)) return 'Yesterday';
  return fd(day);
}
function recentStage(c) {
  if (c.stage === 'lost') return 'Closed lost';
  var s = (STAGES || []).filter(function (x) {
    return x.id === c.stage;
  })[0];
  return s ? s.label : '';
}
function recentHTML() {
  var list = recentList();
  return (
    '<div class="pagehead"><h1>Recent cases</h1><span class="muted">The last ' +
    RECENT_N +
    ' cases you worked on, newest first</span></div>' +
    '<section class="ass" aria-label="Recent cases">' +
    (list.length
      ? list
          .map(function (c) {
            var bits = [
              recentStage(c),
              fv(c, 'lender') || c.type || '',
              short(fv(c, 'propertyAddress') || '')
            ].filter(Boolean);
            return (
              '<button type="button" class="asrow recentrow" data-open="' +
              esc(c.id) +
              '"><span class="astx"><b>' +
              esc(names(c) || 'Case') +
              '</b><small>' +
              esc(bits.join(' · ')) +
              '</small></span><span class="chip aschip">' +
              esc(recentWhen(recentTime(c))) +
              '</span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>'
            );
          })
          .join('')
      : '<p class="muted astip">Nothing yet. The cases you work on will be listed here.</p>') +
    '</section>'
  );
}
