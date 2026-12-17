'use strict';
/* The page a member opens to see when someone is free and book an appointment (diary.html).
   The link looks like  /diary#t=<private code>&k=<key>.  Everything after the # stays on this device: the browser never sends it to us.
   The private code and the 6-digit code are checked by our server; the key is used here to lock the appointment's details
   (who it is for, a phone number, a note) so only the owner's app can read them. */
(function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var hash = {},
    T = '',
    K = '',
    PIN = '',
    D = null,
    off = 0,
    pick = null,
    DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  location.hash
    .replace(/^#/, '')
    .split('&')
    .forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) hash[p.slice(0, i)] = p.slice(i + 1);
    });
  T = hash.t || '';
  K = hash.k || '';
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function hm(n) {
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  }
  function addDays(d, n) {
    return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  }
  function dname(d) {
    var x = new Date(Date.parse(d + 'T00:00:00Z'));
    return DAYS[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()];
  }
  function msg(id, text, cls) {
    $(id).innerHTML = text ? '<div class="msg ' + (cls || 'bad') + '">' + esc(text) + '</div>' : '';
  }
  function b64u(buf) {
    var s = '',
      a = new Uint8Array(buf);
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var b = atob(s),
      a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  /* lock the appointment's details with the key from the link (AES-GCM) */
  async function lock(obj) {
    var key = await crypto.subtle.importKey('raw', unb64u(K), 'AES-GCM', false, ['encrypt']),
      iv = crypto.getRandomValues(new Uint8Array(12)),
      ct = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        new TextEncoder().encode(JSON.stringify(obj))
      ),
      out = new Uint8Array(iv.length + ct.byteLength);
    out.set(iv, 0);
    out.set(new Uint8Array(ct), iv.length);
    return b64u(out);
  }
  async function call(path, body) {
    var r = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin'
    });
    var j = {};
    try {
      j = await r.json();
    } catch (e) {}
    return { ok: r.ok, status: r.status, j: j };
  }
  /* the free start times of one day, from the opening hours, the busy times and the notice needed */
  /* the opening hours of one date: a day that differs from the usual week (closed, or its own hours) wins over the weekday */
  function hoursOf(d) {
    if (D.days && Object.prototype.hasOwnProperty.call(D.days, d)) return D.days[d].length ? D.days[d] : null;
    return D.hours[new Date(Date.parse(d + 'T00:00:00Z')).getUTCDay()];
  }
  function freeStarts(d) {
    var h = hoursOf(d),
      out = [];
    if (!h) return out;
    for (var s = h[0]; s + D.slot <= h[1]; s += D.slot) {
      if (d === D.today && s < D.nowMin + D.notice * 60) continue;
      /* a time that is taken is still listed, greyed out and marked Booked, so the person can see the diary is busy then */
      out.push({ s: s, booked: clash(d, s, s + D.slot) });
    }
    return out;
  }
  function clash(d, s, e) {
    return D.busy.some(function (b) {
      return b.d === d && b.s < e && b.e > s;
    });
  }
  function draw() {
    var first = addDays(D.today, off),
      last = addDays(D.today, D.horizon),
      html = '';
    $('range').textContent =
      dname(first) + ' to ' + dname(addDays(first, 6 > D.horizon - off ? D.horizon - off : 6));
    $('prev').disabled = off <= 0;
    $('next').disabled = off + 7 > D.horizon;
    for (var i = 0; i < 7; i++) {
      var d = addDays(first, i);
      if (d > last) break;
      var st = freeStarts(d);
      html +=
        '<div class="day"><h3>' +
        esc(dname(d)) +
        '</h3>' +
        (st.length
          ? '<div class="slots">' +
            st
              .map(function (x) {
                var s = x.s;
                if (x.booked)
                  return (
                    '<button type="button" class="slot booked" disabled aria-label="' +
                    hm(s) +
                    ', booked">' +
                    hm(s) +
                    '<small>Booked</small></button>'
                  );
                return (
                  '<button type="button" class="slot" data-d="' +
                  d +
                  '" data-s="' +
                  s +
                  '" aria-pressed="' +
                  (pick && pick.d === d && pick.s === s) +
                  '">' +
                  hm(s) +
                  '</button>'
                );
              })
              .join('') +
            '</div>'
          : '<div class="none">' + (hoursOf(d) ? 'No free times' : 'Closed') + '</div>') +
        '</div>';
    }
    $('days').innerHTML = html;
  }
  function chooseSlot(d, s) {
    pick = { d: d, s: s };
    var h = hoursOf(d),
      opts = '';
    for (var n = 1; n <= 4; n++) {
      var e = s + D.slot * n;
      if (e > h[1] || clash(d, s, e)) break;
      opts += '<option value="' + D.slot * n + '">' + D.slot * n + ' minutes (until ' + hm(e) + ')</option>';
    }
    $('len').innerHTML = opts;
    $('when').textContent = dname(d) + ' at ' + hm(s);
    $('form').hidden = false;
    msg('status', '');
    draw();
    $('who').focus();
  }
  async function load() {
    var r = await call('diary-view', { t: T, pin: PIN });
    if (!r.ok) return r;
    D = r.j;
    D.busy = D.busy || [];
    $('biz').textContent = D.biz || 'the diary';
    $('hi').textContent = D.label ? 'Hello ' + D.label + '.' : '';
    $('gate').hidden = true;
    $('diary').hidden = false;
    draw();
    return r;
  }
  async function openDiary() {
    var pin = $('pin').value.replace(/\D/g, '');
    if (pin.length !== 6) {
      msg('gatemsg', 'Type the 6-digit code.');
      return;
    }
    PIN = pin;
    $('open').disabled = true;
    var r = await load().catch(function () {
      return { ok: false, status: 0, j: {} };
    });
    $('open').disabled = false;
    if (r.ok) {
      try {
        sessionStorage.setItem('dsh' + T, PIN);
      } catch (e) {}
      msg('gatemsg', '');
    } else
      msg(
        'gatemsg',
        r.status === 429
          ? 'Too many wrong tries. Please wait 15 minutes and try again.'
          : r.status === 404
            ? 'The diary is not ready yet. Ask the owner to open the app once.'
            : r.status === 403
              ? 'That code is not right, or the link has been switched off.'
              : 'Could not reach the diary. Check your connection and try again.'
      );
  }
  async function bookIt() {
    var who = $('who').value.trim().replace(/\s+/g, ' '),
      ph = $('ph').value.trim();
    /* the name and a phone number are both needed, so the diary's owner can always reach the person (the booking itself is locked,
       so only this page can check them) */
    if (who.length < 2) {
      msg('status', 'Please say who the appointment is for. Their name is needed.');
      $('who').focus();
      return;
    }
    if (/[^\d\s+()\-.]/.test(ph) || ph.replace(/\D/g, '').length < 7 || ph.replace(/\D/g, '').length > 15) {
      msg(
        'status',
        'Please add a phone number we can reach them on, with at least 7 digits, for example 07123 456789.'
      );
      $('ph').focus();
      return;
    }
    var len = +$('len').value || D.slot;
    $('book').disabled = true;
    try {
      var blob = await lock({
        w: who,
        p: ph,
        n: $('note').value.trim(),
        by: D.label || ''
      });
      var r = await call('diary-book', { t: T, pin: PIN, d: pick.d, s: pick.s, e: pick.s + len, blob: blob });
      if (r.ok) {
        msg(
          'status',
          'Booked: ' + dname(pick.d) + ' at ' + hm(pick.s) + ' for ' + who + '. It has gone into the diary.',
          'ok'
        );
        $('form').hidden = true;
        $('who').value = '';
        $('ph').value = '';
        $('note').value = '';
        pick = null;
        await load();
      } else if (r.status === 409) {
        msg('status', 'Sorry, that time has just been taken or is no longer open. Please choose another.');
        $('form').hidden = true;
        pick = null;
        await load();
      } else if (r.status === 429) msg('status', 'Too many bookings for now. Please try again later.');
      else msg('status', 'That did not go through. Please try again.');
    } catch (e) {
      msg('status', 'That did not go through. Check your connection and try again.');
    }
    $('book').disabled = false;
  }
  if (!/^[a-z0-9]{8,40}$/.test(T) || !/^[A-Za-z0-9_-]{20,24}$/.test(K)) {
    $('bad').hidden = false;
    return;
  }
  $('gate').hidden = false;
  $('open').addEventListener('click', openDiary);
  $('pin').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') openDiary();
  });
  $('prev').addEventListener('click', function () {
    off = Math.max(0, off - 7);
    draw();
  });
  $('next').addEventListener('click', function () {
    off += 7;
    draw();
  });
  $('days').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.slot');
    if (b) chooseSlot(b.getAttribute('data-d'), +b.getAttribute('data-s'));
  });
  $('book').addEventListener('click', bookIt);
  $('cancel').addEventListener('click', function () {
    pick = null;
    $('form').hidden = true;
    draw();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && D) load();
  });
  try {
    var saved = sessionStorage.getItem('dsh' + T);
    if (saved && /^\d{6}$/.test(saved)) {
      PIN = saved;
      load().then(function (r) {
        if (!r.ok) {
          try {
            sessionStorage.removeItem('dsh' + T);
          } catch (e) {}
        }
      });
    } else if (T && K) {
      /* a link made without a 6-digit code opens straight away; one that needs a code fails here and the code box stays */
      load().catch(function () {});
    }
  } catch (e) {}
})();
