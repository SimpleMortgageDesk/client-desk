'use strict';
/* MySimpleDesk app: Mortgage adviser: reading a mortgage APPLICATION or fact-find form (a form with labels and boxes), on the device.
   docExtract (app-lender-pdf.js) understands lender letters such as a decision in principle or an offer. A form lays its answers out
   differently, so this reads it by its labels: "Label: value", a label with its answer underneath, or a row of labels over a row of answers.
   NI numbers, bank details, ID details, income and health answers are not read, on purpose.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */

/* each label a form might use, and what it means here. The label is lower case with the punctuation taken off. */
var AF_LABELS = [
  [/^title$/, 'title'],
  [/^(?:first|given|fore) ?names?$|^forenames?$/, 'first'],
  [/^(?:surname|last name|family name)$/, 'last'],
  [
    /^(?:full name|name|applicant name|applicants name|applicant full name|customer name|borrower name|client name|name of applicant|your name|names?)$/,
    'full'
  ],
  [/^(?:date of birth|d ?o ?b|birth date|born)$/, 'dob'],
  [
    /^(?:mobile|mobile (?:number|phone|no)|telephone|telephone (?:number|no)|phone|phone (?:number|no)|contact (?:number|telephone)|home telephone|daytime (?:phone|telephone)|tel|tel no|mobile telephone)$/,
    'phone'
  ],
  [/^(?:e ?mail|e ?mail address|email address)$/, 'email'],
  [
    /^(?:current address|home address|residential address|address|correspondence address|present address|your address|current home address|address line 1)$/,
    'address'
  ],
  [/^(?:post ?code|postcode)$/, 'postcode'],
  [
    /^(?:loan amount|mortgage amount|amount required|amount requested|amount to borrow|amount borrowed|borrowing required|mortgage required|loan required|required loan|total loan amount|loan sought|amount of mortgage|loan size|amount wanted|new loan amount|mortgage balance required)$/,
    'loanAmount'
  ],
  [
    /^(?:property value|estimated (?:property )?value|value of property|valuation|estimated value of property|current value|market value|current property value|value)$/,
    'propertyValue'
  ],
  [
    /^(?:purchase price|price|price of property|agreed price|purchase price of property|property price)$/,
    'purchasePrice'
  ],
  [
    /^(?:term|mortgage term|term required|term of mortgage|loan term|term years|term in years|term \(years\)|repayment term|required term)$/,
    'termYears'
  ],
  [/^(?:interest rate|initial rate|product rate|rate|initial interest rate|rate required)$/, 'rate'],
  [
    /^(?:repayment type|repayment method|type of repayment|repayment vehicle|how will you repay|repayment basis)$/,
    'repayment'
  ],
  [
    /^(?:purpose|purpose of mortgage|mortgage purpose|reason for mortgage|type of mortgage|mortgage type|application type|type of application|loan purpose|type|purpose of loan|requirement)$/,
    'purpose'
  ],
  [
    /^(?:property address|security address|address of property|subject property|property to be mortgaged|address of security|property being purchased|property being mortgaged|address of the property|property|security property|mortgaged property)$/,
    'propertyAddress'
  ],
  [/^(?:lender|mortgage lender|proposed lender|lender name|chosen lender|recommended lender)$/, 'lender'],
  [/^(?:product|product name|product code|mortgage product|chosen product)$/, 'product'],
  [
    /^(?:application reference|application number|application ref|case reference|case number|lender reference|reference number)$/,
    'lenderRef'
  ],
  [/^(?:company name|name of company|limited company name|borrower company|company)$/, 'companyName'],
  [
    /^(?:company number|company registration number|registered number|company reg no|companies house number)$/,
    'companyNumber'
  ]
];
/* labels that are known but never read (private details, or not kept here): they stop a neighbouring label taking their answer */
var AF_SKIP =
  /^(?:marital status|employment(?: status| type)?|employer|employers name|employer name|occupation|job title|number of dependants|dependants|dependents|nationality|gender|sex|national insurance(?: number)?|ni number|nino|salary|basic salary|annual salary|annual income|income|gross income|gross annual income|time at (?:current )?address|years at (?:current )?address|residential status|living arrangements?|tenure|sort code|account number|bank name|credit history|monthly outgoings|expenditure|health|smoker|passport(?: number)?|driving licen[cs]e(?: number)?|country of birth|country of residence|town of birth|place of birth|previous address|date moved in|moved in|relationship|relationship to applicant|status|age|retirement age|age at end of term)$/;
var AF_PERSON = { title: 1, first: 1, last: 1, full: 1, dob: 1, phone: 1, email: 1, address: 1, postcode: 1 };
var AF_POST = /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i;
/* the heading of a person's section: Applicant 1, Client 2, Second applicant, Joint applicant, Borrower */
function afSection(c) {
  var s = String(c)
      .toLowerCase()
      .replace(/[:\-–]+$/, '')
      .trim(),
    m = s.match(
      /^(?:applicant|borrower|client|customer|proposer)\s*(?:no\.?\s*)?(1|2|one|two|a|b|first|second)\b/
    );
  if (m) return /^(?:1|one|a|first)$/.test(m[1]) ? 0 : 1;
  if (/^(?:first|main|primary|1st)\s+(?:applicant|borrower|client|customer)\b/.test(s)) return 0;
  if (/^(?:second|joint|2nd)\s+(?:applicant|borrower|client|customer)\b|^co-?applicant\b/.test(s)) return 1;
  if (
    /^(?:applicant|borrower|client|customer)(?:'s)? (?:details|information)$|^(?:applicant|borrower|client)$/.test(
      s
    )
  )
    return 0;
  return null;
}
/* a heading that starts the loan and property part: nobody's personal details follow it */
function afIsLoanHeading(c) {
  return /^(?:mortgage|loan|requirement|requirements|property|security|product|borrowing|finance|the mortgage|mortgage requirement|your requirement)s?(?: details| requirement| required| information)?:?$/i.test(
    String(c).trim()
  );
}
function afLabel(c) {
  var s = String(c || '')
    .toLowerCase()
    .replace(/\*/g, '')
    .replace(/\((?:required|optional|mandatory)\)/g, '')
    .replace(/^\s*(?:\d+[.)]|\([a-z0-9]\))\s*/, '')
    .replace(/['’]s\b/g, 's')
    .replace(/[:.]+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s || s.length > 45) return null;
  for (var i = 0; i < AF_LABELS.length; i++) if (AF_LABELS[i][0].test(s)) return AF_LABELS[i][1];
  return AF_SKIP.test(s) ? 'skip' : null;
}
function afMoney(v) {
  var m = String(v).match(/£?\s?(\d[\d,]*(?:\.\d{1,2})?)/);
  var n = m ? docMoney(m[1]) : null;
  return n != null && n > 0 ? n : null;
}
/* read the labelled answers of a form out of the raw text of the PDF (cells of a row are separated by a tab) */
function docAppForm(raw) {
  var rows = String(raw || '')
    .split('\n')
    .map(function (l) {
      return l
        .split('\t')
        .map(function (c) {
          return c.replace(/[  ]+/g, ' ').trim();
        })
        .filter(Boolean);
    })
    .filter(function (r) {
      return r.length;
    });
  var pairs = [],
    sec = null,
    used = {},
    seen = {};
  function push(key, val) {
    val = String(val || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (key === 'skip' || !val || val.length > 140 || afLabel(val)) return;
    var idx = null;
    if (AF_PERSON[key]) {
      if (sec != null) idx = sec;
      else {
        /* no headings: the 1st name/date of birth is the first person, the 2nd is the second */
        var ck = key === 'first' || key === 'last' ? key : key === 'full' ? 'full' : key;
        idx = seen[ck] || 0;
        seen[ck] = idx + 1;
      }
    }
    pairs.push({ k: key, v: val, i: idx });
  }
  function addressMore(r, i, val) {
    /* an address often runs over a few lines: add them until a postcode turns up */
    var out = val,
      j = i;
    while (!AF_POST.test(out) && j + 1 < rows.length && j - i < 4) {
      var nx = rows[j + 1];
      if (nx.length > 2 || afLabel(nx[0]) || afSection(nx[0]) != null || afIsLoanHeading(nx[0])) break;
      out += ', ' + nx.join(' ');
      used[j + 1] = 1;
      j++;
    }
    return out;
  }
  for (var i = 0; i < rows.length; i++) {
    if (used[i]) continue;
    var cells = rows[i];
    if (cells.length === 1) {
      var sn = afSection(cells[0]);
      if (sn != null) {
        sec = sn;
        continue;
      }
      if (afIsLoanHeading(cells[0])) {
        /* the loan part: personal boxes that follow belong to nobody */
        sec = -1;
        continue;
      }
    }
    /* "Label: value" inside a cell */
    var handled = false;
    cells.forEach(function (c, j) {
      var m = c.match(/^(.{2,42}?)\s*[:\-–]\s+(\S.*)$/);
      if (m && afLabel(m[1])) {
        var key = afLabel(m[1]);
        var v = m[2];
        if (key === 'address' || key === 'propertyAddress') v = addressMore(rows, i, v);
        push(key, v);
        handled = true;
        return;
      }
      /* "Label:" then its answer in the next cell */
      var m2 = c.match(/^(.{2,42}?)\s*:$/);
      if (m2 && afLabel(m2[1]) && cells[j + 1] && !afLabel(cells[j + 1])) {
        var k2 = afLabel(m2[1]);
        push(
          k2,
          k2 === 'address' || k2 === 'propertyAddress' ? addressMore(rows, i, cells[j + 1]) : cells[j + 1]
        );
        handled = true;
      }
    });
    if (handled) continue;
    /* a row of labels: the answers are underneath, one for each (this also covers a single label with its answer below) */
    var keys = cells.map(afLabel);
    if (
      keys.every(function (k) {
        return k;
      })
    ) {
      var nx = rows[i + 1];
      if (nx && !used[i + 1] && nx.length <= cells.length) {
        nx.forEach(function (v, j) {
          if (keys[j])
            push(
              keys[j],
              (keys[j] === 'address' || keys[j] === 'propertyAddress') && j === 0 && nx.length === 1
                ? addressMore(rows, i + 1, v)
                : v
            );
        });
        used[i + 1] = 1;
        continue;
      }
    }
    /* label and answer side by side as two cells */
    for (var j = 0; j + 1 < cells.length; j++) {
      var kk = afLabel(cells[j]);
      if (kk && !afLabel(cells[j + 1])) {
        push(
          kk,
          kk === 'address' || kk === 'propertyAddress' ? addressMore(rows, i, cells[j + 1]) : cells[j + 1]
        );
        j++;
      }
    }
  }
  /* turn the pairs into facts and applicants */
  var items = {},
    people = [];
  function person(i) {
    while (people.length <= i) people.push({});
    return people[i];
  }
  var TITLE = /^(?:mr|mrs|ms|miss|mx|dr|prof)\.?\s+/i;
  pairs.forEach(function (p) {
    var v = p.v,
      k = p.k;
    if (AF_PERSON[k]) {
      if (p.i == null || p.i < 0 || p.i > 3) return;
      var a = person(p.i);
      if (k === 'title') a.title = v;
      else if (k === 'first') a.first = a.first || v;
      else if (k === 'last') a.last = a.last || v;
      else if (k === 'full' && /^[A-Za-z][A-Za-z '’.\-]{2,60}$/.test(v))
        a.full = a.full || v.replace(TITLE, '');
      else if (k === 'dob') {
        var d = docDate(v, 1);
        if (d && !a.dob) a.dob = d;
      } else if (k === 'phone') {
        var ph = v.match(/(?:\+44\s?|0)\d[\d ]{8,12}\d/);
        if (ph && !a.phone) a.phone = ph[0].replace(/\s+/g, ' ').trim();
      } else if (k === 'email') {
        var em = v.match(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/);
        if (em && !a.email) a.email = em[0];
      } else if (k === 'address' && v.length > 5 && !a.address) a.address = v;
      else if (k === 'postcode' && !a.pc) a.pc = v.toUpperCase();
      return;
    }
    if (items[k] != null) return;
    if (k === 'loanAmount' || k === 'propertyValue' || k === 'purchasePrice') {
      var n = afMoney(v);
      if (n) items[k] = n;
    } else if (k === 'termYears') {
      var tm = v.match(/(\d{1,2})\s*(?:years?|yrs?)?(?:\s*(?:and\s*)?(\d{1,2})\s*months?)?/i);
      if (tm) {
        var yrs = +tm[1] + (tm[2] ? Math.round((+tm[2] / 12) * 100) / 100 : 0);
        if (yrs > 0 && yrs <= 50) items.termYears = yrs;
      }
    } else if (k === 'rate') {
      var rm = v.match(/(\d{1,2}(?:\.\d+)?)\s*%?/);
      if (rm && +rm[1] > 0 && +rm[1] < 20) items.rate = parseFloat(rm[1]);
    } else if (k === 'repayment') {
      items.repayment = /part (?:and|&) part/i.test(v)
        ? 'part-and-part'
        : /interest[- ]only/i.test(v)
          ? 'interest-only'
          : /repayment|capital/i.test(v)
            ? 'repayment'
            : undefined;
      if (!items.repayment) delete items.repayment;
    } else if (k === 'purpose') {
      var pu = [
        [/product transfer|product switch/i, 'Product transfer'],
        [/further advance|additional borrowing/i, 'Further advance'],
        [/re-?mortgage|switch/i, 'Remortgage'],
        [/first[- ]time buyer/i, 'First-time buyer'],
        [/buy[- ]to[- ]let|\bBTL\b/i, 'Buy to let'],
        [/purchase|buying|house move|home mover/i, 'Purchase']
      ].filter(function (x) {
        return x[0].test(v);
      })[0];
      if (pu) items.type = pu[1];
    } else if (k === 'propertyAddress') {
      if (v.length > 5) items.propertyAddress = v;
    } else if (k === 'companyNumber') {
      var cn = v.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (/^(?:[A-Z]{2})?\d{6,8}$/.test(cn)) items.companyNumber = cn;
    } else if (k === 'lenderRef') {
      if (/^[A-Za-z0-9][A-Za-z0-9\-\/ ]{3,30}$/.test(v) && !/^\d{8}$/.test(v)) items.lenderRef = v;
    } else if (v.length > 1) items[k] = v;
  });
  var apps = [];
  people.forEach(function (a) {
    var nm = a.full || ((a.first || '') + ' ' + (a.last || '')).trim();
    if (!nm && !a.dob && !a.phone && !a.email) return;
    var o = {};
    if (nm) o.name = nm.replace(/\s+/g, ' ');
    if (a.dob) o.dob = a.dob;
    if (a.phone) o.phone = a.phone;
    if (a.email) o.email = a.email;
    var ad = a.address && a.pc && !AF_POST.test(a.address) ? a.address + ', ' + a.pc : a.address;
    if (ad) o.address = ad;
    apps.push(o);
  });
  return { items: items, applicants: apps };
}
