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
