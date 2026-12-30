'use strict';
/* MySimpleDesk app: Projects: renovations, extensions and other building work, for the person's own home or a rental property.
   One project holds a budget, the costs (quotes, bills, what has been paid), the people doing the work, a list of steps and the documents and photos.
   Projects are kept in the settings collection ("projects") like the cars, and the files go to the person's own storage like every other document.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
var projItems = [],
  prId = '',
  prTimer = 0;
var PJ_STATUS = [
  ['plan', 'Planning'],
  ['go', 'In progress'],
  ['done', 'Finished']
];
var PJ_COSTST = [
  ['quote', 'Quote, not accepted yet'],
  ['due', 'Agreed, still to pay'],
  ['paid', 'Paid']
];
var PJ_STEPS = [
  'Get at least three quotes',
  'Check if you need planning permission',
  'Check building regulations and who signs the work off',
  'Agree the price and the work in writing',
  'Pay the deposit',
  'Inspections while the work is done',
  'Final check, and a list of small jobs to put right',
  'Get the completion certificate and guarantees'
];
DS_SLOTS.proj = [
  ['quote', 'Quote', '', '', '', ''],
  ['invoice', 'Invoice', '', '', '', ''],
  ['receipt', 'Receipt', '', '', '', ''],
  ['plans', 'Plans and drawings', '', '', '', ''],
  ['approval', 'Planning or building regulations paperwork', '', '', '', ''],
  ['cert', 'Completion certificate or guarantee', '', '', '', ''],
  ['photo', 'Photos of the work', '', '', '', ''],
  ['other', 'Other document', '', '', '', '']
];
function pjSubj(id) {
  return (
    projItems.filter(function (x) {
      return x.id === id;
    })[0] || null
  );
}
function pjPush() {
  var items = projItems;
  if (setCol)
    write('set-projects', function () {
      return setCol.doc('projects').set({ items: items, updatedAt: Date.now() });
    });
}
function pjPatch(id, up) {
  projItems = projItems.map(function (x) {
    return x.id === id ? Object.assign({}, x, up) : x;
  });
  pjPush();
  if ($('#prOv') && prId === id) pjDocsDraw();
}
function pjOf(where) {
  return projItems.filter(function (p) {
    return (p.where || '') === where;
  });
}
function pjNew(where) {
  return {
    id: 'p' + uid(),
    name: '',
    where: where || '',
    status: 'plan',
    start: '',
    end: '',
    budget: '',
    costs: [],
    people: [],
    steps: PJ_STEPS.map(function (t) {
      return { id: uid(), t: t, done: false, due: '' };
    }),
    notes: '',
    files: [],
    at: Date.now()
  };
}
/* a project nobody has typed anything into is dropped when its window is closed, so pressing Add by mistake leaves nothing behind */
function pjEmpty(p) {
  return (
    !p.name &&
    !p.budget &&
    !p.start &&
    !p.end &&
    !p.notes &&
    !(p.costs || []).length &&
    !(p.people || []).length &&
    !(p.files || []).length &&
    (p.steps || []).every(function (s, i) {
      return !s.done && !s.due && s.t === PJ_STEPS[i];
    })
  );
}
function pjRental(p) {
  return !!p.where && p.where !== '__home';
}
function pjWhere(w) {
  if (w === '__home') return 'My home';
  var c = (casesAll || []).filter(function (x) {
    return x.id === w;
  })[0];
  return c ? short(fv(c, 'propertyAddress')) || 'Property' : '';
}
function pjTotals(p) {
  var t = { quote: 0, due: 0, paid: 0, improve: 0, repair: 0 };
  (p.costs || []).forEach(function (c) {
    var a = +c.amt || 0,
      s = c.st === 'due' || c.st === 'paid' ? c.st : 'quote';
    t[s] += a;
    if (s !== 'quote') {
      if (c.kind === 'repair') t.repair += a;
      else if (c.kind === 'improve') t.improve += a;
    }
  });
  t.committed = r2(t.due + t.paid);
  t.budget = +p.budget || 0;
  t.left = r2(t.budget - t.committed);
  return t;
}
function pjNextStep(p) {
  return (
    (p.steps || [])
      .filter(function (s) {
        return !s.done && s.t;
      })
      .sort(function (a, b) {
        return (a.due || '9999') < (b.due || '9999') ? -1 : 1;
      })[0] || null
  );
}
function pjStatusLabel(p) {
  return (
    (PJ_STATUS.filter(function (x) {
      return x[0] === p.status;
    })[0] || PJ_STATUS[0])[1] || ''
  );
}
/* the figures at the top of a project: they change as the person types, without redrawing the boxes they are typing in */
function pjSumHtml(p) {
  var t = pjTotals(p),
    over = t.budget > 0 && t.left < 0,
    pct = t.budget > 0 ? Math.min(100, Math.round((t.committed / t.budget) * 100)) : 0;
  return (
    '<div class="prkpi"><div><small>Budget</small><b>' +
    esc(t.budget ? money(t.budget) : '—') +
    '</b></div><div><small>Agreed or paid</small><b>' +
    esc(money(t.committed)) +
    '</b></div><div><small>Paid so far</small><b>' +
    esc(money(t.paid)) +
    '</b></div><div><small>Still to pay</small><b>' +
    esc(money(t.due)) +
    '</b></div><div class="' +
    (over ? 'neg' : '') +
    '"><small>' +
    (over ? 'Over budget by' : 'Left in budget') +
    '</small><b>' +
    esc(t.budget ? money(Math.abs(t.left)) : '—') +
    '</b></div></div>' +
    (t.budget
      ? '<div class="prbar' +
        (over ? ' over' : '') +
        '" role="img" aria-label="' +
        pct +
        ' percent of the budget is agreed or paid"><i style="width:' +
        pct +
        '%"></i></div>'
      : '<p class="muted" style="margin:4px 0">Add a budget to see how much is left.</p>') +
    (t.quote
      ? '<p class="muted" style="margin:6px 0 0">Quotes not accepted yet: ' +
        esc(money(t.quote)) +
        '. They are not counted above.</p>'
      : '') +
    (pjRental(p) && (t.improve || t.repair)
      ? '<p class="muted" style="margin:6px 0 0">Improvements ' +
        esc(money(t.improve)) +
        ' · Repairs ' +
        esc(money(t.repair)) +
        '. Your accountant decides how each is treated for tax.</p>'
      : '')
  );
}
function pjSumDraw() {
  var p = pjSubj(prId),
    e = $('#prSum');
  if (p && e) e.innerHTML = pjSumHtml(p);
  var s = $('#prSaved');
  if (s) s.textContent = prTimer ? 'Saving…' : 'Saved';
}
function pjIn(sc, i, f, label, type, val, extra) {
  var inp =
    '<input type="' +
    (type === 'money' ? 'number" step="any" inputmode="decimal' : type) +
    '" data-pr="' +
    sc +
    '" data-i="' +
    i +
    '" data-f="' +
    f +
    '" value="' +
    esc(val == null ? '' : val) +
    '"' +
    (extra || '') +
    '>';
  return (
    '<label class="f' +
    (type === 'text' && f === 'name' && sc === 'p' ? ' wide' : '') +
    '">' +
    esc(label) +
    (type === 'money' ? '<span class="ig"><i>£</i>' + inp + '</span>' : inp) +
    '</label>'
  );
}
function pjSel(sc, i, f, label, opts, val) {
  return (
    '<label class="f">' +
    esc(label) +
    '<select data-pr="' +
    sc +
    '" data-i="' +
    i +
    '" data-f="' +
    f +
    '">' +
    opts
      .map(function (o) {
        return (
          '<option value="' +
          esc(o[0]) +
          '"' +
          (o[0] === (val || '') ? ' selected' : '') +
          '>' +
          esc(o[1]) +
          '</option>'
        );
      })
      .join('') +
    '</select></label>'
  );
}
function pjWhereOpts(cur) {
  var o = [['', 'Not linked to a place']];
  if (HOME && HOME.addr1) o.push(['__home', 'My home \u00b7 ' + short(HOME.addr1)]);
  /* only the landlord's own rental properties. casesAll holds the records of every trade (a mortgage adviser's clients too), so they are filtered out */
  if (T.tenancyMode)
    (casesAll || [])
      .filter(function (c) {
        return trOf(c) === 'landlord' && c.stage !== 'lost' && fv(c, 'propertyAddress');
      })
      .forEach(function (c) {
        o.push([c.id, short(fv(c, 'propertyAddress'))]);
      });
  /* a project that was already linked to some other place keeps showing it, so nothing changes by itself */
  if (
    cur &&
    !o.some(function (x) {
      return x[0] === cur;
    }) &&
    pjWhere(cur)
  )
    o.push([cur, pjWhere(cur)]);
  return o;
}
function pjDocsHtml(p) {
  return secDocs(
    '__proj:' + p.id,
    DS_SLOTS.proj.map(function (x) {
      return x[0];
    }),
    p
  );
}
function pjDocsDraw() {
  var p = pjSubj(prId),
    e = $('#prDocs');
  if (p && e) e.innerHTML = pjDocsHtml(p);
}
function pjBody(p) {
  var rental = pjRental(p),
    cost = (p.costs || [])
      .map(function (c, i) {
        return (
          '<div class="prrow"><div class="grid">' +
          pjIn('costs', i, 'what', 'What is it for', 'text', c.what) +
          pjIn('costs', i, 'who', 'Who from', 'text', c.who) +
          pjIn('costs', i, 'amt', 'Amount', 'money', c.amt) +
          pjSel('costs', i, 'st', 'Status', PJ_COSTST, c.st || 'quote') +
          pjIn('costs', i, 'date', 'Date', 'date', c.date) +
          (rental
            ? pjSel(
                'costs',
                i,
                'kind',
                'Type of cost',
                [
                  ['', 'Choose…'],
                  ['improve', 'Improvement'],
                  ['repair', 'Repair']
                ],
                c.kind
              )
            : '') +
          '</div><div class="pract"><button type="button" class="btn ghost sm danger" data-prdel="costs:' +
          i +
          '" aria-label="Remove cost ' +
          (i + 1) +
          '">Remove</button></div></div>'
        );
      })
      .join(''),
    ppl = (p.people || [])
      .map(function (x, i) {
        return (
          '<div class="prrow"><div class="grid">' +
          pjIn('people', i, 'name', 'Name or company', 'text', x.name) +
          pjIn('people', i, 'job', 'What they are doing', 'text', x.job) +
          pjIn('people', i, 'phone', 'Phone', 'tel', x.phone) +
          '</div><div class="pract">' +
          (String(x.phone || '').replace(/[^\d+]/g, '')
            ? '<a class="btn ghost sm" href="tel:' +
              esc(String(x.phone).replace(/[^\d+]/g, '')) +
              '">Call</a>'
            : '') +
          '<button type="button" class="btn ghost sm danger" data-prdel="people:' +
          i +
          '" aria-label="Remove ' +
          esc(x.name || 'person ' + (i + 1)) +
          '">Remove</button></div></div>'
        );
      })
      .join(''),
    stp = (p.steps || [])
      .map(function (s, i) {
        var d = s.due && !s.done ? diff(s.due) : null;
        return (
          '<div class="prstep' +
          (s.done ? ' done' : '') +
          '"><label class="prtick"><input type="checkbox" data-pr="steps" data-i="' +
          i +
          '" data-f="done"' +
          (s.done ? ' checked' : '') +
          ' aria-label="Done: ' +
          esc(s.t || 'step ' + (i + 1)) +
          '"></label><input type="text" class="prst" data-pr="steps" data-i="' +
          i +
          '" data-f="t" value="' +
          esc(s.t) +
          '" aria-label="Step ' +
          (i + 1) +
          '"><input type="date" data-pr="steps" data-i="' +
          i +
          '" data-f="due" value="' +
          esc(s.due || '') +
          '" aria-label="Due date for step ' +
          (i + 1) +
          '">' +
          (d != null && d < 0 ? '<span class="chip bad">Overdue</span>' : '') +
          '<button type="button" class="btn ghost sm danger" data-prdel="steps:' +
          i +
          '" aria-label="Remove step ' +
          (i + 1) +
          '">Remove</button></div>'
        );
      })
      .join('');
  return (
    '<div class="dhd"><h2>Project</h2><button type="button" class="btn ghost" data-prclose="1">Close</button></div>' +
    '<p class="muted" style="margin:4px 0 8px">Changes save by themselves. <span id="prSaved">Saved</span></p>' +
    '<div id="prSum">' +
    pjSumHtml(p) +
    '</div>' +
    '<fieldset><legend>About the work</legend><div class="grid">' +
    pjIn('p', 0, 'name', 'Name of the project (for example Kitchen extension)', 'text', p.name) +
    pjSel('p', 0, 'where', 'Where is it', pjWhereOpts(p.where), p.where) +
    pjSel('p', 0, 'status', 'Progress', PJ_STATUS, p.status) +
    pjIn('p', 0, 'start', 'Starts', 'date', p.start) +
    pjIn('p', 0, 'end', 'Should finish by', 'date', p.end) +
    pjIn('p', 0, 'budget', 'Budget', 'money', p.budget) +
    '</div></fieldset>' +
    '<fieldset><legend>Costs <span class="lgsum">quotes, bills and what you have paid</span></legend>' +
    (cost ||
      '<p class="muted" style="margin:0 0 8px">Nothing added yet. Add each quote or bill, and tick it as paid when it is.</p>') +
    '<button type="button" class="btn sm" data-pradd="costs">Add a cost</button></fieldset>' +
    '<fieldset><legend>People doing the work</legend>' +
    (ppl || '<p class="muted" style="margin:0 0 8px">Builder, electrician, architect and so on.</p>') +
    '<button type="button" class="btn sm" data-pradd="people">Add a person</button></fieldset>' +
    '<fieldset><legend>Steps <span class="lgsum">tick them off as you go</span></legend>' +
    stp +
    '<button type="button" class="btn sm" data-pradd="steps">Add a step</button>' +
    '<p class="muted" style="margin:8px 0 0">These are the usual steps. Check the rules with your council and the person doing the work. This list is only a reminder.</p></fieldset>' +
    '<fieldset><legend>Documents and photos</legend><div id="prDocs">' +
    pjDocsHtml(p) +
    '</div><div class="add" style="margin-top:8px"><button type="button" class="btn sm" data-dsopen="__proj:' +
    esc(p.id) +
    '">Add a document or photo</button></div></fieldset>' +
    '<fieldset><legend>Notes</legend><label class="f wide">Notes<textarea rows="3" data-pr="p" data-i="0" data-f="notes">' +
    esc(p.notes || '') +
    '</textarea></label></fieldset>' +
    '<div class="add" style="justify-content:flex-end"><button type="button" class="btn ghost danger" data-prdelp="1" style="margin-right:auto">Delete this project</button><button type="button" class="btn" data-prclose="1">Done</button></div>'
  );
}
function pjDraw() {
  var p = pjSubj(prId);
  if (!p) return;
  var old = $('#prOv'),
    sc = old && old.querySelector('.mkpanel') ? old.querySelector('.mkpanel').scrollTop : 0;
  overlay('prOv', pjBody(p), true);
  var np = $('#prOv .mkpanel');
  if (np && sc) np.scrollTop = sc;
}
function pjOpen(id, where) {
  if (!id) {
    var p = pjNew(where);
    projItems = projItems.concat([p]);
    pjPush();
    id = p.id;
  }
  prId = id;
  pjDraw();
  var n = $('#prOv input[data-f="name"]');
  if (n && !pjSubj(id).name) n.focus();
}
function pjFlush() {
  clearTimeout(prTimer);
  if (prTimer) {
    prTimer = 0;
    pjPush();
  }
  pjSumDraw();
}
function pjClose() {
  pjFlush();
  var p = pjSubj(prId);
  if (p && pjEmpty(p)) {
    projItems = projItems.filter(function (x) {
      return x.id !== prId;
    });
    pjPush();
  }
  prId = '';
  closeOv('prOv');
  pjRefresh();
}
/* the lists that show projects (the Properties page and a property record) are redrawn after a change */
function pjRefresh() {
  var b = $('#pjBody');
  if (b) b.innerHTML = pjListHtml(b.getAttribute('data-where'));
  var s = $('#pjSum');
  if (s && b) s.textContent = projItems.length ? pjOf(b.getAttribute('data-where')).length + '' : '';
  if (view === 'assets' && !$('#carOv')) render();
}
function pjRowHtml(p) {
  var t = pjTotals(p),
    nx = pjNextStep(p),
    bits = [pjStatusLabel(p)];
  if (t.budget) bits.push(money(t.committed) + ' of ' + money(t.budget) + ' agreed or paid');
  if (nx && p.status !== 'done') bits.push('Next: ' + nx.t + (nx.due ? ' (' + fd(nx.due) + ')' : ''));
  return (
    '<button type="button" class="asrow" data-propen="' +
    esc(p.id) +
    '"><span class="asic" aria-hidden="true">&#128736;</span><span class="astx"><b>' +
    esc(p.name || 'Untitled project') +
    '</b><small>' +
    esc(bits.join(' · ')) +
    '</small></span><span class="asgo" aria-hidden="true">&rsaquo;</span></button>'
  );
}
function pjListHtml(where) {
  var list = pjOf(where);
  return (
    (list.length
      ? list.map(pjRowHtml).join('')
      : '<p class="muted astip" style="margin:0 0 8px">None yet. Planning an extension, loft conversion or other building work? Add it here to keep the costs, people and paperwork together.</p>') +
    '<div class="add"><button type="button" class="btn sm" data-prnew="' +
    esc(where) +
    '">Add a project</button></div>'
  );
}
/* in a rental property's record: the building work on that property */
function pjBox(c) {
  if (!c || !c.id) return '';
  var n = pjOf(c.id).length;
  return (
    '<fieldset id="pjFs" data-sec="projects"><legend>Projects <span class="lgsum" id="pjSum">' +
    (n ? n : '') +
    '</span></legend><div id="pjBody" data-where="' +
    esc(c.id) +
    '">' +
    pjListHtml(c.id) +
    '</div></fieldset>'
  );
}
/* on the Properties page: every project, for the home and for rentals */
function pjSection() {
  if (!(HOME && HOME.addr1) && !projItems.length) return '';
  var h = '<section class="ass" aria-labelledby="asHP"><h2 id="asHP">Projects</h2>';
  h += projItems.length
    ? projItems
        .slice()
        .sort(function (a, b) {
          return (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0);
        })
        .map(function (p) {
          var w = pjWhere(p.where);
          return pjRowHtml(p).replace('</small>', (w ? ' · ' + esc(w) : '') + '</small>');
        })
        .join('')
    : '<p class="muted astip">Planning an extension, loft conversion or other building work? Keep the costs, people and paperwork together.</p>';
  return (
    h +
    '<div class="add"><button type="button" class="btn sm" data-prnew="' +
    (HOME && HOME.addr1 ? '__home' : '') +
    '">Add a project</button></div></section>'
  );
}
function pjSet(t) {
  var p = pjSubj(prId);
  if (!p) return;
  var sc = t.getAttribute('data-pr'),
    f = t.getAttribute('data-f'),
    i = +t.getAttribute('data-i') || 0,
    v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.type === 'number') v = v === '' ? '' : +v;
  var tgt = sc === 'p' ? p : (p[sc] || [])[i];
  if (!tgt) return;
  tgt[f] = v;
  p.at = Date.now();
  clearTimeout(prTimer);
  prTimer = setTimeout(pjFlush, 600);
  pjSumDraw();
}
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t && t.getAttribute && t.getAttribute('data-pr') && t.closest('#prOv')) pjSet(t);
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t || !t.getAttribute || !t.getAttribute('data-pr') || !t.closest('#prOv')) return;
  pjSet(t);
  var f = t.getAttribute('data-f');
  /* these change what else is on the screen */
  if (f === 'where' || f === 'done' || f === 'due') {
    pjFlush();
    pjDraw();
  }
});
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var b;
  if ((b = t.closest('[data-prnew]'))) {
    e.preventDefault();
    pjOpen('', b.getAttribute('data-prnew'));
    return;
  }
  if ((b = t.closest('[data-propen]'))) {
    e.preventDefault();
    pjOpen(b.getAttribute('data-propen'));
    return;
  }
  if (!t.closest('#prOv')) return;
  if ((b = t.closest('[data-prclose]'))) {
    pjClose();
    return;
  }
  if ((b = t.closest('[data-pradd]'))) {
    var p = pjSubj(prId),
      sc = b.getAttribute('data-pradd');
    if (!p) return;
    var item =
      sc === 'costs'
        ? { id: uid(), what: '', who: '', amt: '', st: 'quote', date: '', kind: '' }
        : sc === 'people'
          ? { id: uid(), name: '', job: '', phone: '' }
          : { id: uid(), t: '', done: false, due: '' };
    p[sc] = (p[sc] || []).concat([item]);
    pjFlush();
    pjPush();
    pjDraw();
    var last = document.querySelectorAll(
      '#prOv [data-pr="' + sc + '"][data-i="' + (p[sc].length - 1) + '"]'
    )[0];
    if (last) last.focus();
    return;
  }
  if ((b = t.closest('[data-prdel]'))) {
    var q = pjSubj(prId),
      pr = String(b.getAttribute('data-prdel')).split(':');
    if (!q || !q[pr[0]]) return;
    q[pr[0]] = q[pr[0]].filter(function (x, i) {
      return i !== +pr[1];
    });
    pjFlush();
    pjPush();
    pjDraw();
    return;
  }
  if ((b = t.closest('[data-prdelp]'))) {
    if (!b.classList.contains('armed')) {
      b.classList.add('armed');
      b.textContent = 'Delete? The files stay in your folder.';
      return;
    }
    projItems = projItems.filter(function (x) {
      return x.id !== prId;
    });
    pjPush();
    prId = '';
    clearTimeout(prTimer);
    prTimer = 0;
    closeOv('prOv');
    pjRefresh();
    toast('Project deleted.');
  }
});
