'use strict';
/* MySimpleDesk app: Safety copies.
   One window that shows the three places the person's information is kept: the online drive (live), a folder on this computer (live copy of
   records and documents) and locked dated backups, with the buttons to make a backup, check it opens, and restore from one.
   The work itself is done in sync.js (CD_safety). All the app-*.js files share one page and are loaded in the order index.html lists. */
function sfAgo(t) {
  if (!t) return 'never';
  var m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return 'just now';
  if (m < 90) return m + ' minutes ago';
  var h = Math.round(m / 60);
  if (h < 36) return h + ' hours ago';
  return Math.round(h / 24) + ' days ago';
}
async function sfOpen() {
  var S = window.CD_safety;
  if (!S) return;
  var i = await S.info();
  var ok = '<span class="sfok">●</span> ',
    no = '<span class="sfno">●</span> ',
    warn = '<span class="sfwarn">●</span> ',
    last = i.last ? ok + 'Last backup ' + esc(sfAgo(i.last)) : no + 'No backup made yet',
    fold = [i.d1, i.d2]
      .filter(Boolean)
      .map(function (d) {
        return esc(d.name) + (d.ok ? '' : ' (needs permission)');
      })
      .join(' and '),
    mirLine = !i.pick
      ? 'A folder on this computer needs Chrome or Edge on a computer. On a phone, use the online drive and backups.'
      : i.mir
        ? (i.mir.ok ? ok : warn) +
          'On: records and documents are also saved in <b>' +
          esc(i.mir.name || 'your folder') +
          '</b>' +
          (i.mir.at ? ', last written ' + esc(sfAgo(i.mir.at)) : '') +
          (i.mir.ok ? '' : '. It needs your permission this session.') +
          (i.mir.err ? '. <span class="sfno">' + esc(i.mir.err) + '</span>' : '')
        : no + 'Off. If the internet is down, your files would not open on this computer.';
  var html =
    '<div class="sfhead"><h2>Safety copies</h2><button type="button" class="btn ghost" data-sf="x">Close</button></div>' +
    '<p class="muted">Your information is kept in three layers, so one problem never loses it.</p>' +
    '<section class="sfbox"><h3>1. Your online drive</h3><p>' +
    ok +
    'Always on. Everything you add is saved in <b>' +
    esc(i.where) +
    '</b> first, in your own account.</p></section>' +
    '<section class="sfbox"><h3>2. A folder on this computer</h3><p>' +
    mirLine +
    '</p>' +
    (i.pick
      ? '<p><button type="button" class="btn' +
        (i.mir ? ' ghost' : '') +
        '" data-sf="local">' +
        (i.mir ? 'Folder settings' : 'Choose a folder') +
        '</button></p>'
      : '') +
    '</section>' +
    '<section class="sfbox"><h3>3. Locked backups</h3><p>' +
    last +
    (i.res && i.res.count != null
      ? ' (' + i.res.count + (i.res.count === 1 ? ' record' : ' records') + ')'
      : '') +
    '.<br>' +
    (i.pick
      ? fold
        ? 'Saved to: <b>' +
          fold +
          '</b>. The newest 7 days and 4 weekly copies are kept in an Archive folder.'
        : 'No backup folder chosen yet.'
      : 'On a phone, the backup is shared from this device so you can save it to Files, Drive or email.') +
    '<br>' +
    (i.pw
      ? ok + 'Backup password is set. <b>Keep it safe: without it a backup cannot be opened.</b>'
      : no + 'No backup password yet. You will be asked for one.') +
    '</p><p class="sfbtns"><button type="button" class="btn" data-sf="backup">' +
    (i.pick ? 'Back up now' : 'Save a backup') +
    '</button>' +
    (i.pick
      ? '<button type="button" class="btn ghost" data-sf="check">Check my latest backup opens</button>'
      : '') +
    '<button type="button" class="btn ghost" data-sf="restore">Restore from a backup</button>' +
    '<input type="file" id="sfFile" accept=".zip,.json,application/zip,application/json" hidden></p>' +
    '<p id="sfMsg" class="muted" role="status" aria-live="polite"></p></section>';
  var o = overlay('sfOv', html, true);
  o.setAttribute('data-sfov', '1');
}
function sfSay(t, bad) {
  var m = $('#sfMsg');
  if (m) {
    m.textContent = t;
    m.style.color = bad ? '#A3261F' : '';
  }
}
/* asks for the password of a locked backup, then restores from it */
function sfAskPw(file, again) {
  var pre = window.CD_safety.savedPw() || '';
  var o = overlay(
    'sfPwOv',
    '<h2 style="margin:0 0 8px;font-size:20px">Backup password</h2><p class="muted">' +
      (again ? '<b style="color:#A3261F">That password did not open it.</b> ' : '') +
      'Type the password the backup was locked with.</p><input type="password" id="sfPw" autocomplete="off" value="' +
      esc(again ? '' : pre) +
      '" style="width:100%;padding:10px;border:1px solid #D4DBDF;border-radius:8px;font:inherit"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" class="btn ghost" data-sfpw="x">Cancel</button><button type="button" class="btn" data-sfpw="go">Open backup</button></div>'
  );
  var f = $('#sfPw');
  if (f) f.focus();
  o.onclick = async function (e) {
    var b = e.target.closest && e.target.closest('[data-sfpw]');
    if (!b) return;
    if (b.getAttribute('data-sfpw') === 'x') return closeOv('sfPwOv');
    var r = await window.CD_safety.restore(file, toast, ($('#sfPw') || {}).value || '');
    if (r && r.bad === 'pw') return sfAskPw(file, true);
    closeOv('sfPwOv');
    if (r && r.bad === 'zip') sfSay('That file is not a MySimpleDesk backup.', true);
    else if (r && r.noJson)
      sfSay(
        'That backup is an older one with only the PDF and CSV, so it cannot be restored. Make a new backup now.',
        true
      );
  };
}
document.addEventListener('click', async function (e) {
  var b = e.target.closest ? e.target.closest('#sfOv [data-sf]') : null;
  if (!b) return;
  var k = b.getAttribute('data-sf'),
    S = window.CD_safety;
  if (k === 'x') closeOv('sfOv');
  else if (k === 'local') {
    closeOv('sfOv');
    S.openLocal();
  } else if (k === 'backup') {
    closeOv('sfOv');
    S.openBackup();
  } else if (k === 'restore') {
    var f = $('#sfFile');
    if (f) f.click();
  } else if (k === 'check') {
    sfSay('Opening your latest backup…');
    var r = await S.check();
    if (r.ok)
      sfSay(
        'Your latest backup (' +
          new Date(r.at).toLocaleString('en-GB') +
          ') opens with your saved password.' +
          (r.counts
            ? ' Inside: ' +
              r.counts.cases +
              ' records, ' +
              r.counts.appointments +
              ' appointments, ' +
              r.counts.notebook +
              ' notebook pages and ' +
              r.counts.settings +
              ' settings.'
            : ' It is an older backup with only the PDF and CSV. Make a new one to be able to restore from it.')
      );
    else if (r.none === 'nopw') sfSay('Set a backup password first (press Back up now).', true);
    else if (r.none === 'nofolder') sfSay('No backup folder has been chosen yet.', true);
    else if (r.none === 'perm')
      sfSay('The backup folder needs your permission. Press Back up now and allow it.', true);
    else if (r.none === 'nofile') sfSay('There is no backup in ' + r.folder + ' yet.', true);
    else if (r.bad === 'pw')
      sfSay('The backup in ' + r.folder + ' does not open with the saved password.', true);
    else sfSay('The backup in ' + r.folder + ' could not be read. Make a new one now.', true);
  }
});
document.addEventListener('change', async function (e) {
  var t = e.target;
  if (!t || t.id !== 'sfFile' || !t.files[0]) return;
  var file = t.files[0];
  t.value = '';
  if (/\.json$/i.test(file.name)) {
    closeOv('sfOv');
    return window.CD_safety.restore(file, toast);
  }
  var r = await window.CD_safety.restore(file, toast, window.CD_safety.savedPw() || '');
  if (r && r.ok) return closeOv('sfOv');
  if (r && r.bad === 'pw') return sfAskPw(file, !!window.CD_safety.savedPw());
  if (r && r.noJson)
    return sfSay('That backup is an older one with only the PDF and CSV, so it cannot be restored.', true);
  sfSay('That file is not a MySimpleDesk backup.', true);
});
window.CD_safetyOpen = sfOpen;
