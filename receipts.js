'use strict';
/* MySimpleDesk: the page a client opens from their accountant's link, to send receipts.
   The photos are shrunk and turned into one PDF here on the phone, then sent with the link's private code.
   The link looks like  /receipts#t=<code>&b=<business name>&c=<first name>  (the part after # is never sent to a server by the browser). */
(function () {
  /* a different link opened in the same tab: start again with it */
  window.addEventListener('hashchange', function () {
    location.reload();
  });
  var $ = function (id) {
    return document.getElementById(id);
  };
  var MAX_SIDE = 1600,
    QUALITY = 0.72,
    MAX_PAGES = 12;
  var shots = [];
  var p = new URLSearchParams(location.hash.replace(/^#/, ''));
  /* a short link is /r/<code>; older links are /receipts#t=<code>&b=<business>&c=<first name> */
  var pm = /^\/r\/([a-z0-9]{8,40})\/?$/.exec(location.pathname),
    token = pm ? pm[1] : (p.get('t') || '').trim().toLowerCase();
  function start(biz, first) {
    biz = (biz || '').trim().slice(0, 80);
    first = (first || '').trim().slice(0, 40);
    $('app').hidden = false;
    if (biz) {
      $('biz').textContent = biz;
      $('biz2').textContent = biz;
    }
    $('namebox').hidden = !!first;
    if (first) $('forwho').textContent = 'These are for ' + first.replace(/\.+$/, '') + '.';
    window.__biz = biz;
  }
  function bad(text) {
    if (text) $('badmsg').textContent = text;
    $('bad').hidden = false;
  }
  if (!/^[a-z0-9]{8,40}$/.test(token)) {
    bad();
    return;
  }
  if (pm) {
    fetch('/api/receipt-info?t=' + encodeURIComponent(token))
      .then(function (r) {
        if (r.status === 404 || r.status === 410) throw new Error('gone');
        if (!r.ok) throw new Error('off');
        return r.json();
      })
      .then(function (j) {
        start(j.b, j.c);
      })
      .catch(function (e) {
        bad(
          e.message === 'gone'
            ? 'This link is not active. Please ask for a new one to be sent to you.'
            : 'Sending is not switched on yet. Please try again later.'
        );
      });
  } else start(p.get('b'), p.get('c'));

  /* a photo, turned the right way up and shrunk to about 300 KB */
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file),
        img = new Image();
      img.onload = function () {
        var w = img.naturalWidth,
          h = img.naturalHeight,
          s = Math.min(1, MAX_SIDE / Math.max(w, h)),
          c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * s));
        c.height = Math.max(1, Math.round(h * s));
        var g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(
          function (b) {
            if (!b) return reject(new Error('Could not read that photo.'));
            b.arrayBuffer().then(function (buf) {
              resolve({ w: c.width, h: c.height, bytes: new Uint8Array(buf), url: URL.createObjectURL(b) });
            });
          },
          'image/jpeg',
          QUALITY
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read that photo. Please try again.'));
      };
      img.src = url;
    });
  }

  /* one PDF, one receipt to a page (A4), built here without any library */
  function buildPdf(list) {
    var enc = new TextEncoder(),
      chunks = [],
      offs = [],
      len = 0;
    function put(x) {
      var b = typeof x === 'string' ? enc.encode(x) : x;
      chunks.push(b);
      len += b.length;
    }
    function obj(n, body) {
      offs[n] = len;
      put(n + ' 0 obj\n');
      put(body);
      put('\nendobj\n');
    }
    var N = list.length,
      W = 595,
      H = 842,
      M = 28;
    put('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [];
    for (var i = 0; i < N; i++) kids.push(3 + i * 3 + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>');
    list.forEach(function (s, i) {
      var pg = 3 + i * 3,
        ct = pg + 1,
        im = pg + 2,
        sc = Math.min((W - 2 * M) / s.w, (H - 2 * M) / s.h),
        dw = s.w * sc,
        dh = s.h * sc,
        x = (W - dw) / 2,
        y = (H - dh) / 2,
        cs =
          'q ' +
          dw.toFixed(2) +
          ' 0 0 ' +
          dh.toFixed(2) +
          ' ' +
          x.toFixed(2) +
          ' ' +
          y.toFixed(2) +
          ' cm /Im0 Do Q';
      obj(
        pg,
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
          W +
          ' ' +
          H +
          '] /Resources << /XObject << /Im0 ' +
          im +
          ' 0 R >> >> /Contents ' +
          ct +
          ' 0 R >>'
      );
      obj(ct, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
      offs[im] = len;
      put(
        im +
          ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
          s.w +
          ' /Height ' +
          s.h +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
          s.bytes.length +
          ' >>\nstream\n'
      );
      put(s.bytes);
      put('\nendstream\nendobj\n');
    });
    var total = 3 + N * 3,
      xref = len;
    put('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var k = 1; k < total; k++) put(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(len),
      pos = 0;
    chunks.forEach(function (c) {
      out.set(c, pos);
      pos += c.length;
    });
    return out;
  }

  function say(text, kind) {
    var s = $('status');
    s.innerHTML = '';
    if (!text) return;
    var d = document.createElement('div');
    d.className = 'msg ' + (kind || '');
    d.textContent = text;
    s.appendChild(d);
  }
  function kb(n) {
    return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  function draw() {
    var t = $('thumbs');
    t.innerHTML = '';
    shots.forEach(function (s, i) {
      var d = document.createElement('div');
      d.className = 'th';
      var im = document.createElement('img');
      im.src = s.url;
      im.alt = 'Document ' + (i + 1);
      var n = document.createElement('span');
      n.className = 'n';
      n.textContent = String(i + 1);
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'x';
      x.setAttribute('aria-label', 'Remove document ' + (i + 1));
      x.innerHTML = '&times;';
      x.onclick = function () {
        URL.revokeObjectURL(s.url);
        shots.splice(i, 1);
        draw();
      };
      d.appendChild(im);
      d.appendChild(n);
      d.appendChild(x);
      t.appendChild(d);
    });
    var tot = shots.reduce(function (a, s) {
      return a + s.bytes.length;
    }, 0);
    $('count').textContent = shots.length
      ? shots.length + (shots.length === 1 ? ' document' : ' documents') + ' ready (about ' + kb(tot) + ')'
      : '';
    $('notebox').hidden = !shots.length;
    $('send').disabled = !shots.length;
    $('send').textContent = shots.length > 1 ? 'Send ' + shots.length + ' documents' : 'Send documents';
  }
  function add(files) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) {
      return /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name);
    });
    if (!list.length) return;
    say('Getting your photos ready…');
    var room = MAX_PAGES - shots.length;
    if (list.length > room) {
      list = list.slice(0, Math.max(0, room));
      say('You can send up to ' + MAX_PAGES + ' documents at a time. Send these, then send more.', 'bad');
    }
    list
      .reduce(function (chain, f) {
        return chain.then(function () {
          /* crop each photo to the document first (the photo itself when no clear document is found) */
          return (window.scCropFile ? scCropFile(f) : Promise.resolve(f)).then(shrink).then(function (s) {
            shots.push(s);
          });
        });
      }, Promise.resolve())
      .then(function () {
        if (!$('status').querySelector('.bad')) say('');
        draw();
      })
      .catch(function (e) {
        say(e.message || 'Could not read that photo.', 'bad');
        draw();
      });
  }
  $('cam').addEventListener('change', function (e) {
    add(e.target.files);
    e.target.value = '';
  });
  $('pick').addEventListener('change', function (e) {
    add(e.target.files);
    e.target.value = '';
  });
  /* Take a photo opens the live camera (a border round the document) where the phone allows it; otherwise the phone's own camera app */
  $('camBtn').addEventListener('click', function (e) {
    if (window.camOk && camOk()) {
      e.preventDefault();
      $('cam').click();
    }
  });
  ['camBtn', 'pickBtn'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        $(id).click();
      }
    });
  });

  var sending = false;
  $('send').addEventListener('click', function () {
    if (sending || !shots.length) return;
    var who = $('namebox').hidden ? '' : ($('fromname').value || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!$('namebox').hidden && !who) {
      say('Please add your name first, so they know who sent these.', 'bad');
      $('fromname').focus();
      return;
    }
    sending = true;
    $('send').disabled = true;
    say('Sending…');
    var pdf = new Blob([buildPdf(shots)], { type: 'application/pdf' }),
      fd = new FormData();
    fd.append('t', token);
    fd.append(
      'note',
      ((who ? 'From ' + who.replace(/\./g, '') + '. ' : '') + ($('note').value || '').trim()).slice(0, 300)
    );
    fd.append('pages', String(shots.length));
    fd.append('file', pdf, 'receipts.pdf');
    fetch('/api/receipt', { method: 'POST', body: fd })
      .then(function (r) {
        if (r.status === 404 || r.status === 410)
          return r
            .clone()
            .json()
            .catch(function () {
              return {};
            })
            .then(function (j) {
              /* our server answered: this link is not (or no longer) switched on for the accountant */
              if (j && j.error === 'unknown link')
                throw new Error('This link is not active. Please ask for a new one to be sent to you.');
              return r;
            });
        return r;
      })
      .then(function (r) {
        if (r.status === 404 || r.status === 405 || r.status === 501 || r.status === 503)
          throw new Error('off');
        if (!r.ok)
          throw new Error(
            r.status === 429
              ? 'Too many sent today. Please try again tomorrow.'
              : r.status === 410
                ? 'This link has expired. Please ask for a new one.'
                : 'It could not be sent. Please try again.'
          );
        return r;
      })
      .then(function () {
        $('app').hidden = true;
        $('done').hidden = false;
        $('donemsg').textContent =
          'Your ' +
          (shots.length === 1 ? 'document has' : shots.length + ' documents have') +
          ' been sent' +
          (window.__biz ? ' to ' + window.__biz : '') +
          '.';
        shots.forEach(function (s) {
          URL.revokeObjectURL(s.url);
        });
        shots = [];
        draw();
      })
      .catch(function (e) {
        say(
          e.message === 'off'
            ? 'Sending is not switched on yet. Please try again later.'
            : e.message || 'It could not be sent. Please try again.',
          'bad'
        );
      })
      .then(function () {
        sending = false;
        $('send').disabled = !shots.length;
      });
  });
  $('again').addEventListener('click', function () {
    $('done').hidden = true;
    $('app').hidden = false;
    $('note').value = '';
    say('');
  });
})();
