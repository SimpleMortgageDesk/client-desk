'use strict';
/* MySimpleDesk app: Clicks: marketing messages and birthday messages.
   Part of the click handling that app-events.js hands out one area at a time: each function returns true when it dealt with the click.
   All the app-*.js files share one page: they are loaded in this order by index.html and use each other's functions. */
function evClickMarketing(e, t) {
  var bdf = t.closest && t.closest('[data-bdf]');
  if (bdf) {
    bdFilter = bdf.getAttribute('data-bdf');
    bdRender();
    return true;
  }
  var mkt = t.closest && t.closest('[data-mktab]');
  if (mkt) {
    mkTab = mkt.getAttribute('data-mktab');
    mkMsgEdit = null;
    render();
    return true;
  }
  if (mkMsgAct(t) || eidAct(t, e)) return true;
  if (t.closest && t.closest('[data-mkadd]')) {
    mkOpen(null);
    return true;
  }
  if (t.closest && t.closest('[data-mkexp]')) {
    mkExport();
    return true;
  }
  var mke = t.closest && t.closest('[data-mkedit]');
  if (mke && !(t.closest && t.closest('a'))) {
    mkOpen(mke.getAttribute('data-mkedit'));
    return true;
  }
  if (t.closest && t.closest('[data-mksave]')) {
    mkSaveForm();
    return true;
  }
  if (t.closest && t.closest('[data-mkcancel]')) {
    mkClose();
    return true;
  }
  if (t.id === 'mkOv') {
    mkClose();
    return true;
  }
  if (t.closest && t.closest('[data-mkdel]')) {
    if (!t.classList.contains('armed')) {
      t.classList.add('armed');
      t.textContent = 'Confirm delete';
      return true;
    }
    var did = mkEditId;
    mkItems = mkItems.filter(function (x) {
      return x.id !== did;
    });
    mkSave();
    mkClose();
    mkList();
    toast('Contact deleted');
    return true;
  }
  if (t.closest && t.closest('[data-bdgo]')) {
    view = 'birthdays';
    bdFilter = 'week';
    render();
    return true;
  }
  var bdo = t.closest && t.closest('[data-bdopen]');
  if (bdo) {
    var ok = bdo.getAttribute('data-bdopen'),
      cur = bdOpen[ok] !== undefined ? bdOpen[ok] : (bdFind(ok) || { days: 99 }).days <= 7;
    bdOpen[ok] = !cur;
    bdRender();
    if (!cur) bdFx(ok);
    return true;
  }
  var bdcd = t.closest && t.closest('[data-bdcard]');
  if (bdcd) {
    bdCard(bdcd.getAttribute('data-bdcard'));
    return true;
  }
  var bds = t.closest && t.closest('[data-bdsend]');
  if (bds) {
    var sp = bdFind(bds.getAttribute('data-bdsend'));
    if (!sp) return true;
    var si = bdIntl(sp.phone);
    if (!si) {
      toast('No phone number saved for ' + sp.name);
      return true;
    }
    var stx = bdText(sp);
    bdDraft[sp.key] = stx;
    waGo('https://wa.me/' + si + '?text=' + encodeURIComponent(stx));
    bdSetSent(sp, true);
    toast('WhatsApp opened for ' + bdFirst(sp.name));
    bdFx(sp.key);
    return true;
  }
  var bdc = t.closest && t.closest('[data-bdcopy]');
  if (bdc) {
    var cp2 = bdFind(bdc.getAttribute('data-bdcopy'));
    if (!cp2) return true;
    var ctx = bdText(cp2);
    bdDraft[cp2.key] = ctx;
    var done = function () {
      toast('Message copied');
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(ctx).then(done, function () {
        toast('Could not copy. Select the text and copy it.');
      });
    else {
      var ta0 = document.querySelector('[data-bdmsg]');
      if (ta0) {
        ta0.select();
        try {
          document.execCommand('copy');
          done();
        } catch (x) {}
      }
    }
    return true;
  }
  var bdg = t.closest && t.closest('[data-bdgen]');
  if (bdg) {
    var gv = bdg.getAttribute('data-bdgen'),
      gi = gv.lastIndexOf('|'),
      gk = gv.slice(0, gi);
    bdGen[gk] = gv.slice(gi + 1);
    delete bdDraft[gk];
    write('nb-bday-gender', function () {
      return nbCol.doc('bday-gender').set({ map: bdGen, sty: bdSty, updatedAt: Date.now() });
    });
    bdRender();
    return true;
  }
  var bst = t.closest && t.closest('[data-bdsty]');
  if (bst) {
    var sv = bst.getAttribute('data-bdsty'),
      bar = sv.lastIndexOf('|'),
      sk = sv.slice(0, bar);
    bdSty[sk] = sv.slice(bar + 1);
    delete bdDraft[sk];
    write('nb-bday-gender', function () {
      return nbCol.doc('bday-gender').set({ map: bdGen, sty: bdSty, updatedAt: Date.now() });
    });
    bdRender();
    return true;
  }
  var bdk = t.closest && t.closest('[data-bdkind]');
  if (bdk) {
    var kp = bdFind(bdk.getAttribute('data-bdkind'));
    if (kp) {
      bdKind[kp.key] = bdMode(kp) === 'isl' ? 'gen' : 'isl';
      delete bdDraft[kp.key];
      bdRender();
    }
    return true;
  }
  var bdh = t.closest && t.closest('[data-bdshuf]');
  if (bdh) {
    var hp2 = bdFind(bdh.getAttribute('data-bdshuf'));
    if (hp2) {
      var n0 = bdList(hp2).length,
        cur0 = bdPick(hp2),
        tries = 0;
      do {
        bdShuf[hp2.key] = (bdShuf[hp2.key] || 0) + 1;
        tries++;
      } while (n0 > 1 && bdPick(hp2) === cur0 && tries < 30);
      delete bdDraft[hp2.key];
      bdRender();
      bdFx(hp2.key);
    }
    return true;
  }
  if (t.id === 'bdTplBtn') {
    bdTplOpen = !bdTplOpen;
    bdTplRender();
    return true;
  }
  if (t.id === 'bdTplSave') {
    var ms = $('#bdMsgsText')
        .value.split(/\n-{3,}\s*\n/)
        .map(function (x) {
          return x.trim();
        })
        .filter(Boolean),
      sg2 = $('#bdSigText').value.trim();
    if (!ms.length) {
      toast('Write at least one message');
      return true;
    }
    if (
      !ms.some(function (x) {
        return x.indexOf('{name}') > -1;
      }) &&
      !confirm('None of your messages has {name}, so the first name will not be added. Save anyway?')
    )
      return true;
    var im = $('#bdIslText')
      .value.split(/\n-{3,}\s*\n/)
      .map(function (x) {
        return x.trim();
      })
      .filter(Boolean);
    if (!im.length) im = BD_ISL.slice();
    var islSame = JSON.stringify(im) === JSON.stringify(BD_ISL),
      same = JSON.stringify(ms) === JSON.stringify(BD_MSGS) && sg2 === bdDefSig().trim() && islSame;
    bdCfg = same
      ? { messages: null, signature: null, islamic: null }
      : { messages: ms, signature: sg2, islamic: islSame ? null : im };
    bdDraft = {};
    bdShuf = {};
    write('nb-bday-template', function () {
      return same
        ? nbCol.doc('bday-template').delete()
        : nbCol
            .doc('bday-template')
            .set({ messages: ms, signature: sg2, islamic: islSame ? [] : im, updatedAt: Date.now() });
    });
    bdTplOpen = false;
    bdTplRender();
    bdRender();
    toast('Saved');
    return true;
  }
  if (t.id === 'bdTplReset') {
    bdCfg = { messages: null, signature: null, islamic: null };
    bdShuf = {};
    bdDraft = {};
    write('nb-bday-template', function () {
      return nbCol.doc('bday-template').delete();
    });
    bdTplRender();
    bdRender();
    toast('Template reset');
    return true;
  }
  return false;
}
