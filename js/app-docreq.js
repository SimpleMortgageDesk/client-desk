'use strict';
/* MySimpleDesk app: Mortgage adviser: Documents required.
   A list of the usual documents. The adviser ticks the ones this client needs to send, emails the list to the client, and ticks each one as it arrives.
   The list is kept on the case (docReq). Each item: { id, n: the name, need: true, got: when it arrived, sent: when it was last asked for, custom: true for one typed in }.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var drOpenG = {},
  drOpenId = '';
var DR_LIST = [
  [
    'Identity and address',
    [
      ['id', 'Photo ID (passport or driving licence)'],
      ['poa', 'Proof of address (a bill or bank statement from the last 3 months)']
    ]
  ],
  [
    'Income: employed',
    [
      ['pay', 'Last 3 months of payslips'],
      ['p60', 'Latest P60'],
      ['bank3', 'Last 3 months of personal bank statements'],
      ['newjob', 'Employment contract (if the job is new)']
    ]
  ],
  [
    'Income: self-employed',
    [
      ['sa302', 'SA302s and tax year overviews (last 2 to 3 years)'],
      ['accts', 'Business accounts (last 2 to 3 years)'],
      ['bizbank', 'Last 3 to 6 months of business bank statements'],
      ['acref', "Accountant's letter or reference"]
    ]
  ],
  [
    'Deposit and the property',
    [
      ['deposit', 'Proof of deposit (bank statements showing the savings)'],
      ['gift', 'Gifted deposit letter, signed by the person giving the gift'],
      ['sof', 'Evidence of where the money came from (for example the sale of a property)'],
      ['memo', 'Sales memorandum or reservation form (for a purchase)']
    ]
  ],
  [
    'Existing mortgage and rentals',
    [
      ['mstat', 'Latest mortgage statement'],
      ['tenancy', 'Tenancy agreement (for buy to let, or if you rent now)'],
      ['portf', 'List of your rental properties, with the mortgage and rent on each']
    ]
  ],
  [
    'Debts and commitments',
    [
      ['debts', 'Statements for loans, credit cards and other debts'],
      ['credit', 'Free credit report (the full report, not just the score)']
    ]
  ]
];
function drName(k) {
  var n = '';
  DR_LIST.forEach(function (g) {
    g[1].forEach(function (x) {
      if (x[0] === k) n = x[1];
    });
  });
  return n;
}
function drItems(c) {
  return (c && c.docReq) || [];
}
function drOf(c, k) {
  return (
    drItems(c).filter(function (x) {
      return x.id === k;
    })[0] || null
  );
}
function drOutstanding(c) {
  return drItems(c).filter(function (x) {
    return x.need && !x.got;
  });
}
function drSummary(c) {
  var all = drItems(c).filter(function (x) {
      return x.need;
    }),
    got = all.filter(function (x) {
      return x.got;
    }).length;
  return all.length ? got + ' of ' + all.length + ' received' : '';
}
function drChips(x) {
  if (x.got) return '<span class="chip ok">Received ' + esc(fd(iso(new Date(x.got)))) + '</span>';
  if (x.sent) return '<span class="chip">Asked ' + esc(fd(iso(new Date(x.sent)))) + '</span>';
  return '';
}
/* the adviser's own credit report link: asked for here, next to the tick, and used in the email */
function drLinkBox() {
  return (
    '<div class="drlink"><label class="f">Your link for the free credit report<input type="url" id="drLinkIn" placeholder="Paste your Checkmyfile link, starting https://" value="' +
    esc(drCfg.creditLink || '') +
    '"><span class="muted" style="font-size:12px">Saved for next time. It goes into the email, so each client can get their free full credit report.</span></label></div>'
  );
}
function drRow(c, k, name, custom) {
  var x = drOf(c, k),
    need = !!(x && x.need);
  return (
    '<div class="drrow' +
    (x && x.got ? ' got' : '') +
    '"><label class="drneed"><input type="checkbox" data-drneed="' +
    esc(k) +
    '"' +
    (need ? ' checked' : '') +
    ' aria-label="Needed: ' +
    esc(name) +
    '"><span>' +
    esc(name) +
    '</span></label>' +
    (need
      ? '<span class="drst">' +
        drChips(x) +
        '<label class="drgot"><input type="checkbox" data-drgot="' +
        esc(k) +
        '"' +
        (x.got ? ' checked' : '') +
        ' aria-label="Received: ' +
        esc(name) +
        '"><span>Received</span></label></span>'
      : '') +
    (custom
      ? '<button type="button" class="btn ghost sm danger" data-drdel="' +
        esc(k) +
        '" aria-label="Remove ' +
        esc(name) +
        '">Remove</button>'
      : '') +
    '</div>' +
    (k === 'credit' && need ? drLinkBox() : '')
  );
}
function drBody(c) {
  var items = drItems(c),
    custom = items.filter(function (x) {
      return x.custom;
    }),
    out = drOutstanding(c).length;
  var h =
    '<p class="muted" style="margin:0 0 8px">Tick the documents this client needs to send. Then email them the list, and tick each one as it arrives.</p>';
  DR_LIST.forEach(function (g, gi) {
    var n = g[1].filter(function (x) {
      var it = drOf(c, x[0]);
      return it && it.need;
    }).length;
    h +=
      '<details class="drgrp" data-drgrp="' +
      gi +
      '"' +
      (n || (drOpenId === c.id && drOpenG[gi]) ? ' open' : '') +
      '><summary><b>' +
      esc(g[0]) +
      '</b>' +
      (n ? ' <span class="chip">' + n + ' needed</span>' : '') +
      '</summary>' +
      g[1]
        .map(function (x) {
          return drRow(c, x[0], x[1], false);
        })
        .join('') +
      '</details>';
  });
  h +=
    '<div class="drgrp drother"><b>Customer documents</b><p class="muted" style="margin:2px 0 6px">Need something that is not in the list above? Type its name and press Add. It joins the email, and you can tick it received like the others.</p>' +
    custom
      .map(function (x) {
        return drRow(c, x.id, x.n, true);
      })
      .join('') +
    '<div class="dradd"><input type="text" id="drNew" placeholder="Name the document, for example: Letter from your employer" aria-label="Name of another document to ask for"><button type="button" class="btn ghost sm" id="drAdd">Add</button></div></div>';
  h +=
    '<div class="add" style="margin-top:10px;align-items:center"><button type="button" class="btn" id="drSend">Email the list to the client</button>' +
    '<span class="muted" id="drOut">' +
    (out ? out + (out === 1 ? ' document' : ' documents') + ' still to arrive' : '') +
    '</span></div>';
  return h;
}
function drFs(c, id) {
  return (
    '<fieldset id="drFs"><legend>Documents required <span class="lgsum" id="drSum">' +
    esc(drSummary(c)) +
    '</span></legend><div id="drBody">' +
    (id
      ? drBody(c)
      : '<p class="muted" style="margin:0">Add the applicant first. The case saves by itself, then you can choose the documents here.</p>') +
    '</div></fieldset>'
  );
}
function drDraw() {
  var c = currentCase(),
    b = document.getElementById('drBody');
  if (!c || !b) return;
  var open = {};
  b.querySelectorAll('details.drgrp').forEach(function (d) {
    open[d.getAttribute('data-drgrp')] = d.open;
  });
  drOpenG = open;
  drOpenId = c.id;
  b.innerHTML = drBody(c);
  var s = document.getElementById('drSum');
  if (s) s.textContent = drSummary(c);
}
function drSave(c, items) {
  c.docReq = items;
  patch(c.id, { docReq: items });
  drDraw();
}
/* ---------- the email ---------- */
/* the adviser's own link for the free credit report is kept in their settings (never in the app's code), and asked for once */
var drCfg = {},
  drCfgAt = 0;
function drLinkOk(v) {
  return /^https:\/\/[^\s]+$/i.test(String(v || '').trim());
}
function drCfgSave(up) {
  drCfgAt = Date.now();
  drCfg = Object.assign({}, drCfg, up);
  var d = Object.assign({}, drCfg, { updatedAt: Date.now() });
  if (setCol)
    write('set-docreq', function () {
      return setCol.doc('docreq').set(d);
    });
}
/* an optional line at the very end of the email, off unless the adviser ticks it */
/* some email programs (on Windows especially) cut off or refuse a mail link longer than about 2,000 characters */
var DR_MAX = 1900;
var DR_FOOT =
  'Powered by MySimpleDesk: a simple diary and file organiser for home and work\nhttps://mysimpledesk.co.uk';
function drJoin(a) {
  return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}
function drMsg(firsts, list, link, foot) {
  var seen = {},
    /* each line of the signature once: the job title and the business name can be the same words */
    sig = (((typeof mkSig === 'function' ? mkSig() : '') || (profA().name || '').trim()) + '')
      .split('\n')
      .filter(function (l) {
        var k = l.trim().toLowerCase();
        if (!k || seen[k]) return false;
        seen[k] = 1;
        return true;
      })
      .join('\n'),
    many = firsts.length > 1,
    cr = list.some(function (x) {
      return x.id === 'credit';
    });
  return (
    'Hi ' +
    (drJoin(firsts.filter(Boolean)) || 'there') +
    ',\n\nThank you for getting in touch with me about your mortgage. I am looking forward to helping ' +
    (many ? 'you both' : 'you') +
    '.\n\nTo get things moving, please could you send me the documents below:\n\n' +
    list
      .map(function (x, i) {
        return i + 1 + '. ' + x.n + (x.id === 'credit' && link ? ' (use the link below)' : '');
      })
      .join('\n') +
    '\n\nDo not worry if some of these take a little time to find. You can simply reply to this email with a clear photo or PDF of each one. If you are not sure about any of them, or cannot find something, just let me know and I will help.' +
    (cr && link
      ? '\n\nFor the credit report, ' +
        (many ? 'please each use' : 'please use') +
        ' the link below to get your free full credit report (not just the score), which brings together Experian, Equifax and TransUnion:\n' +
        link
      : '') +
    '\n\nThanks again, and speak soon.\n\nKind regards' +
    (sig ? ',\n' + sig : '') +
    (foot ? '\n\n--\n' + DR_FOOT : '')
  );
}
function drAsk(c) {
  var list = drOutstanding(c);
  if (!list.length) {
    toast(
      drItems(c).some(function (x) {
        return x.need;
      })
        ? 'All the documents you asked for have arrived.'
        : 'Tick the documents this client needs to send first.'
    );
    return;
  }
  var ppl = [],
    noEm = [];
  (c.applicants || []).forEach(function (p) {
    var em = String(p.email || '').trim();
    if (em) ppl.push({ name: p.name || 'Client', email: em });
    else if (String(p.name || '').trim()) noEm.push(p.name);
  });
  var hasCr = list.some(function (x) {
    return x.id === 'credit';
  });
  var sel = ppl.length
    ? ppl.length > 1
      ? '<label class="f">Send to<select id="drTo"><option value="all">' +
        (ppl.length === 2 ? 'Both of them' : 'All ' + ppl.length) +
        ': ' +
        esc(
          ppl
            .map(function (p) {
              return bdFirst(p.name) || p.name;
            })
            .join(', ')
        ) +
        '</option>' +
        ppl
          .map(function (p, i) {
            return '<option value="' + i + '">Only ' + esc(p.name) + ' · ' + esc(p.email) + '</option>';
          })
          .join('') +
        '</select></label>'
      : '<div class="f"><span>Send to</span><div style="padding:8px 0">' +
        esc(ppl[0].name) +
        ' · ' +
        esc(ppl[0].email) +
        '</div></div>'
    : '<label class="f">Client email address<input type="email" id="drAddr" autocomplete="off"></label>';
  overlay(
    'drOv',
    '<div class="dhd"><h2>Ask ' +
      esc(names(c)) +
      ' for documents</h2><button type="button" class="btn ghost" data-drclose="1">Close</button></div>' +
      '<p class="muted" style="margin:4px 0 8px">This opens your own email app with the message ready. Read it, change anything you like, and press Send there.</p>' +
      sel +
      (noEm.length
        ? '<p class="muted" style="margin:0 0 8px;font-size:13px">No email address is saved for ' +
          esc(drJoin(noEm)) +
          ', so it is not included.</p>'
        : '') +
      (hasCr
        ? '<label class="f">Your link for the free credit report<input type="url" id="drCl" placeholder="Paste your Checkmyfile link, starting https://" value="' +
          esc(drCfg.creditLink || '') +
          '"><span class="muted" style="font-size:12px">Saved for next time. It goes into the message below.</span></label>'
        : '') +
      '<label class="f">Subject<input type="text" id="drSub" value="Your mortgage: the documents I need"></label>' +
      '<label class="drfoot"><input type="checkbox" id="drFoot"' +
      (drCfg.footer ? ' checked' : '') +
      '><span>Add a small line about MySimpleDesk at the end of the email (your choice is remembered)</span></label>' +
      '<label class="f">Message (you can edit it)<textarea id="drTxt" rows="14"></textarea></label>' +
      '<div class="add" style="margin-top:10px"><button type="button" class="btn" id="drGo">Open my email app</button><button type="button" class="btn ghost" id="drCopy">Copy the message</button></div>' +
      '<p class="muted" id="drLong" role="status" hidden style="font-size:13px;margin:8px 0 0">This message is long. Some email programs cut off or refuse a message this long. If yours does, press <b>Copy the message</b> and paste it into a new email.</p>' +
      '<p class="muted" style="font-size:12px;margin:8px 0 0">When you open your email app, these documents are marked as asked for today.</p>',
    false
  );
  /* who the email goes to: everyone with an email address, or just the one chosen */
  function who() {
    var s = document.getElementById('drTo'),
      v = s ? s.value : '0';
    if (!ppl.length) {
      var ad = String((document.getElementById('drAddr') || {}).value || '').trim();
      return { names: [], emails: ad ? [ad] : [] };
    }
    var pick = v === 'all' ? ppl : [ppl[+v] || ppl[0]];
    return {
      names: pick.map(function (p) {
        return bdFirst(p.name) || '';
      }),
      emails: pick.map(function (p) {
        return p.email;
      })
    };
  }
  function link() {
    var l = document.getElementById('drCl');
    return l && drLinkOk(l.value) ? l.value.trim() : '';
  }
  function mailto(ems) {
    return (
      'mailto:' +
      ems
        .map(function (em) {
          return String(em).trim();
        })
        .join(',') +
      '?subject=' +
      encodeURIComponent(document.getElementById('drSub').value) +
      '&body=' +
      encodeURIComponent(document.getElementById('drTxt').value.replace(/\n/g, '\r\n'))
    );
  }
  /* shows the "this message is long" note when the mail link is longer than some email programs accept */
  function longNote() {
    var n = document.getElementById('drLong');
    if (n) n.hidden = mailto(who().emails).length <= DR_MAX;
  }
  function fill() {
    document.getElementById('drTxt').value = drMsg(
      who().names,
      list,
      link(),
      (document.getElementById('drFoot') || {}).checked
    );
    longNote();
  }
  fill();
  var ov = document.getElementById('drOv');
  ov.addEventListener('input', function (e) {
    if (e.target.id === 'drTxt' || e.target.id === 'drSub') longNote();
  });
  ov.addEventListener('change', function (e) {
    if (e.target.id === 'drTo') fill();
    if (e.target.id === 'drFoot') {
      drCfgSave({ footer: e.target.checked });
      fill();
    }
    if (e.target.id === 'drCl') {
      var v = String(e.target.value || '').trim();
      if (v && !drLinkOk(v)) {
        toast('That does not look like a web link. It should start with https://');
        return;
      }
      drCfgSave({ creditLink: v });
      fill();
    }
  });
  ov.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (e.target === ov || (b && b.hasAttribute('data-drclose'))) {
      ov.remove();
      return;
    }
    if (!b) return;
    var tx = document.getElementById('drTxt').value;
    if (b.id === 'drCopy') {
      try {
        navigator.clipboard.writeText(tx).then(
          function () {
            toast('Message copied');
          },
          function () {
            toast('Could not copy. Select the message and copy it.');
          }
        );
      } catch (x) {
        toast('Could not copy. Select the message and copy it.');
      }
      return;
    }
    if (b.id !== 'drGo') return;
    var ems = who().emails;
    if (
      !ems.length ||
      !ems.every(function (em) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(em).trim());
      })
    ) {
      toast('Enter a valid email address for the client first.');
      var a = document.getElementById('drAddr');
      if (a) a.focus();
      return;
    }
    var cur = currentCase() || c,
      now = Date.now(),
      ids = list.map(function (x) {
        return x.id;
      });
    var items = drItems(cur).map(function (x) {
      return ids.indexOf(x.id) > -1 ? Object.assign({}, x, { sent: now }) : x;
    });
    cur.docReq = items;
    patch(cur.id, {
      docReq: items,
      notes: (cur.notes || []).concat([
        {
          ts: now,
          text:
            'Asked for documents (email' +
            (ems.length > 1 ? ', to ' + ems.length + ' people' : '') +
            '): ' +
            list.length +
            (list.length === 1 ? ' document.' : ' documents.')
        }
      ])
    });
    drDraw();
    var longMail = mailto(ems).length > DR_MAX;
    window.location.href = mailto(ems);
    toast(
      longMail
        ? 'Email opened. The message is long: if it was cut short, use Copy the message.'
        : 'Email opened'
    );
    ov.remove();
  });
}
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#drFs')) return;
  if (t.id === 'drLinkIn') {
    var lv = String(t.value || '').trim();
    if (lv && !drLinkOk(lv)) {
      toast('That does not look like a web link. It should start with https://');
      return;
    }
    drCfgSave({ creditLink: lv });
    toast(lv ? 'Credit report link saved' : 'Credit report link removed');
    return;
  }
  var c = currentCase();
  if (!c) return;
  var nk = t.getAttribute('data-drneed'),
    gk = t.getAttribute('data-drgot'),
    items = drItems(c).slice();
  if (nk) {
    var i = items
      .map(function (x) {
        return x.id;
      })
      .indexOf(nk);
    if (i < 0) items.push({ id: nk, n: drName(nk), need: t.checked, got: 0, sent: 0 });
    else items[i] = Object.assign({}, items[i], { need: t.checked, got: t.checked ? items[i].got : 0 });
    /* a preset that is unticked and was never asked for is dropped, so the list holds only what matters */
    items = items.filter(function (x) {
      return x.custom || x.need || x.sent || x.got;
    });
    drSave(c, items);
  } else if (gk) {
    drSave(
      c,
      items.map(function (x) {
        return x.id === gk ? Object.assign({}, x, { got: t.checked ? Date.now() : 0 }) : x;
      })
    );
  }
});
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#drFs')) return;
  var c = currentCase();
  if (!c) return;
  if (t.closest('#drSend')) {
    drAsk(c);
    return;
  }
  var addIt = function () {
    var inp = document.getElementById('drNew'),
      v = String((inp && inp.value) || '').trim();
    if (!v) {
      if (inp) inp.focus();
      return;
    }
    drSave(
      c,
      drItems(c).concat([{ id: 'c' + uid(), n: v.slice(0, 120), need: true, got: 0, sent: 0, custom: true }])
    );
    var n2 = document.getElementById('drNew');
    if (n2) n2.focus();
  };
  if (t.closest('#drAdd')) {
    addIt();
    return;
  }
  var d = t.closest('[data-drdel]');
  if (d) {
    var k = d.getAttribute('data-drdel');
    drSave(
      c,
      drItems(c).filter(function (x) {
        return x.id !== k;
      })
    );
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && e.target && e.target.id === 'drNew') {
    e.preventDefault();
    var b = document.getElementById('drAdd');
    if (b) b.click();
  }
});
