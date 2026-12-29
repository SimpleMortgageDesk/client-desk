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
      ? '<div class="add"><button type="button" class="btn sm" id="prMatCost">Add this estimate to Costs as a quote</button></div>'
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
