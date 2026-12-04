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
/* the client number behind a row of the Clients view (never shown, only used to open the profile) */
function prfNoOf(p) {
  var no = '';
  p.recs.forEach(function (c) {
    (c.applicants || []).forEach(function (a) {
      if (!no && a.cno && clKey(a) === p.key) no = a.cno;
    });
  });
  return no;
}
function prfClose() {
  var o = $('#prfOv');
  if (o) o.remove();
}
function prfOpen(no, edit) {
  prfClose();
  var recs = prfCases(no);
  if (!recs.length) {
    toast('No records found for ' + no);
    return;
  }
  var p = prfPerson(no, recs);
  var row = function (l, v) {
      return v ? '<div class="prf-r"><span>' + esc(l) + '</span><b>' + v + '</b></div>' : '';
    },
    ov = document.createElement('div');
  ov.id = 'prfOv';
  ov.className = 'cds-ov';
  ov.innerHTML =
    '<div class="cds prf" role="dialog" aria-modal="true" aria-label="Client profile"><div class="cds-head"><h2>' +
    esc(p.name || 'Client') +
    '</h2><button type="button" class="cds-x" id="prfX" aria-label="Close">&times;</button></div><div class="cds-body">' +
    '<div class="prf-box"><h3>Details</h3>' +
    (edit
      ? '' +
        [
          ['name', 'Full name', 'text'],
          ['dob', 'Date of birth', 'date'],
          ['phone', 'Phone', 'tel'],
          ['email', 'Email', 'email'],
          ['address', 'Address', 'text']
        ]
          .map(function (f) {
            return (
              '<label class="f" style="margin-top:6px">' +
              f[1] +
              '<input data-prfe="' +
              f[0] +
              '" type="' +
              f[2] +
              '" value="' +
              esc(p[f[0]]) +
              '"></label>'
            );
          })
          .join('') +
        '<p class="muted" style="font-size:12px;margin:8px 0 0">Saving updates this person on every case they are on (' +
        recs.length +
        ').</p><div class="add" style="margin:10px 0 0"><button type="button" class="btn sm" id="prfSave">Save details</button><button type="button" class="btn ghost sm" id="prfCancel">Cancel</button></div>'
      : '' +
        row('Date of birth', p.dob ? esc(fd(p.dob)) : '') +
        row('Phone', p.phone ? esc(p.phone) + ' <span class="pl">' + plinks(p.phone) + '</span>' : '') +
        row('Email', p.email ? esc(p.email) + ' <span class="pl">' + elinks(p.email) + '</span>' : '') +
        row('Address', esc(p.address)) +
        '<div class="add" style="margin:10px 0 0"><button type="button" class="btn sm" id="prfEdit">Edit details</button><button type="button" class="btn sm" id="prfNew">New case for this client</button></div>') +
    '</div>' +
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
              return esc(a.name || '');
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
    if (t.closest('#prfEdit')) return prfOpen(no, true);
    if (t.closest('#prfCancel')) return prfOpen(no);
    if (t.closest('#prfSave')) {
      var v = {};
      ov.querySelectorAll('[data-prfe]').forEach(function (i) {
        v[i.getAttribute('data-prfe')] = i.value.trim();
      });
      if (!v.name) {
        toast('A name is needed');
        return;
      }
      var jobs = recs.map(function (c) {
        var ap = JSON.parse(JSON.stringify(c.applicants || []));
        ap.forEach(function (x) {
          if (x.cno === no)
            Object.keys(v).forEach(function (k) {
              x[k] = v[k];
            });
        });
        return patch(c.id, { applicants: ap });
      });
      Promise.all(jobs).then(function () {
        toast('Details saved on ' + plural(recs.length, 'case'));
        prfOpen(no);
      });
      return;
    }
    if (t.closest('#prfNew')) {
      prfClose();
      closeDrawer();
      startFrom(recs[0]);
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
