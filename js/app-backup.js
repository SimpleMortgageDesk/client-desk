'use strict';
/* MySimpleDesk app: the Backup window (PDF and CSV backup, the folders to save to, the password and the daily automatic backup).
   It was part of sync.js and is opened from there: sync.js hands this function the few things it shares, so the window itself can live in its own file.
   All the app-*.js files share one page and are loaded in the order index.html lists. */
async function cdOpenBackup(C) {
  var $ = C.$,
    APPN = C.APPN,
    bkCanPick = C.bkCanPick,
    bkCfg = C.bkCfg,
    bkGetDir = C.bkGetDir,
    bkPaint = C.bkPaint,
    bkPerm = C.bkPerm,
    bkPutDir = C.bkPutDir,
    bkPw = C.bkPw,
    bkRun = C.bkRun,
    bkSave = C.bkSave,
    esc = C.esc,
    lset = C.lset,
    openProfile = C.openProfile,
    profGet = C.profGet,
    waNum = C.waNum,
    waShow = C.waShow;

  ['cd.bkq', 'cd.bkrec', 'cd.bkhint', 'cd.bkwa'].forEach(function (k) {
    if (k !== 'cd.bkwa' || profGet().phone) lset(k, null);
  });
  var ov = document.createElement('div');
  ov.style.cssText =
    'position:fixed;inset:0;z-index:250;background:rgba(8,14,18,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  document.body.appendChild(ov);
  var names = { dir: '', dir2: '' },
    pick = bkCanPick(),
    editPw = false;
  if (pick) {
    var h1 = await bkGetDir('dir'),
      h2 = await bkGetDir('dir2');
    names.dir = h1 ? h1.name : '';
    names.dir2 = h2 ? h2.name : '';
  }
  var box = 'padding:8px 10px;border:1px solid #D4DBDF;border-radius:8px;font:inherit;flex:1;min-width:150px';
  function loc(slot, label, opt) {
    return (
      '<div style="display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>' +
      label +
      '</b><br><span style="color:#58697A;font-size:13px">' +
      (names[slot] ? 'Folder: <b>' + esc(names[slot]) + '</b>' : opt ? 'Optional' : 'Not chosen yet') +
      '</span></div><span id="bkal-' +
      slot +
      '"></span>' +
      '<button class="btn ghost sm" data-b="pick" data-slot="' +
      slot +
      '">' +
      (names[slot] ? 'Change' : 'Choose folder') +
      '</button>' +
      (opt && names[slot]
        ? '<button class="btn ghost sm" data-b="unpick" data-slot="' + slot + '">Remove</button>'
        : '') +
      '</div>'
    );
  }
  function draw() {
    var c = bkCfg(),
      hasPw = !!bkPw(),
      num = waNum(),
      editing = !hasPw || editPw,
      dis = editing ? '' : ' disabled',
      dstyle = editing ? '' : ';background:#EDF0F1;color:#8a98a3';
    ov.innerHTML =
      '<div style="background:#fff;color:#101C26;width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:12px;padding:22px 24px;font:14px system-ui,sans-serif;box-shadow:0 8px 30px rgba(16,28,38,.3)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">PDF/CSV Case Backup</h2><button class="btn ghost" data-b="close">Close</button></div>' +
      '<p style="margin:12px 0;color:#58697A">Saves every record as a PDF and a CSV inside one password-protected ZIP file. Two files are kept in each folder: the latest, and the one before it (named Previous), so a bad backup never replaces your only good one.</p>' +
      '<h3 style="margin:14px 0 4px;font-size:15px">1. Where to save</h3>' +
      (pick
        ? loc('dir', 'Location 1', false) + loc('dir2', 'Location 2', true)
        : '<p style="margin:4px 0;color:#58697A;font-size:13px">This browser cannot save to a chosen folder (phones and some browsers). Back up now downloads the ZIP file to this device instead.</p>') +
      '<h3 style="margin:16px 0 4px;font-size:15px">2. Backup password</h3>' +
      '<p style="margin:4px 0 8px;color:#58697A;font-size:13px">' +
      (hasPw
        ? editing
          ? 'Type the new password twice, then press Save password.'
          : 'A password is saved. You need it to open the ZIP and the PDF inside. Press Change password to set a new one.'
        : 'Choose a password of at least 8 characters. You need it to open the backup.') +
      ' It is kept on this device so automatic backups can run. If you lose it the backup cannot be opened.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px"><input id="bkPw"' +
      dis +
      ' type="password" autocomplete="new-password" placeholder="' +
      (hasPw ? (editing ? 'New password' : '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022') : 'Password') +
      '" style="' +
      box +
      dstyle +
      '"><input id="bkPw2"' +
      dis +
      ' type="password" autocomplete="new-password" placeholder="Confirm password" style="' +
      box +
      dstyle +
      '"></div>' +
      '<div style="margin-top:8px;display:flex;gap:8px"><button class="btn" data-b="' +
      (editing ? 'pw' : 'pwedit') +
      '">' +
      (editing ? 'Save password' : 'Change password') +
      '</button>' +
      (hasPw && editing ? '<button class="btn ghost" data-b="pwcancel">Cancel</button>' : '') +
      '</div>' +
      '<h3 style="margin:16px 0 4px;font-size:15px">3. Back up</h3>' +
      '<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="checkbox" id="bkAuto"' +
      (c.auto ? ' checked' : '') +
      ' style="margin-top:3px"><span>Back up automatically every 24 hours<br><span style="color:#58697A;font-size:13px">Runs while the app is open. If it was closed, it runs the next time you open it.</span></span></label>' +
      '<div style="margin:12px 0 8px"><button class="btn" data-b="run">Back up now</button></div>' +
      '<div id="bkProg" hidden style="margin:10px 0;padding:12px 14px;border:1px solid #BFE0D2;border-radius:10px;background:#EEF8F3"><div id="bkStep" style="font-weight:600"></div><div style="height:10px;border-radius:99px;background:#D4E8DE;margin:8px 0;overflow:hidden"><i id="bkFill" style="display:block;height:100%;width:0;background:#0A6B50;border-radius:99px;transition:width .35s"></i></div><div style="color:#58697A;font-size:13px">Please keep this window open until it says the backup is done.</div></div>' +
      '<p id="bkStatus" style="margin:8px 0;font-size:13px;color:#2b3b47"></p>' +
      (hasPw
        ? '<h3 style="margin:16px 0 4px;font-size:15px">Forgot the password?</h3>' +
          (num
            ? '<p style="margin:4px 0 8px;color:#58697A;font-size:13px">Sends it to the mobile number in <a href="#" data-b="profile">My profile</a>: <b>+' +
              esc(waShow(num)) +
              '</b>. WhatsApp opens with the message ready and you press Send.</p><button class="btn ghost" data-b="wasend">Send password reminder to my WhatsApp</button>'
            : '<p style="margin:4px 0 8px;color:#58697A;font-size:13px">Add your mobile number in <a href="#" data-b="profile">My profile</a> and a reminder button will appear here.</p>')
        : '') +
      '<p id="bkMsg" style="min-height:18px;margin:10px 0 0"></p></div>';
    bkPaint();
    /* a folder the browser has stopped trusting: one button to allow it again */
    ['dir', 'dir2'].forEach(function (sl) {
      if (!names[sl]) return;
      bkGetDir(sl).then(function (h) {
        if (!h || !h.queryPermission) return;
        h.queryPermission({ mode: 'readwrite' }).then(
          function (p) {
            var s = $('bkal-' + sl);
            if (p !== 'granted' && s)
              s.innerHTML =
                '<button class="btn sm" data-b="allow" data-slot="' +
                sl +
                '" title="The browser asks for permission once per visit">Allow access</button>';
          },
          function () {}
        );
      });
    });
  }
  draw();
  var say = function (m) {
    var e = $('bkMsg');
    if (e) e.textContent = m;
  };
  ov.addEventListener('mousedown', function (e) {
    if (e.target === ov) ov.remove();
  });
  ov.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'bkAuto') {
      var c = bkCfg();
      c.auto = e.target.checked;
      bkSave(c);
      say('Saved.');
    }
  });
  ov.addEventListener('click', async function (e) {
    var el = e.target.closest && e.target.closest('[data-b]');
    if (!el) return;
    var b = el.getAttribute('data-b'),
      slot = el.getAttribute('data-slot');
    if (b === 'close') ov.remove();
    else if (b === 'profile') {
      e.preventDefault();
      ov.remove();
      openProfile();
    } else if (b === 'pick') {
      try {
        var h = await window.showDirectoryPicker({ mode: 'readwrite' });
        await bkPutDir(slot, h);
        names[slot] = h.name;
        draw();
        say('Folder chosen.');
      } catch (x) {
        if (!x || x.name !== 'AbortError') say('Could not choose that folder.');
      }
    } else if (b === 'allow') {
      var ap = await bkPerm(slot, true);
      draw();
      say(ap && ap.ok ? 'Allowed. You can press Back up now.' : 'Permission was not given.');
    } else if (b === 'unpick') {
      await bkPutDir(slot, null);
      names[slot] = '';
      draw();
      say('Location removed.');
    } else if (b === 'pwedit') {
      editPw = true;
      draw();
      var f = $('bkPw');
      if (f) f.focus();
    } else if (b === 'pwcancel') {
      editPw = false;
      draw();
    } else if (b === 'pw') {
      var pv = ($('bkPw') || {}).value || '',
        pv2 = ($('bkPw2') || {}).value || '';
      if (pv.length < 8) {
        say('The password needs at least 8 characters.');
        return;
      }
      if (/[^\x20-\x7E]/.test(pv)) {
        say('Please use letters, numbers and ordinary symbols only.');
        return;
      }
      if (pv !== pv2) {
        say('The two passwords do not match. Please type them again.');
        return;
      }
      lset('cd.bkpw', pv);
      editPw = false;
      draw();
      say('Password saved. Remember it: you need it to open your backups.');
    } else if (b === 'wasend') {
      var wn = waNum();
      if (!wn || !bkPw()) return;
      window.open(
        'https://wa.me/' + wn + '?text=' + encodeURIComponent(APPN + ' backup password: ' + bkPw()),
        '_blank',
        'noopener'
      );
      say('WhatsApp should open. Tap Send to keep the message in your chat.');
    } else if (b === 'run') {
      if (!bkPw()) {
        say('Set a backup password first.');
        return;
      }
      if (pick && !names.dir && !names.dir2) {
        say('Choose a folder for Location 1 first.');
        return;
      }
      say('');
      var pg = $('bkProg'),
        fill = $('bkFill'),
        stp = $('bkStep'),
        guard = function (ev) {
          ev.preventDefault();
          ev.returnValue = '';
        };
      if (pg) pg.hidden = false;
      ov.querySelectorAll('[data-b]').forEach(function (x) {
        x.disabled = true;
      });
      window.addEventListener('beforeunload', guard);
      var r;
      try {
        r = await bkRun(true, function (t, f) {
          if (stp) stp.textContent = t;
          if (fill) fill.style.width = Math.round(f * 100) + '%';
        });
      } finally {
        window.removeEventListener('beforeunload', guard);
      }
      if (fill) fill.style.width = '100%';
      ov.querySelectorAll('[data-b]').forEach(function (x) {
        x.disabled = false;
      });
      if (pg) pg.hidden = true;
      bkPaint();
      if (r && r.nopw) say('Set a backup password first.');
      else if (r && r.nofolder) say('Choose a folder for Location 1 first.');
      else if (r) {
        var okAll = (!r.l1 || r.l1.ok) && (!r.l2 || r.l2.ok);
        say(
          okAll
            ? 'Done. Backed up ' +
                r.count +
                ' record' +
                (r.count === 1 ? '' : 's') +
                (r.l2 && r.l1 ? ' to both locations' : '') +
                '.'
            : 'Backup finished with a problem. See below: a location marked \u2717 was not saved.'
        );
      }
    }
  });
}
