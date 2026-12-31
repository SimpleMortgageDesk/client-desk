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
/* the address of each lender's own public criteria page (NatWest confirmed by the owner, the rest found on each lender's own website). Addresses change, so each adviser can paste their own for any lender: it is kept in their own records and wins over this list. */
var LEN_CRIT = {
  'Accord Mortgages': 'https://online.accordmortgages.com/criteria/index.html',
  'Afin Bank': 'https://afinbank.com/for-intermediaries/',
  Aldermore: 'https://www.aldermore.co.uk/intermediaries/mortgages/residential-owner-occupied/',
  'Atom Bank': 'https://www.atombank.co.uk/intermediaries/residential/lending-criteria/',
  Aviva: 'https://connect.avivab2b.co.uk/adviser/resources/document-library/equity-release/',
  'Bank of Ireland UK':
    'https://www.bankofirelanduk.com/mortgages/buy-to-let/rates-criteria-general-information/',
  Barclays: 'https://intermediaries.uk.barclays/home/lending-criteria/residential/',
  'Bath Building Society':
    'https://www.bathbuildingsociety.co.uk/intermediaries/browse-general-information/residential-lending-criteria/',
  'Beverley Building Society': 'https://beverleybs.co.uk/lending-criteria/',
  'Buckinghamshire Building Society': 'https://www.bucksbs.co.uk/intermediaries/document-library/',
  'Canada Life': 'https://www.canadalife.co.uk/home-finance/can-i-apply/',
  'Chorley Building Society': 'https://www.chorleybs.co.uk/intermediary/lending-criteria',
  Clydesdale: 'https://www.clydesdaleforintermediaries.co.uk/lending-criteria/residential/income-multiples/',
  'Coventry Building Society':
    'https://www.coventryforintermediaries.co.uk/criteria/residential-criteria.html',
  'Darlington Building Society': 'https://www.darlington.co.uk/darlington-intermediaries/criteria-search/',
  'Dudley Building Society': 'https://www.dudleybuildingsociety.co.uk/intermediaries/criteria/',
  'Ecology Building Society': 'https://www.ecology.co.uk/mortgages/intermediary-hub/',
  'Family Building Society': 'https://intermediaries.familybuildingsociety.co.uk/criteria/owner-occupier/a-z',
  'Fleet Mortgages': 'https://www.fleetmortgages.co.uk/criteria/',
  Foundation: 'https://www.foundationlending.co.uk/intermediaries/residential/',
  'Furness Building Society': 'https://www.furnessbs.co.uk/intermediaries/lending-criteria',
  'Gatehouse Bank': 'https://gatehousebank.com/intermediaries/criteria',
  Halifax: 'https://www.halifax-intermediaries.co.uk/criteria.html',
  'Hampshire Trust Bank': 'https://www.htb.co.uk/intermediaries/specialist-mortgages/',
  'Harpenden Building Society': 'https://www.harpendenbs.co.uk/intermediaries/residential-criteria/',
  'HSBC UK': 'https://intermediaries.hsbc.co.uk/criteria/?tab=residential',
  Interbay: 'https://www.interbay.co.uk/mortgage-lending-criteria',
  Just: 'https://www.justadviser.com/globalassets/just-adviser/documents/lending-criteria-guide-jm00341.pdf',
  Kensington: 'https://www.kensingtonmortgages.co.uk/intermediaries/residential/lending-criteria',
  Landbay: 'https://landbay.co.uk/intermediaries/lending-criteria/',
  'Leeds Building Society':
    'https://www.leedsbuildingsociety.co.uk/_resources/pdfs/intermediaries-pdfs/mortgage-lending-criteria-and-guidance.pdf',
  'Leek Building Society': 'https://www.leekbs.co.uk/intermediaries/residential-lending-criteria-a-z/',
  'Legal & General Home Finance':
    'https://www.legalandgeneral.com/adviser/over-50s-mortgages/lending-criteria/',
  LendInvest: 'https://www.lendinvest.com/intermediaries/documents/',
  'Loughborough Building Society': 'https://www.theloughborough.co.uk/intermediaries/forms-and-guides',
  'LV=': 'https://www.lv.com/adviser/flexible-lifetime-mortgage/overview/lending-limits',
  'Mansfield Building Society': 'https://www.mansfieldbs.co.uk/credit-repair-mortgages/',
  'Market Harborough Building Society': 'https://mhbs.co.uk/intermediaries/criteria-hub/',
  'Marsden Building Society': 'https://themarsden.co.uk/intermediaries/criteria/residential',
  'Metro Bank': 'https://www.metrobankonline.co.uk/intermediaries/lending-criteria/',
  Nationwide: 'https://www.nationwide-intermediary.co.uk/lending-criteria/essential-criteria',
  NatWest: 'www.intermediary.natwest.com/lending-criteria.html',
  'Newbury Building Society': 'https://product.newbury.co.uk/PRODUCTGUIDE.pdf',
  'Nottingham Building Society': 'https://www.thenottingham.com/intermediaries/lending-criteria/residential',
  Paragon: 'https://www.paragonbank.co.uk/intermediary/portal/buy-to-let/criteria',
  'Penrith Building Society': 'https://intermediaries.penrithbs.co.uk/mortgage/criteria-a-z-guide/',
  'Pepper Money': 'https://www.pepper.money/broker/criteria-guides/mortgage-criteria/',
  'Perenna Bank': 'https://intermediary.perenna.com/lending-criteria',
  'Precise Mortgages': 'https://www.precisemortgages.co.uk/intermediaries/criteria',
  'Principality Building Society':
    'https://www.principality.co.uk/intermediaries/our-mortgage-lending-criteria/our-full-lending-criteria',
  'Pure Retirement': 'https://pureretirement.co.uk/professionals/lifetime-mortgages',
  Rely: 'https://www.relymortgages.co.uk/intermediaries/products/criteria',
  'Saffron Building Society': 'https://www.saffronforintermediaries.co.uk/lending-criteria',
  Santander: 'https://www.santanderforintermediaries.co.uk/residential-lending-criteria',
  'Scottish Building Society':
    'https://www.scottishbs.co.uk/intermediary-hub/lending-policy/standard-criteria-for-mortgages/',
  'Scottish Widows': 'https://adviser.scottishwidows.co.uk/products/mortgages/criteria.html',
  'Suffolk Building Society': 'https://www.suffolkforintermediaries.co.uk/lending-criteria/',
  'Teachers Building Society':
    'https://www.teachersbuildingsociety.co.uk/intermediaries/standard-mortgages/lending-criteria',
  'The Cambridge Building Society': 'https://www.cambridgeforintermediaries.co.uk/criteria',
  'The Co-operative Bank': 'https://www.intermediary.co-operativebank.co.uk/lending-criteria/',
  'The Mortgage Lender':
    'https://www.themortgagelender.com/residential-mortgages/residential-products-and-criteria/',
  'The Mortgage Works': 'https://www.themortgageworks.co.uk/intermediaries/lending-criteria/general',
  'Tipton & Coseley Building Society':
    'https://www.thetipton.co.uk/intermediaries/criteria-and-information/lending-criteria/residential-lending-criteria/',
  Together: 'https://togethermoney.com/intermediaries/lending-criteria/personal-finance-lending-criteria',
  'United Trust Bank': 'https://www.utbank.co.uk/intermediaries/mortgages/',
  'Vernon Building Society': 'https://www.thevernon.co.uk/intermediaries/lending-criteria/',
  'Virgin Money': 'https://intermediaries.virginmoney.com/lending-criteria/residential/income/',
  'Zephyr Homeloans': 'https://zephyrhomeloans.co.uk/criteria/'
};
var lenTab = 'len',
  LEN_TABS = [
    ['len', 'Lenders'],
    ['prot', 'Protection Providers'],
    ['pin', 'Password PIN']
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
  if (m.pin && typeof m.pin === 'object') r.pin = m.pin;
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
/* the main colour of some lenders' logos, as a hue (0 to 360). Set from what is known of each brand, not checked on their websites. Every other name gets its own mild colour from lenHue. */
var LEN_HUE = {
  'Bank of Ireland UK': 215,
  Barclays: 197,
  'Canada Life': 352,
  Halifax: 208,
  'HSBC UK': 355,
  NatWest: 275,
  'Pepper Money': 355,
  Santander: 0,
  'Scottish Widows': 208,
  'The Co-operative Bank': 196,
  TSB: 207,
  'Virgin Money': 0,
  Vitality: 330,
  'Ecology Building Society': 140,
  Zurich: 212
};
/* each lender gets its colour: its brand colour when known, else a mild one that is always the same for the same name */
function lenHue(n) {
  if (Object.prototype.hasOwnProperty.call(LEN_HUE, n)) return LEN_HUE[n];
  var h = 0,
    hues = [150, 30, 350, 215, 265, 48, 182, 200, 322, 88];
  for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 9973;
  return hues[h % hues.length];
}
/* the letters shown in the small round badge under a lender's name (a stand-in for its logo) */
function lenInit(n) {
  var w = String(n || '')
    .replace(/[&=+]/g, ' ')
    .split(/\s+/)
    .filter(function (x) {
      return x && !/^(the|and|of)$/i.test(x);
    });
  if (w.length > 1) return (w[0].charAt(0) + w[1].charAt(0)).toUpperCase();
  var x = w[0] || '?',
    caps = x.match(/[A-Z]/g);
  if (/^[A-Z0-9]{2,4}$/.test(x)) return x;
  return caps && caps.length > 1 ? caps.slice(0, 2).join('') : x.charAt(0).toUpperCase();
}
/* the address to open for a lender's criteria: the adviser's own, else a built-in one */
function lenCritUrl(nm, lg) {
  var own = lg && lg.cu ? lenUrl(lg.cu) : '';
  return own || (LEN_CRIT[nm] ? lenUrl(LEN_CRIT[nm]) : '');
}
/* the link above the box, and a gentle nudge when the criteria were checked a long time ago */
function lenCritTop(nm, lg) {
  var u = lenCritUrl(nm, lg);
  return u
    ? '<a class="lencl" href="' +
        esc(u) +
        '" target="_blank" rel="noopener noreferrer" aria-label="Open the criteria page for ' +
        esc(nm) +
        ' in a new tab">Open criteria page</a>'
    : '<span class="muted lenno">No criteria address yet</span>';
}
function lenCritAge(lg) {
  var ck = lg && /^\d{4}-\d{2}-\d{2}$/.test(lg.ck || '') ? lg.ck : '';
  if (!ck) return '';
  var d = -diff(ck);
  return d > 60
    ? '<span class="lenstale">Checked ' + d + ' days ago. Worth checking again.</span>'
    : '<span class="muted">Checked ' +
        (d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago') +
        '.</span>';
}
/* ---- the password PIN: the passwords kept on this page can be locked with a PIN the adviser sets ----
   The PIN itself is never saved. It is turned into a key (PBKDF2 with SHA-256), and each password is scrambled with that key (AES-GCM) before it is saved,
   so what reaches the adviser's own cloud storage cannot be read without the PIN. A small record (BIZ.lenders.pin) holds the random salt and a check word,
   so the same PIN works on every device. A forgotten PIN cannot be recovered: the passwords can only be cleared. */
var LEN_PIN_ITER = 600000,
  LEN_PIN_MIN = 6,
  LEN_PIN_MAX = 40,
  LEN_IDLE_MS = 120000,
  lenKey = null,
  lenKeySalt = '',
  lenPlain = {},
  lenIdleT = 0,
  lenFails = 0,
  lenWaitTo = 0,
  lenPinNote = '';
function lenCan() {
  return !!(window.crypto && crypto.subtle && crypto.getRandomValues && window.TextEncoder);
}
function lenB64(buf) {
  var a = new Uint8Array(buf),
    s = '';
  for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s);
}
function lenUnB64(t) {
  var s = atob(t),
    a = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
async function lenDerive(pin, salt, iter) {
  var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: lenUnB64(salt), iterations: iter, hash: 'SHA-256' },
    k,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}
function lenIsEnc(v) {
  return typeof v === 'string' && v.indexOf('enc1:') === 0;
}
async function lenEnc(key, text) {
  var iv = crypto.getRandomValues(new Uint8Array(12)),
    ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(text)),
    out = new Uint8Array(12 + ct.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ct), 12);
  return 'enc1:' + lenB64(out);
}
/* the text, or null when this key cannot open it */
async function lenDec(key, tok) {
  try {
    var raw = lenUnB64(String(tok).slice(5)),
      pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
    return new TextDecoder().decode(pt);
  } catch (e) {
    return null;
  }
}
/* the saved PIN record, or null when no PIN is set */
function lenPinMeta() {
  var p = (lenMine() || {}).pin;
  return p && typeof p.s === 'string' && typeof p.c === 'string' && p.n > 0 ? p : null;
}
function lenUnlocked() {
  var p = lenPinMeta();
  return !!(p && lenKey && lenKeySalt === p.s);
}
function lenPk(scope, nm) {
  return scope + '\u0001' + nm;
}
function lenScope() {
  return lenTab === 'prot' ? 'prot' : 'len';
}
/* the parts that hold passwords: the lenders, and the protection providers */
function lenParts(m) {
  return [
    ['len', m],
    ['prot', m.prot]
  ];
}
/* every saved password opened with this key (a password saved as plain text is kept as it is) */
async function lenOpenAll(key) {
  var m = lenMine(),
    plain = {},
    bad = 0,
    jobs = [];
  lenParts(m).forEach(function (sc) {
    Object.keys(sc[1].login).forEach(function (k) {
      var p = (sc[1].login[k] || {}).p;
      if (!p) return;
      if (!lenIsEnc(p)) plain[lenPk(sc[0], k)] = p;
      else
        jobs.push(
          lenDec(key, p).then(function (t) {
            if (t === null) bad++;
            else plain[lenPk(sc[0], k)] = t;
          })
        );
    });
  });
  await Promise.all(jobs);
  return { plain: plain, bad: bad };
}
/* put every password in plain, scrambled with `key`; the saved record is only touched once all of them worked */
async function lenSealAll(key, plain, base) {
  var m = base || lenMine(),
    todo = [],
    jobs = [];
  lenParts(m).forEach(function (sc) {
    Object.keys(sc[1].login).forEach(function (k) {
      var e = sc[1].login[k] || {},
        t = plain[lenPk(sc[0], k)];
      if (e.p || t) {
        var item = { part: sc[1], k: k, e: e, enc: '' };
        todo.push(item);
        if (t)
          jobs.push(
            lenEnc(key, t).then(function (c) {
              item.enc = c;
            })
          );
      }
    });
  });
  await Promise.all(jobs);
  todo.forEach(function (it) {
    var n = Object.assign({}, it.e);
    if (it.enc) n.p = it.enc;
    else delete n.p;
    lenKeep(it.part, it.k, n);
  });
  return m;
}
/* an entry with nothing left in it is dropped */
function lenKeep(part, k, e) {
  if (!e.u && !e.p && !e.bn && !e.bp && !e.be && !e.nt && !e.cu && !e.ck) delete part.login[k];
  else part.login[k] = e;
}
function lenLock(quiet) {
  var was = !!lenKey;
  lenKey = null;
  lenKeySalt = '';
  lenPlain = {};
  clearTimeout(lenIdleT);
  if (was && !quiet && $('#lenBody')) {
    if (lenTab === 'pin') lenPinPanel();
    else if ($('#lenList')) lenUpdate();
  }
}
/* the passwords lock again after a couple of minutes with nothing touched */
function lenTouch() {
  clearTimeout(lenIdleT);
  if (lenKey) lenIdleT = setTimeout(lenLock, LEN_IDLE_MS);
}
['pointerdown', 'keydown'].forEach(function (ev) {
  document.addEventListener(
    ev,
    function () {
      if (lenKey) lenTouch();
    },
    true
  );
});
document.addEventListener('visibilitychange', function () {
  if (document.hidden && lenKey) lenLock();
});
/* a PIN that is the same letter again and again, counts up or down, or is a common word is refused */
function lenPinProblem(p) {
  if (p.length < LEN_PIN_MIN) return 'Use at least ' + LEN_PIN_MIN + ' letters or numbers.';
  if (p.length > LEN_PIN_MAX) return 'Use no more than ' + LEN_PIN_MAX + ' letters or numbers.';
  if (
    /^(.)\1+$/.test(p) ||
    (/^\d+$/.test(p) && ('01234567890123456789'.indexOf(p) > -1 || '98765432109876543210'.indexOf(p) > -1)) ||
    /^(password|passw0rd|qwerty|qwerty123|letmein|welcome|admin123|iloveyou)$/i.test(p)
  )
    return 'That PIN is too easy to guess. Avoid repeated or counting numbers and common words.';
  return '';
}
/* the key for this PIN, or null when the PIN is wrong */
async function lenVerify(pin) {
  var meta = lenPinMeta();
  if (!meta) return null;
  var key = await lenDerive(pin, meta.s, meta.n);
  return (await lenDec(key, meta.c)) === 'ok' ? key : null;
}
/* a password that was saved as plain text (for example from another device) is scrambled when the passwords are opened */
async function lenTidy(key) {
  var m = lenMine(),
    items = [],
    jobs = [];
  lenParts(m).forEach(function (sc) {
    Object.keys(sc[1].login).forEach(function (k) {
      var e = sc[1].login[k] || {};
      if (e.p && !lenIsEnc(e.p)) {
        var it = { sc: sc[0], k: k, was: e.p, enc: '' };
        items.push(it);
        jobs.push(
          lenEnc(key, e.p).then(function (c) {
            it.enc = c;
          })
        );
      }
    });
  });
  if (!jobs.length) return;
  await Promise.all(jobs);
  var m2 = lenMine(),
    changed = false;
  lenParts(m2).forEach(function (sc) {
    items.forEach(function (it) {
      var e = it.sc === sc[0] ? sc[1].login[it.k] : null;
      if (e && e.p === it.was) {
        sc[1].login[it.k] = Object.assign({}, e, { p: it.enc });
        changed = true;
      }
    });
  });
  if (changed) lenSave(m2);
}
async function lenUnlock(pin) {
  var key = await lenVerify(pin);
  if (!key) return false;
  var meta = lenPinMeta(),
    o = await lenOpenAll(key);
  lenKey = key;
  lenKeySalt = meta.s;
  lenPlain = o.plain;
  lenTouch();
  await lenTidy(key);
  return true;
}
/* the box that asks for the PIN: true once the passwords are open, false if it was cancelled */
function lenAsk(why) {
  return new Promise(function (res) {
    if (!lenPinMeta() || lenUnlocked()) return res(true);
    if ($('#lenPinOv')) return res(false);
    var back = document.activeElement,
      ov = document.createElement('div');
    ov.id = 'lenPinOv';
    ov.style.cssText =
      'position:fixed;inset:0;z-index:280;background:rgba(8,14,18,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML =
      '<form class="lenpd" role="dialog" aria-modal="true" aria-labelledby="lenPdT" autocomplete="off" novalidate><h2 id="lenPdT">Enter your password PIN</h2>' +
      '<p class="muted">' +
      esc(why || 'Enter your PIN to open your passwords.') +
      '</p><label class="f">Password PIN<input id="lenPdIn" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="' +
      LEN_PIN_MAX +
      '"></label><p id="lenPdMsg" class="lenmsg" role="alert"></p>' +
      '<div class="lenpdb"><button type="submit" class="btn pri" id="lenPdGo">Unlock</button> <button type="button" class="btn ghost" data-close>Cancel</button></div>' +
      '<p class="muted lenpdf"><button type="button" class="lenlink" id="lenPdForgot">Forgot your PIN?</button></p></form>';
    document.body.appendChild(ov);
    var inp = ov.querySelector('#lenPdIn'),
      msg = ov.querySelector('#lenPdMsg'),
      go = ov.querySelector('#lenPdGo'),
      done = false;
    function say(t, err) {
      msg.textContent = t;
      msg.className = 'lenmsg' + (err ? ' lenerr' : '');
    }
    function end(v) {
      if (done) return;
      done = true;
      ov.remove();
      if (back && back.focus && document.body.contains(back)) back.focus();
      res(v);
    }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || (e.target.closest && e.target.closest('[data-close]'))) end(false);
      else if (e.target.id === 'lenPdForgot') {
        end(false);
        lenGoTab('pin');
      }
    });
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        end(false);
      }
    });
    ov.querySelector('form').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (done || go.disabled) return;
      var wait = lenWaitTo - Date.now();
      if (wait > 0) {
        say('Too many tries. Please wait ' + Math.ceil(wait / 1000) + ' seconds.', true);
        return;
      }
      var pin = inp.value;
      if (!pin) {
        say('Type your PIN.', true);
        return;
      }
      go.disabled = true;
      say('Checking\u2026');
      var ok = false;
      try {
        ok = await lenUnlock(pin);
      } catch (x) {
        ok = false;
      }
      if (ok) {
        lenFails = 0;
        end(true);
        return;
      }
      lenFails++;
      if (lenFails >= 5) {
        lenFails = 0;
        lenWaitTo = Date.now() + 30000;
        say('Too many tries. Please wait 30 seconds.', true);
      } else say('That PIN is not right.', true);
      inp.value = '';
      go.disabled = false;
      inp.focus();
    });
    inp.focus();
  });
}
/* open the passwords, then show them (or start typing in the box that was tapped) */
async function lenOpenFor(inp, reveal) {
  var nm = inp.getAttribute('data-lenlogin');
  if (!(await lenAsk('Enter your PIN to open your passwords.'))) return;
  if ($('#lenList')) lenUpdate();
  var box = Array.prototype.filter.call(document.querySelectorAll('input[data-f="p"]'), function (x) {
    return x.getAttribute('data-lenlogin') === nm;
  })[0];
  if (!box) return;
  if (reveal) {
    box.type = 'text';
    var b = box.parentNode.querySelector('[data-lenshow]');
    if (b) b.textContent = 'Hide';
  } else box.focus();
}
/* the password box and its Show button, for one lender */
function lenPwCell(n, lg) {
  var nm = esc(n),
    on = !!lenPinMeta(),
    open = on && lenUnlocked(),
    locked = on && !open,
    val = !on ? lg.p || '' : open ? lenPlain[lenPk(lenScope(), n)] || '' : '';
  return (
    '<td class="lenpw"><input class="leni" type="password" data-lenlogin="' +
    nm +
    '" data-f="p" value="' +
    esc(val) +
    '"' +
    (locked
      ? ' readonly data-lenlocked="1" placeholder="' +
        (lg.p ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022' : 'Locked') +
        '"'
      : '') +
    ' maxlength="120" autocomplete="new-password" autocapitalize="off" spellcheck="false" aria-label="Password for ' +
    nm +
    (locked ? ' (locked: tap to enter your PIN)' : '') +
    '"><button type="button" class="lenshow" data-lenshow aria-label="Show password for ' +
    nm +
    '">Show</button></td>'
  );
}
/* ---- the Password PIN tab ---- */
function lenPinField(id, label, auto) {
  return (
    '<label class="f">' +
    label +
    '<input id="' +
    id +
    '" type="password" autocomplete="' +
    (auto || 'off') +
    '" autocapitalize="off" spellcheck="false" maxlength="' +
    LEN_PIN_MAX +
    '"></label>'
  );
}
function lenPinHTML() {
  var intro =
    '<p class="muted">A PIN keeps the passwords on this page private. With a PIN on, every password is scrambled before it is saved, so it cannot be read in your cloud storage or in a copy of your records, and <strong>Show</strong> asks for the PIN first. User names, BDM details and notes are not locked.</p>';
  if (!lenCan())
    return (
      intro +
      '<p class="muted">This browser cannot lock passwords with a PIN. Your passwords are still saved in your own cloud storage, as before.</p>'
    );
  var meta = lenPinMeta();
  if (!meta)
    return (
      intro +
      '<form id="lenPinSet" class="lenpinf" novalidate autocomplete="off"><h2>Set a password PIN</h2>' +
      lenPinField('lenPnA', 'New PIN', 'new-password') +
      lenPinField('lenPnB', 'Type it again', 'new-password') +
      '<p class="muted">' +
      LEN_PIN_MIN +
      ' to ' +
      LEN_PIN_MAX +
      ' letters or numbers. Longer is safer. <strong>If you forget it, your passwords cannot be recovered</strong>: they can only be cleared so you can start again. Write the PIN down somewhere safe.</p>' +
      '<div><button type="submit" class="btn pri" id="lenPnGo">Set PIN</button> <span id="lenPinMsg" class="lenmsg" role="status"></span></div></form>'
    );
  return (
    intro +
    '<div class="lenpinst" id="lenPinSt"></div>' +
    '<form id="lenPinChange" class="lenpinf" novalidate autocomplete="off"><h2>Change your PIN</h2>' +
    lenPinField('lenPcO', 'Current PIN', 'off') +
    lenPinField('lenPcA', 'New PIN', 'new-password') +
    lenPinField('lenPcB', 'Type the new PIN again', 'new-password') +
    '<div><button type="submit" class="btn pri" id="lenPcGo">Change PIN</button> <span id="lenPcMsg" class="lenmsg" role="status"></span></div></form>' +
    '<form id="lenPinOff" class="lenpinf" novalidate autocomplete="off"><h2>Turn the PIN off</h2>' +
    '<p class="muted">Your passwords are then saved as you type them, without a PIN, as they were before.</p>' +
    lenPinField('lenPoO', 'Current PIN', 'off') +
    '<div><button type="submit" class="btn ghost" id="lenPoGo">Turn PIN off</button> <span id="lenPoMsg" class="lenmsg" role="status"></span></div></form>' +
    '<details class="lenpinf lenforgot"><summary>Forgot your PIN?</summary><p class="muted">A forgotten PIN cannot be recovered. You can clear every saved password and take the PIN off, then type your passwords in again. Your user names, BDM details, notes and criteria addresses stay.</p>' +
    '<div><button type="button" class="btn ghost" id="lenPinReset">Clear my passwords and remove the PIN</button> <span id="lenPrMsg" class="lenmsg" role="status"></span></div></details>'
  );
}
/* the line that says whether the passwords are locked, with a button to lock them */
function lenPinStatus() {
  var e = $('#lenPinSt');
  if (!e) return;
  var u = lenUnlocked();
  e.innerHTML =
    '<p><strong>PIN is on.</strong> ' +
    (u
      ? 'Your passwords are open. They lock again after 2 minutes without use, or when you leave this page.'
      : 'Your passwords are locked.') +
    '</p>' +
    (u ? '<p><button type="button" class="btn ghost sm" id="lenPinLock">Lock now</button></p>' : '') +
    (lenPinNote ? '<p class="lenok" role="status">' + esc(lenPinNote) + '</p>' : '');
}
function lenPinPanel() {
  var b = $('#lenBody');
  if (!b) return;
  b.innerHTML = lenPinHTML();
  lenPinStatus();
}
function lenGoTab(t) {
  lenTab = t;
  lenEdit = false;
  Array.prototype.forEach.call(document.querySelectorAll('[data-lentab]'), function (x) {
    x.setAttribute('aria-selected', String(x.getAttribute('data-lentab') === lenTab));
  });
  $('#lenBody').innerHTML = lenBodyHTML();
  lenUpdate();
}
function lenSay(id, t) {
  var e = $('#' + id);
  if (e) {
    e.textContent = t;
    e.className = 'lenmsg' + (/\u2026$/.test(t) ? '' : ' lenerr');
  }
}
function lenVal(id) {
  return (($('#' + id) || {}).value || '').trim();
}
document.addEventListener('submit', async function (e) {
  var f = e.target;
  if (!f || !f.id || f.id.indexOf('lenPin') !== 0 || f.id === 'lenPinOv') return;
  e.preventDefault();
  var btn = f.querySelector('button[type="submit"]');
  if (btn && btn.disabled) return;
  if (btn) btn.disabled = true;
  try {
    if (f.id === 'lenPinSet') {
      var a = lenVal('lenPnA'),
        b = lenVal('lenPnB'),
        bad = lenPinProblem(a);
      if (bad) return lenSay('lenPinMsg', bad);
      if (a !== b) return lenSay('lenPinMsg', 'The two PINs do not match.');
      lenSay('lenPinMsg', 'Setting up\u2026');
      var salt = lenB64(crypto.getRandomValues(new Uint8Array(16))),
        key = await lenDerive(a, salt, LEN_PIN_ITER),
        meta = { v: 1, s: salt, n: LEN_PIN_ITER, c: await lenEnc(key, 'ok') },
        plain = {};
      lenParts(lenMine()).forEach(function (sc) {
        Object.keys(sc[1].login).forEach(function (k) {
          var p = (sc[1].login[k] || {}).p;
          if (p) plain[lenPk(sc[0], k)] = p;
        });
      });
      var sealed = await lenSealAll(key, plain);
      sealed.pin = meta;
      lenSave(sealed);
      lenLock(true);
      lenPinNote = 'PIN set. Your passwords are now locked.';
      lenPinPanel();
      toast('PIN set');
    } else if (f.id === 'lenPinChange') {
      var o = lenVal('lenPcO'),
        n1 = lenVal('lenPcA'),
        n2 = lenVal('lenPcB'),
        oldKey = o ? await lenVerify(o) : null;
      if (!oldKey) return lenSay('lenPcMsg', 'The current PIN is not right.');
      var bad2 = lenPinProblem(n1);
      if (bad2) return lenSay('lenPcMsg', bad2);
      if (n1 !== n2) return lenSay('lenPcMsg', 'The two new PINs do not match.');
      lenSay('lenPcMsg', 'Changing\u2026');
      var opened = await lenOpenAll(oldKey),
        salt2 = lenB64(crypto.getRandomValues(new Uint8Array(16))),
        key2 = await lenDerive(n1, salt2, LEN_PIN_ITER),
        meta2 = { v: 1, s: salt2, n: LEN_PIN_ITER, c: await lenEnc(key2, 'ok') },
        sealed2 = await lenSealAll(key2, opened.plain);
      sealed2.pin = meta2;
      lenSave(sealed2);
      lenLock(true);
      lenPinNote =
        'PIN changed. Your passwords are locked with the new PIN.' +
        (opened.bad
          ? ' ' +
            opened.bad +
            ' password' +
            (opened.bad === 1 ? '' : 's') +
            ' could not be opened and ' +
            (opened.bad === 1 ? 'was' : 'were') +
            ' cleared.'
          : '');
      lenPinPanel();
      toast('PIN changed');
    } else if (f.id === 'lenPinOff') {
      var o3 = lenVal('lenPoO'),
        k3 = o3 ? await lenVerify(o3) : null;
      if (!k3) return lenSay('lenPoMsg', 'That PIN is not right.');
      var op = await lenOpenAll(k3),
        m3 = lenMine();
      lenParts(m3).forEach(function (sc) {
        Object.keys(sc[1].login).forEach(function (k) {
          var en = Object.assign({}, sc[1].login[k] || {}),
            t = op.plain[lenPk(sc[0], k)];
          if (t) en.p = t;
          else delete en.p;
          lenKeep(sc[1], k, en);
        });
      });
      delete m3.pin;
      lenSave(m3);
      lenLock(true);
      lenPinNote = 'PIN is off. Your passwords are saved as you type them.';
      lenPinPanel();
      toast('PIN turned off');
    }
  } catch (x) {
    lenSay(
      f.id === 'lenPinSet' ? 'lenPinMsg' : f.id === 'lenPinChange' ? 'lenPcMsg' : 'lenPoMsg',
      'Something went wrong. Nothing was changed.'
    );
  } finally {
    if (btn) btn.disabled = false;
  }
});
document.addEventListener('click', function (e) {
  var t =
    e.target && e.target.closest
      ? e.target.closest('#lenPinLock, #lenPinReset, input[data-lenlocked]')
      : null;
  if (!t) return;
  if (t.id === 'lenPinLock') {
    lenLock();
    lenPinNote = '';
    lenPinPanel();
  } else if (t.id === 'lenPinReset') {
    var m = lenMine();
    lenParts(m).forEach(function (sc) {
      Object.keys(sc[1].login).forEach(function (k) {
        var en = Object.assign({}, sc[1].login[k] || {});
        delete en.p;
        lenKeep(sc[1], k, en);
      });
    });
    delete m.pin;
    lenSave(m);
    lenLock(true);
    lenPinNote = 'Your passwords were cleared and the PIN was removed.';
    lenPinPanel();
    toast('Passwords cleared');
  } else lenOpenFor(t, false);
});
document.addEventListener('keydown', function (e) {
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target &&
    e.target.hasAttribute &&
    e.target.hasAttribute('data-lenlocked')
  ) {
    e.preventDefault();
    lenOpenFor(e.target, false);
  }
});
function lenShell() {
  lenTab = 'len';
  lenEdit = false;
  lenLock(true);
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
  if (lenTab === 'pin') return lenPinHTML();
  var w = lenWord();
  return (
    '<p class="muted">Tap a ' +
    w +
    "'s name to open its broker site in a new tab. You can keep your BDM's name, phone and email, and your own user name and password, for each one here." +
    (lenTab === 'prot'
      ? ''
      : ' Criteria change often, so keep the address of each lender\u2019s own criteria page, and the date you last checked it.') +
    '</p>' +
    '<label class="f">Find a ' +
    w +
    '<input id="lenQ" type="search" autocomplete="off" placeholder="Type part of a name" aria-label="Find a ' +
    w +
    '"></label>' +
    '<div class="lentools"><button type="button" class="btn ghost sm" id="lenEditBtn"></button> <button type="button" class="btn ghost sm" id="lenSaveCopy">Save a copy</button> <label class="btn ghost sm lenload">Load a copy<input type="file" id="lenLoad" accept=".json,application/json" hidden></label> <span id="lenCopyMsg" class="muted" role="status"></span></div>' +
    '<div id="lenForm"></div><div id="lenList"></div>' +
    '<p class="muted lennote">Your user names and passwords are saved with the rest of your records, in your own cloud storage, and nowhere else. ' +
    (lenPinMeta()
      ? 'Your passwords are locked with your password PIN.'
      : 'To lock your passwords with a PIN, use the Password PIN tab.') +
    ' Do not use this on a shared computer.' +
    (lenTab === 'prot'
      ? ''
      : ' MySimpleDesk does not hold or check any lender\u2019s criteria. Always check the lender\u2019s own page before you place a case.') +
    '</p>'
  );
}
/* a box for one of the details kept against a lender */
function lenBox(nm, f, type, val, what, max, ph) {
  return (
    '<input class="leni" type="' +
    type +
    '" data-lenlogin="' +
    nm +
    '" data-f="' +
    f +
    '" value="' +
    esc(val || '') +
    '" maxlength="' +
    (max || 120) +
    '"' +
    (ph ? ' placeholder="' + ph + '"' : '') +
    ' autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' +
    what +
    ' for ' +
    nm +
    '">'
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
  if (lenTab === 'pin') return lenPinStatus();
  var q = (($('#lenQ') || {}).value || '').trim().toLowerCase(),
    m = lenSet(lenMine()),
    w = lenWord(),
    rows = lenRows().filter(function (l) {
      return !q || l.n.toLowerCase().indexOf(q) > -1;
    }),
    out = '';
  if (rows.length) {
    out =
      '<div class="lentblw"><table class="lentbl' +
      (lenTab === 'prot' ? '' : ' lencrit') +
      '"><thead><tr><th>' +
      (lenTab === 'prot' ? 'Provider' : 'Lender') +
      '</th><th>BDM details</th>' +
      (lenTab === 'prot' ? '' : '<th class="lencrh">Criteria page</th>') +
      '<th>User name</th><th>Password</th><th>Agency no and notes</th>' +
      (lenEdit ? '<th><span class="sr">Remove</span></th>' : '') +
      '</tr></thead><tbody>';
    rows.forEach(function (l) {
      var lg = m.login[l.n] || {},
        nm = esc(l.n);
      out +=
        '<tr style="--h:' +
        lenHue(l.n) +
        '"><td class="lenn">' +
        (l.u
          ? '<a class="lenb" href="' +
            esc(lenHref(l.u)) +
            '" target="_blank" rel="noopener noreferrer" title="Open ' +
            nm +
            ' in a new tab">' +
            nm +
            '</a>'
          : '<span class="lenb">' + nm + '</span>') +
        '<span class="lenlogo" aria-hidden="true">' +
        esc(lenInit(l.n)) +
        '</span>' +
        (l.own ? ' <small class="muted">(yours)</small>' : '') +
        '</td>' +
        '<td class="lenbdm">' +
        lenBox(nm, 'bn', 'text', lg.bn, 'BDM name', 0, 'Name') +
        lenBox(nm, 'bp', 'tel', lg.bp, 'BDM phone no', 0, 'Phone no') +
        lenBox(nm, 'be', 'email', lg.be, 'BDM email', 0, 'Email') +
        '</td>' +
        (lenTab === 'prot'
          ? ''
          : '<td class="lencr"><div class="lentop">' +
            lenCritTop(l.n, lg) +
            '</div><input class="leni" type="url" inputmode="url" data-lenlogin="' +
            nm +
            '" data-f="cu" value="' +
            esc(lg.cu || '') +
            '" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
            (LEN_CRIT[l.n] ? 'Built-in address used' : 'Paste address here') +
            '" aria-label="Criteria page address for ' +
            nm +
            '"><label class="lenck"><span>Last checked</span><input class="leni" type="date" data-lenlogin="' +
            nm +
            '" data-f="ck" value="' +
            esc(lg.ck || '') +
            '" aria-label="Date the criteria for ' +
            nm +
            ' were last checked"></label><div class="lenage">' +
            lenCritAge(lg) +
            '</div></td>') +
        '<td class="lenu"><input class="leni" type="text" data-lenlogin="' +
        nm +
        '" data-f="u" value="' +
        esc(lg.u || '') +
        '" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="User name for ' +
        nm +
        '"></td>' +
        lenPwCell(l.n, lg) +
        '<td class="lennt">' +
        lenBox(nm, 'nt', 'text', lg.nt, 'Agency no and notes', 400) +
        '</td>' +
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
document.addEventListener('change', async function (e) {
  var t = e.target;
  if (!t || !t.getAttribute || !t.hasAttribute('data-lenlogin')) return;
  var nm = t.getAttribute('data-lenlogin'),
    f = /^(u|p|bn|bp|be|nt|cu|ck)$/.test(t.getAttribute('data-f')) ? t.getAttribute('data-f') : 'u',
    v = t.value;
  /* with a PIN on, a password is scrambled before it is saved, and can only be typed while the passwords are open */
  if (f === 'p' && lenPinMeta()) {
    if (!lenUnlocked()) {
      t.value = '';
      toast('Your passwords are locked. Enter your PIN, then type it again.');
      return;
    }
    lenPlain[lenPk(lenScope(), nm)] = v;
    try {
      v = v ? await lenEnc(lenKey, v) : '';
    } catch (x) {
      toast('That could not be saved. Please try again.');
      return;
    }
  }
  var all = lenMine(),
    m = lenSet(all),
    lg = Object.assign({}, m.login[nm] || {});
  /* the criteria address must be a web address (it is kept in the safe https form), and the date a real date */
  if (f === 'cu' && v.trim()) {
    var cu = lenUrl(v);
    if (!cu) {
      t.value = lg.cu || '';
      toast('That does not look like a web address. Paste the address of the criteria page.');
      return;
    }
    v = cu;
    t.value = cu;
  }
  if (f === 'ck' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    t.value = lg.ck || '';
    toast('That is not a date.');
    return;
  }
  lg[f] = v;
  if (!lg.u && !lg.p && !lg.bn && !lg.bp && !lg.be && !lg.nt && !lg.cu && !lg.ck) delete m.login[nm];
  else m.login[nm] = lg;
  lenSave(all);
  if (f === 'cu' || f === 'ck') {
    /* only the link and the note are redrawn, so the cursor stays where it is */
    var cell = t.closest('td'),
      top = cell && cell.querySelector('.lentop'),
      age = cell && cell.querySelector('.lenage');
    if (top) top.innerHTML = lenCritTop(nm, lg);
    if (age) age.innerHTML = lenCritAge(lg);
  }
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
    if (pi && pi.hasAttribute('data-lenlocked')) {
      /* locked: the PIN is asked for first, then this password is shown */
      lenOpenFor(pi, true);
      return;
    }
    if (pi) {
      var show = pi.type === 'password';
      pi.type = show ? 'text' : 'password';
      t.textContent = show ? 'Hide' : 'Show';
    }
  } else if (t.hasAttribute('data-lentab')) {
    lenPinNote = '';
    lenGoTab(t.getAttribute('data-lentab'));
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
        ['nt', 400],
        ['cu', 300],
        ['ck', 10]
      ].forEach(function (f) {
        var v = lenTrim(d[f[0]], f[1]);
        if (f[0] === 'cu' && v) v = lenUrl(v);
        if (f[0] === 'ck' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) v = '';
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
/* a separate copy of what is kept here, so a copy for saving never changes what is stored */
function lenClone(m) {
  return JSON.parse(JSON.stringify(m));
}
/* a copy holds the passwords as typed, so with a PIN on the PIN is asked for first */
function lenPlainCopy(m) {
  lenParts(m).forEach(function (sc) {
    Object.keys(sc[1].login).forEach(function (k) {
      var e = Object.assign({}, sc[1].login[k] || {}),
        t = lenPlain[lenPk(sc[0], k)];
      if (lenPinMeta()) {
        if (t) e.p = t;
        else delete e.p;
      }
      sc[1].login[k] = e;
    });
  });
  return m;
}
document.addEventListener('click', async function (e) {
  if (!e.target || !e.target.closest || !e.target.closest('#lenSaveCopy')) return;
  if (lenPinMeta() && !(await lenAsk('A copy holds your passwords as typed, so it needs your PIN.'))) {
    lenCopyMsg('Copy not saved.');
    return;
  }
  var m = lenPlainCopy(lenClone(lenMine())),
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
  rd.onload = async function () {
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
    /* with a PIN on, the passwords in the copy are scrambled as they come in, so the PIN is needed first */
    if (lenPinMeta() && !(await lenAsk('Loading a copy adds passwords, so it needs your PIN.'))) {
      lenCopyMsg('Copy not loaded.');
      f.value = '';
      return;
    }
    var m = lenClone(lenMine());
    lenMerge(m, lenClean(d.lenders));
    lenMerge(m.prot, lenClean(d.prot));
    if (lenPinMeta()) {
      try {
        var plain = {};
        lenParts(m).forEach(function (sc) {
          Object.keys(sc[1].login).forEach(function (k) {
            var p = (sc[1].login[k] || {}).p;
            plain[lenPk(sc[0], k)] = p ? (lenIsEnc(p) ? lenPlain[lenPk(sc[0], k)] || '' : p) : '';
          });
        });
        var meta = lenPinMeta();
        m = await lenSealAll(lenKey, plain, m);
        m.pin = meta;
        lenPlain = plain;
      } catch (x) {
        lenCopyMsg('That copy could not be loaded.');
        f.value = '';
        return;
      }
    }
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
