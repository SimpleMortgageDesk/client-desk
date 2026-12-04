'use strict';
/* MySimpleDesk app: the profile page for one client (mortgage advisers).
   A profile is built from the records the client's number is on: nothing is copied or moved, so the records stay as they are.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function prfCases(no) {
  return cases
    .filter(function (c) {
      return (c.applicants || []).some(function (a) {
        return a.cno === no;
      });
    })
    .sort(function (a, b) {
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
}
/* the details of the person, taken from the most recently updated case they are on */
function prfPerson(no, recs) {
  var p = { no: no, name: '', dob: '', phone: '', email: '', address: '' };
  recs.forEach(function (c) {
    (c.applicants || []).forEach(function (a) {
      if (a.cno !== no) return;
      ['name', 'dob', 'phone', 'email', 'address'].forEach(function (k) {
        if (!p[k] && a[k]) p[k] = a[k];
      });
    });
  });
  return p;
}
function prfClose() {
  var o = $('#prfOv');
  if (o) o.remove();
}
function prfOpen(no) {
  prfClose();
  var recs = prfCases(no);
  if (!recs.length) {
    toast('No records found for ' + no);
    return;
  }
  var p = prfPerson(no, recs),
    ids = recs.map(function (c) {
      return c.id;
    }),
    ap = apAll
      .filter(function (a) {
        return ids.indexOf(a.caseId) > -1;
      })
      .sort(function (a, b) {
        return (b.date + ' ' + (b.time || '')).localeCompare(a.date + ' ' + (a.time || ''));
      }),
    tasks = [],
    notes = [];
  recs.forEach(function (c) {
    (c.tasks || []).forEach(function (t) {
      if (!t.done) tasks.push({ t: t, c: c });
    });
    (c.notes || []).forEach(function (n) {
      notes.push({ n: n, c: c });
    });
  });
  notes.sort(function (a, b) {
    return (b.n.ts || 0) - (a.n.ts || 0);
  });
  var row = function (l, v) {
      return v ? '<div class="prf-r"><span>' + esc(l) + '</span><b>' + v + '</b></div>' : '';
    },
    ov = document.createElement('div');
  ov.id = 'prfOv';
  ov.className = 'cds-ov';
  ov.innerHTML =
    '<div class="cds prf" role="dialog" aria-modal="true" aria-label="Client profile"><div class="cds-head"><h2>' +
    esc(p.name || 'Client') +
    ' <span class="cno">' +
    esc(no) +
    '</span></h2><button type="button" class="cds-x" id="prfX" aria-label="Close">&times;</button></div><div class="cds-body">' +
    '<div class="prf-box"><h3>Details</h3>' +
    row('Client number', esc(no)) +
    row('Date of birth', p.dob ? esc(fd(p.dob)) : '') +
    row('Phone', p.phone ? esc(p.phone) + ' <span class="pl">' + plinks(p.phone) + '</span>' : '') +
    row('Email', p.email ? esc(p.email) + ' <span class="pl">' + elinks(p.email) + '</span>' : '') +
    row('Address', esc(p.address)) +
    '<div class="add" style="margin:10px 0 0"><button type="button" class="btn sm" id="prfNew">New case for this client</button><button type="button" class="btn ghost sm" id="prfBook">Book appointment</button></div></div>' +
    '<div class="prf-box"><h3>Cases (' +
    recs.length +
    ')</h3>' +
    recs
      .map(function (c) {
        var ad = short(fv(c, T.addr)),
          others = (c.applicants || [])
            .filter(function (a) {
              return a.cno && a.cno !== no;
            })
            .map(function (a) {
              return esc(a.name || '') + ' <span class="cno">' + esc(a.cno) + '</span>';
            });
        return (
          '<button type="button" class="clrec" data-prfcase="' +
          esc(c.id) +
          '"><b>' +
          esc(c.type || T.noun[0]) +
          '</b> <span class="chip">' +
          esc(c.stage === 'lost' ? 'Closed lost' : STAGE_LABEL[stageOf(c)] || '') +
          '</span>' +
          (ad ? '<span class="muted"> · ' + esc(ad) + '</span>' : '') +
          (others.length
            ? '<span class="muted" style="margin-left:auto;font-size:12px">With ' +
              others.join(', ') +
              '</span>'
            : '') +
          '</button>'
        );
      })
      .join('') +
    '</div><div class="prf-box"><h3>Appointments (' +
    ap.length +
    ')</h3>' +
    (ap.length
      ? ap
          .slice(0, 8)
          .map(function (a) {
            return (
              '<div class="prf-l">' +
              esc(fd(a.date)) +
              (a.time ? ' · ' + esc(a.time) : '') +
              ' <span class="chip">' +
              esc(AP_STATUS[a.status] || 'Booked') +
              '</span></div>'
            );
          })
          .join('')
      : '<div class="muted">None booked.</div>') +
    '</div><div class="prf-box"><h3>Open tasks (' +
    tasks.length +
    ')</h3>' +
    (tasks.length
      ? tasks
          .map(function (x) {
            return (
              '<div class="prf-l">' +
              esc(x.t.text || '') +
              (x.t.due ? ' <span class="chip ' + tone(x.t.due) + '">' + esc(fd(x.t.due)) + '</span>' : '') +
              '</div>'
            );
          })
          .join('')
      : '<div class="muted">Nothing to do.</div>') +
    '</div><div class="prf-box"><h3>Notes (' +
    notes.length +
    ')</h3>' +
    (notes.length
      ? notes
          .slice(0, 6)
          .map(function (x) {
            return (
              '<div class="prf-l"><span class="muted" style="font-size:12px">' +
              esc(stampOf(x.n.ts || 0)) +
              '</span><br>' +
              esc(String(x.n.text || '').slice(0, 300)) +
              '</div>'
            );
          })
          .join('')
      : '<div class="muted">No notes yet.</div>') +
    '</div></div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function (e) {
    var t = e.target;
    if (t === ov || t.closest('#prfX')) return prfClose();
    var b = t.closest('[data-prfcase]');
    if (b) {
      prfClose();
      closeDrawer();
      openDrawer(b.getAttribute('data-prfcase'));
      return;
    }
    if (t.closest('#prfNew')) {
      prfClose();
      closeDrawer();
      startFrom(recs[0]);
    } else if (t.closest('#prfBook')) {
      prfClose();
      apOpen(null, iso(TODAY), recs[0].id);
    }
  });
}
document.addEventListener(
  'click',
  function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-prf]');
    if (b) {
      e.preventDefault();
      e.stopPropagation();
      prfOpen(b.getAttribute('data-prf'));
    }
  },
  true
);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && $('#prfOv')) prfClose();
});
