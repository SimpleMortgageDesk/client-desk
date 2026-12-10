'use strict';
/* ---------- Lenders: one tap to a lender's own website (mortgage advisers) ---------- */
/* Each entry is [name, web address]: the lender's own page for brokers (intermediaries). Lenders whose site would not open here point to their main page. */
var LENDERS = [
  ['3MC', 'www.3mc.co.uk/'],
  ['Accord Mortgages', 'www.accordmortgages.com/'],
  ['Affirmative', 'www.affirmativefinance.co.uk/'],
  ['Afin Bank', 'afinbank.com/for-intermediaries/'],
  ['Age Partnership', 'www.agepartnership.co.uk/'],
  ['Aldermore', 'www.aldermore.co.uk/intermediaries/'],
  ['Atom Bank', 'www.atombank.co.uk/intermediaries/residential/'],
  ['Aviva', 'connect.avivab2b.co.uk/'],
  ['Bank of Ireland UK', 'www.bankofirelanduk.com/mortgages/intermediaries-live-chat/'],
  ['Barclays', 'intermediaries.uk.barclays/home/'],
  ['Bath Building Society', 'www.bathbuildingsociety.co.uk/intermediaries/'],
  ['Beverley Building Society', 'beverleybs.co.uk/intermediaries/'],
  ['Bluestone Mortgages', 'bluestonemortgages.co.uk/brokers/'],
  ['BM Solutions', 'www.bmsolutionsonline.co.uk/IntermediariesOnline/Login/Public/Login.aspx'],
  ['Brightstar Financial', 'www.brightstarfinancial.co.uk/'],
  ['Buckinghamshire Building Society', 'www.bucksbs.co.uk/intermediaries/'],
  ['BuildLoan', 'broker.portal.buildloan.co.uk/'],
  ['Canada Life', 'www.canadalife.co.uk/adviser-support/'],
  ['Catalyst Property Finance', 'catalystpf.co.uk/intermediary/'],
  ['CHL Mortgages', 'chl.co.uk/'],
  ['Chorley Building Society', 'www.chorleybs.co.uk/intermediary'],
  ['Clydesdale', 'www.clydesdaleforintermediaries.co.uk/'],
  ['Coutts', 'www.coutts.com/intermediary-partners.html'],
  ['Coventry Building Society', 'www.coventryforintermediaries.co.uk/'],
  ['Crystal Finance', 'www.crystalsf.com/'],
  ['Darlington Building Society', 'www.darlington.co.uk/darlington-intermediaries/'],
  ['Dudley Building Society', 'www.dudleybuildingsociety.co.uk/intermediaries/'],
  ['Earl Shilton Building Society', 'www.esbs.co.uk/intermediaries/'],
  ['Ecology Building Society', 'www.ecology.co.uk/mortgages/intermediary-hub/'],
  ['Family Building Society', 'intermediaries.familybuildingsociety.co.uk/'],
  ['Fleet Mortgages', 'www.fleetmortgages.co.uk/'],
  ['Foundation', 'www.foundationlending.co.uk/intermediaries/'],
  ['Furness Building Society', 'www.furnessbs.co.uk/intermediaries'],
  ['Gable Mortgages', 'www.gablemortgages.co.uk/'],
  ['Gatehouse Bank', 'gatehousebank.com/intermediaries'],
  ['Gen H', 'www.genh.co.uk/'],
  ['Greenfield Bridging', 'www.greenfieldbridging.co.uk/'],
  ['Halifax', 'www.halifax-intermediaries.co.uk/'],
  ['Hampshire Trust Bank', 'www.htb.co.uk/intermediaries/'],
  ['Hanley Economic Building Society', 'www.thehanley.co.uk/intermediaries/mortgages'],
  ['Harpenden Building Society', 'www.harpendenbs.co.uk/intermediaries/'],
  ['Hinckley and Rugby Building Society', 'intermediaries.hrbs.co.uk/'],
  ['Hodge', 'jhodge.com/'],
  ['HSBC UK', 'intermediaries.hsbc.co.uk/'],
  ['Impact Specialist Finance', 'www.impactsf.co.uk/'],
  ['Interbay', 'www.interbay.co.uk/'],
  ['Just', 'www.justadviser.com/'],
  ['Kensington', 'www.kensingtonmortgages.co.uk/intermediaries'],
  ['Kent Reliance', 'www.kentreliance.co.uk/'],
  ['Key Partnerships', 'www.keypartnerships.co.uk/'],
  ['Keystone Property Finance', 'www.keystonepf.co.uk/'],
  ['Landbay', 'landbay.co.uk/intermediaries/'],
  ['Leeds Building Society', 'www.leedsbuildingsociety.co.uk/intermediaries/'],
  ['Leek Building Society', 'www.leekbs.co.uk/intermediaries/'],
  ['Legal & General Home Finance', 'www.legalandgeneral.com/adviser/'],
  ['Lendco', 'www.lendco.co.uk/'],
  ['LendInvest', 'www.lendinvest.com/'],
  ['LiveMore', 'www.livemore.co.uk/'],
  ['Loughborough Building Society', 'www.theloughborough.co.uk/'],
  ['LV=', 'www.lv.com/'],
  ['Mansfield Building Society', 'www.mansfieldbs.co.uk/intermediaries/'],
  ['Market Harborough Building Society', 'mhbs.co.uk/intermediaries/'],
  ['Marsden Building Society', 'www.themarsden.co.uk/intermediaries'],
  ['Melton Building Society', 'www.melton.co.uk/'],
  ['Metro Bank', 'www.metrobankonline.co.uk/intermediaries/'],
  ['Moda Mortgages', 'modamortgages.co.uk/intermediaries'],
  ['Molo Finance', 'molofinance.com/'],
  ['Monmouthshire Building Society', 'www.mbs-intermediaries.com/'],
  ['More2Life', 'www.more2life.co.uk/adviser-hub'],
  ['Nationwide', 'www.nationwide-intermediary.co.uk/'],
  ['NatWest', 'www.intermediary.natwest.com/'],
  ['Newbury Building Society', 'www.newbury.co.uk/intermediaries/'],
  ['Newcastle Building Society', 'newcastleforintermediaries.co.uk/'],
  ['Nottingham Building Society', 'www.thenottingham.com/intermediaries'],
  ['Paragon', 'www.paragonbank.co.uk/'],
  ['Penrith Building Society', 'intermediaries.penrithbs.co.uk/'],
  ['Pepper Money', 'www.pepper.money/broker/'],
  ['Perenna Bank', 'perenna.com/brokers'],
  ['Positive Lending', 'positivelending.co.uk/'],
  ['Precise Mortgages', 'www.precisemortgages.co.uk/intermediaries'],
  ['Principality Building Society', 'www.principality.co.uk/intermediaries'],
  ['Private Finance', 'www.privatefinance.co.uk/'],
  ['Progressive Building Society', 'theprogressive.com/'],
  ['Pure Retirement', 'pureretirement.co.uk/'],
  ['Quantum Mortgages', 'www.quantummortgages.co.uk/'],
  ['Rely', 'www.relymortgages.co.uk/intermediaries'],
  ['Royal London', 'adviser.royallondon.com/'],
  ['Saffron Building Society', 'www.saffronforintermediaries.co.uk/'],
  ['Santander', 'www.santanderforintermediaries.co.uk/'],
  ['Scottish Building Society', 'www.scottishbs.co.uk/'],
  ['Scottish Widows', 'www.scottishwidows.co.uk/'],
  ['Skipton Building Society', 'www.skipton.co.uk/'],
  ['Stride Up', 'www.strideup.com/'],
  ['Suffolk Building Society', 'www.suffolkforintermediaries.co.uk/'],
  ['Swansea Building Society', 'www.swansea-bs.co.uk/broker-zone/swansea-intermediaries'],
  ['TAB', 'www.tabmortgage.co.uk/'],
  ['Tandem', 'www.tandem.co.uk/'],
  ['Teachers Building Society', 'www.teachersbuildingsociety.co.uk/intermediaries'],
  ['The Cambridge Building Society', 'www.cambridgeforintermediaries.co.uk/'],
  ['The Co-operative Bank', 'www.co-operativebank.co.uk/'],
  ['The Mortgage Lender', 'www.themortgagelender.com/'],
  ['The Mortgage Works', 'www.themortgageworks.co.uk/intermediaries'],
  ['The Stafford Building Society', 'www.thestafford.co.uk/'],
  ['Tipton & Coseley Building Society', 'www.thetipton.co.uk/'],
  ['Together', 'togethermoney.com/intermediaries'],
  ['TSB', 'www.tsb.co.uk/'],
  ['Twenty7tec', 'www.twenty7tec.com/'],
  ['United Trust Bank', 'www.utbank.co.uk/intermediaries/'],
  ['Vernon Building Society', 'www.thevernon.co.uk/'],
  ['Vida Homeloans', 'www.vida.co.uk/'],
  ['Virgin Money', 'intermediaries.virginmoney.com/'],
  ['Watts Commercial Finance', 'www.wattscommercial.co.uk/'],
  ['West One', 'www.westoneloans.co.uk/'],
  ['Zephyr Homeloans', 'zephyrhomeloans.co.uk/']
];
/* protection providers (life cover, critical illness, income protection): [name, web address] */
var PROVIDERS = [
  ['Aviva', 'connect.avivab2b.co.uk/'],
  ['Canada Life', 'www.canadalife.co.uk/adviser-support/'],
  ['Cirencester Friendly Society', 'www.cirencesterfriendly.co.uk/'],
  ['Guardian', 'www.guardianfs.co.uk/'],
  ['Holloway Friendly Society', 'www.hollowayfriendly.co.uk/'],
  ['Legal & General', 'www.legalandgeneral.com/adviser/'],
  ['LV=', 'www.lv.com/'],
  ['Royal London', 'adviser.royallondon.com/'],
  ['Scottish Friendly', 'www.scottishfriendly.co.uk/'],
  ['Scottish Widows', 'www.scottishwidows.co.uk/'],
  ['Shepherds Friendly', 'www.shepherdsfriendly.co.uk/'],
  ['The Exeter', 'www.the-exeter.com/'],
  ['Vitality', 'www.vitality.co.uk/'],
  ['Wesleyan', 'www.wesleyan.co.uk/'],
  ['Zurich', 'adviser.zurich.co.uk/']
];
var lenTab = 'len',
  LEN_TABS = [
    ['len', 'Lenders'],
    ['prot', 'Protection Providers']
  ];
var lenEdit = false;
/* the adviser's own changes live in the business settings: lenders they added, built-in ones they removed,
   and the user name and password they keep for each lender's broker site */
function lenPart(m) {
  m = m && typeof m === 'object' ? m : {};
  return {
    add: Array.isArray(m.add) ? m.add : [],
    gone: Array.isArray(m.gone) ? m.gone : [],
    login: m.login && typeof m.login === 'object' ? m.login : {}
  };
}
function lenMine() {
  var m = (BIZ || {}).lenders || {},
    r = lenPart(m);
  r.prot = lenPart(m.prot);
  return r;
}
/* the part of the saved data for the tab on screen: the lenders, or the protection providers */
function lenSet(m) {
  return lenTab === 'prot' ? m.prot : m;
}
function lenList() {
  return lenTab === 'prot' ? PROVIDERS : LENDERS;
}
function lenWord() {
  return lenTab === 'prot' ? 'provider' : 'lender';
}
function lenSave(m) {
  var nb = Object.assign({}, BIZ, { lenders: m });
  BIZ = nb;
  if (typeof setCol !== 'undefined' && setCol)
    write('set-biz', function () {
      return setCol.doc('business').set(nb);
    });
}
/* turn what was typed into a safe web address, or '' when it is not one */
function lenUrl(v) {
  v = String(v || '').trim();
  if (!v) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
  return /^https?:\/\/[^\s/]+\.[^\s/]+[^\s]*$/i.test(v) ? v : '';
}
function lenHref(u) {
  return /^https?:\/\//i.test(u) ? u : 'https://' + u;
}
/* each lender gets its own mild colour, always the same one for the same name */
function lenHue(n) {
  var h = 0,
    hues = [150, 30, 350, 215, 265, 48, 182, 200, 322, 88];
  for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 9973;
  return hues[h % hues.length];
}
function lenShell() {
  lenTab = 'len';
  lenEdit = false;
  return (
    '<div class="calcwrap lenwrap"><div class="calchead"><h1>Lenders and Protection Providers</h1></div>' +
    '<div class="calctabs" role="tablist" aria-label="Lenders and Protection Providers">' +
    LEN_TABS.map(function (t) {
      return (
        '<button type="button" role="tab" data-lentab="' +
        t[0] +
        '" aria-selected="' +
        (lenTab === t[0]) +
        '">' +
        t[1] +
        '</button>'
      );
    }).join('') +
    '</div><div id="lenBody">' +
    lenBodyHTML() +
    '</div></div>'
  );
}
function lenBodyHTML() {
  var w = lenWord();
  return (
    '<p class="muted">Tap a ' +
    w +
    "'s name to open its broker site in a new tab. You can keep your BDM's name, phone and email, and your own user name and password, for each one here.</p>" +
    '<label class="f">Find a ' +
    w +
    '<input id="lenQ" type="search" autocomplete="off" placeholder="Type part of a name" aria-label="Find a ' +
    w +
    '"></label>' +
    '<div class="lentools"><button type="button" class="btn ghost sm" id="lenEditBtn"></button> <button type="button" class="btn ghost sm" id="lenSaveCopy">Save a copy</button> <label class="btn ghost sm lenload">Load a copy<input type="file" id="lenLoad" accept=".json,application/json" hidden></label> <span id="lenCopyMsg" class="muted" role="status"></span></div>' +
    '<div id="lenForm"></div><div id="lenList"></div>' +
    '<p class="muted lennote">Your user names and passwords are saved with the rest of your records, in your own cloud storage, and nowhere else. Do not use this on a shared computer.</p>'
  );
}
/* a box for one of the details kept against a lender */
function lenBox(nm, f, type, val, what, max) {
  return (
    '<td><input class="leni" type="' +
    type +
    '" data-lenlogin="' +
    nm +
    '" data-f="' +
    f +
    '" value="' +
    esc(val || '') +
    '" maxlength="' +
    (max || 120) +
    '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' +
    what +
    ' for ' +
    nm +
    '"></td>'
  );
}
function lenRows() {
  var m = lenMine(),
    st = lenSet(m),
    rows = lenList()
      .filter(function (l) {
        return st.gone.indexOf(l[0]) < 0;
      })
      .map(function (l) {
        return { n: l[0], u: l[1], own: false };
      });
  st.add.forEach(function (l) {
    rows.push({ n: l[0], u: l[1], own: true });
  });
  rows.sort(function (a, b) {
    return a.n.toLowerCase() < b.n.toLowerCase() ? -1 : 1;
  });
  return rows;
}
function lenUpdate() {
  var q = (($('#lenQ') || {}).value || '').trim().toLowerCase(),
    m = lenSet(lenMine()),
    w = lenWord(),
    rows = lenRows().filter(function (l) {
      return !q || l.n.toLowerCase().indexOf(q) > -1;
    }),
    out = '';
  if (rows.length) {
    out =
      '<div class="lentblw"><table class="lentbl"><thead><tr><th>' +
      (lenTab === 'prot' ? 'Provider' : 'Lender') +
      '</th><th>BDM name</th><th>BDM phone no</th><th>BDM email</th><th>User name</th><th>Password</th><th>Agency no and notes</th>' +
      (lenEdit ? '<th><span class="sr">Remove</span></th>' : '') +
      '</tr></thead><tbody>';
    rows.forEach(function (l) {
      var lg = m.login[l.n] || {},
        nm = esc(l.n);
      out +=
        '<tr><td class="lenn">' +
        (l.u
          ? '<a class="lenb" style="--h:' +
            lenHue(l.n) +
            '" href="' +
            esc(lenHref(l.u)) +
            '" target="_blank" rel="noopener noreferrer" title="Open ' +
            nm +
            ' in a new tab">' +
            nm +
            '</a>'
          : '<span class="lenb" style="--h:' + lenHue(l.n) + '">' + nm + '</span>') +
        (l.own ? ' <small class="muted">(yours)</small>' : '') +
        '</td>' +
        lenBox(nm, 'bn', 'text', lg.bn, 'BDM name') +
        lenBox(nm, 'bp', 'tel', lg.bp, 'BDM phone no') +
        lenBox(nm, 'be', 'email', lg.be, 'BDM email') +
        '<td><input class="leni" type="text" data-lenlogin="' +
        nm +
        '" data-f="u" value="' +
        esc(lg.u || '') +
        '" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="User name for ' +
        nm +
        '"></td>' +
        '<td class="lenpw"><input class="leni" type="password" data-lenlogin="' +
        nm +
        '" data-f="p" value="' +
        esc(lg.p || '') +
        '" maxlength="120" autocomplete="new-password" autocapitalize="off" spellcheck="false" aria-label="Password for ' +
        nm +
        '"><button type="button" class="lenshow" data-lenshow aria-label="Show password for ' +
        nm +
        '">Show</button></td>' +
        lenBox(nm, 'nt', 'text', lg.nt, 'Agency no and notes', 400) +
        (lenEdit
          ? '<td><button type="button" class="lendel" data-lendel="' +
            nm +
            '" data-lenown="' +
            (l.own ? 1 : 0) +
            '" aria-label="Remove ' +
            nm +
            '" title="Remove ' +
            nm +
            '">&times;</button></td>'
          : '') +
        '</tr>';
    });
    out += '</tbody></table></div>';
  }
  $('#lenList').innerHTML = out || '<p class="muted">No ' + w + ' matches that.</p>';
  var eb = $('#lenEditBtn');
  if (eb) eb.textContent = lenEdit ? 'Done' : 'Add or remove ' + w + 's';
  var f = $('#lenForm');
  if (f) {
    if (!lenEdit) f.innerHTML = '';
    else {
      if (!f.querySelector('#lenName'))
        f.innerHTML =
          '<div class="lenadd"><label class="f">' +
          (lenTab === 'prot' ? 'Provider' : 'Lender') +
          ' name<input id="lenName" type="text" maxlength="60" autocomplete="off" placeholder="e.g. Example Building Society"></label>' +
          '<label class="f">Website address<input id="lenUrl" type="text" maxlength="300" autocomplete="off" inputmode="url" placeholder="e.g. www.example.co.uk/brokers (optional)"></label>' +
          '<div><button type="button" class="btn pri sm" id="lenAddBtn">Add ' +
          w +
          '</button> <span id="lenMsg" class="muted" role="status"></span></div>' +
          '<div id="lenGone"></div></div>';
      var g = f.querySelector('#lenGone');
      if (g)
        g.innerHTML = m.gone.length
          ? '<p><button type="button" class="btn ghost sm" id="lenRestore">Bring back the ' +
            m.gone.length +
            ' ' +
            w +
            (m.gone.length === 1 ? '' : 's') +
            ' I removed</button></p>'
          : '';
    }
  }
}
function lenAddOne() {
  var n = (($('#lenName') || {}).value || '').trim().replace(/\s+/g, ' '),
    u = lenUrl(($('#lenUrl') || {}).value),
    msg = $('#lenMsg');
  function say(t) {
    if (msg) msg.textContent = t;
  }
  if (!n) return say('Type the ' + lenWord() + ' name.');
  if (($('#lenUrl') || {}).value.trim() && !u) return say('That website address does not look right.');
  var all = lenMine(),
    m = lenSet(all);
  if (
    lenRows().some(function (l) {
      return l.n.toLowerCase() === n.toLowerCase();
    })
  )
    return say(n + ' is already in the list.');
  m.add.push([n, u]);
  lenSave(all);
  $('#lenName').value = '';
  $('#lenUrl').value = '';
  say(n + ' added.');
  lenUpdate();
  toast(n + ' added');
}
document.addEventListener('input', function (e) {
  if (e.target && e.target.id === 'lenQ') lenUpdate();
});
/* anything typed in a row (BDM details, user name, password) is saved as soon as the box is left */
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || !t.getAttribute || !t.hasAttribute('data-lenlogin')) return;
  var nm = t.getAttribute('data-lenlogin'),
    f = /^(u|p|bn|bp|be|nt)$/.test(t.getAttribute('data-f')) ? t.getAttribute('data-f') : 'u',
    all = lenMine(),
    m = lenSet(all),
    lg = Object.assign({}, m.login[nm] || {});
  lg[f] = t.value;
  if (!lg.u && !lg.p && !lg.bn && !lg.bp && !lg.be && !lg.nt) delete m.login[nm];
  else m.login[nm] = lg;
  lenSave(all);
  toast('Saved');
});
document.addEventListener('click', function (e) {
  var t =
    e.target && e.target.closest
      ? e.target.closest('#lenEditBtn, #lenAddBtn, #lenRestore, [data-lendel], [data-lenshow], [data-lentab]')
      : null;
  if (!t) return;
  if (t.hasAttribute('data-lenshow')) {
    var pi = t.parentNode.querySelector('input');
    if (pi) {
      var show = pi.type === 'password';
      pi.type = show ? 'text' : 'password';
      t.textContent = show ? 'Hide' : 'Show';
    }
  } else if (t.hasAttribute('data-lentab')) {
    lenTab = t.getAttribute('data-lentab');
    lenEdit = false;
    Array.prototype.forEach.call(document.querySelectorAll('[data-lentab]'), function (x) {
      x.setAttribute('aria-selected', String(x.getAttribute('data-lentab') === lenTab));
    });
    $('#lenBody').innerHTML = lenBodyHTML();
    lenUpdate();
  } else if (t.id === 'lenEditBtn') {
    lenEdit = !lenEdit;
    lenUpdate();
  } else if (t.id === 'lenAddBtn') lenAddOne();
  else if (t.id === 'lenRestore') {
    var am = lenMine();
    lenSet(am).gone = [];
    lenSave(am);
    lenUpdate();
    toast('Brought back');
  } else {
    var nm = t.getAttribute('data-lendel'),
      am2 = lenMine(),
      mm = lenSet(am2);
    if (t.getAttribute('data-lenown') === '1') {
      mm.add = mm.add.filter(function (l) {
        return l[0] !== nm;
      });
      delete mm.login[nm];
    } else if (mm.gone.indexOf(nm) < 0) mm.gone.push(nm);
    lenSave(am2);
    lenUpdate();
    toast(nm + ' removed');
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && e.target && (e.target.id === 'lenName' || e.target.id === 'lenUrl')) {
    e.preventDefault();
    lenAddOne();
  }
});

/* a copy of everything kept on this page, as a file: to keep safe, to move to another device, or to load back */
function lenTrim(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}
function lenClean(part) {
  var r = { add: [], gone: [], login: {} };
  part = part && typeof part === 'object' ? part : {};
  (Array.isArray(part.add) ? part.add : []).slice(0, 600).forEach(function (a) {
    var n = Array.isArray(a) ? lenTrim(a[0], 60) : '',
      u = Array.isArray(a) ? lenTrim(a[1], 300) : '';
    if (n && (!u || lenUrl(u))) r.add.push([n, u ? lenUrl(u) : '']);
  });
  (Array.isArray(part.gone) ? part.gone : []).slice(0, 600).forEach(function (g) {
    if (lenTrim(g, 60)) r.gone.push(lenTrim(g, 60));
  });
  var lg = part.login && typeof part.login === 'object' ? part.login : {};
  Object.keys(lg)
    .slice(0, 600)
    .forEach(function (k) {
      var d = lg[k] && typeof lg[k] === 'object' ? lg[k] : {},
        o = {},
        any = false;
      [
        ['u', 120],
        ['p', 120],
        ['bn', 120],
        ['bp', 120],
        ['be', 120],
        ['nt', 400]
      ].forEach(function (f) {
        var v = lenTrim(d[f[0]], f[1]);
        if (v) {
          o[f[0]] = v;
          any = true;
        }
      });
      if (any && lenTrim(k, 60)) r.login[lenTrim(k, 60)] = o;
    });
  return r;
}
function lenMerge(into, from) {
  from.add.forEach(function (a) {
    if (
      !into.add.some(function (x) {
        return x[0].toLowerCase() === a[0].toLowerCase();
      })
    )
      into.add.push(a);
  });
  from.gone.forEach(function (g) {
    if (into.gone.indexOf(g) < 0) into.gone.push(g);
  });
  Object.keys(from.login).forEach(function (k) {
    into.login[k] = Object.assign({}, into.login[k] || {}, from.login[k]);
  });
}
function lenCopyMsg(t) {
  var m = $('#lenCopyMsg');
  if (m) m.textContent = t;
}
document.addEventListener('click', function (e) {
  if (!e.target || !e.target.closest || !e.target.closest('#lenSaveCopy')) return;
  var m = lenMine(),
    blob = new Blob(
      [
        JSON.stringify({
          kind: 'lenders-copy',
          v: 1,
          lenders: lenClean(m),
          prot: lenClean(m.prot),
          afford: affClean(affRulesGet())
        })
      ],
      {
        type: 'application/json'
      }
    ),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'lenders-and-providers-copy.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
  lenCopyMsg('Copy saved. It holds your passwords, so keep it somewhere private.');
});
document.addEventListener('change', function (e) {
  var f = e.target;
  if (!f || f.id !== 'lenLoad' || !f.files || !f.files[0]) return;
  var file = f.files[0],
    rd = new FileReader();
  rd.onload = function () {
    var d;
    try {
      d = JSON.parse(String(rd.result));
    } catch (x) {
      d = null;
    }
    if (!d || d.kind !== 'lenders-copy') {
      lenCopyMsg('That is not a copy saved from this page.');
      f.value = '';
      return;
    }
    var m = lenMine();
    lenMerge(m, lenClean(d.lenders));
    lenMerge(m.prot, lenClean(d.prot));
    lenSave(m);
    var ar = Object.assign({}, affRulesGet()),
      af = affClean(d.afford);
    Object.keys(af).forEach(function (k) {
      ar[k] = Object.assign({}, ar[k] || {}, af[k]);
    });
    affRulesPut(ar);
    f.value = '';
    lenUpdate();
    lenCopyMsg('Loaded. Anything you had typed is kept unless the copy has something for the same box.');
    toast('Copy loaded');
  };
  rd.readAsText(file);
});
