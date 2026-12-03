'use strict';
/* MySimpleDesk app: Accountants: ask a client for receipts.
   Each client gets their own private link. The client opens it on their phone (receipts.html), photographs the receipts,
   they are turned into one PDF on the phone and sent back. This file makes the link and the message to send with it.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function rcptNew() {
  var a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.prototype.map
    .call(a, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    })
    .join('');
}
function rcptBiz() {
  var p = profA();
  return String((typeof BIZ !== 'undefined' && BIZ.name) || p.biz || p.name || '').trim();
}
/* the private link: the code and the names after the # are not sent to our server when the page is fetched */
function rcptLink(c, tok) {
  var first = bdFirst(((c.applicants || [])[0] || {}).name || '');
  return (
    location.origin +
    '/receipts#t=' +
    tok +
    '&b=' +
    encodeURIComponent(rcptBiz()) +
    '&c=' +
    encodeURIComponent(first || '')
  );
}
function rcptText(first, link) {
  var adv = (profA().name || '').trim();
  return (
    'Hi ' +
    (first || 'there') +
    ', ' +
    (adv ? 'this is ' + adv + '. ' : '') +
    'Please send me your receipts using this private link: ' +
    link +
    '\n\nOpen it on your phone, take a clear photo of each receipt and press Send.' +
    (adv ? ' Thanks, ' + adv : '')
  );
}
function rcptAsk(c) {
  var old = document.getElementById('rcOv');
  if (old) old.remove();
  var tok = c.rcptToken || '';
  if (!/^[a-f0-9]{32}$/.test(tok)) {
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
    '<div role="dialog" aria-modal="true" aria-label="Ask for receipts" style="background:var(--surface,#fff);color:var(--ink,#101C26);width:min(600px,100%);max-height:92vh;overflow:auto;border-radius:14px;padding:18px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">Ask ' +
    esc(names(c)) +
    ' for receipts</h2><button type="button" class="btn ghost" id="rcX">Close</button></div>' +
    '<p class="muted" style="margin:8px 0 12px">This client has their own private link. They open it on their phone, take a photo of each receipt, and the photos are sent to you as one PDF.</p>' +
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
    '<label class="f">Their private link<input id="rcLink" readonly style="width:100%;box-sizing:border-box" aria-label="Their private link"></label>' +
    '<label class="f">Message (you can edit it before sending)<textarea id="rcTxt" rows="7" style="width:100%;box-sizing:border-box"></textarea></label>' +
    '<div class="add" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="rcWa">Open WhatsApp</button><button type="button" class="btn ghost" id="rcEm">Send by email</button><button type="button" class="btn ghost" id="rcCopy">Copy link</button></div>' +
    '<p class="muted" style="font-size:12px;margin:10px 0 0">Anyone who has this link can send receipts to you, so send it only to this client. If it goes to the wrong person, make a new link and the old one stops working.</p>' +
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
        encodeURIComponent('Please send your receipts') +
        '&body=' +
        encodeURIComponent(tx);
      toast('Email opened');
    } else if (b.id === 'rcNew') {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed');
        b.textContent = 'Confirm: the old link will stop working';
        return;
      }
      tok = rcptNew();
      patch(c.id, { rcptToken: tok, rcptAt: Date.now() });
      b.classList.remove('armed');
      b.textContent = 'Make a new link';
      fill();
      toast('New link made. The old one no longer works.');
    }
  });
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('#rcptBtn');
  if (!b) return;
  var c = currentCase();
  if (c) rcptAsk(c);
});
