'use strict';
/* MySimpleDesk app: Accountants: ask a client for documents.
   Each client gets their own private link. The client opens it on their phone (receipts.html), photographs the documents,
   they are turned into one PDF on the phone and sent back. This file makes the link and the message to send with it.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
/* only accountants and mortgage advisers ask clients for documents */
function rcptOn(id) {
  return id === 'accountant' || id === 'mortgage';
}
/* a short private code: 12 letters and digits (no look-alikes such as 0, o, 1, l), about 59 bits, so it cannot be guessed */
function rcptNew() {
  var al = 'abcdefghjkmnpqrstuvwxyz23456789',
    a = new Uint8Array(12),
    out = '',
    i;
  crypto.getRandomValues(a);
  for (i = 0; i < a.length; i++) out += al.charAt(a[i] % al.length);
  return out;
}
function rcptBiz() {
  var p = profA();
  return String((typeof BIZ !== 'undefined' && BIZ.name) || p.biz || p.name || '').trim();
}
/* the private link is short: the business name and the client's first name are kept with the code on our server */
function rcptLink(c, tok) {
  return location.origin + '/r/' + tok;
}
function rcptText(first, link) {
  var adv = (profA().name || '').trim();
  return (
    'Hi ' +
    (first || 'there') +
    ', ' +
    (adv ? 'this is ' + adv + '. ' : '') +
    'Please send me your documents using this private link: ' +
    link +
    '\n\nOpen it on your device, take a clear photo of each document and press Send documents.' +
    (adv ? ' Thanks, ' + adv : '')
  );
}
/* calls to our server are signed with the proof Microsoft or Google gave the app at sign-in, so only this accountant's own files are reachable */
async function rcptFetch(path, opt) {
  var idt = window.CD_idt ? await window.CD_idt() : '';
  if (!idt) return { ok: false, status: 401 };
  opt = opt || {};
  opt.headers = Object.assign({ Authorization: 'Bearer ' + idt }, opt.headers || {});
  return fetch(path, opt);
}
/* switch a link on (add) or off (revoke) on our server, so it only works while it should */
async function rcptReg(c, tok, action) {
  if (window.CD_DEMO) return true;
  try {
    var r = await rcptFetch('/api/receipt-link', {
      method: 'POST',
      body: JSON.stringify({
        t: tok,
        label: bdFirst(((c.applicants || [])[0] || {}).name || '') || '',
        b: rcptBiz(),
        action: action
      })
    });
    return !!r.ok;
  } catch (e) {
    return false;
  }
}
/* a dated line in the client's notes each time a request for documents is sent */
function rcptNote(c, how) {
  var rec =
    cases.filter(function (x) {
      return x.id === c.id;
    })[0] || c;
  patch(c.id, {
    notes: (rec.notes || []).concat([{ ts: Date.now(), text: 'Asked for documents (' + how + ').' }])
  });
}
function rcptAsk(c) {
  var old = document.getElementById('rcOv');
  if (old) old.remove();
  var tok = c.rcptToken || '';
  if (!/^[a-z0-9]{8,40}$/.test(tok)) {
    tok = rcptNew();
    patch(c.id, { rcptToken: tok, rcptAt: Date.now() });
  }
  var ppl = [];
  (c.applicants || []).forEach(function (p) {
    var em = String(p.email || '').trim();
    if (bdIntl(p.phone) || em)
      ppl.push({ name: p.name || 'Client', phone: bdIntl(p.phone) ? p.phone : '', email: em });
  });
  var ov = document.createElement('div');
  ov.id = 'rcOv';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:270;background:rgba(8,14,18,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML =
    '<div role="dialog" aria-modal="true" aria-label="Ask for documents" style="background:var(--surface,#fff);color:var(--ink,#101C26);width:min(600px,100%);max-height:92vh;overflow:auto;border-radius:14px;padding:18px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">Ask ' +
    esc(names(c)) +
    ' for documents</h2><button type="button" class="btn ghost" id="rcX">Close</button></div>' +
    '<p class="muted" style="margin:8px 0 12px">This client has their own private link. They open it on their device, take a photo of each document, and the photos are sent to you as one PDF.</p>' +
    (ppl.length > 1
      ? '<label class="f">Send to<select id="rcTo">' +
        ppl
          .map(function (p, i) {
            return '<option value="' + i + '">' + esc(p.name) + ' · ' + esc(p.phone || p.email) + '</option>';
          })
          .join('') +
        '</select></label>'
      : ppl.length === 1
        ? '<div class="f"><span>Send to</span><div style="padding:8px 0">' +
          esc(ppl[0].name) +
          ' · ' +
          esc(ppl[0].phone || ppl[0].email) +
          '</div></div>'
        : '<label class="f">Client WhatsApp number<input type="tel" id="rcNum" placeholder="07..."></label>') +
    '<p id="rcState" class="muted" role="status" style="margin:0 0 8px;font-size:13px">Switching the link on…</p>' +
    '<label class="f">Their private link<input id="rcLink" readonly style="width:100%;box-sizing:border-box" aria-label="Their private link"></label>' +
    '<label class="f">Message (you can edit it before sending)<textarea id="rcTxt" rows="7" style="width:100%;box-sizing:border-box"></textarea></label>' +
    '<div class="add" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="rcWa" disabled>Open WhatsApp</button><button type="button" class="btn ghost" id="rcEm" disabled>Send by email</button><button type="button" class="btn ghost" id="rcCopy" disabled>Copy link</button><button type="button" class="btn ghost" id="rcRetry" hidden>Try again</button></div>' +
    '<p class="muted" style="font-size:12px;margin:10px 0 0">Anyone who has this link can send documents to you, so send it only to this client. If it goes to the wrong person, make a new link and the old one stops working.</p>' +
    '<div class="add" style="margin-top:8px"><button type="button" class="btn ghost sm" id="rcNew">Make a new link</button></div></div>';
  document.body.appendChild(ov);
  function who() {
    var s = document.getElementById('rcTo'),
      p = ppl[s ? +s.value : 0];
    return p || { name: names(c), phone: (document.getElementById('rcNum') || {}).value || '', email: '' };
  }
  function first() {
    return bdFirst(who().name) || '';
  }
  function fill() {
    document.getElementById('rcLink').value = rcptLink(c, tok);
    document.getElementById('rcTxt').value = rcptText(first(), rcptLink(c, tok));
  }
  fill();
  /* the buttons wait until the link is switched on, so a link that does not work is never sent */
  async function switchOn() {
    var st = document.getElementById('rcState');
    st.textContent = 'Switching the link on…';
    ['rcWa', 'rcEm', 'rcCopy'].forEach(function (id) {
      document.getElementById(id).disabled = true;
    });
    document.getElementById('rcRetry').hidden = true;
    var ok = await rcptReg(c, tok, 'add');
    if (!document.getElementById('rcOv')) return;
    st.textContent = ok
      ? 'This link is switched on. Documents your client sends come to you.'
      : 'The link could not be switched on yet. Check you are online and signed in, then try again.';
    st.style.color = ok ? '' : '#A3261F';
    ['rcWa', 'rcEm', 'rcCopy'].forEach(function (id) {
      document.getElementById(id).disabled = !ok;
    });
    document.getElementById('rcRetry').hidden = ok;
  }
  switchOn();
  ov.addEventListener('change', function (e) {
    if (e.target.id === 'rcTo') fill();
  });
  ov.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (e.target === ov) {
      ov.remove();
      return;
    }
    if (!b) return;
    var tx = document.getElementById('rcTxt').value;
    if (b.id === 'rcX') ov.remove();
    else if (b.id === 'rcRetry') switchOn();
    else if (b.id === 'rcCopy') {
      var l = document.getElementById('rcLink');
      l.select();
      try {
        navigator.clipboard.writeText(l.value).then(
          function () {
            toast('Link copied');
          },
          function () {
            document.execCommand('copy');
            toast('Link copied');
          }
        );
      } catch (x) {
        document.execCommand('copy');
        toast('Link copied');
      }
      rcptNote(c, 'link copied to send');
    } else if (b.id === 'rcWa') {
      var n = bdIntl(who().phone);
      if (!n) {
        toast("Enter the client's WhatsApp number first");
        var ni = document.getElementById('rcNum');
        if (ni) ni.focus();
        return;
      }
      waGo('https://wa.me/' + n + '?text=' + encodeURIComponent(tx));
      toast('WhatsApp opened');
      rcptNote(c, 'by WhatsApp');
    } else if (b.id === 'rcEm') {
      var em = who().email;
      if (!em) {
        toast('This client has no email address saved.');
        return;
      }
      window.location.href =
        'mailto:' +
        em +
        '?subject=' +
        encodeURIComponent('Please send your documents') +
        '&body=' +
        encodeURIComponent(tx);
      toast('Email opened');
      rcptNote(c, 'by email');
    } else if (b.id === 'rcNew') {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed');
        b.textContent = 'Confirm: the old link will stop working';
        return;
      }
      var oldTok = tok;
      tok = rcptNew();
      patch(c.id, {
        rcptToken: tok,
        rcptAt: Date.now(),
        rcptOld: (c.rcptOld || []).concat([oldTok]).slice(-6)
      });
      rcptReg(c, oldTok, 'revoke');
      b.classList.remove('armed');
      b.textContent = 'Make a new link';
      fill();
      switchOn();
      toast('New link made. The old one no longer works.');
    }
  });
}
/* the top menu button: ask someone who is not on the list yet. The name and a way to reach them make their record; then the
   usual "ask for documents" window opens. For a client already on the list, open them and press Request Client Documents. */
function rcptNewClient() {
  overlay(
    'rnOv',
    '<div class="dhd"><h2>Request documents from a new client</h2><button type="button" class="btn ghost" data-rnclose="1">Close</button></div>' +
      '<p class="muted" style="margin:6px 0 12px">Add the name and how to reach them. They are added to your list, and you can then send them their private link. For a client already on your list, open them and press Request Client Documents.</p>' +
      '<form id="rnForm" autocomplete="off" novalidate><div class="grid">' +
      '<label class="f wide">Name (required)<input id="rn-name" maxlength="80" placeholder="e.g. Alex Example"></label>' +
      '<label class="f">Mobile (for WhatsApp)<input id="rn-ph" type="tel" maxlength="20" placeholder="07..."></label>' +
      '<label class="f">Email<input id="rn-em" type="email" maxlength="120"></label></div>' +
      '<p id="rnMsg" role="alert" style="margin:0 0 8px;color:#b3261e;font-size:13px;font-weight:600"></p>' +
      '<div class="add"><button type="submit" class="btn">Continue</button><button type="button" class="btn ghost" data-rnclose="1">Cancel</button></div></form>'
  );
  setTimeout(function () {
    var f = $('#rn-name');
    if (f) f.focus();
  }, 50);
}
document.addEventListener('click', function (e) {
  if (e.target && e.target.closest && e.target.closest('[data-rnclose]')) closeOv('rnOv');
});
document.addEventListener('submit', function (e) {
  if (!e.target || e.target.id !== 'rnForm') return;
  e.preventDefault();
  var nm = ($('#rn-name').value || '').trim().replace(/\s+/g, ' '),
    ph = ($('#rn-ph').value || '').trim(),
    em = ($('#rn-em').value || '').trim(),
    msg = $('#rnMsg');
  if (!nm) {
    msg.textContent = 'Add their name.';
    $('#rn-name').focus();
    return;
  }
  if (!bdIntl(ph) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
    msg.textContent = 'Add a mobile number or an email address so you can send them the link.';
    return;
  }
  var a = { name: nm };
  if (ph) a.phone = ph;
  if (em) a.email = em;
  var data = { applicants: [a] };
  if (T.id === 'mortgage') {
    var tmp = { id: 'new', applicants: data.applicants, clientNo: '' };
    givePersonNos(tmp);
    if (tmp.clientNo) data.clientNo = tmp.clientNo;
  }
  if (!data.clientNo) data.clientNo = nextClientNo();
  tagTr(data);
  var ref = col.doc();
  data.createdAt = Date.now();
  data.updatedAt = data.createdAt;
  data.tasks = [];
  data.notes = [];
  closeOv('rnOv');
  write(ref.id, function () {
    return ref.set(data);
  }).then(function () {
    var n = 0,
      t = setInterval(function () {
        var c = casesAll.filter(function (x) {
          return x.id === ref.id;
        })[0];
        if (c || ++n > 20) {
          clearInterval(t);
          if (c) rcptAsk(c);
        }
      }, 100);
  });
});
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('#rcptBtn');
  if (!b) return;
  var c = currentCase();
  if (c) rcptAsk(c);
});

/* ---------- collecting what clients have sent ----------
   The PDF waits on our server only until this app picks it up. It is saved in your own drive (Clients / <client> / Documents),
   noted on the client's record for you to review, and then deleted from our server. */
var rcptBusy = false;
function rcptFolder(c) {
  var nm = c ? (c.clientNo ? c.clientNo + ' - ' : '') + names(c) : 'Unmatched documents';
  return (
    nm
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) || 'Client'
  );
}
function rcptCaseFor(token) {
  return (
    casesAll.filter(function (x) {
      return x.rcptToken === token || (x.rcptOld || []).indexOf(token) > -1;
    })[0] || null
  );
}
async function rcptFile(item) {
  var c = rcptCaseFor(item.token),
    done =
      c &&
      (c.receipts || []).some(function (x) {
        return x.sid === item.id;
      });
  if (!done) {
    var r = await rcptFetch('/api/receipts/' + item.id);
    if (!r.ok) return false;
    var blob = await r.blob(),
      d = new Date(item.created),
      two = function (n) {
        return ('0' + n).slice(-2);
      },
      fname =
        'Documents ' +
        d.getFullYear() +
        '-' +
        two(d.getMonth() + 1) +
        '-' +
        two(d.getDate()) +
        ' ' +
        two(d.getHours()) +
        two(d.getMinutes()) +
        ' (' +
        item.pages +
        (item.pages === 1 ? ' page' : ' pages') +
        ').pdf',
      up = await window.CD_files.upload(rcptFolder(c), fname, blob, 'Documents', 'Clients');
    if (c) {
      var fresh = casesAll.filter(function (x) {
        return x.id === c.id;
      })[0];
      await patch(c.id, {
        receipts: ((fresh && fresh.receipts) || []).concat([
          {
            sid: item.id,
            fid: up.id || '',
            name: up.name || fname,
            url: up.url || '',
            at: item.created,
            pages: item.pages,
            note: item.note || '',
            state: 'new'
          }
        ])
      });
    }
  }
  var del = await rcptFetch('/api/receipts/' + item.id, { method: 'DELETE' });
  return !!del.ok;
}
async function rcptPull() {
  if (
    rcptBusy ||
    window.CD_DEMO ||
    !window.CD_files ||
    !loaded ||
    typeof TRADES === 'undefined' ||
    !TRADES.some(rcptOn)
  )
    return;
  rcptBusy = true;
  try {
    var r = await rcptFetch('/api/receipts');
    if (!r.ok) return;
    var j = await r.json(),
      n = 0;
    for (var i = 0; i < (j.items || []).length; i++) {
      try {
        if (await rcptFile(j.items[i])) n++;
      } catch (e) {
        /* it stays on our server and is tried again next time */
      }
    }
    if (n)
      toast(
        n === 1
          ? 'A client sent a document. It is saved in their folder.'
          : n + ' documents from clients are saved in their folders.'
      );
  } catch (e) {
    /* offline or signed out: tried again later */
  } finally {
    rcptBusy = false;
  }
}
function rcptStart() {
  setTimeout(rcptPull, 5000);
  setInterval(rcptPull, 5 * 60000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') setTimeout(rcptPull, 1500);
  });
}
/* ---------- reviewing ---------- */
function rcptNewOnes() {
  var out = [];
  casesAll.forEach(function (c) {
    (c.receipts || []).forEach(function (x) {
      if (x.state === 'new') out.push({ c: c, x: x });
    });
  });
  return out;
}
/* a bar at the top: how many receipts are waiting to be reviewed */
function rcptBar() {
  var b = document.getElementById('rcBar');
  if (!b) return;
  var l =
    typeof T !== 'undefined' && rcptOn(T.id)
      ? rcptNewOnes().filter(function (o) {
          return trOf(o.c) === T.id;
        })
      : [];
  if (!l.length) {
    b.hidden = true;
    b.innerHTML = '';
    return;
  }
  var cl = {};
  l.forEach(function (o) {
    cl[o.c.id] = 1;
  });
  var nc = Object.keys(cl).length;
  b.hidden = false;
  b.innerHTML =
    '<div class="rcbar"><span><b>' +
    l.length +
    (l.length === 1 ? ' new document' : ' new documents') +
    '</b> from ' +
    nc +
    (nc === 1 ? ' client' : ' clients') +
    ' to review.</span><button type="button" class="btn sm" data-rcrev="1">Review</button></div>';
}
function rcptFill() {
  var box = document.getElementById('rcptBox');
  if (!box) return;
  var c = currentCase();
  if (!c || !(c.receipts || []).length) {
    box.innerHTML = '';
    return;
  }
  var list = c.receipts.slice().sort(function (a, b) {
    return b.at - a.at;
  });
  box.innerHTML =
    '<fieldset id="rcptFs"><legend>Documents from your client</legend><ul class="rclist">' +
    list
      .map(function (x) {
        var nw = x.state === 'new';
        return (
          '<li class="rcrow' +
          (nw ? ' rcnew' : '') +
          '"><div><b>' +
          esc(fd(iso(new Date(x.at)))) +
          '</b> · ' +
          x.pages +
          (x.pages === 1 ? ' page' : ' pages') +
          (nw ? ' <span class="chip warn">New</span>' : '') +
          (x.note ? '<div class="muted">' + esc(x.note) + '</div>' : '') +
          '</div>' +
          (x.url
            ? '<a class="btn ghost sm" href="' + esc(x.url) + '" target="_blank" rel="noopener">Open</a>'
            : '') +
          '<button type="button" class="btn ' +
          (nw ? '' : 'ghost ') +
          'sm" data-rcdone="' +
          esc(x.sid) +
          '">' +
          (nw ? 'Mark reviewed' : 'Reviewed') +
          '</button></li>'
        );
      })
      .join('') +
    '</ul></fieldset>';
  /* with receipts waiting, the list is open, not folded away behind Show (the section is opened as the page is laid out) */
  if (
    list.some(function (x) {
      return x.state === 'new';
    })
  )
    colOpen['documents from your client'] = true;
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  if (t.closest('[data-rcrev]')) {
    var f = rcptNewOnes()[0];
    if (f) {
      openDrawer(f.c.id);
      setTimeout(function () {
        var fs = document.getElementById('rcptFs');
        if (fs) fs.scrollIntoView({ block: 'start' });
      }, 400);
    }
    return;
  }
  var d = t.closest('[data-rcdone]');
  if (d) {
    var c = currentCase();
    if (!c) return;
    var sid = d.getAttribute('data-rcdone');
    patch(c.id, {
      receipts: (c.receipts || []).map(function (x) {
        return x.sid === sid ? Object.assign({}, x, { state: x.state === 'new' ? 'done' : 'new' }) : x;
      })
    });
  }
});
