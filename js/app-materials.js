'use strict';
/* MySimpleDesk app: Projects: Materials.
   A rough materials list for building work: pick a job (a brick wall, plasterboard, paint, tiles...), enter the sizes, and the app adds the items with
   a quantity (including a little spare for waste) and a typical guide price. The person edits any figure, and each item links to merchants' own search pages.
   The prices are only a starting guide, not quotes. Nothing is read from any merchant's website.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var MAT_SET = 'December 2026',
  matSel = 'brick';
var MAT_FIND = [
  ['Screwfix', 'https://www.screwfix.com/search?search='],
  ['Wickes', 'https://www.wickes.co.uk/search?text='],
  ['B&Q', 'https://www.diy.com/search?term='],
  ['Toolstation', 'https://www.toolstation.com/search?q=']
];
function matUp(n, d) {
  var k = Math.pow(10, d || 0);
  return Math.ceil(Math.round(n * k * 1000) / 1000) / k;
}
/* each job: the boxes to fill in, and the items it makes (quantity with spare, unit, a typical guide price each, and how the quantity was worked out) */
var MAT_CALC = [
  {
    id: 'brick',
    name: 'Brick wall (one brick thick)',
    f: [
      ['l', 'Length of wall (m)', 5],
      ['h', 'Height of wall (m)', 2.4]
    ],
    go: function (v) {
      var a = v.l * v.h;
      return [
        {
          what: 'Facing bricks',
          qty: matUp(a * 60 * 1.05),
          unit: 'bricks',
          price: 0.75,
          note: a + ' m² at about 60 bricks a m², plus 5% spare'
        }
      ];
    }
  },
  {
    id: 'block',
    name: 'Block wall',
    f: [
      ['l', 'Length of wall (m)', 5],
      ['h', 'Height of wall (m)', 2.4]
    ],
    go: function (v) {
      var a = v.l * v.h;
      return [
        {
          what: 'Concrete blocks 440 x 215 mm',
          qty: matUp(a * 10 * 1.05),
          unit: 'blocks',
          price: 2.3,
          note: a + ' m² at 10 blocks a m², plus 5% spare'
        }
      ];
    }
  },
  {
    id: 'board',
    name: 'Plasterboard (walls or ceilings)',
    f: [['a', 'Area to cover (m²)', 30]],
    go: function (v) {
      return [
        {
          what: 'Plasterboard 12.5 mm, 2400 x 1200 mm sheets',
          qty: matUp((v.a / 2.88) * 1.1),
          unit: 'sheets',
          price: 9,
          note: 'Each sheet covers 2.88 m², plus 10% spare'
        }
      ];
    }
  },
  {
    id: 'paint',
    name: 'Paint',
    f: [
      ['a', 'Area to paint (m²)', 40],
      ['c', 'Number of coats', 2]
    ],
    go: function (v) {
      return [
        {
          what: 'Emulsion paint',
          qty: matUp((v.a * v.c) / 12),
          unit: 'litres',
          price: 6,
          note: 'About 12 m² a litre for each coat'
        }
      ];
    }
  },
  {
    id: 'tiles',
    name: 'Floor or wall tiles',
    f: [['a', 'Area to tile (m²)', 8]],
    go: function (v) {
      return [
        {
          what: 'Tiles',
          qty: matUp(v.a * 1.1, 1),
          unit: 'm²',
          price: 28,
          note: 'Includes 10% for cuts and breakages'
        },
        {
          what: 'Tile adhesive 20 kg bag',
          qty: matUp(v.a / 4),
          unit: 'bags',
          price: 18,
          note: 'About 4 m² a bag'
        },
        {
          what: 'Tile grout 5 kg bag',
          qty: matUp(v.a / 10),
          unit: 'bags',
          price: 12,
          note: 'About 10 m² a bag'
        }
      ];
    }
  },
  {
    id: 'floor',
    name: 'Laminate or wood flooring',
    f: [['a', 'Floor area (m²)', 20]],
    go: function (v) {
      return [
        {
          what: 'Laminate flooring',
          qty: matUp(v.a * 1.08, 1),
          unit: 'm²',
          price: 14,
          note: 'Includes 8% for cuts'
        },
        {
          what: 'Flooring underlay',
          qty: matUp(v.a),
          unit: 'm²',
          price: 3,
          note: 'The floor area, rounded up'
        }
      ];
    }
  },
  {
    id: 'concrete',
    name: 'Concrete slab or base',
    f: [
      ['l', 'Length (m)', 4],
      ['w', 'Width (m)', 3],
      ['t', 'Thickness (mm)', 100]
    ],
    go: function (v) {
      return [
        {
          what: 'Ready-mix concrete',
          qty: matUp(((v.l * v.w * v.t) / 1000) * 1.05, 2),
          unit: 'm³',
          price: 140,
          note: 'Length x width x thickness, plus 5% spare'
        }
      ];
    }
  },
  {
    id: 'loft',
    name: 'Loft insulation',
    f: [
      ['a', 'Loft floor area (m²)', 30],
      ['y', 'Number of layers', 2],
      ['r', 'One roll covers (m²)', 8]
    ],
    go: function (v) {
      return [
        {
          what: 'Loft insulation roll',
          qty: matUp((v.a * v.y) / v.r),
          unit: 'rolls',
          price: 25,
          note: 'Area x layers, divided by what one roll covers'
        }
      ];
    }
  }
];
function matCalc(id) {
  return (
    MAT_CALC.filter(function (c) {
      return c.id === id;
    })[0] || MAT_CALC[0]
  );
}
function matLine(m) {
  return (+m.qty || 0) * (+m.price || 0);
}
function matTotal(p) {
  return r2(
    (p.materials || []).reduce(function (a, m) {
      return a + matLine(m);
    }, 0)
  );
}
function matFields() {
  var c = matCalc(matSel);
  return c.f
    .map(function (x) {
      return (
        '<label class="f">' +
        esc(x[1]) +
        '<input type="number" step="any" min="0" inputmode="decimal" id="mc-' +
        x[0] +
        '" value="' +
        esc(x[2]) +
        '"></label>'
      );
    })
    .join('');
}
function matFind(what) {
  var q = encodeURIComponent(String(what || '').trim());
  if (!q) return '';
  return (
    '<div class="prfind muted">Look up prices: ' +
    MAT_FIND.map(function (m) {
      return '<a href="' + esc(m[1] + q) + '" target="_blank" rel="noopener">' + esc(m[0]) + '</a>';
    }).join(' · ') +
    '</div>'
  );
}
function matRow(m, i) {
  return (
    '<div class="prrow prmat"><div class="grid">' +
    pjIn('materials', i, 'what', 'What', 'text', m.what) +
    pjIn('materials', i, 'qty', 'How many', 'num', m.qty) +
    pjIn('materials', i, 'unit', 'Unit (for example bricks, m²)', 'text', m.unit) +
    pjIn('materials', i, 'price', 'Price each', 'money', m.price) +
    '</div><div class="prlt">About <b data-prlt="' +
    i +
    '">' +
    esc(money(r2(matLine(m)))) +
    '</b></div>' +
    (m.note ? '<div class="prnote muted">' + esc(m.note) + '</div>' : '') +
    matFind(m.what) +
    '<div class="pract"><button type="button" class="btn ghost sm danger" data-prdel="materials:' +
    i +
    '" aria-label="Remove ' +
    esc(m.what || 'item ' + (i + 1)) +
    '">Remove</button></div></div>'
  );
}
function pjMatFs(p) {
  var list = p.materials || [];
  return (
    '<fieldset id="prMat"><legend>Materials <span class="lgsum">a rough list and cost</span></legend>' +
    matPlanBox() +
    '<div class="prcalc"><label class="f">Work out the materials for<select id="prcSel">' +
    MAT_CALC.map(function (c) {
      return (
        '<option value="' +
        c.id +
        '"' +
        (c.id === matSel ? ' selected' : '') +
        '>' +
        esc(c.name) +
        '</option>'
      );
    }).join('') +
    '</select></label><div class="grid" id="prcFields">' +
    matFields() +
    '</div><button type="button" class="btn sm" id="prcAdd">Add to my materials list</button></div>' +
    (list.length
      ? list.map(matRow).join('')
      : '<p class="muted" style="margin:8px 0">Nothing on the list yet. Choose a job above, fill in the sizes and press Add.</p>') +
    '<div class="add" style="align-items:center"><button type="button" class="btn ghost sm" data-pradd="materials">Add an item yourself</button>' +
    '<span class="prmt" id="prMatTot">' +
    (list.length ? 'Estimated total: <b>' + esc(money(matTotal(p))) + '</b>' : '') +
    '</span></div>' +
    (list.length
      ? '<div class="add"><button type="button" class="btn sm" id="prMatCmp">Compare four shops and make a PDF</button><button type="button" class="btn ghost sm" id="prMatCost">Add this estimate to Costs as a quote</button></div>'
      : '') +
    '<p class="muted" style="margin:8px 0 0;font-size:13px">These are rough guide figures to help you plan, not quotes. Quantities include a little spare for waste. The prices are typical UK shop prices set in ' +
    MAT_SET +
    ', so change each one to match what you are quoted. Check sizes and quantities with the person doing the work.</p></fieldset>'
  );
}
/* the totals change as the person types, without redrawing the boxes they are typing in */
function pjMatTotals() {
  var p = pjSubj(prId);
  if (!p) return;
  (p.materials || []).forEach(function (m, i) {
    var e = document.querySelector('#prOv [data-prlt="' + i + '"]');
    if (e) e.textContent = money(r2(matLine(m)));
  });
  var t = $('#prMatTot');
  if (t)
    t.innerHTML = (p.materials || []).length ? 'Estimated total: <b>' + esc(money(matTotal(p))) + '</b>' : '';
}
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t && t.id === 'prcSel' && t.closest('#prOv')) {
    matSel = t.value;
    var f = $('#prcFields');
    if (f) f.innerHTML = matFields();
  }
});
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest || !t.closest('#prOv')) return;
  var p = pjSubj(prId);
  if (!p) return;
  if (t.closest('#prcAdd')) {
    var c = matCalc(matSel),
      v = {},
      bad = false;
    c.f.forEach(function (x) {
      var n = parseFloat(($('#mc-' + x[0]) || {}).value);
      if (!(n > 0)) bad = true;
      v[x[0]] = n;
    });
    if (bad) {
      toast('Fill in every size with a number above zero.');
      return;
    }
    p.materials = (p.materials || []).concat(
      c.go(v).map(function (it) {
        return { id: uid(), what: it.what, qty: it.qty, unit: it.unit, price: it.price, note: it.note };
      })
    );
    pjFlush();
    pjPush();
    pjDraw();
    return;
  }
  if (t.closest('#prMatCost')) {
    var tot = matTotal(p);
    if (!(tot > 0)) {
      toast('Add some prices first.');
      return;
    }
    p.costs = (p.costs || []).concat([
      { id: uid(), what: 'Materials (estimate)', who: '', amt: tot, st: 'quote', date: '', kind: '' }
    ]);
    pjFlush();
    pjPush();
    pjDraw();
    toast('Added to Costs as a quote.');
  }
});

/* ---------- Compare shops: the same list priced at four merchants, with the totals and a PDF ----------
   Nothing is read from the shops' websites. Every price starts as the guide price; the person looks each item up (the links open the shop's own search)
   and types what the shop charges. A price they typed is "checked"; one still at the guide price is marked * everywhere, including the PDF. */
var MAT_KEYS = ['sf', 'wk', 'bq', 'ts'];
/* the price each at one shop: what the person typed, or else the guide price */
function matSp(m, k) {
  var v = m.sp && m.sp[k];
  if (v === '' || v == null || !(+v >= 0)) return { p: +m.price || 0, own: false };
  return { p: +v, own: true };
}
function matCmpSums(p) {
  var list = p.materials || [],
    s = MAT_KEYS.map(function () {
      return { t: 0, g: 0 };
    }),
    mix = 0,
    typed = 0;
  list.forEach(function (m) {
    var best = null;
    MAT_KEYS.forEach(function (k, j) {
      var x = matSp(m, k),
        line = (+m.qty || 0) * x.p;
      s[j].t += line;
      if (x.own) typed++;
      else s[j].g++;
      if (best === null || line < best) best = line;
    });
    mix += best || 0;
  });
  s.forEach(function (x) {
    x.t = r2(x.t);
  });
  /* the lowest total, but only when the shops really differ */
  var low = 0;
  s.forEach(function (x, j) {
    if (x.t < s[low].t) low = j;
  });
  if (
    s.every(function (x) {
      return x.t === s[0].t;
    })
  )
    low = -1;
  return { s: s, mix: r2(mix), low: low, typed: typed, n: list.length };
}
function matCmpTot(p) {
  var S = matCmpSums(p);
  return (
    (S.typed
      ? ''
      : '<p class="muted cmpnote">No shop prices typed yet, so all four shops show the same guide prices. Look each item up and type what the shop charges.</p>') +
    '<div class="cmptot" role="table" aria-label="Total at each shop">' +
    MAT_FIND.map(function (f, j) {
      return (
        '<div class="cmprow' +
        (S.low === j ? ' low' : '') +
        '" role="row"><span role="cell">' +
        esc(f[0]) +
        (S.low === j ? ' <em>lowest</em>' : '') +
        '</span><b role="cell">' +
        esc(money(S.s[j].t)) +
        '</b><span class="muted" role="cell">' +
        (S.s[j].g ? S.s[j].g + ' of ' + S.n + ' still guide price*' : 'all ' + S.n + ' prices typed by you') +
        '</span></div>'
      );
    }).join('') +
    '</div>' +
    (S.typed
      ? '<p class="cmpmix">Buying each item where it is cheapest: <b>' + esc(money(S.mix)) + '</b></p>'
      : '')
  );
}
function matCmpHtml(p) {
  var list = p.materials || [];
  return (
    '<div class="dhd"><h2>Compare four shops</h2><button type="button" class="btn ghost" data-cmpclose="1">Close</button></div>' +
    '<p class="muted" style="margin:6px 0">MySimpleDesk cannot read the shops\u2019 prices for you. Every price starts as the typical guide price. Open an item at a shop with its link, then type the price you see. Totals and the PDF update as you type. Prices still at the guide are marked with a star (*).</p>' +
    list
      .map(function (m, i) {
        return (
          '<div class="cmpitem"><div class="cmpwhat"><b>' +
          esc(m.what || 'Item ' + (i + 1)) +
          '</b> <span class="muted">' +
          esc((m.qty || 0) + ' ' + (m.unit || '')) +
          '</span></div><div class="grid cmpgrid">' +
          MAT_FIND.map(function (f, j) {
            var k = MAT_KEYS[j],
              x = matSp(m, k);
            return (
              '<label class="f">' +
              esc(f[0]) +
              ', price each<span class="ig"><i>\u00a3</i><input type="number" step="any" min="0" inputmode="decimal" data-cmp="' +
              i +
              ':' +
              k +
              '" placeholder="' +
              esc(r2(+m.price || 0)) +
              '" value="' +
              (x.own ? esc(x.p) : '') +
              '"></span><span class="cmplt" data-cmplt="' +
              i +
              ':' +
              k +
              '">' +
              esc(money(r2((+m.qty || 0) * x.p))) +
              (x.own ? '' : '*') +
              '</span></label>'
            );
          }).join('') +
          '</div>' +
          matFind(m.what) +
          '</div>'
        );
      })
      .join('') +
    '<h3 class="cmph">Total at each shop</h3><div id="cmpTot">' +
    matCmpTot(p) +
    '</div><div class="add"><button type="button" class="btn" data-cmppdf="dl">Download PDF</button><button type="button" class="btn ghost" data-cmppdf="share">Share PDF (phone)</button><button type="button" class="btn ghost" data-cmpclose="1">Close</button></div>' +
    '<p class="muted" style="margin:8px 0 0;font-size:13px">*Guide price (a typical UK price set in ' +
    MAT_SET +
    '), not checked at that shop. These are not quotes. Shop prices change often, so check before you order.</p>'
  );
}
function matCmpPdf(p) {
  var P = new Pdf(),
    G = [0.35, 0.41, 0.47],
    A = [0.18, 0.29, 0.25],
    list = p.materials || [],
    S = matCmpSums(p),
    R = [352, 420, 487, 555];
  P.t(40, P.y, 'Materials price comparison', 18, true, 'l', A);
  P.y += 24;
  P.t(40, P.y, (p.name || 'Project') + '  \u00b7  ' + fd(iso(TODAY)), 10, false, 'l', G);
  P.y += 14;
  wrapT(
    'The same materials list priced at four shops. The total at each shop is the quantity times the price each. Quantities include a little spare for waste.',
    515,
    9
  ).forEach(function (l) {
    P.t(40, P.y, l, 9, false, 'l', G);
    P.y += 12;
  });
  P.y += 8;
  var head = function (q) {
    q.rect(40, q.y, 515, 18, [0.93, 0.95, 0.94]);
    q.t(46, q.y + 5, 'Item', 8.5, true);
    q.t(262, q.y + 5, 'Qty', 8.5, true, 'r');
    MAT_FIND.forEach(function (f, j) {
      q.t(R[j], q.y + 5, f[0], 8.5, true, 'r');
    });
    q.y += 22;
  };
  head(P);
  list.forEach(function (m) {
    var ls = wrapT(m.what || '', 165, 9.5),
      h = ls.length * 12 + 12;
    P.need(h + 4, head);
    ls.forEach(function (l, i) {
      P.t(46, P.y + i * 12, l, 9.5);
    });
    P.t(262, P.y, String(+m.qty || 0), 9.5, false, 'r');
    if (m.unit) P.t(262, P.y + 11, m.unit.slice(0, 18), 7.5, false, 'r', G);
    MAT_KEYS.forEach(function (k, j) {
      var x = matSp(m, k);
      P.t(R[j], P.y, gbp((+m.qty || 0) * x.p) + (x.own ? '' : '*'), 9.5, false, 'r');
      P.t(R[j], P.y + 11, '@ ' + gbp(x.p), 7.5, false, 'r', G);
    });
    P.y += h;
    P.line(40, P.y - 3, 555);
  });
  P.need(80, head);
  P.y += 6;
  P.t(46, P.y, 'Total', 10.5, true);
  MAT_FIND.forEach(function (f, j) {
    P.t(R[j], P.y, gbp(S.s[j].t), 10.5, true, 'r', S.low === j ? [0.1, 0.5, 0.25] : undefined);
  });
  P.y += 15;
  P.t(46, P.y, 'Guide prices (*)', 8, false, 'l', G);
  MAT_FIND.forEach(function (f, j) {
    P.t(R[j], P.y, S.s[j].g + ' of ' + S.n, 8, false, 'r', G);
  });
  P.y += 14;
  if (S.low > -1) {
    P.t(46, P.y, 'Lowest total: ' + MAT_FIND[S.low][0], 9.5, true, 'l', [0.1, 0.5, 0.25]);
    P.y += 14;
  }
  if (S.typed) {
    P.t(46, P.y, 'Buying each item where it is cheapest: ' + gbp(S.mix), 9.5, true);
    P.y += 14;
  }
  P.y += 6;
  wrapT(
    '* Guide price: a typical UK price set in ' +
      MAT_SET +
      ', not checked at that shop. A price without a star was typed in from the shop\u2019s own price. These are rough figures to help you plan, not quotes. Shop prices change often, so check each shop before you order, and check sizes and quantities with the person doing the work.',
    515,
    8.5
  ).forEach(function (l) {
    P.need(12);
    P.t(40, P.y, l, 8.5, false, 'l', G);
    P.y += 11;
  });
  return P.bytes('Materials price comparison \u00b7 ' + (p.name || 'Project'));
}
function matCmpFile(p) {
  return (
    'Materials-' +
    String(p.name || 'project')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) +
    '.pdf'
  );
}
document.addEventListener('input', function (e) {
  var t = e.target,
    a = t && t.getAttribute && t.getAttribute('data-cmp');
  if (!a || !t.closest('#cmpOv')) return;
  var p = pjSubj(prId);
  if (!p) return;
  var i = +a.split(':')[0],
    k = a.split(':')[1],
    m = (p.materials || [])[i];
  if (!m) return;
  m.sp = Object.assign({}, m.sp);
  if (t.value === '' || !(+t.value >= 0)) delete m.sp[k];
  else m.sp[k] = +t.value;
  p.at = Date.now();
  clearTimeout(prTimer);
  prTimer = setTimeout(pjFlush, 600);
  var x = matSp(m, k),
    c = document.querySelector('#cmpOv [data-cmplt="' + a + '"]');
  if (c) c.textContent = money(r2((+m.qty || 0) * x.p)) + (x.own ? '' : '*');
  var tt = $('#cmpTot');
  if (tt) tt.innerHTML = matCmpTot(p);
});
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var b;
  if (t.closest('#prMatCmp') && t.closest('#prOv')) {
    var p0 = pjSubj(prId);
    if (!p0 || !(p0.materials || []).length) return toast('Add some materials first.');
    pjFlush();
    overlay('cmpOv', matCmpHtml(p0), true);
    return;
  }
  if (!t.closest('#cmpOv')) return;
  if (t.closest('[data-cmpclose]')) {
    pjFlush();
    closeOv('cmpOv');
    return;
  }
  if ((b = t.closest('[data-cmppdf]'))) {
    var p = pjSubj(prId);
    if (!p) return;
    try {
      fileOut(matCmpPdf(p), matCmpFile(p), b.getAttribute('data-cmppdf'));
    } catch (x) {
      toast('The PDF could not be made. Please try again.');
    }
  }
});

/* ---------- Read a plan: the sizes are read from a drawing by AI on our server, and the app works out the materials from them ---------- */
var matPlanIs = null,
  matPlanData = null,
  matPlanCtl = null;
var MAT_PLAN_MB = 10;
/* is reading switched on (the server holds a key)? the button only shows when it is */
var matPlanInfo = null;
/* asks the server whether reading is on for this person, and how many free readings they have left (the test copy has no sign-in, so it just says yes) */
function matPlanLoad() {
  var go = window.CD_DEMO
    ? fetch('/api/plan', { cache: 'no-store' })
    : rcptFetch('/api/plan', { cache: 'no-store' });
  return go
    .then(function (r) {
      return r.ok ? r.json() : { on: false };
    })
    .then(function (j) {
      j = j || {};
      matPlanInfo = j.can === true || j.owner === true || window.CD_DEMO ? j : null;
      matPlanIs = !!(j.on && (j.can === true || (window.CD_DEMO && j.can !== false)));
      return j;
    });
}
function matPlanCheck() {
  if (matPlanIs !== null) return;
  matPlanIs = false;
  if (window.CD_DEMO) matPlanIs = true;
  matPlanLoad()
    .then(function () {
      if ($('#prOv')) pjDraw();
    })
    .catch(function () {
      matPlanIs = !!window.CD_DEMO;
    });
}
function matPlanBox() {
  matPlanCheck();
  if (!matPlanIs) return '';
  return (
    '<div class="prplan"><b>Have a drawing?</b> <span class="muted">Let the app read the sizes from a plan (a PDF or a photo) and suggest the materials.</span> ' +
    '<button type="button" class="btn sm" id="prPlanBtn">Read a plan or drawing</button></div>'
  );
}
function matMb(n) {
  return (n / 1048576).toFixed(1) + ' MB';
}
function matPlanPick() {
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.pdf,application/pdf,image/jpeg,image/png,image/webp,image/gif';
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', function () {
    var f = inp.files && inp.files[0];
    inp.remove();
    if (!f) return;
    var ty = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : '');
    if (['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'].indexOf(ty) < 0) {
      toast('Choose a PDF or a photo (JPEG or PNG) of the plan.');
      return;
    }
    if (f.size > MAT_PLAN_MB * 1048576) {
      toast('That file is over ' + MAT_PLAN_MB + ' MB. Try a PDF of the main pages, or a smaller photo.');
      return;
    }
    if (!f.size) {
      toast('That file is empty.');
      return;
    }
    /* fresh numbers, so the window shows what is really left */
    matPlanLoad()
      .catch(function () {})
      .then(function () {
        matPlanAsk(f, ty);
      });
  });
  inp.click();
}
function matPlanAsk(f, ty) {
  overlay(
    'plOv',
    '<div class="dhd"><h2>Read this plan?</h2><button type="button" class="btn ghost" data-plclose="1">Cancel</button></div>' +
      '<p style="margin:6px 0"><b>' +
      esc(f.name) +
      '</b> <span class="muted">(' +
      esc(matMb(f.size)) +
      ')</span></p>' +
      '<p>To read it, the file is sent over a secure connection to the MySimpleDesk server and on to <b>Anthropic</b>, the company behind the Claude AI. MySimpleDesk does not keep it. Anthropic may hold it for a short time under its own terms.</p>' +
      '<p>You get back a rough list of sizes and materials. <b>It can be wrong</b>, so check every size against your drawing before you rely on it.</p>' +
      matAllowance().html +
      matSaveBox() +
      '<div class="add" id="plAct"><button type="button" class="btn" id="plGo"' +
      (matAllowance().none ? ' disabled' : '') +
      '>Read my plan</button><button type="button" class="btn ghost" data-plclose="1">Cancel</button></div>' +
      '<p id="plMsg" class="muted" role="status" style="margin:8px 0 0"></p>',
    false
  );
  var go = $('#plGo');
  if (go)
    go.addEventListener('click', function () {
      matPlanRun(f, ty);
    });
}
/* the plan can also be kept in the project's documents, in the person's own storage (ticked unless they untick it) */
/* the free readings: how many are left for this person (the owner testing has no limit) */
function matAllowance() {
  var i = matPlanInfo || {};
  if (i.owner)
    return { html: '<p class="muted plallow">Owner testing: no limit on readings.</p>', none: false };
  if (typeof i.free_left !== 'number') return { html: '', none: false };
  var total = i.free_total || 10,
    h =
      '<p class="plallow"><b>Free readings left: ' +
      i.free_left +
      ' of ' +
      total +
      '</b> <span class="muted">(one a day)</span></p>';
  if (i.free_left <= 0)
    return {
      html:
        h +
        '<p class="plwarn">You have used your ' +
        total +
        ' free readings. Paid readings are coming soon.</p>',
      none: true
    };
  if (i.today_left <= 0)
    return {
      html: h + '<p class="plwarn">You have used today\u2019s free reading. Come back tomorrow.</p>',
      none: true
    };
  return { html: h, none: false };
}
function matCanSave() {
  return !!(window.CD_files && window.CD_files.can && window.CD_files.can());
}
function matSaveBox() {
  if (!matCanSave()) return '';
  var w = (window.CD_files.where && window.CD_files.where()) || 'your storage';
  return (
    '<label class="plsave"><input type="checkbox" id="plSave" checked><span>Also save this plan in this project\u2019s documents, in your ' +
    esc(w) +
    '</span></label>'
  );
}
function matReadB64(f) {
  return new Promise(function (res, rej) {
    var fr = new FileReader();
    fr.onload = function () {
      res(String(fr.result).split(',')[1] || '');
    };
    fr.onerror = function () {
      rej(fr.error);
    };
    fr.readAsDataURL(f);
  });
}
function matPlanFail(m) {
  var e = $('#plMsg'),
    a = $('#plAct');
  if (e) {
    e.textContent = m;
    e.style.color = 'var(--bad,#A3261F)';
  }
  if (a) a.innerHTML = '<button type="button" class="btn ghost" data-plclose="1">Close</button>';
}
async function matPlanRun(f, ty) {
  var a = $('#plAct'),
    e = $('#plMsg'),
    sv = $('#plSave');
  /* keep a copy in the project's documents (the same upload as Add a document) while it is read */
  if (sv && sv.checked && matCanSave() && pjSubj(prId)) {
    if (typeof dzBusy !== 'undefined' && dzBusy)
      toast(
        'Still uploading the last file, so this plan was not saved. Add it from Add a document or photo.'
      );
    else dsSend('__proj:' + prId, 'plans', f, false);
  }
  if (a) a.innerHTML = '<button type="button" class="btn ghost" data-plclose="1">Stop</button>';
  if (e) {
    e.style.color = '';
    e.textContent = 'Reading your plan… this can take up to a minute. Please keep this window open.';
  }
  matPlanCtl = typeof AbortController === 'function' ? new AbortController() : null;
  try {
    var data = await matReadB64(f),
      opt = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name.slice(0, 100), type: ty, data: data })
      };
    if (matPlanCtl) opt.signal = matPlanCtl.signal;
    /* signed in: the server checks the proof Microsoft or Google gave the app (the test copy has no sign-in) */
    var r = window.CD_DEMO ? await fetch('/api/plan', opt) : await rcptFetch('/api/plan', opt);
    if (!$('#plOv')) return;
    var j = {};
    try {
      j = await r.json();
    } catch (x) {}
    if (r.status === 401) return matPlanFail('Please sign in again, then try once more.');
    if (r.status === 402) {
      matPlanInfo = Object.assign({}, matPlanInfo || {}, { free_left: 0, today_left: 0 });
      return matPlanFail(
        'You have used your ' + ((j && j.free_total) || 10) + ' free readings. Paid readings are coming soon.'
      );
    }
    if (r.status === 403) return matPlanFail('Plan reading is not available on your account yet.');
    if (r.status === 429 && j && j.error === 'daily') {
      matPlanInfo = Object.assign({}, matPlanInfo || {}, { today_left: 0 });
      return matPlanFail('You have used today\u2019s free reading. Come back tomorrow.');
    }
    if (r.status === 429)
      return matPlanFail('You have read a lot of plans just now. Please try again in a while.');
    if (r.status === 413) return matPlanFail('That file is too large. Try a smaller file.');
    if (r.status === 503) return matPlanFail('Plan reading is not switched on yet.');
    if (!r.ok || !j.ok || !j.plan)
      return matPlanFail(
        'The plan could not be read just now' +
          (j && j.why ? ' (' + j.why + ')' : '') +
          '. You can still use the job boxes to work out the materials.'
      );
    if (typeof j.free_left === 'number')
      matPlanInfo = Object.assign({}, matPlanInfo || {}, {
        free_left: j.free_left,
        today_left: j.today_left,
        free_total: j.free_total
      });
    matPlanShow(j.plan);
  } catch (x) {
    if (x && x.name === 'AbortError') return;
    if ($('#plOv')) matPlanFail('Could not reach the server. Check you are online and try again.');
  }
}
function matConf(c) {
  return (
    '<span class="chip' +
    (c === 'low' ? ' warn' : c === 'high' ? ' ok' : '') +
    '">' +
    esc(c) +
    ' confidence</span>'
  );
}
function matPlanShow(pl) {
  matPlanData = pl;
  var h =
    '<div class="dhd"><h2>What the plan shows</h2><button type="button" class="btn ghost" data-plclose="1">Close</button></div>' +
    '<p style="margin:6px 0">' +
    esc(pl.summary || 'Nothing could be read from this file.') +
    '</p>' +
    (matPlanInfo && typeof matPlanInfo.free_left === 'number'
      ? '<p class="muted" style="margin:0 0 6px">Free readings left: ' +
        matPlanInfo.free_left +
        ' of ' +
        (matPlanInfo.free_total || 10) +
        '</p>'
      : '') +
    (pl.warnings || [])
      .map(function (w) {
        return '<p class="plwarn">&#9888; ' + esc(w) + '</p>';
      })
      .join('');
  if (!pl.drawing_ok || !(pl.jobs || []).length) {
    h +=
      '<p class="muted">' +
      (pl.drawing_ok
        ? 'No sizes could be read for the usual jobs. Use the job boxes to work out materials from the sizes you know.'
        : 'This does not look like a building plan, or it could not be read.') +
      '</p>';
    if ((pl.other_items || []).length) h += matPlanOther(pl);
    h +=
      '<div class="add" id="plAct">' +
      ((pl.other_items || []).length
        ? '<button type="button" class="btn" id="plAdd">Add ticked items</button>'
        : '') +
      '<button type="button" class="btn ghost" data-plclose="1">Close</button></div>';
  } else {
    h +=
      '<p class="muted" style="margin:6px 0">Tick what you want, and change any size that is wrong. The materials are worked out from these sizes.</p>';
    h += pl.jobs
      .map(function (j, i) {
        var c = matCalc(j.job);
        return (
          '<div class="prrow plrow"><label class="pltick"><input type="checkbox" data-plj="' +
          i +
          '" checked aria-label="Include ' +
          esc(j.label) +
          '"><b>' +
          esc(j.label) +
          '</b> <span class="muted">(' +
          esc(c.name) +
          ')</span></label> ' +
          matConf(j.confidence) +
          '<div class="grid">' +
          c.f
            .map(function (x) {
              return (
                '<label class="f">' +
                esc(x[1]) +
                '<input type="number" step="any" min="0" inputmode="decimal" data-plj="' +
                i +
                '" data-plk="' +
                x[0] +
                '" value="' +
                esc(j[x[0]] || x[2]) +
                '"></label>'
              );
            })
            .join('') +
          '</div><div class="prnote muted">' +
          esc(j.basis) +
          '</div></div>'
        );
      })
      .join('');
    h += matPlanOther(pl);
    h +=
      '<p class="muted" style="font-size:13px;margin:8px 0 0">This is an AI reading of your drawing and can be wrong. Check every size, and check quantities with the person doing the work.</p>' +
      '<div class="add" id="plAct"><button type="button" class="btn" id="plAdd">Add ticked items to my materials list</button><button type="button" class="btn ghost" data-plclose="1">Close</button></div>';
  }
  overlay('plOv', h + '<p id="plMsg" class="muted" role="status" style="margin:8px 0 0"></p>', true);
}
function matPlanOther(pl) {
  var o = pl.other_items || [];
  if (!o.length) return '';
  return (
    '<h3 style="margin:12px 0 4px;font-size:16px">Other things on the plan</h3>' +
    o
      .map(function (x, i) {
        return (
          '<div class="prrow plrow"><label class="pltick"><input type="checkbox" data-plo="' +
          i +
          '" checked aria-label="Include ' +
          esc(x.what) +
          '"><b>' +
          esc(x.what) +
          '</b>' +
          (x.qty ? ' <span class="muted">' + esc(x.qty + ' ' + x.unit) + '</span>' : '') +
          '</label><div class="prnote muted">' +
          esc(x.basis) +
          '</div></div>'
        );
      })
      .join('')
  );
}
/* turn what is ticked into items on the materials list, using the same maths and guide prices as the job boxes */
function matPlanAdd() {
  var p = pjSubj(prId),
    pl = matPlanData;
  if (!p || !pl) return;
  var add = [],
    skipped = 0;
  (pl.jobs || []).forEach(function (j, i) {
    var tick = document.querySelector('#plOv input[type=checkbox][data-plj="' + i + '"]');
    if (!tick || !tick.checked) return;
    var c = matCalc(j.job),
      v = {},
      bad = false;
    c.f.forEach(function (x) {
      var n = parseFloat(
        (document.querySelector('#plOv input[data-plj="' + i + '"][data-plk="' + x[0] + '"]') || {}).value
      );
      if (!(n > 0)) bad = true;
      v[x[0]] = n;
    });
    if (bad) {
      skipped++;
      return;
    }
    c.go(v).forEach(function (it) {
      add.push({
        id: uid(),
        what: it.what,
        qty: it.qty,
        unit: it.unit,
        price: it.price,
        note: it.note + ' · From your plan: ' + j.label
      });
    });
  });
  (pl.other_items || []).forEach(function (o, i) {
    var tick = document.querySelector('#plOv input[type=checkbox][data-plo="' + i + '"]');
    if (tick && tick.checked)
      add.push({
        id: uid(),
        what: o.what,
        qty: o.qty || '',
        unit: o.unit,
        price: '',
        note: 'From your plan: ' + o.basis
      });
  });
  if (!add.length) {
    var m = $('#plMsg');
    if (m)
      m.textContent = skipped
        ? 'Fill in every size above zero, or untick that job.'
        : 'Tick at least one item.';
    return;
  }
  p.materials = (p.materials || []).concat(add);
  matPlanData = null;
  closeOv('plOv');
  pjFlush();
  pjPush();
  pjDraw();
  toast(
    'Added ' +
      add.length +
      (add.length === 1 ? ' item' : ' items') +
      '. Check the sizes against your drawing.'
  );
}
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  if (t.closest('#prPlanBtn')) {
    matPlanPick();
    return;
  }
  if (t.closest('#plOv')) {
    if (t.closest('[data-plclose]')) {
      if (matPlanCtl) matPlanCtl.abort();
      matPlanCtl = null;
      matPlanData = null;
      closeOv('plOv');
      return;
    }
    if (t.closest('#plAdd')) matPlanAdd();
  }
});
