'use strict';
/* MySimpleDesk app: Share your diary.
   The owner gives other people (a receptionist, a team) a private link and their own 6-digit code. They open a page (diary.html), see when
   the owner is free (only the busy times, never who with) and book appointments, which come into the owner's diary here, marked with who booked.
   What our server holds: the busy times, each person's link code and a hash of their 6-digit code, and bookings waiting to be collected.
   A booking's details (who it is for, a phone number, a note) are locked in the member's browser with a key that lives only in the owner's
   app and in the link after the #, so our server cannot read them.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var dsCfg = null,
  dsBusy = false,
  dsTimer = 0,
  dsLast = 0,
  dsDays = [
    ['1', 'Monday'],
    ['2', 'Tuesday'],
    ['3', 'Wednesday'],
    ['4', 'Thursday'],
    ['5', 'Friday'],
    ['6', 'Saturday'],
    ['0', 'Sunday']
  ];
function dsDefault() {
  return {
    key: '',
    slot: 30,
    notice: 2,
    horizon: 92,
    days: {},
    hours: { 1: [540, 1020], 2: [540, 1020], 3: [540, 1020], 4: [540, 1020], 5: [540, 1020] },
    members: []
  };
}
/* people can look at least 3 months ahead: older settings that were shorter are lifted to 3 months */
function dsHor(c) {
  return Math.max(92, +c.horizon || 92);
}
function dsGet() {
  if (!dsCfg) dsCfg = dsDefault();
  return dsCfg;
}
function dsActive() {
  return dsGet().members.filter(function (m) {
    return !m.revoked;
  });
}
var dsTouched = 0,
  dsDirty = false;
/* hours typed into a time box are kept in memory while the person types, and saved when they leave the box or close the window:
   saving refreshes the whole app, and that was taking the cursor out of the box after a key press */
function dsFlush() {
  if (!dsDirty) return;
  dsDirty = false;
  dsSave();
  dsPublishSoon();
}
function dsSave() {
  dsTouched = Date.now();
  var c = JSON.parse(JSON.stringify(dsGet()));
  c.updatedAt = Date.now();
  return write('set-diaryshare', function () {
    return setCol.doc('diaryshare').set(c);
  });
}
function dsB64(a) {
  var s = '',
    i;
  for (i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function dsUnB64(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  var b = atob(s),
    a = new Uint8Array(b.length),
    i;
  for (i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}
/* the key that locks bookings' details: 16 random bytes, made once and kept in the owner's own synced settings */
function dsKey() {
  var c = dsGet();
  if (!/^[A-Za-z0-9_-]{20,24}$/.test(c.key || '')) {
    var a = new Uint8Array(16);
    crypto.getRandomValues(a);
    c.key = dsB64(a);
  }
  return c.key;
}
function dsPin() {
  var a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}
function dsLink(m) {
  return location.origin + '/diary#t=' + m.t + '&k=' + dsKey();
}
async function dsCall(body) {
  if (window.CD_DEMO) return { ok: false, status: 0 };
  try {
    var r = await rcptFetch('/api/diary-share', { method: 'POST', body: JSON.stringify(body) });
    var j = {};
    try {
      j = await r.json();
    } catch (e) {}
    return { ok: !!r.ok, status: r.status, j: j };
  } catch (e) {
    return { ok: false, status: 0, j: {} };
  }
}
/* the busy times for the next few weeks: a date and two times, nothing else */
function dsSnap() {
  var c = dsGet(),
    t0 = iso(TODAY),
    last = addDays(t0, dsHor(c)),
    busy = [];
  (typeof apAll !== 'undefined' ? apAll : []).forEach(function (a) {
    if ((a.status || 'booked') !== 'booked' || !a.date || a.date < t0 || a.date > last) return;
    var s = apMin(a.time),
      e = Math.min(1440, s + (+a.dur || 30));
    if (e > s) busy.push({ d: a.date, s: s, e: e });
  });
  var tz = 'Europe/London';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
  } catch (e) {}
  return {
    biz: rcptBiz(),
    tz: tz,
    slot: c.slot,
    notice: c.notice,
    horizon: dsHor(c),
    hours: c.hours,
    days: Object.keys(c.days || {}).reduce(function (o, d) {
      if (d >= t0 && d <= last) o[d] = c.days[d];
      return o;
    }, {}),
    busy: busy
  };
}
/* send the busy times, a moment after anything changes */
function dsPublishSoon() {
  if (!dsActive().length) return;
  clearTimeout(dsTimer);
  dsTimer = setTimeout(dsPublish, 4000);
}
async function dsPublish() {
  if (!dsActive().length) return false;
  var r = await dsCall({ action: 'publish', snap: dsSnap() });
  if (r.ok) dsLast = Date.now();
  return r.ok;
}
/* open a booking's locked details with the key */
async function dshUnlock(blob) {
  var raw = dsUnB64(blob),
    key = await crypto.subtle.importKey('raw', dsUnB64(dsKey()), 'AES-GCM', false, ['decrypt']),
    pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
/* collect bookings that members made: each becomes an appointment in the diary, then is deleted from our server */
async function dsPull() {
  if (dsBusy || !dsActive().length || window.CD_DEMO || typeof apCol === 'undefined' || !apCol) return;
  dsBusy = true;
  try {
    var r = await dsCall({ action: 'pull' });
    if (!r.ok) return;
    var done = [],
      names = [];
    for (var i = 0; i < (r.j.items || []).length; i++) {
      var it = r.j.items[i];
      try {
        var x = await dshUnlock(it.blob),
          time = apHM(it.s),
          clash = (typeof apAll !== 'undefined' ? apAll : []).some(function (a) {
            return (
              a.date === it.d &&
              (a.status || 'booked') === 'booked' &&
              apMin(a.time) < it.e &&
              apMin(a.time) + (+a.dur || 30) > it.s
            );
          }),
          notes = [
            'Booked by ' + (it.label || x.by || 'a team member') + ' (shared diary).',
            x.p ? 'Phone: ' + String(x.p).slice(0, 30) : '',
            x.n ? String(x.n).slice(0, 300) : '',
            clash ? 'Check: this overlaps another appointment.' : ''
          ]
            .filter(Boolean)
            .join('\n');
        await apCol.doc(it.id).set({
          caseId: '',
          tr: (typeof T !== 'undefined' && T.id) || '',
          who: String(x.w || 'Booked appointment').slice(0, 80),
          type: 'Appointment',
          date: it.d,
          time: time,
          dur: it.e - it.s,
          mode: '',
          where: '',
          notes: notes,
          status: 'booked',
          bookedBy: it.label || '',
          via: 'shared-diary',
          created: Date.now(),
          updatedAt: Date.now()
        });
        done.push(it.id);
        names.push((it.label || 'Someone') + ' booked ' + time + ' on ' + it.d);
      } catch (e) {
        /* it stays on our server and is tried again next time */
      }
    }
    if (done.length) {
      await dsCall({ action: 'ack', ids: done });
      toast(done.length === 1 ? names[0] : done.length + ' new bookings from your shared diary');
      dsPublishSoon();
    }
  } finally {
    dsBusy = false;
  }
}
function dsStart() {
  setTimeout(dsPull, 6000);
  setInterval(function () {
    if (document.visibilityState === 'visible') dsPull();
  }, 60000);
  setInterval(function () {
    if (document.visibilityState === 'visible') dsPublish();
  }, 10 * 60000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') setTimeout(dsPull, 1500);
  });
}
/* ---------- the "Share your diary" window ---------- */
function dsClose() {
  dsFlush();
  var o = document.getElementById('shdOv');
  if (o) o.remove();
}
function dsHm(n) {
  return apHM(n);
}
function dsRows() {
  var c = dsGet();
  return dsDays
    .map(function (d) {
      var h = c.hours[d[0]],
        on = !!h;
      return (
        '<div class="shdrow"><label class="shdday"><input type="checkbox" data-shdday="' +
        d[0] +
        '"' +
        (on ? ' checked' : '') +
        '> ' +
        d[1] +
        '</label><input type="time" step="900" data-shdfrom="' +
        d[0] +
        '" value="' +
        dsHm(on ? h[0] : 540) +
        '"' +
        (on ? '' : ' disabled') +
        ' aria-label="' +
        d[1] +
        ' opens"><span>to</span><input type="time" step="900" data-shdto="' +
        d[0] +
        '" value="' +
        dsHm(on ? h[1] : 1020) +
        '"' +
        (on ? '' : ' disabled') +
        ' aria-label="' +
        d[1] +
        ' closes"></div>'
      );
    })
    .join('');
}
function dsOpts(list, cur, fmt) {
  return list
    .map(function (v) {
      return '<option value="' + v + '"' + (+v === +cur ? ' selected' : '') + '>' + fmt(v) + '</option>';
    })
    .join('');
}
/* days that are different from the usual week: closed, or their own opening hours */
function dsDayList() {
  var c = dsGet(),
    ks = Object.keys(c.days || {})
      .filter(function (d) {
        return d >= iso(TODAY);
      })
      .sort();
  if (!ks.length) return '<p class="muted">None. Your usual week applies every day.</p>';
  return ks
    .map(function (d) {
      var h = c.days[d];
      return (
        '<div class="shdmem"><b>' +
        esc(
          new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })
        ) +
        '</b><span class="muted">' +
        (h && h.length ? 'open ' + dsHm(h[0]) + ' to ' + dsHm(h[1]) : 'closed all day') +
        '</span><button type="button" class="btn ghost sm" data-shddayrm="' +
        esc(d) +
        '" style="margin-left:auto">Remove</button></div>'
      );
    })
    .join('');
}
function dsMembers() {
  var l = dsActive();
  if (!l.length) return '<p class="muted">No one has access yet.</p>';
  return l
    .map(function (m) {
      return (
        '<div class="shdmem"><b>' +
        esc(m.label) +
        '</b><span class="muted">added ' +
        esc(fd(new Date(m.created).toISOString().slice(0, 10))) +
        '</span><span class="shdact"><button type="button" class="btn ghost sm" data-shdlink="' +
        esc(m.t) +
        '">' +
        (m.code === false ? 'Show link' : 'Link and new code') +
        '</button><button type="button" class="btn ghost sm" data-shdoff="' +
        esc(m.t) +
        '">Revoke access</button></span></div>'
      );
    })
    .join('');
}
function dshDraw() {
  var o = document.getElementById('shdOv');
  if (!o) return;
  var c = dsGet();
  o.querySelector('#shdBody').innerHTML =
    '<h3>When people can book</h3><p class="muted">Only these hours are offered. Times you already have in the diary are shown as busy.</p>' +
    dsRows() +
    '<div class="shdgrid"><label class="f">Appointment length<select id="shdSlot">' +
    dsOpts([15, 20, 30, 45, 60, 90], c.slot, function (v) {
      return v + ' minutes';
    }) +
    '</select></label><label class="f">Notice needed<select id="shdNotice">' +
    dsOpts([0, 1, 2, 4, 12, 24, 48], c.notice, function (v) {
      return v === 0 ? 'None' : v + (v === 1 ? ' hour' : ' hours') + ' ahead';
    }) +
    '</select></label><label class="f">How far ahead<select id="shdHorizon">' +
    dsOpts([92, 122, 183], dsHor(c), function (v) {
      return Math.round(v / 30.5) + ' months';
    }) +
    '</select></label></div>' +
    '<h3>Days that are different</h3><p class="muted">Close a day, or give it its own hours, without changing your usual week. For example a day off, or an early finish.</p><div id="shdDays">' +
    dsDayList() +
    '</div><div class="shdadd"><input id="shdDayD" type="date" aria-label="Date" min="' +
    iso(TODAY) +
    '" style="flex:0 1 160px"><select id="shdDayK" aria-label="What happens on that day" style="flex:0 1 150px"><option value="x">Closed all day</option><option value="h">Own hours</option></select><input id="shdDayS" type="time" value="09:00" aria-label="Opens" style="flex:0 1 110px"><input id="shdDayE" type="time" value="17:00" aria-label="Closes" style="flex:0 1 110px"><button type="button" class="btn" data-shddayadd="1">Add day</button></div>' +
    '<h3>People who can book</h3><div id="shdMem">' +
    dsMembers() +
    '</div><label class="tacb" style="margin-top:10px"><input type="checkbox" id="shdNeedCode"> Also ask for a 6-digit code (extra security). Not needed: the private link is enough.</label><div class="shdadd"><input id="shdName" type="text" maxlength="40" placeholder="Their name, for example Sam" aria-label="Name of the person to give access to"><button type="button" class="btn" data-shdadd="1">Give access</button></div>' +
    '<div id="shdShow"></div>' +
    '<p class="muted" style="font-size:12.5px;margin-top:14px">Each person gets their own private link, so you can revoke one person’s access without affecting the others. They see only when you are busy or free, never who with. What they type about an appointment is locked on their device and only your app can open it. We cannot read it. A booking comes into this diary the next time the app is open.</p>';
}
function dsOpenWin() {
  dsClose();
  dsGet();
  var o = document.createElement('div');
  o.id = 'shdOv';
  o.className = 'shdov';
  o.innerHTML =
    '<div class="shdbox" role="dialog" aria-modal="true" aria-label="Share your diary"><div class="shdhead"><h2>Share your diary</h2><button type="button" class="btn ghost" data-shdx="1">Close</button></div><div id="shdBody"></div></div>';
  document.body.appendChild(o);
  dshDraw();
}
/* the link and the 6-digit code, shown once, with ways to send them */
function dsReveal(m, pin) {
  var box = document.getElementById('shdShow');
  if (!box) return;
  var link = dsLink(m),
    text =
      'Hi ' +
      m.label +
      ', here is the link to our diary: ' +
      link +
      (pin ? '\nYour code to open it is ' + pin : '') +
      '\nYou can see when we are free and book appointments.';
  box.innerHTML =
    '<div class="shdnew"><b>Send this to ' +
    esc(m.label) +
    '</b>' +
    (pin
      ? '<p class="muted">The code is shown only now. If it is lost, make a new one.</p><div class="shdcode">' +
        esc(pin) +
        '</div>'
      : '<p class="muted">No code is needed: the link opens the diary. Only send it to the person it is for. You can revoke their access at any time.</p>') +
    '<textarea id="shdMsg" readonly rows="4" aria-label="Message to send">' +
    esc(text) +
    '</textarea><div class="shdact"><button type="button" class="btn" data-shdcopy="1">Copy message</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=' +
    encodeURIComponent(text) +
    '">Send on WhatsApp</a></div></div>';
  var t = box.querySelector('#shdMsg');
  if (t) t.scrollIntoView({ block: 'nearest' });
}
async function dsAdd(name, m0) {
  var m = m0 || { t: rcptNew(), label: name, created: Date.now(), revoked: false },
    need = m0 ? m0.code !== false : !!(document.getElementById('shdNeedCode') || {}).checked,
    pin = need ? dsPin() : '';
  m.code = need;
  dsKey();
  var r = await dsCall({ action: 'add', t: m.t, label: m.label, pin: pin });
  if (!r.ok) {
    toast(
      window.CD_DEMO
        ? 'Sharing is switched off in the demo.'
        : 'Could not set that up. Check your connection and try again.'
    );
    return;
  }
  if (!m0) dsGet().members.push(m);
  m.revoked = false;
  dsSave();
  await dsPublish();
  dshDraw();
  dsReveal(m, pin);
}
function dsFind(t) {
  return dsGet().members.filter(function (m) {
    return m.t === t;
  })[0];
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest) return;
  if (t.closest('[data-shdopen]')) {
    dsOpenWin();
    return;
  }
  if (t.closest('[data-shdx]') || t.id === 'shdOv') {
    dsClose();
    return;
  }
  if (t.closest('[data-shddayadd]')) {
    var dv = (document.getElementById('shdDayD') || {}).value || '',
      dk = (document.getElementById('shdDayK') || {}).value,
      ds = apMin((document.getElementById('shdDayS') || {}).value),
      de = apMin((document.getElementById('shdDayE') || {}).value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dv) || dv < iso(TODAY)) {
      toast('Pick the date first.');
      return;
    }
    if (dk === 'h' && de < ds + 15) {
      toast('The closing time must be after the opening time.');
      return;
    }
    dsGet().days = dsGet().days || {};
    dsGet().days[dv] = dk === 'h' ? [ds, de] : [];
    dsSave();
    dshDraw();
    dsPublishSoon();
    return;
  }
  var dr = t.closest('[data-shddayrm]');
  if (dr) {
    delete (dsGet().days || {})[dr.getAttribute('data-shddayrm')];
    dsSave();
    dshDraw();
    dsPublishSoon();
    return;
  }
  var ad = t.closest('[data-shdadd]');
  if (ad) {
    var inp = document.getElementById('shdName'),
      nm = ((inp && inp.value) || '').trim();
    if (!nm) {
      toast('Type their name first');
      if (inp) inp.focus();
      return;
    }
    dsAdd(nm);
    return;
  }
  var lk = t.closest('[data-shdlink]');
  if (lk) {
    var m = dsFind(lk.getAttribute('data-shdlink'));
    if (m) dsAdd(m.label, m);
    return;
  }
  var off = t.closest('[data-shdoff]');
  if (off) {
    var m2 = dsFind(off.getAttribute('data-shdoff'));
    if (m2) {
      if (!off.classList.contains('armed')) {
        off.classList.add('armed');
        off.textContent = 'Confirm: revoke ' + m2.label + '’s access';
        return;
      }
      dsCall({ action: 'revoke', t: m2.t }).then(function (r) {
        if (!r.ok) {
          toast('Could not revoke that. Check your connection and try again.');
          return;
        }
        m2.revoked = true;
        dsSave();
        dshDraw();
        toast(
          m2.label +
            ' can no longer see or book your diary. Appointments they already booked stay in your diary.'
        );
      });
    }
    return;
  }
  if (t.closest('[data-shdcopy]')) {
    var ta = document.getElementById('shdMsg');
    if (ta && navigator.clipboard)
      navigator.clipboard.writeText(ta.value).then(
        function () {
          toast('Copied');
        },
        function () {
          ta.select();
        }
      );
    else if (ta) ta.select();
  }
});
document.addEventListener('change', function (e) {
  var t = e.target,
    c = dsGet();
  if (!t || !t.closest || !t.closest('#shdOv')) return;
  /* nothing here redraws the window: a redraw while someone is typing a time throws away the box they are typing in */
  var dd = t.getAttribute && t.getAttribute('data-shdday');
  if (dd !== null && dd !== undefined) {
    if (t.checked) c.hours[dd] = [540, 1020];
    else delete c.hours[dd];
    var row = t.closest('.shdrow');
    if (row)
      row.querySelectorAll('input[type=time]').forEach(function (x, i) {
        x.disabled = !t.checked;
        x.value = dsHm(i ? 1020 : 540);
      });
  } else if (t.getAttribute('data-shdfrom') !== null || t.getAttribute('data-shdto') !== null) {
    var k =
        t.getAttribute('data-shdfrom') !== null
          ? t.getAttribute('data-shdfrom')
          : t.getAttribute('data-shdto'),
      from = t.getAttribute('data-shdfrom') !== null,
      v = apMin(t.value),
      h = c.hours[k] || [540, 1020];
    if (!t.value) return;
    if (from) h = [Math.min(v, h[1] - 15), h[1]];
    else h = [h[0], Math.max(v, h[0] + 15)];
    c.hours[k] = h;
    dsDirty = true;
    return;
  } else if (t.id === 'shdSlot') c.slot = +t.value;
  else if (t.id === 'shdNotice') c.notice = +t.value;
  else if (t.id === 'shdHorizon') c.horizon = +t.value;
  else return;
  dsSave();
  dsPublishSoon();
});
/* when the person leaves a time box, show the time that was actually kept (an opening time after the closing time is moved back) */
document.addEventListener('focusout', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#shdOv') || !t.getAttribute) return;
  var f = t.getAttribute('data-shdfrom'),
    to = t.getAttribute('data-shdto'),
    k = f !== null ? f : to,
    h = k !== null ? dsGet().hours[k] : null;
  if (h) t.value = dsHm(f !== null ? h[0] : h[1]);
  if (f !== null || to !== null) dsFlush();
});
