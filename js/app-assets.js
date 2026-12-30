'use strict';
/* MySimpleDesk app: Deleting uploads, documents for cars and the home, and the My Properties and Cars page.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* ---------- deleting uploads: the file moves to the storage's recycle bin and is taken off the record ---------- */
function binName() {
  var w = (window.CD_files && window.CD_files.where && window.CD_files.where()) || 'your storage';
  return w === 'Google Drive' ? 'Google Drive bin' : w + ' recycle bin';
}
/* resolves 'ok' (moved to the bin), 'none' (an old record with no file id), 'offline' or 'fail' (nothing was deleted) */
function fileDelete(fid) {
  if (!fid) return Promise.resolve('none');
  if (!window.CD_files || !window.CD_files.trash || !window.CD_files.can()) return Promise.resolve('offline');
  return window.CD_files.trash(fid).then(
    function () {
      return 'ok';
    },
    function (e) {
      return navigator.onLine === false || e instanceof TypeError || (e && e.renew) ? 'offline' : 'fail';
    }
  );
}
function delFailMsg(r) {
  return r === 'offline'
    ? 'Could not reach your file storage. Check you are online, then try Delete again.'
    : 'Could not delete the file. Try again.';
}
function delTell(r) {
  return r === 'ok'
    ? 'Deleted. The file is in your ' + binName() + ' if you need it back.'
    : 'Removed from the list. This file was added in an older version, so delete the file itself from your folder.';
}
/* ---------- documents for cars and the residential property: a folder in the person's own storage, like a rental property ---------- */
var DS_SLOTS = {
  car: [
    ['insurance', 'Insurance certificate', 'ins', 'Insurance renewal', 'insurance', ''],
    ['mot', 'MOT certificate', 'mot', 'MOT due', 'MOT', ''],
    ['tax', 'Road tax document', 'tax', 'Road tax due', 'road tax', ''],
    ['service', 'Service record', 'service', 'Service due', 'service', 'is due'],
    ['v5', 'V5C logbook', '', '', '', ''],
    ['other', 'Other document', '', '', '', '']
  ],
  home: [
    ['insurance', 'Home insurance certificate', 'insRenewal', 'Home insurance renewal', 'insurance', ''],
    ['boiler', 'Boiler service record', 'boilerDue', 'Boiler service due', 'boiler service', 'is due'],
    [
      'eicr',
      'Electrical (EICR) report',
      'eicrDue',
      'Electrical check due',
      'electrical safety report (EICR)',
      ''
    ],
    ['mortgage', 'Mortgage offer or statement', 'dealEnd', 'Mortgage deal ends', 'mortgage deal', ''],
    ['energy', 'Energy contract', 'energyEnd', 'Energy deal ends', 'energy contract', ''],
    ['phone', 'Phone contract', 'phoneEnd', 'Phone contract ends', 'phone contract', ''],
    ['broadband', 'Broadband contract', 'bbandEnd', 'Broadband contract ends', 'broadband contract', ''],
    ['other', 'Other document', '', '', '', '']
  ]
};
/* the sub-folder a saved document goes into, in the online drive and in the local folder alike: the same names in both places */
function docCat(key, label) {
  var t = (String(key || '') + ' ' + String(label || '')).toLowerCase();
  if (/receipt|invoice|bill\b/.test(t)) return 'Receipts';
  if (/insur|warrant|cover note/.test(t)) return 'Insurance';
  if (
    /tenancy|agreement|contract|lease|licen|deposit|inventory|mortgage|offer|energy|terms|quote|instruction/.test(
      t
    )
  )
    return 'Agreements and contracts';
  if (/passport|\bid\b|identity|right to rent|proof|reference|licence|kyc|aml|visa/.test(t))
    return 'ID and checks';
  if (/v5|logbook|\bmot\b|service|repair|maintenance|boiler service/.test(t)) return 'Service and vehicle';
  if (
    /certificate|cert\b|gas|eicr|electric|epc|safety|smoke|legionella|pat\b|survey|report|compliance|fire/.test(
      t
    )
  )
    return 'Certificates and reports';
  if (/photo|scan|image|picture/.test(t)) return 'Photos and scans';
  return 'Other documents';
}
function dsKind(id) {
  return id === '__home' ? 'home' : String(id).indexOf('__proj:') === 0 ? 'proj' : 'car';
}
function dsSubj(id) {
  if (id === '__home') return HOME && HOME.addr1 ? HOME : null;
  if (String(id).indexOf('__proj:') === 0) return pjSubj(String(id).slice(7));
  if (String(id).indexOf('__car:') === 0)
    return (
      carItems.filter(function (x) {
        return x.id === String(id).slice(6);
      })[0] || null
    );
  return null;
}
function dsPatch(id, up) {
  if (id === '__home') {
    homeWrite(Object.assign({}, HOME, up));
    return;
  }
  if (String(id).indexOf('__proj:') === 0) {
    pjPatch(String(id).slice(7), up);
    return;
  }
  var cid = String(id).slice(6);
  carSave(
    carItems.map(function (x) {
      return x.id === cid ? Object.assign({}, x, up) : x;
    })
  );
}
function dsRoot(id) {
  return id === '__home' ? 'Home' : dsKind(id) === 'proj' ? 'Projects' : 'Cars';
}
function dsFolder(id, s) {
  return (
    (s.folder && s.folder.name) ||
    (id === '__home'
      ? pfClean(String(s.addr1 || '').split(/[\n,]/)[0]) || 'My home'
      : dsKind(id) === 'proj'
        ? pfClean(s.name) || 'Project'
        : pfClean(carWho(s)) || 'Car')
  );
}
function dsTitle(id, s) {
  return id === '__home'
    ? 'Residential property · ' + short(s.addr1)
    : dsKind(id) === 'proj'
      ? 'Project · ' + (s.name || 'Untitled project')
      : 'Car · ' + carWho(s);
}
function dsBody(id) {
  var s = dsSubj(id);
  if (!s) return '<p class="muted">Not found.</p>';
  var fl = s.files || [],
    w = (window.CD_files && window.CD_files.where && window.CD_files.where()) || 'your file storage',
    slots = DS_SLOTS[dsKind(id)];
  var h =
    '<p class="dxsrc">' +
    esc(dsTitle(id, s)) +
    '. Saved in your ' +
    esc(w) +
    ': <b>' +
    esc(dsRoot(id)) +
    ' › ' +
    esc(dsFolder(id, s)) +
    '</b>' +
    (s.folder && s.folder.url
      ? ' · <a href="' + esc(s.folder.url) + '" target="_blank" rel="noopener">Open folder</a>'
      : '') +
    '</p>';
  slots.forEach(function (sl) {
    var mine = fl
      .filter(function (f) {
        return f.k === sl[0];
      })
      .slice()
      .reverse();
    h +=
      '<section class="dsslot"><div class="dshd"><b>' +
      esc(sl[1]) +
      '</b><span>' +
      (dzTouch()
        ? '<button type="button" style="' +
          DZ_BTN +
          '" data-dsup="' +
          esc(sl[0]) +
          '" data-dscam="1">Scan</button>'
        : '') +
      '<button type="button" style="' +
      DZ_BTN +
      '" data-dsup="' +
      esc(sl[0]) +
      '">Upload</button></span></div>' +
      mine
        .map(function (f) {
          return (
            '<div class="dsf"><span class="dsn"><a class="doclink" href="' +
            esc(f.url) +
            '" target="_blank" rel="noopener">' +
            esc(f.name) +
            '</a> <button type="button" class="btn ghost sm" data-dsshare="' +
            esc(f.id) +
            '" aria-label="Share ' +
            esc(f.name) +
            '">Share</button> <button type="button" class="btn ghost sm" data-dsdl="' +
            esc(f.id) +
            '" aria-label="Download ' +
            esc(f.name) +
            '">Download</button>' +
            (f.at ? '<small>Added ' + esc(fd(iso(new Date(f.at)))) + '</small>' : '') +
            '</span><button type="button" class="btn ghost sm danger" data-dsdel="' +
            esc(f.id) +
            '" aria-label="Delete ' +
            esc(f.name) +
            '">Delete</button></div>'
          );
        })
        .join('') +
      (sl[2] && !mine.length
        ? '<small class="muted">Upload it and we will read the date and set the reminder.</small>'
        : '') +
      '</section>';
  });
  return h;
}
/* the documents of one section: the ones saved under these kinds, each with Share, Download and Delete (the Add document button is in the section's heading) */
function secDocs(id, keys, subj) {
  var s = subj || dsSubj(id) || {},
    fl = (s.files || [])
      .filter(function (f) {
        return keys.indexOf(f.k) > -1;
      })
      .slice()
      .reverse();
  return (
    '<div class="secdocs" data-id="' +
    esc(id) +
    '"><div class="sdh">Documents</div>' +
    (fl.length
      ? fl
          .map(function (f) {
            return (
              '<div class="sdf"><span class="sdn"><a class="doclink" href="' +
              esc(f.url) +
              '" target="_blank" rel="noopener">' +
              esc(f.name) +
              '</a>' +
              (f.at ? ' <small class="muted">' + esc(fd(iso(new Date(f.at)))) + '</small>' : '') +
              '</span><span class="sda"><button type="button" class="btn ghost sm" data-dsshare="' +
              esc(f.id) +
              '" aria-label="Share ' +
              esc(f.name) +
              '">Share</button><button type="button" class="btn ghost sm" data-dsdl="' +
              esc(f.id) +
              '" aria-label="Download ' +
              esc(f.name) +
              '">Download</button><button type="button" class="btn ghost sm danger" data-dsdel="' +
              esc(f.id) +
              '" aria-label="Delete ' +
              esc(f.name) +
              '">Delete</button></span></div>'
            );
          })
          .join('')
      : '<small class="muted">No documents yet. Press Add document and we read the date from it.</small>') +
    '</div>'
  );
}
function dsDraw(id) {
  var b = $('#dsBody'),
    bi = $('#dsBodyIn');
  if (b && $('#dsOv') && $('#dsOv').getAttribute('data-id') === id) b.innerHTML = dsBody(id);
  if (bi && $('#dsInline') && $('#dsInline').getAttribute('data-id') === id) bi.innerHTML = dsBody(id);
}
function dsOpen(id) {
  if (!dsSubj(id)) return;
  var old = $('#dsOv');
  if (old) old.remove();
  var ov = document.createElement('div');
  ov.id = 'dsOv';
  ov.className = 'dxov';
  ov.setAttribute('data-id', id);
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-labelledby', 'dsT');
  ov.innerHTML =
    '<div class="dxbox dsbox"><div class="dshead"><h2 id="dsT">Documents</h2><button type="button" class="btn" data-dsclose="1">Done</button></div><div id="dsBody">' +
    dsBody(id) +
    '</div></div>';
  document.body.appendChild(ov);
  var kd = function (e) {
    if (e.key === 'Escape' && !$('#dxOv')) {
      ov.remove();
      document.removeEventListener('keydown', kd);
    }
  };
  document.addEventListener('keydown', kd);
}
function dsPick(id, k, cam) {
  if (!window.CD_files || !window.CD_files.can()) {
    toast('Could not reach your file storage. Check you are online, then try again.');
    return;
  }
  if (dzBusy) {
    toast('Still uploading the last file. Try again in a moment.');
    return;
  }
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.id = 'dsFile';
  inp.accept = cam
    ? 'image/*'
    : '.pdf,.jpg,.jpeg,.png,.heic,.webp,.doc,.docx,.xls,.xlsx,.txt,image/*,application/pdf';
  if (cam) inp.setAttribute('capture', 'environment');
  inp.style.display = 'none';
  var o = $('#dsFile');
  if (o) o.remove();
  document.body.appendChild(inp);
  inp.addEventListener('change', function () {
    var f = inp.files && inp.files[0];
    inp.remove();
    if (!f) return;
    /* a photo is scanned like every other photo in the app: cropped to the document and saved as one PDF, with a name */
    if (scIsImg(f)) {
      var sj = dsSubj(id),
        w = (window.CD_files && window.CD_files.where && window.CD_files.where()) || 'your storage';
      scOpen({
        files: [f],
        source: cam ? 'camera' : 'file',
        dest: w + ' › ' + dsRoot(id) + ' › ' + (sj ? dsFolder(id, sj) : ''),
        ask: k === 'other' ? 'Document name' : '',
        hint: 'For example: Boiler service 2026',
        done: function (pf, th, named) {
          dsSend(id, k, pf, !named);
        },
        fallback: function (pf) {
          dsSend(id, k, pf, cam);
        }
      });
    } else dsSend(id, k, f, cam);
  });
  inp.click();
}
function dsSend(id, k, file, cam) {
  var s = dsSubj(id);
  if (!s) return;
  if (!file.size) {
    toast('That file is empty.');
    return;
  }
  if (file.size > window.CD_files.max) {
    toast('That file is over 50 MB. Choose a smaller file.');
    return;
  }
  var slot = DS_SLOTS[dsKind(id)].filter(function (x) {
      return x[0] === k;
    })[0] || ['other', 'Other document', '', ''],
    oext = (/\.[A-Za-z0-9]{1,8}$/.exec(file.name) || [''])[0].toLowerCase(),
    folder = dsFolder(id, s),
    root = dsRoot(id),
    sent = null;
  dzBusy = true;
  toast('Uploading ' + (cam ? 'the photo' : file.name) + '…', true);
  rcPrep(file)
    .then(function (pp) {
      var blob = pp.blob,
        ext = pp.ext || oext,
        d = new Date(),
        z = function (n) {
          return String(n).padStart(2, '0');
        };
      sent = { blob: blob, name: file.name, type: blob.type || file.type || '' };
      var base = cam
        ? 'Photo ' + iso(TODAY) + ' ' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds())
        : pfClean(file.name.slice(0, file.name.length - oext.length), 100) || 'Document';
      var fname = k === 'other' || k === 'plans' ? base + ext : slot[1] + ' ' + iso(TODAY) + ext;
      if (
        (s.files || []).some(function (f) {
          return String(f.name).toLowerCase() === fname.toLowerCase();
        })
      )
        fname =
          fname.slice(0, fname.length - ext.length) +
          ' (added ' +
          z(d.getHours()) +
          z(d.getMinutes()) +
          z(d.getSeconds()) +
          ')' +
          ext;
      if (blob.size > window.CD_files.max) throw { big: true };
      return window.CD_files.upload(folder, fname, blob, docCat(k, slot[1]), root);
    })
    .then(
      function (res) {
        dzBusy = false;
        var cur = dsSubj(id) || s;
        var files = (cur.files || []).concat([
            {
              id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              k: k,
              name: res.name,
              url: res.url,
              fid: res.id,
              size: sent.blob.size,
              at: Date.now()
            }
          ]),
          up = { files: files };
        if (res.folder && res.folder.name && !(cur.folder && cur.folder.url)) up.folder = res.folder;
        dsPatch(id, up);
        toast('Uploaded to ' + root + ' › ' + folder);
        dsDraw(id);
        if (slot[0] !== 'v5' && dsKind(id) !== 'proj') dsAfter(id, slot, sent, res);
      },
      function (e) {
        Promise.resolve(e && e.bodyP)
          .catch(function () {})
          .then(function () {
            dzBusy = false;
            toast(e && e.big ? 'That file is over 50 MB. Choose a smaller file.' : dzErr(e));
          });
      }
    );
}
/* a car or home document: read it, and set the date and the reminder */
function dsAfter(id, slot, sent, res) {
  var ref = id === '__home' ? { t: 'home' } : { t: 'car', id: String(id).slice(6) },
    fld = slot[2];
  expAfter({
    ref: ref,
    sent: sent,
    fid: res && res.id,
    fname: res && res.name,
    kind: 'end',
    word: slot[4] || null,
    verb: slot[5] || '',
    field: fld,
    fieldLabel: slot[3],
    cur: (dsSubj(id) || {})[fld] || '',
    applyField: function (v) {
      var cur = dsSubj(id);
      if (!cur) return;
      var up = {};
      up[fld] = v;
      if (cur.remDone && cur.remDone[fld]) {
        var nr = Object.assign({}, cur.remDone);
        delete nr[fld];
        up.remDone = nr;
      }
      dsPatch(id, up);
    }
  });
}
document.addEventListener(
  'click',
  function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b;
    if ((b = t.closest('[data-dsopen]'))) {
      e.preventDefault();
      dsOpen(b.getAttribute('data-dsopen'));
      return;
    }
    var ov = t.closest('#dsOv,#dsInline,.secdocs');
    if (!ov) return;
    var id = ov.getAttribute('data-id');
    if (ov.id === 'dsOv' && (t.closest('[data-dsclose]') || t === ov)) {
      ov.remove();
      return;
    }
    if ((b = t.closest('[data-dsup]'))) {
      e.preventDefault();
      var k = b.getAttribute('data-dsup'),
        cam = b.hasAttribute('data-dscam');
      dsPick(id, k, cam);
      return;
    }
    if ((b = t.closest('[data-dsdl]'))) {
      var dlf = ((dsSubj(id) || {}).files || []).filter(function (x) {
        return x.id === b.getAttribute('data-dsdl');
      })[0];
      if (dlf) shrDownload({ name: dlf.name, file: dlf.name, fid: dlf.fid, url: dlf.url });
      return;
    }
    if ((b = t.closest('[data-dsshare]'))) {
      var shf = ((dsSubj(id) || {}).files || []).filter(function (x) {
        return x.id === b.getAttribute('data-dsshare');
      })[0];
      if (shf) shrOpen({ name: shf.name, file: shf.name, fid: shf.fid, url: shf.url });
      return;
    }
    if ((b = t.closest('[data-dsdel]'))) {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed');
        b.textContent = 'Delete?';
        return;
      }
      var fid = b.getAttribute('data-dsdel'),
        s = dsSubj(id),
        f =
          s &&
          (s.files || []).filter(function (x) {
            return x.id === fid;
          })[0];
      if (!f) return;
      toast('Deleting…', true);
      fileDelete(f.fid).then(function (r) {
        if (r === 'offline' || r === 'fail') {
          toast(delFailMsg(r));
          b.classList.remove('armed');
          b.textContent = 'Delete';
          return;
        }
        var cur = dsSubj(id) || s,
          up = {
            files: (cur.files || []).filter(function (x) {
              return x.id !== fid;
            })
          };
        if (
          f.fid &&
          (cur.expRems || []).some(function (r) {
            return r.fid === f.fid;
          })
        )
          up.expRems = cur.expRems.filter(function (r) {
            return r.fid !== f.fid;
          });
        dsPatch(id, up);
        dsDraw(id);
        toast(delTell(r) + (up.expRems ? ' Its reminder was removed too.' : ''));
      });
    }
  },
  true
);
/* ---------- My Properties and Cars: one list for the home, rental properties and cars ---------- */
var carItems = [],
  carPageId = '',
  CAR_F = [
    ['mot', 'MOT due'],
    ['ins', 'Insurance renewal'],
    ['tax', 'Road tax due'],
    ['service', 'Service due']
  ];
function carReg(c) {
  return String(c.reg || '')
    .toUpperCase()
    .trim();
}
/* the registration drawn like a UK number plate; a car without one shows its make and model as plain bold text */
function carPlate(c) {
  return carReg(c) ? '<span class="plate">' + esc(carReg(c)) + '</span>' : esc(carWho(c));
}
function carWho(c) {
  return carReg(c) || [c.make, c.model].filter(Boolean).join(' ') || 'Car';
}
function carEvents() {
  var out = [];
  carItems.forEach(function (c) {
    CAR_F.forEach(function (f) {
      var exp = c[f[0]];
      if (!exp || !/^\d{4}-\d{2}-\d{2}$/.test(exp) || expHas(c, f[0], exp)) return;
      out.push({
        date: remDue(c.remDone && c.remDone[f[0]], exp, 1),
        label: f[1] + ' ' + fd(exp),
        kind: 'review',
        id: '__car:' + c.id,
        who: 'Car · ' + carWho(c),
        key: f[0],
        rep: 1,
        exp: exp
      });
    });
    expItems(c, 'car').forEach(function (i) {
      out.push({
        date: i.date,
        label: i.label,
        kind: 'review',
        id: '__car:' + c.id,
        who: 'Car · ' + carWho(c) + ' · ' + i.sx,
        key: i.key,
        rep: 1,
        exp: i.exp
      });
    });
  });
  return out;
}
function carSave(items) {
  carItems = items;
  if (setCol)
    write('set-cars', function () {
      return setCol.doc('cars').set({ items: items, updatedAt: Date.now() });
    });
  if ((view === 'assets' || view === 'mycar') && !$('#carOv')) render();
  renderSide();
  renderRem();
  renderNav();
}
/* ---------- DVLA check: make, tax and MOT for a registration number (through our server, which holds the DVLA key and keeps nothing) ---------- */
var vehOnP = null;
function vehOn() {
  if (window.CD_DEMO) return Promise.resolve(true);
  if (!vehOnP)
    vehOnP = fetch('/api/vehicle', { cache: 'no-store' })
      .then(function (r) {
        return r.ok ? r.json() : { on: false };
      })
      .then(function (j) {
        return !!(j && j.on);
      })
      .catch(function () {
        return false;
      });
  return vehOnP;
}
/* a complete UK registration (the current style, or the older prefix and suffix styles), not one that is half typed */
function vehFull(r) {
  return (
    /^[A-Z]{2}[0-9]{2}[A-Z]{3}$/.test(r) ||
    /^[A-Z][0-9]{1,3}[A-Z]{3}$/.test(r) ||
    /^[A-Z]{3}[0-9]{1,3}[A-Z]$/.test(r)
  );
}
function vehNorm(reg) {
  return String(reg || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}
/* resolves to the DVLA's answer, or { err: 'bad' | 'notfound' | 'busy' | 'unavailable' } */
function vehLookup(reg) {
  reg = vehNorm(reg);
  if (!/^[A-Z0-9]{2,8}$/.test(reg)) return Promise.resolve({ err: 'bad' });
  if (window.CD_DEMO) {
    /* the demo and the tests: invented answers, nothing is sent anywhere */
    if (reg === 'NOTFOUND') return Promise.resolve({ err: 'notfound' });
    return Promise.resolve({
      ok: true,
      reg: reg,
      make: 'FORD',
      colour: 'BLUE',
      year: 2018,
      fuel: 'PETROL',
      taxStatus: reg === 'SORN1' ? 'SORN' : 'Taxed',
      taxDue: reg === 'SORN1' ? '' : addDays(iso(TODAY), 200),
      motStatus: 'Valid',
      motExpiry: addDays(iso(TODAY), 90)
    });
  }
  return fetch('/api/vehicle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reg: reg })
  }).then(
    function (r) {
      return r.json().then(
        function (j) {
          if (r.ok && j && j.ok) return j;
          return { err: r.status === 404 ? 'notfound' : r.status === 429 ? 'busy' : 'unavailable' };
        },
        function () {
          return { err: 'unavailable' };
        }
      );
    },
    function () {
      return { err: 'unavailable' };
    }
  );
}
function vehTitle(w) {
  return String(w || '')
    .toLowerCase()
    .replace(/\b[a-z]/g, function (x) {
      return x.toUpperCase();
    });
}
/* what the DVLA said, in plain words */
/* the official GOV.UK page where anyone can look up a vehicle's full MOT history (it asks for the registration there) */
function motLink() {
  return '<a class="vehlink" href="https://www.gov.uk/check-mot-history" target="_blank" rel="noopener noreferrer">Check the MOT history on GOV.UK &#8599;</a>';
}
function vehLines(v) {
  var out = [],
    who = [vehTitle(v.make), vehTitle(v.colour), v.year, vehTitle(v.fuel)].filter(Boolean).join(' · ');
  if (who) out.push(who);
  out.push(
    'Road tax: <b>' +
      esc(v.taxStatus || 'no details') +
      '</b>' +
      (v.taxDue ? ', due ' + esc(fd(v.taxDue)) : '')
  );
  out.push(
    'MOT: <b>' +
      esc(v.motStatus || 'no details') +
      '</b>' +
      (v.motExpiry
        ? ', expires ' + esc(fd(v.motExpiry))
        : v.motStatus === 'Valid'
          ? ' (the DVLA gave no date)'
          : '')
  );
  out.push(motLink());
  return out;
}
var VEH_ERR = {
  bad: 'Type the registration first, for example AB12 CDE.',
  notfound: 'The DVLA has no car with that registration. Check it and try again.',
  busy: 'The DVLA is busy. Try again in a minute.',
  unavailable: 'The DVLA could not be reached just now. You can still add the dates yourself.'
};
/* the DVLA's answer kept with the car, shown beside it */
function vehKeep(v) {
  return {
    at: Date.now(),
    make: v.make || '',
    colour: v.colour || '',
    year: v.year || null,
    fuel: v.fuel || '',
    taxStatus: v.taxStatus || '',
    taxDue: v.taxDue || '',
    motStatus: v.motStatus || '',
    motExpiry: v.motExpiry || ''
  };
}
/* the car page shows its Check again button only when the DVLA lookup is switched on */
function carVehShow() {
  vehOn().then(function (on) {
    var b = $('#carVehBox');
    if (on && b) b.hidden = false;
  });
}
/* one short line on the car's row in the list */
function carDvlaRow(c) {
  var v = c && c.dvla;
  return v
    ? '<small class="dvlarow">Tax: ' +
        esc(v.taxStatus || 'no details') +
        ' · MOT: ' +
        esc(v.motStatus || 'no details') +
        '</small>'
    : '';
}
function carDvlaHtml(c) {
  var v = c && c.dvla;
  if (!v) return c && c.reg ? '<p class="dvla">' + motLink() + '</p>' : '';
  var bad = /sorn|not taxed|untaxed/i.test(v.taxStatus || ''),
    motBad = /not valid/i.test(v.motStatus || '');
  return (
    '<p class="dvla">' +
    '<span class="aschip' +
    (bad ? ' bad' : '') +
    '">Tax: ' +
    esc(v.taxStatus || 'no details') +
    '</span><span class="aschip' +
    (motBad ? ' bad' : '') +
    '">MOT: ' +
    esc(v.motStatus || 'no details') +
    '</span>' +
    '<small class="muted"> Checked with the DVLA ' +
    esc(fd(iso(new Date(v.at || Date.now())))) +
    '</small><br>' +
    motLink() +
    '</p>'
  );
}
function carOpen(id) {
  var c = id
    ? carItems.filter(function (x) {
        return x.id === id;
      })[0]
    : null;
  if (id && !c) return;
  c = c || {};
  var old = $('#carOv');
  if (old) old.remove();
  var ov = document.createElement('div');
  ov.id = 'carOv';
  ov.className = 'dxov';
  document.body.appendChild(ov);
  var dt = function (k, l, extra) {
    return (
      '<label class="dxf">' +
      l +
      '<input id="car-' +
      k +
      '" type="date" value="' +
      esc(c[k] || '') +
      '"></label>' +
      (extra || '')
    );
  };
  ov.innerHTML =
    '<form class="dxbox" id="carForm" role="dialog" aria-modal="true" aria-labelledby="carT" novalidate><h2 id="carT">' +
    (id ? 'Edit car' : 'Add a car') +
    '</h2>' +
    '<label class="dxf">Registration<input id="car-reg" maxlength="12" autocomplete="off" style="text-transform:uppercase" placeholder="For example: AB12 CDE" value="' +
    esc(c.reg || '') +
    '"></label>' +
    '<div id="carVehRow" hidden style="margin:-6px 0 12px"><button type="button" class="btn ghost sm" id="carVeh">Check with DVLA</button> <span class="muted" style="font-size:12px">Done by itself once the full registration is typed. It fills in the make, road tax and MOT dates.</span><div id="carVehRes" role="status" aria-live="polite" class="vehres" hidden></div></div>' +
    '<div class="carrow"><label class="dxf">Make<input id="car-make" maxlength="40" autocomplete="off" placeholder="Ford" value="' +
    esc(c.make || '') +
    '"></label><label class="dxf">Model<input id="car-model" maxlength="40" autocomplete="off" placeholder="Focus" value="' +
    esc(c.model || '') +
    '"></label></div>' +
    '<p class="dxnote" style="margin:0 0 10px">We remind you a month before each date. Leave any you do not need empty.</p>' +
    dt('mot', 'MOT due') +
    dt(
      'ins',
      'Insurance renewal',
      '<p class="dxo" style="margin:-6px 0 12px"><button type="button" class="btn ghost sm" id="carRead">Read the date from an insurance document</button> <input type="file" id="carFile" accept=".pdf,image/*" hidden> <span class="muted" style="font-size:12px">Read on this device. Nothing is sent anywhere.</span></p>'
    ) +
    dt('tax', 'Road tax due') +
    dt('service', 'Service due') +
    (id
      ? '<p class="dxo" style="margin:0 0 12px"><button type="button" class="btn ghost sm" data-dsopen="__car:' +
        esc(id) +
        '">Documents' +
        ((c.files || []).length ? ' (' + (c.files || []).length + ')' : '') +
        '</button> <span class="muted" style="font-size:12px">Insurance, MOT, service and logbook.</span></p>'
      : '<p class="dxnote" style="margin:0 0 12px">After you add the car, press <b>Documents</b> on its row to upload its insurance, MOT and other papers.</p>') +
    '<p id="carErr" role="alert" class="dxerr"></p><div class="dxbtns"><button type="submit" class="btn">' +
    (id ? 'Save changes' : 'Add car') +
    '</button><button type="button" class="btn ghost" id="carX">Cancel</button></div></form>';
  var close = function () {
      ov.remove();
      document.removeEventListener('keydown', kd);
    },
    kd = function (e) {
      if (e.key === 'Escape' && !$('#dxOv')) close();
    };
  document.addEventListener('keydown', kd);
  setTimeout(function () {
    /* focus the first box, unless the person has already started in another one */
    var ae = document.activeElement;
    if (ae && ae !== document.body && ov.contains(ae)) return;
    try {
      $('#car-reg').focus();
    } catch (e) {}
  }, 30);
  $('#carX').onclick = close;
  /* Check with DVLA: fills the make and the MOT and tax dates, and keeps what the DVLA said with the car */
  var veh = c.dvla || null,
    vehReg = carReg(c);
  vehOn().then(function (on) {
    if (on && $('#carVehRow')) $('#carVehRow').hidden = false;
  });
  var vehRun = function () {
    var res = $('#carVehRes'),
      bt = $('#carVeh');
    if (!res) return;
    res.hidden = false;
    res.textContent = 'Checking with the DVLA…';
    if (bt) bt.disabled = true;
    vehLookup(($('#car-reg') || {}).value).then(function (v) {
      if (bt) bt.disabled = false;
      if (!$('#carVehRes')) return;
      if (!v.ok) {
        veh = null;
        res.innerHTML = '<span class="vehbad">' + esc(VEH_ERR[v.err] || VEH_ERR.unavailable) + '</span>';
        return;
      }
      veh = vehKeep(v);
      vehReg = vehNorm(($('#car-reg') || {}).value);
      var fill = function (k, val) {
        var e = $('#car-' + k);
        if (e && val) e.value = val;
      };
      if (!($('#car-make') || {}).value) fill('make', vehTitle(v.make));
      fill('mot', v.motExpiry);
      fill('tax', v.taxDue);
      res.innerHTML =
        '<b>The DVLA says:</b><br>' +
        vehLines(v).join('<br>') +
        '<br><span class="muted">Make, MOT and road tax dates are filled in below. Check them and press Save.</span>';
    });
  };
  $('#carVeh').onclick = vehRun;
  /* the car is checked by itself, a moment after a complete registration has been typed or pasted (not while it is half typed),
     and only once for each registration. The button stays for checking again. */
  var vehLast = vehReg,
    vehTimer = 0,
    vehAuto = function () {
      clearTimeout(vehTimer);
      var r = vehNorm(($('#car-reg') || {}).value);
      if (!vehFull(r) || r === vehReg || r === vehLast) return;
      vehTimer = setTimeout(function () {
        var now = vehNorm(($('#car-reg') || {}).value);
        if (now !== r) return;
        vehOn().then(function (on) {
          if (on && $('#car-reg') && vehNorm($('#car-reg').value) === r) {
            vehLast = r;
            vehRun();
          }
        });
      }, 700);
    };
  $('#car-reg').addEventListener('input', vehAuto);
  $('#car-reg').addEventListener('change', vehAuto);
  $('#carRead').onclick = function () {
    $('#carFile').click();
  };
  $('#carFile').onchange = function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    var pdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name),
      go = function (b) {
        dxAsk({
          title: 'Insurance renewal date',
          label: 'Insurance renewal',
          kind: 'end',
          blob: b,
          isPdf: pdf,
          cur: ($('#car-ins') || {}).value || '',
          apply: function (v) {
            var i = $('#car-ins');
            if (i) i.value = v;
          }
        });
      };
    if (pdf) go(f);
    else
      rcPrep(f).then(
        function (pp) {
          go(pp.blob);
        },
        function () {
          go(f);
        }
      );
  };
  $('#carForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var g = function (k) {
        return (($('#car-' + k) || {}).value || '').trim();
      },
      er = $('#carErr');
    var reg = g('reg').toUpperCase(),
      make = g('make'),
      model = g('model');
    if (!reg && !make && !model) {
      er.textContent = 'Add the registration, or the make and model.';
      $('#car-reg').focus();
      return;
    }
    var nc = {
      id: c.id || 'car' + uid() + Date.now().toString(36),
      reg: reg,
      make: make,
      model: model,
      remDone: Object.assign({}, c.remDone || {})
    };
    /* what the DVLA said stays with the car while its registration is the one that was checked */
    if (veh && vehNorm(reg) === (vehReg || vehNorm(c.reg))) nc.dvla = veh;
    CAR_F.forEach(function (f) {
      var v = g(f[0]);
      nc[f[0]] = v;
      if (c[f[0]] !== v) delete nc.remDone[f[0]];
    });
    close();
    carSave(
      id
        ? carItems.map(function (x) {
            return x.id === id ? nc : x;
          })
        : carItems.concat([nc])
    );
    toast(id ? 'Saved' : 'Car added');
  });
}
function asChips(c, ks, t) {
  return ks
    .map(function (f) {
      var d = c[f[0]];
      return d && /^\d{4}-\d{2}-\d{2}$/.test(d)
        ? '<span class="aschip' +
            (d < t ? ' bad' : diff(d) <= 14 ? ' soon' : diff(d) <= 60 ? ' warn' : '') +
            '">' +
            esc(f[1].replace(/ (due|renewal)$/, '')) +
            ' ' +
            esc(fd(d)) +
            (d < t ? ' · expired' : '') +
            '</span>'
        : '';
    })
    .join('');
}
/* the suggested next step for each date on a car */
var CAR_SUG = {
  mot: ['MOT', 'is due', 'ran out', 'Book your MOT test.', 'Your MOT has run out. Book a test now.'],
  tax: ['Road tax', 'is due', 'was due', 'Renew your road tax.', 'Renew your road tax now.'],
  ins: [
    'Car insurance',
    'renews',
    'renewal date passed',
    'Check your renewal price and compare quotes before it renews.',
    'Check you are still covered and renew it now.'
  ],
  service: ['Service', 'is due', 'was due', 'Book your service.', 'Book your service now.']
};
/* one car on its own page, in one column: about the car, then MOT, road tax, insurance and service, each with its date, a suggestion and an Add document button, then all its documents */
function carPageHTML() {
  var c = carItems.filter(function (x) {
    return x.id === carPageId;
  })[0];
  if (!c) {
    view = 'assets';
    return assetsHTML();
  }
  var id = '__car:' + c.id,
    t = iso(TODAY),
    v = c.dvla || null,
    row = function (l, val) {
      return val ? '<div class="hrow"><span>' + esc(l) + '</span><b>' + val + '</b></div>' : '';
    },
    chip = function (d) {
      return d && /^\d{4}-\d{2}-\d{2}$/.test(d)
        ? '<span class="chip ' + etone(d) + '">' + esc(fd(d)) + (d < t ? ' · expired' : '') + '</span>'
        : '<span class="muted">Not added</span>';
    },
    card = function (title, body, btn, col) {
      return (
        '<section class="hcard hc ' +
        (col || 'hc1') +
        '"><div class="hcardhd"><h3>' +
        esc(title) +
        '</h3>' +
        (btn || '') +
        '</div>' +
        body +
        '</section>'
      );
    },
    addDoc = function (slot, label) {
      return (
        '<button type="button" class="btn sm" data-cardoc="' +
        esc(slot) +
        '">' +
        esc(label || 'Add document') +
        '</button>'
      );
    },
    dated = function (key, label, slot, sug, col, keys) {
      return card(
        label,
        dateSug(c[key], CAR_SUG[key]) + row(sug || label, chip(c[key])) + secDocs(id, keys, c),
        slot ? addDoc(slot) : '',
        col
      );
    };
  return (
    '<div class="pagehead"><h1>' +
    carPlate(c) +
    '</h1><button type="button" class="btn backbtn" data-asback="1">&larr; Back to My Properties and Cars</button></div>' +
    '<div class="homegrid">' +
    card(
      'About your car',
      row('Make and model', esc([c.make, c.model].filter(Boolean).join(' '))) +
        (v
          ? row('Colour', esc(vehTitle(v.colour))) +
            row('Year', esc(v.year || '')) +
            row('Fuel', esc(vehTitle(v.fuel)))
          : '') +
        carDvlaHtml(c) +
        secDocs(id, ['v5', 'other'], c),
      '<span><button type="button" class="btn sm" data-cardoc="v5">Add document</button> <button type="button" class="btn ghost sm" data-ascar="' +
        esc(c.id) +
        '">Edit details and dates</button> <span id="carVehBox" hidden><button type="button" class="btn ghost sm" data-ascarveh="' +
        esc(c.id) +
        '">Check with DVLA again</button></span> <button type="button" class="btn ghost sm danger" data-ascardel="' +
        esc(c.id) +
        '">Delete</button></span>',
      'hc1'
    ) +
    dated('mot', 'MOT', 'mot', 'MOT due', 'hc4', ['mot']) +
    dated('tax', 'Road tax', 'tax', 'Road tax due', 'hc5', ['tax']) +
    dated('ins', 'Insurance', 'insurance', 'Insurance renewal', 'hc2', ['insurance']) +
    dated('service', 'Service', 'service', 'Service due', 'hc3', ['service']) +
    '</div>'
  );
}
/* a home owner: the home owner / landlord kind of work with no rental properties yet */
function isHomeOnly() {
  return (
    !!T.tenancyMode &&
    loaded &&
    !(casesAll || []).some(function (c) {
      return c.stage !== 'lost';
    })
  );
}
/* the home owner's first screen: the next dates, and a short list of things to set up */
var HOME_STEPS = [
  ['addr1', 'Add your address'],
  ['dealEnd', 'Add when your mortgage deal ends'],
  ['insRenewal', 'Add your home insurance renewal date'],
  ['boiler', 'Add when your boiler was last serviced']
];
function homeSteps() {
  var h = HOME || {};
  return HOME_STEPS.filter(function (x) {
    /* no mortgage deal to record for someone who owns outright or rents */
    return !(x[0] === 'dealEnd' && (h.ownership === 'Owned outright' || h.ownership === 'Renting'));
  }).map(function (x) {
    return { k: x[0], l: x[1], done: !!homeV(h, x[0]) };
  });
}
function homeStartHtml(t) {
  var steps = homeSteps(),
    left = steps.filter(function (x) {
      return !x.done;
    }),
    out = '';
  if (left.length) {
    out +=
      '<section class="ass ashs" aria-labelledby="ashH"><h2 id="ashH">Set up your home <small class="muted">(' +
      (steps.length - left.length) +
      ' of ' +
      steps.length +
      ' done)</small></h2><p class="muted astip" style="margin-bottom:6px">It takes a couple of minutes. You will be reminded before each date.</p>' +
      steps
        .map(function (x) {
          return (
            '<button type="button" class="asrow ashstep' +
            (x.done ? ' done' : '') +
            '" data-hstep="' +
            esc(x.k) +
            '"><span class="asic" aria-hidden="true">' +
            (x.done ? '&#9989;' : '&#9744;') +
            '</span><span class="astx"><b>' +
            esc(x.l) +
            '</b></span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>'
          );
        })
        .join('') +
      '</section>';
  }
  var ev = HOME && HOME.addr1 ? homeEvents() : [];
  ev = ev
    .filter(function (e) {
      return e.exp;
    })
    .sort(function (a, b) {
      return a.exp < b.exp ? -1 : 1;
    })
    .slice(0, 4);
  if (ev.length)
    out +=
      '<section class="ass" aria-labelledby="ashN"><h2 id="ashN">Coming up</h2>' +
      ev
        .map(function (e) {
          var d = diff(e.exp);
          return (
            '<button type="button" class="asrow" data-asopen="res"><span class="astx"><b>' +
            esc(e.label.replace(/ \d{1,2} [A-Za-z]{3} \d{4}$/, '')) +
            '</b><small>' +
            esc(fd(e.exp)) +
            '</small></span><span class="chip aschip ' +
            etone(e.exp) +
            '">' +
            esc(d < 0 ? Math.abs(d) + ' days ago' : d === 0 ? 'today' : 'in ' + d + ' days') +
            '</span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>'
          );
        })
        .join('') +
      '</section>';
  return out;
}
function assetsHTML() {
  var t = iso(TODAY),
    hasHome = !!(HOME && HOME.addr1),
    landlordOther = !T.tenancyMode && (TRADES || []).indexOf('landlord') > -1;
  /* someone with no rental properties is a home owner: the page leads with their home, not with an empty landlord table */
  var homeOnly = isHomeOnly();
  var h =
    '<div class="pagehead"><h1>' +
    (homeOnly ? 'My home' : 'My Properties and Cars') +
    '</h1><div class="asadd"><button type="button" class="btn" id="asAdd" aria-haspopup="true" aria-expanded="false" aria-controls="asMenu">Add</button>' +
    '<div id="asMenu" class="asmenu" role="menu" hidden><button type="button" role="menuitem" data-asnew="res">Residential Property</button><button type="button" role="menuitem" data-asnew="inv">Investment Property</button><button type="button" role="menuitem" data-asnew="car">Car</button></div></div></div><div class="aswrap">';
  var due = function (c, ks) {
    return asChips(c, ks, t);
  };
  if (homeOnly) h += homeStartHtml(t);
  /* residential property */
  /* a home owner who has not added the home yet sees the "Set up your home" list above instead */
  if (!(homeOnly && !hasHome)) {
    h += '<section class="ass" aria-labelledby="asH1"><h2 id="asH1">Residential property</h2>';
    if (hasHome) {
      var hev = homeEvents().sort(function (a, b) {
        return a.date < b.date ? -1 : 1;
      })[0];
      h +=
        '<button type="button" class="asrow" data-asopen="res"><span class="asic" aria-hidden="true">&#127968;</span><span class="astx"><b>' +
        esc(short(HOME.addr1)) +
        '</b><small>' +
        (hev
          ? esc(hev.label) + (hev.exp < t ? ' · overdue' : '')
          : 'Open to add insurance, mortgage and service dates') +
        '</small></span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>';
    } else
      h +=
        '<p class="muted astip">None yet. Press <b>Add</b>, then <b>Residential Property</b>, to keep your own home’s insurance, mortgage, boiler and energy dates.</p>';
    h += '</section>';
  }
  /* building work on the home or a rental */
  h += pjSection();
  /* cars */
  h += '<section class="ass" aria-labelledby="asH2"><h2 id="asH2">Cars</h2>';
  if (carItems.length)
    h += carItems
      .slice()
      .sort(function (a, b) {
        return carWho(a).localeCompare(carWho(b));
      })
      .map(function (c) {
        return (
          '<button type="button" class="asrow" data-ascarpage="' +
          esc(c.id) +
          '"><span class="asic" aria-hidden="true">&#128663;</span><span class="astx"><b>' +
          carPlate(c) +
          '</b>' +
          (carReg(c) && (c.make || c.model)
            ? '<small>' + esc([c.make, c.model].filter(Boolean).join(' ')) + '</small>'
            : '') +
          '<span class="aschips">' +
          (due(c, CAR_F) || '<small>No dates added yet</small>') +
          '</span>' +
          carDvlaRow(c) +
          '</span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>'
        );
      })
      .join('');
  else
    h +=
      '<p class="muted astip">None yet. Press <b>Add</b>, then <b>Car</b>, to be reminded about the MOT, insurance, road tax and service.</p>';
  h += '</section>';
  /* investment properties */
  if (homeOnly)
    h +=
      '<section class="ass" aria-labelledby="asH3"><h2 id="asH3">Do you let out a property?</h2><p class="muted astip" style="margin-bottom:10px">Landlords can add rental properties here: tenants, rent, and gas, electrical and EPC dates.</p><button type="button" class="btn ghost" id="hoRental" data-asnew="inv">Add a rental property</button></section>';
  else if (T.tenancyMode)
    h += '<section class="ass asinv" aria-label="Investment properties">' + casesHTML(true) + '</section>';
  else if (landlordOther)
    h +=
      '<section class="ass" aria-labelledby="asH3"><h2 id="asH3">Investment properties</h2><button type="button" class="asrow" data-asinv="open"><span class="asic" aria-hidden="true">&#127969;</span><span class="astx"><b>Your rental properties are in your Landlord view</b><small>Open it to see them or add one</small></span><span class="asgo" aria-hidden="true">&rsaquo;</span></button></section>';
  return h + '</div>';
}
/* a step in "Set up your home": open the home form with that box ready to type in */
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('[data-hstep]') : null;
  if (!b) return;
  var k = b.getAttribute('data-hstep');
  homeOpen();
  setTimeout(function () {
    var f = $('#hm-' + k);
    if (f) {
      try {
        f.scrollIntoView({ block: 'center' });
      } catch (x) {}
      f.focus();
    }
  }, 120);
});
document.addEventListener(
  'click',
  function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b,
      m = $('#asMenu'),
      ab = $('#asAdd');
    if (m && !m.hidden && !t.closest('.asadd')) {
      m.hidden = true;
      if (ab) ab.setAttribute('aria-expanded', 'false');
    }
    if ((b = t.closest('#asAdd'))) {
      var open = m.hidden;
      m.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      if (open) {
        var f = m.querySelector('button');
        if (f) f.focus();
      }
      return;
    }
    if ((b = t.closest('[data-asnew]'))) {
      var k = b.getAttribute('data-asnew');
      if (m) m.hidden = true;
      if (ab) ab.setAttribute('aria-expanded', 'false');
      if (k === 'car') {
        carOpen(null);
        return;
      }
      if (k === 'res') {
        if (HOME && HOME.addr1) {
          toast('This is your residential property. Opening it.');
          view = 'myhome';
          render();
          window.scrollTo(0, 0);
        } else homeOpen();
        return;
      }
      if (k === 'inv') {
        if (T.tenancyMode) {
          qaOpen();
          return;
        }
        if ((TRADES || []).indexOf('landlord') > -1) {
          switchTrade('landlord');
          view = 'assets';
          render();
          setTimeout(qaOpen, 250);
          return;
        }
        toast('Investment properties are for landlords. Add Landlord to your trades first.');
        if (window.CD_openTrade) window.CD_openTrade();
        return;
      }
    }
    if (t.closest('[data-asopen="res"]')) {
      view = 'myhome';
      render();
      window.scrollTo(0, 0);
      return;
    }
    if ((b = t.closest('[data-ascarpage]'))) {
      carPageId = b.getAttribute('data-ascarpage');
      view = 'mycar';
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (t.closest('[data-asinv="open"]')) {
      switchTrade('landlord');
      view = 'assets';
      render();
      window.scrollTo(0, 0);
      return;
    }
    if ((b = t.closest('[data-cardoc]'))) {
      dsPick('__car:' + carPageId, b.getAttribute('data-cardoc'), false);
      return;
    }
    if ((b = t.closest('[data-hmadd]'))) {
      homeAddDoc(b.getAttribute('data-hmadd'));
      return;
    }
    if ((b = t.closest('[data-ascarveh]'))) {
      var vid = b.getAttribute('data-ascarveh'),
        vc = carItems.filter(function (x) {
          return x.id === vid;
        })[0];
      if (vc) {
        b.disabled = true;
        toast('Checking with the DVLA…');
        vehLookup(vc.reg).then(function (v) {
          b.disabled = false;
          if (!v.ok) {
            toast(VEH_ERR[v.err] || VEH_ERR.unavailable);
            return;
          }
          var nc = Object.assign({}, vc, { dvla: vehKeep(v), remDone: Object.assign({}, vc.remDone || {}) });
          if (!vc.make && v.make) nc.make = vehTitle(v.make);
          [
            ['mot', v.motExpiry],
            ['tax', v.taxDue]
          ].forEach(function (f) {
            if (f[1] && f[1] !== vc[f[0]]) {
              nc[f[0]] = f[1];
              delete nc.remDone[f[0]];
            }
          });
          carSave(
            carItems.map(function (x) {
              return x.id === vid ? nc : x;
            })
          );
          toast('Updated from the DVLA');
        });
      }
      return;
    }
    if ((b = t.closest('[data-ascar]'))) {
      carOpen(b.getAttribute('data-ascar'));
      return;
    }
    if ((b = t.closest('[data-ascardel]'))) {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed');
        b.textContent = 'Delete?';
        return;
      }
      var id = b.getAttribute('data-ascardel'),
        dc = carItems.filter(function (x) {
          return x.id === id;
        })[0];
      if (
        dc &&
        (dc.files || []).length &&
        !confirm(
          'This car has ' +
            dc.files.length +
            ' uploaded document' +
            (dc.files.length === 1 ? '' : 's') +
            '. They stay in your Cars folder unless you delete them first. Delete the car anyway?'
        )
      ) {
        b.classList.remove('armed');
        b.textContent = 'Delete';
        return;
      }
      carSave(
        carItems.filter(function (x) {
          return x.id !== id;
        })
      );
      if (view === 'mycar') {
        view = 'assets';
        render();
        window.scrollTo(0, 0);
      }
      toast('Deleted');
      return;
    }
    if (t.closest('[data-asback]')) {
      view = 'assets';
      render();
      window.scrollTo(0, 0);
    }
  },
  true
);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    var m = $('#asMenu');
    if (m && !m.hidden) {
      m.hidden = true;
      var ab = $('#asAdd');
      if (ab) {
        ab.setAttribute('aria-expanded', 'false');
        ab.focus();
      }
    }
  }
});

/* ---------- My Records and Receipts: receipts and records the person photographs or uploads, each with a name. They go into
   their own OneDrive or Google Drive, in Records and Receipts › Receipts or Records. The app keeps only the list (name, date, link). ---------- */
var mrItems = [],
  mrQuery = '',
  mrEdit = null,
  mrFilter = 'all',
  mrKind = 'receipt',
  mrBusy = false,
  mrPend = null;
var MR_ROOT = 'Records and Receipts';
function mrSave(items) {
  mrItems = items;
  if (typeof setCol !== 'undefined' && setCol)
    write('set-myrecords', function () {
      return setCol.doc('myrecords').set({ items: items, updatedAt: Date.now() });
    });
  if (view === 'myrecords' && !$('#mrNameOv') && !$('#scOv')) render();
}
function mrSize(n) {
  n = +n || 0;
  return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
}
function mrFolder(kind) {
  return kind === 'record' ? 'Records' : 'Receipts';
}
function mrDest(kind) {
  var w = (window.CD_files && window.CD_files.where && window.CD_files.where()) || 'your storage';
  return w + ' › ' + MR_ROOT + ' › ' + mrFolder(kind);
}
/* the list itself (kept apart so typing in the search box can redraw just the list and keep the cursor where it is) */
function mrMatch(x) {
  var words = String(mrQuery || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return true;
  var t = (String(x.name || '') + ' ' + String(x.note || '')).toLowerCase();
  return words.every(function (w) {
    return t.indexOf(w) > -1;
  });
}
function mrBody(all, list) {
  return list.length
    ? '<ul class="mrlist">' +
        list
          .map(function (x) {
            if (mrEdit === x.id)
              return (
                '<li class="mredit"><div class="mrmain"><label class="f" style="margin:0 0 8px">Name<input id="mrEdit" type="text" maxlength="80" autocomplete="off" value="' +
                esc(x.name || '') +
                '"></label><label class="f" style="margin:0">Notes<textarea id="mrNote" rows="3" maxlength="500" placeholder="For example: paid by card, for the boiler repair at 12 Oak Road">' +
                esc(x.note || '') +
                '</textarea></label></div><div class="mract"><button type="button" class="btn sm" data-mrsave="' +
                esc(x.id) +
                '">Save</button><button type="button" class="btn ghost sm" data-mrcancel="1">Cancel</button></div></li>'
              );
            return (
              '<li><div class="mrmain"><span class="mrtitle"><b>' +
              esc(x.name || 'Untitled') +
              '</b><button type="button" class="btn ghost sm" data-mrshare="' +
              esc(x.id) +
              '">Share</button><button type="button" class="btn ghost sm" data-mrdl="' +
              esc(x.id) +
              '">Download</button></span><span class="muted">' +
              (x.kind === 'record' ? 'Record' : 'Receipt') +
              ' · ' +
              esc(fd(x.date || iso(TODAY))) +
              (x.size ? ' · ' + mrSize(x.size) : '') +
              '</span>' +
              (x.note
                ? '<span class="mrnote">' + esc(x.note) + '</span>'
                : '<button type="button" class="lnk mraddnote" data-mredit="' +
                  esc(x.id) +
                  '" data-mrfocus="note">+ Add a note</button>') +
              '</div><div class="mract">' +
              (x.url
                ? '<a class="btn ghost sm" href="' +
                  esc(x.url) +
                  '" target="_blank" rel="noopener noreferrer">View</a>'
                : '') +
              '<button type="button" class="btn ghost sm" data-mredit="' +
              esc(x.id) +
              '">Edit</button><button type="button" class="btn ghost sm" data-mrrm="' +
              esc(x.id) +
              '">Delete</button></div></li>'
            );
          })
          .join('') +
        '</ul>'
    : '<p class="muted" style="margin:14px 2px">' +
        (all.length
          ? mrQuery
            ? 'No match for “' +
              esc(mrQuery) +
              '”. <button type="button" class="lnk" data-mrclear="1">Clear the search</button>'
            : 'Nothing in this list yet.'
          : 'Nothing saved yet. Press Scan or Upload to add your first one.') +
        '</p>';
}
function mrHtml() {
  var all = mrItems.slice().sort(function (a, b) {
      return (b.at || 0) - (a.at || 0);
    }),
    n = {
      all: all.length,
      receipt: all.filter(function (x) {
        return x.kind !== 'record';
      }).length,
      record: all.filter(function (x) {
        return x.kind === 'record';
      }).length
    },
    list = all
      .filter(function (x) {
        return mrFilter === 'all' || (mrFilter === 'record') === (x.kind === 'record');
      })
      .filter(mrMatch),
    w = (window.CD_files && window.CD_files.where && window.CD_files.where()) || 'your file storage',
    flt = function (k, l) {
      return (
        '<button type="button" class="btn ' +
        (mrFilter === k ? '' : 'ghost ') +
        'sm" data-mrf="' +
        k +
        '"' +
        (mrFilter === k ? ' aria-pressed="true"' : ' aria-pressed="false"') +
        '>' +
        l +
        ' (' +
        n[k] +
        ')</button>'
      );
    };
  return (
    '<div class="pagehead"><h1>My Records and Receipts</h1><span class="muted">Photograph or upload a receipt or a record, and give it a name</span></div>' +
    '<section class="mrbox"><div class="mradd"><label class="f">What is it?<select id="mrKind"><option value="receipt"' +
    (mrKind === 'receipt' ? ' selected' : '') +
    '>Receipt</option><option value="record"' +
    (mrKind === 'record' ? ' selected' : '') +
    '>Record</option></select></label>' +
    (dzTouch() ? '<button type="button" class="btn" data-mrcam="1">Scan</button>' : '') +
    '<button type="button" class="btn' +
    (dzTouch() ? ' ghost' : '') +
    '" data-mrup="1">Upload a photo or file</button></div>' +
    '<p class="muted" style="margin:10px 0 0;font-size:12.5px">Saved in your own ' +
    esc(w) +
    ', in <b>' +
    esc(MR_ROOT) +
    '</b>. We cannot see them. Photos are saved as a PDF. Files up to 50 MB.</p>' +
    '<p style="margin:8px 0 0;padding:7px 9px;background:#FBEFD2;color:#6b4700;border-radius:7px;font-size:12px"><b>Do not delete, move or rename the ' +
    esc(MR_ROOT) +
    ' folder in your ' +
    esc(w) +
    '.</b> Your records are kept there, and deleting them removes them from the app.</p></section>' +
    (all.length
      ? '<input id="mrQ" type="search" class="mrq" placeholder="Search by name or note" aria-label="Search your records and receipts" autocomplete="off" value="' +
        esc(mrQuery) +
        '">'
      : '') +
    '<div class="mrflt">' +
    flt('all', 'All') +
    flt('receipt', 'Receipts') +
    flt('record', 'Records') +
    '</div>' +
    '<div id="mrListBox">' +
    mrBody(all, list) +
    '</div>'
  );
}
/* one file goes into the person's storage, then onto the list */
function mrUpload(file, name, kind, cam) {
  if (mrBusy) {
    toast('Still saving the last one. Try again in a moment.');
    return Promise.resolve();
  }
  if (!window.CD_files || !window.CD_files.can()) {
    toast('Could not reach your file storage. Check you are online, then try again.');
    return Promise.resolve();
  }
  if (!file.size) {
    toast('That file is empty.');
    return Promise.resolve();
  }
  if (file.size > window.CD_files.max) {
    toast('That file is over 50 MB. Choose a smaller file.');
    return Promise.resolve();
  }
  kind = kind === 'record' ? 'record' : 'receipt';
  var oext = (/\.[A-Za-z0-9]{1,8}$/.exec(file.name) || [''])[0].toLowerCase(),
    shown =
      String(name || '')
        .trim()
        .slice(0, 80) || (kind === 'record' ? 'Record ' : 'Receipt ') + fd(iso(TODAY)),
    sent = null;
  mrBusy = true;
  toast('Saving ' + shown + '…', true);
  return rcPrep(file)
    .then(function (pp) {
      var blob = pp.blob,
        ext = pp.ext || oext,
        d = new Date(),
        z = function (n) {
          return String(n).padStart(2, '0');
        },
        fname = (pfClean(shown, 100) || 'Document') + ext;
      sent = blob;
      if (
        mrItems.some(function (x) {
          return String(x.file || '').toLowerCase() === fname.toLowerCase() && x.kind === kind;
        })
      )
        fname =
          fname.slice(0, fname.length - ext.length) +
          ' (added ' +
          z(d.getHours()) +
          z(d.getMinutes()) +
          z(d.getSeconds()) +
          ')' +
          ext;
      if (blob.size > window.CD_files.max) throw { big: true };
      return window.CD_files.upload(mrFolder(kind), fname, blob, undefined, MR_ROOT);
    })
    .then(
      function (res) {
        mrBusy = false;
        mrSave(
          mrItems.concat([
            {
              id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              name: shown,
              kind: kind,
              file: res.name,
              url: res.url,
              fid: res.id,
              size: sent.size,
              at: Date.now(),
              date: iso(TODAY)
            }
          ])
        );
        toast('Saved: ' + shown);
      },
      function (e) {
        mrBusy = false;
        toast(e && e.big ? 'That file is over 50 MB. Choose a smaller file.' : dzErr(e));
      }
    );
}
/* a file that is not a photo (PDF, Word, ...) is named in a small window, then saved */
function mrAsk(file, kind) {
  mrPend = { file: file, kind: kind };
  var base = String(file.name || '')
    .replace(/\.[A-Za-z0-9]{1,8}$/, '')
    .replace(/[_]+/g, ' ')
    .slice(0, 80);
  overlay(
    'mrNameOv',
    '<div class="dhd"><h2>Name this ' +
      (kind === 'record' ? 'record' : 'receipt') +
      '</h2></div><p class="scdest"><b>Will be saved to:</b> ' +
      esc(mrDest(kind)) +
      '</p><label class="f" style="margin:0 0 10px">Name<input id="mrName" type="text" maxlength="80" autocomplete="off" placeholder="For example: Boiler repair receipt" value="' +
      esc(base) +
      '"></label><div class="add" style="justify-content:flex-end;margin:6px 0 0"><button type="button" class="btn ghost" data-mrncancel="1">Cancel</button><button type="button" class="btn" data-mrnsave="1">Save</button></div>'
  );
  var i = $('#mrName');
  if (i) {
    i.focus();
    i.select();
  }
}
function mrPick(cam) {
  if (!window.CD_files || !window.CD_files.can()) {
    toast('Could not reach your file storage. Check you are online, then try again.');
    return;
  }
  var kind = mrKind,
    inp = document.createElement('input');
  inp.type = 'file';
  inp.id = 'mrFile';
  inp.accept = cam
    ? 'image/*'
    : '.pdf,.jpg,.jpeg,.png,.heic,.webp,.doc,.docx,.xls,.xlsx,.txt,image/*,application/pdf';
  if (cam) {
    inp.setAttribute('capture', 'environment');
    inp.setAttribute('data-multi', '1');
  }
  if (!cam) inp.multiple = true;
  inp.style.display = 'none';
  var old = $('#mrFile');
  if (old) old.remove();
  document.body.appendChild(inp);
  inp.addEventListener('change', function () {
    var files = [].slice.call(inp.files || []);
    inp.remove();
    if (!files.length) return;
    var imgs = files.filter(scIsImg);
    if (imgs.length) {
      if (imgs.length < files.length)
        toast('Only the photos were used. Upload a PDF or Word file on its own.');
      scOpen({
        files: imgs,
        source: cam ? 'camera' : 'file',
        dest: mrDest(kind),
        ask: 'Name',
        hint: 'For example: Boiler repair receipt',
        done: function (f, th, named) {
          mrUpload(f, named ? f.name.replace(/\.pdf$/i, '') : '', kind, cam);
        },
        fallback: function (f) {
          mrAsk(f, kind);
        }
      });
    } else if (files.length > 1) toast('Choose one PDF or Word file at a time.');
    else mrAsk(files[0], kind);
  });
  inp.click();
}
/* edit what is saved: the notes live in the app's list; a new name also renames the file in the person's own storage (first, so the two always agree) */
function mrSaveEdit(id, name, note) {
  var it = mrItems.filter(function (x) {
      return x.id === id;
    })[0],
    nm = String(name || '')
      .trim()
      .slice(0, 80),
    nt = String(note || '')
      .trim()
      .slice(0, 500);
  mrEdit = null;
  if (!it) return Promise.resolve();
  var keep = function (extra) {
    mrSave(
      mrItems.map(function (x) {
        return x.id === id ? Object.assign({}, x, { note: nt }, extra || {}) : x;
      })
    );
  };
  if (!nm || nm === it.name) {
    if (nt !== (it.note || '')) {
      keep();
      toast('Saved');
    } else render();
    return Promise.resolve();
  }
  if (!window.CD_files || !window.CD_files.can() || !window.CD_files.rename) {
    toast('Could not reach your file storage to rename the file. Check you are online, then try again.');
    render();
    return Promise.resolve();
  }
  var ext = (/\.[A-Za-z0-9]{1,8}$/.exec(it.file || '') || [''])[0],
    fname = (pfClean(nm, 100) || 'Document') + ext;
  toast('Saving…', true);
  return window.CD_files.rename(it.fid, fname).then(
    function (res) {
      keep({ name: nm, file: (res && res.name) || fname, url: (res && res.url) || it.url });
      toast('Saved. Renamed to ' + nm);
    },
    function (e) {
      toast(
        e && e.status === 409
          ? 'Another file in that folder already has that name. Choose a different name.'
          : e && e.status === 404
            ? 'That file is no longer in your storage, so it cannot be renamed.'
            : dzErr(e)
      );
      render();
    }
  );
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var b;
  if ((b = t.closest('[data-mrdl]'))) {
    var did = b.getAttribute('data-mrdl'),
      dx = mrItems.filter(function (x) {
        return x.id === did;
      })[0];
    if (dx) shrDownload({ name: dx.name, file: dx.file, fid: dx.fid, url: dx.url });
    return;
  }
  if ((b = t.closest('[data-mrshare]'))) {
    var sid = b.getAttribute('data-mrshare'),
      sx = mrItems.filter(function (x) {
        return x.id === sid;
      })[0];
    if (sx) shrOpen({ name: sx.name, file: sx.file, fid: sx.fid, url: sx.url });
    return;
  }
  if ((b = t.closest('[data-mredit]'))) {
    mrEdit = b.getAttribute('data-mredit');
    var wantNote = b.getAttribute('data-mrfocus') === 'note';
    render();
    var inp = $(wantNote ? '#mrNote' : '#mrEdit');
    if (inp) {
      inp.focus();
      if (!wantNote) inp.select();
    }
    return;
  }
  if (t.closest('[data-mrclear]')) {
    mrQuery = '';
    render();
    var q = $('#mrQ');
    if (q) q.focus();
    return;
  }
  if (t.closest('[data-mrcancel]')) {
    mrEdit = null;
    render();
    return;
  }
  if ((b = t.closest('[data-mrsave]'))) {
    mrSaveEdit(b.getAttribute('data-mrsave'), ($('#mrEdit') || {}).value, ($('#mrNote') || {}).value);
    return;
  }
  if (t.closest('[data-mrcam]')) {
    mrPick(true);
    return;
  }
  if (t.closest('[data-mrup]')) {
    mrPick(false);
    return;
  }
  if ((b = t.closest('[data-mrf]'))) {
    mrFilter = b.getAttribute('data-mrf');
    render();
    return;
  }
  if (t.closest('[data-mrncancel]')) {
    mrPend = null;
    closeOv('mrNameOv');
    return;
  }
  if (t.closest('[data-mrnsave]')) {
    var p = mrPend,
      nm = ($('#mrName') || {}).value || '';
    mrPend = null;
    closeOv('mrNameOv');
    if (p) mrUpload(p.file, nm, p.kind, false);
    return;
  }
  if ((b = t.closest('[data-mrrm]'))) {
    var id = b.getAttribute('data-mrrm'),
      it = mrItems.filter(function (x) {
        return x.id === id;
      })[0];
    if (!it) return;
    if (!b.classList.contains('armed')) {
      b.classList.add('armed');
      b.textContent = 'Delete?';
      return;
    }
    fileDelete(it.fid).then(function (r) {
      if (r === 'offline' || r === 'fail') {
        toast(delFailMsg(r));
        return;
      }
      mrSave(
        mrItems.filter(function (x) {
          return x.id !== id;
        })
      );
      toast(delTell(r));
    });
  }
});
document.addEventListener('input', function (e) {
  if (!e.target || e.target.id !== 'mrQ') return;
  mrQuery = e.target.value;
  var box = $('#mrListBox');
  if (!box) return;
  var all = mrItems.slice().sort(function (a, b) {
    return (b.at || 0) - (a.at || 0);
  });
  box.innerHTML = mrBody(
    all,
    all
      .filter(function (x) {
        return mrFilter === 'all' || (mrFilter === 'record') === (x.kind === 'record');
      })
      .filter(mrMatch)
  );
});
document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'mrKind') mrKind = e.target.value === 'record' ? 'record' : 'receipt';
});
document.addEventListener('keydown', function (e) {
  if (e.target && (e.target.id === 'mrEdit' || e.target.id === 'mrNote')) {
    if (e.key === 'Enter' && e.target.id === 'mrEdit') {
      e.preventDefault();
      mrSaveEdit(mrEdit, e.target.value, ($('#mrNote') || {}).value);
    } else if (e.key === 'Escape') {
      mrEdit = null;
      render();
    }
    return;
  }
  if (e.key === 'Enter' && e.target && e.target.id === 'mrName') {
    e.preventDefault();
    var b = document.querySelector('[data-mrnsave]');
    if (b) b.click();
  }
});

/* ---------- share an uploaded document by WhatsApp or email ----------
   The file is fetched from the person's own storage onto their device and then handed to the phone's share sheet (which lists WhatsApp,
   email and the rest), or, on a computer, saved to the device and a WhatsApp or email message opened to attach it to. It never goes
   through our servers, and no public link is made. Fetching comes first, so the share button can be pressed straight away (phones
   only allow sharing a file right after a tap). */
var shrFile = null,
  shrTok = 0,
  shrInfo = null;
function shrMime(name, type) {
  if (type && type !== 'application/octet-stream') return type;
  var m = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    heic: 'image/heic',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    txt: 'text/plain'
  };
  var ext = ((/\.([A-Za-z0-9]+)$/.exec(name) || [])[1] || '').toLowerCase();
  return m[ext] || type || 'application/octet-stream';
}
function shrCanFiles(f) {
  try {
    return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (e) {
    return false;
  }
}
function shrOpen(info) {
  shrInfo = info;
  shrFile = null;
  var tok = ++shrTok;
  shrDraw(
    'Getting the file from your ' +
      ((window.CD_files && window.CD_files.where && window.CD_files.where()) || 'storage') +
      '…'
  );
  if (!window.CD_files || !window.CD_files.download || !window.CD_files.can || !window.CD_files.can()) {
    shrDraw('Could not reach your file storage. Check you are online, then try again.', true);
    return;
  }
  window.CD_files.download(info.fid, info.url).then(
    function (blob) {
      if (tok !== shrTok) return;
      var nm = info.file || info.name || 'document';
      shrFile = new File([blob], nm, { type: shrMime(nm, blob.type) });
      shrDraw('');
    },
    function (e) {
      if (tok !== shrTok) return;
      shrDraw(e && e.status === 404 ? 'That file is no longer in your storage.' : dzErr(e), true);
    }
  );
}
function shrText() {
  return (
    'Hello,\n\nPlease find attached: ' + ((shrInfo && shrInfo.name) || 'the document') + '.\n\nThank you.'
  );
}
function shrDraw(msg, failed) {
  var ready = !!shrFile,
    nat = ready && shrCanFiles(shrFile),
    nm = (shrInfo && shrInfo.name) || 'document';
  overlay(
    'shrOv',
    '<div class="dhd"><h2>Share ' +
      esc(nm) +
      '</h2></div>' +
      '<p class="muted" style="margin:4px 0 10px">The file is taken from your own storage and sent from this device. We never see it, and no public link is made. Whoever you send it to will have their own copy.</p>' +
      (msg
        ? '<p class="rcmsg" role="status">' +
          (failed ? '' : '<span class="rcspin" aria-hidden="true"></span>') +
          esc(msg) +
          '</p>'
        : '') +
      '<label class="f" style="margin:0 0 10px">Send to (optional)<input id="shrTo" type="text" autocomplete="off" placeholder="An email address or a mobile number"></label>' +
      '<div class="add" style="margin:6px 0">' +
      (nat
        ? '<button type="button" class="btn" data-shrnative="1">Share (WhatsApp, email, messages…)</button>'
        : '') +
      '<button type="button" class="btn' +
      (nat ? ' ghost' : '') +
      '"' +
      (ready ? '' : ' disabled') +
      ' data-shrwa="1">WhatsApp</button><button type="button" class="btn ghost"' +
      (ready ? '' : ' disabled') +
      ' data-shrmail="1">Email</button><button type="button" class="btn ghost"' +
      (ready ? '' : ' disabled') +
      ' data-shrdl="1">Save to this device</button></div>' +
      (ready && !nat
        ? '<p class="muted" style="margin:6px 0 0;font-size:12.5px">On a computer, WhatsApp and email open a message for you, and the file is saved to this device first so you can attach it.</p>'
        : '') +
      '<div class="add" style="justify-content:flex-end;margin:10px 0 0"><button type="button" class="btn ghost" data-shrx="1">Close</button></div>'
  );
}
/* download a saved document to this device: fetched from the person's own storage, then saved like any download */
function shrDownload(info) {
  if (!window.CD_files || !window.CD_files.download || !window.CD_files.can || !window.CD_files.can()) {
    toast('Could not reach your file storage. Check you are online, then try again.');
    return Promise.resolve();
  }
  var nm = info.file || info.name || 'document';
  toast('Getting ' + nm + '…', true);
  return window.CD_files.download(info.fid, info.url).then(
    function (blob) {
      shrSave(new File([blob], nm, { type: shrMime(nm, blob.type) }));
      toast('Downloaded ' + nm);
    },
    function (e) {
      toast(e && e.status === 404 ? 'That file is no longer in your storage.' : dzErr(e));
    }
  );
}
/* opening an address (kept as its own function so it can be watched in tests) */
function shrGo(url) {
  if (/^https:\/\/wa\.me\//.test(url)) waGo(url);
  else {
    var a = document.createElement('a');
    a.href = url;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
    }, 500);
  }
}
function shrSave(file) {
  file = file || shrFile;
  if (!file) return;
  var a = document.createElement('a'),
    u = URL.createObjectURL(file);
  a.href = u;
  a.download = file.name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(u);
    a.remove();
  }, 4000);
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#shrOv')) return;
  var to = (($('#shrTo') || {}).value || '').trim();
  if (t.closest('[data-shrx]')) {
    shrTok++;
    shrFile = null;
    closeOv('shrOv');
  } else if (t.closest('[data-shrnative]')) {
    if (!shrFile) return;
    navigator
      .share({ files: [shrFile], title: (shrInfo && shrInfo.name) || shrFile.name, text: shrText() })
      .then(
        function () {
          closeOv('shrOv');
        },
        function () {}
      );
  } else if (t.closest('[data-shrdl]')) {
    shrSave();
    toast('Saved to this device');
  } else if (t.closest('[data-shrmail]')) {
    if (!shrFile) return;
    var addr = /@/.test(to) ? to : '';
    shrSave();
    setTimeout(function () {
      shrGo(
        'mailto:' +
          encodeURIComponent(addr).replace(/%40/g, '@') +
          '?subject=' +
          encodeURIComponent((shrInfo && shrInfo.name) || 'Document') +
          '&body=' +
          encodeURIComponent(shrText() + '\n\n(Attach the file that was just saved to your device.)')
      );
    }, 400);
  } else if (t.closest('[data-shrwa]')) {
    if (!shrFile) return;
    var num = !/@/.test(to) && typeof bdIntl === 'function' ? bdIntl(to) : '';
    if (!shrCanFiles(shrFile)) shrSave();
    shrGo(
      'https://wa.me/' +
        (num || '') +
        '?text=' +
        encodeURIComponent(
          shrText() + (shrCanFiles(shrFile) ? '' : '\n(Attach the file that was just saved to your device.)')
        )
    );
  }
});

/* garage jobs: the vehicle is filled in from the DVLA by itself once a complete registration is typed in the job (make, fuel, MOT and road tax dates) */
var jobVehTimer = 0,
  jobVehLast = '';
function jobVehFuel(f) {
  f = String(f || '').toUpperCase();
  return /HYBRID/.test(f)
    ? 'Hybrid'
    : /ELECTRIC/.test(f)
      ? 'Electric'
      : /DIESEL/.test(f)
        ? 'Diesel'
        : /PETROL/.test(f)
          ? 'Petrol'
          : f
            ? 'Other'
            : '';
}
function jobVehRun(reg) {
  var inp = $('#f-regNo');
  if (!inp) return;
  var res = $('#jobVehRes');
  if (!res) {
    res = document.createElement('div');
    res.id = 'jobVehRes';
    res.className = 'muted';
    res.setAttribute('role', 'status');
    res.style.cssText = 'grid-column:1/-1;font-size:13px;margin:-4px 0 6px';
    var host = inp.closest('label') || inp.parentNode;
    host.parentNode.insertBefore(res, host.nextSibling);
  }
  res.textContent = 'Checking with the DVLA…';
  vehLookup(reg).then(function (v) {
    var r2 = $('#jobVehRes');
    if (!r2 || vehNorm(($('#f-regNo') || {}).value) !== reg) return;
    if (!v.ok) {
      r2.innerHTML = '<span class="vehbad">' + esc(VEH_ERR[v.err] || VEH_ERR.unavailable) + '</span>';
      return;
    }
    var put = function (k, val, onlyIfEmpty) {
      var e = $('#f-' + k);
      if (!e || !val || (onlyIfEmpty && e.value)) return;
      e.value = val;
      e.dispatchEvent(new Event('input', { bubbles: true }));
      e.dispatchEvent(new Event('change', { bubbles: true }));
    };
    put('makeModel', vehTitle(v.make), true);
    put('fuel', jobVehFuel(v.fuel), false);
    put('motExpiry', v.motExpiry, false);
    put('taxDue', v.taxDue, false);
    r2.innerHTML =
      '<b>The DVLA says:</b> ' +
      vehLines(v).slice(0, 3).join(' · ') +
      '<br><span class="muted">The make, fuel and the MOT and road tax dates are filled in. Add the model yourself.</span>';
  });
}
document.addEventListener('focusin', function (e) {
  if (e.target && e.target.id === 'f-regNo') e.target.setAttribute('data-regat', vehNorm(e.target.value));
});
document.addEventListener('input', function (e) {
  var el = e.target;
  if (!el || el.id !== 'f-regNo' || !T.dvla) return;
  clearTimeout(jobVehTimer);
  var r = vehNorm(el.value);
  if (!vehFull(r) || r === jobVehLast || r === el.getAttribute('data-regat')) return;
  jobVehTimer = setTimeout(function () {
    var now = $('#f-regNo');
    if (!now || vehNorm(now.value) !== r) return;
    vehOn().then(function (on) {
      if (on && $('#f-regNo') && vehNorm($('#f-regNo').value) === r) {
        jobVehLast = r;
        jobVehRun(r);
      }
    });
  }, 700);
});
