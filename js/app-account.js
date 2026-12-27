'use strict';
/* MySimpleDesk app: the Settings window (name, details, security, storage and backup, email and calendar, sign-in and devices).
   It was part of sync.js and is opened from there: sync.js hands this function the few things it shares (sign-in state, saving, the profile and backup windows),
   so the window itself can live in its own file. All the app-*.js files share one page and are loaded in the order index.html lists. */
/* ---------- Report a problem (Settings > Help) ----------
   A short form: what went wrong, where, and (optionally) a few technical details. Nothing is sent from here and nothing about the person's
   records is included: the email app opens with the report ready, and the person presses Send. */
var RP_VIEWS = {
  tasks: 'To do',
  reminders: 'Reminders',
  appointments: 'Calendar',
  assets: 'My properties and cars',
  myhome: 'My home',
  myrecords: 'My records and receipts',
  budget: 'Budget planner',
  invoices: 'Quotes and invoices',
  notebook: 'Notebook',
  calculator: 'Calculators',
  marketing: 'Marketing',
  lenders: 'Lenders'
};
function rpTech(diag) {
  var dark = false;
  try {
    dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch (e) {}
  return [
    'App: ' + (window.MD_BUILD || 'unknown'),
    'Kind of work: ' + (T && T.label ? T.label : ''),
    'Device: ' + String(navigator.userAgent || '').slice(0, 140),
    'Screen: ' + window.innerWidth + 'x' + window.innerHeight + (dark ? ', dark mode' : ', light mode'),
    'Online: ' + (navigator.onLine === false ? 'no' : 'yes'),
    'Recent sign-in log:',
    String(diag || '')
      .split('\n\nApp ')[0]
      .slice(0, 600)
  ].join('\n');
}
function reportProblemOpen(diagText) {
  var old = document.getElementById('rpOv');
  if (old) old.remove();
  var where = RP_VIEWS[view] || (view === 'cases' ? (T && T.noun ? T.noun[1] : 'List') : String(view || ''));
  var ov = document.createElement('div');
  ov.id = 'rpOv';
  ov.className = 'mkov';
  ov.style.zIndex = 300;
  var tech = rpTech(diagText ? diagText() : '');
  ov.innerHTML =
    '<div class="mkpanel" role="dialog" aria-modal="true" aria-label="Report a problem"><h2>Report a problem</h2>' +
    '<p class="muted" style="margin:0 0 12px">Tell us what went wrong. Nothing is sent from here: your email app opens with the report ready and you press Send. A screenshot helps, so attach one to the email.</p>' +
    '<label class="f">What went wrong?<textarea id="rpText" rows="5" maxlength="1500" placeholder="For example: I pressed Save and nothing happened"></textarea></label>' +
    '<label class="f">Where were you in the app?<input id="rpWhere" type="text" maxlength="80" value="' +
    esc(where) +
    '"></label>' +
    '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0 4px"><input id="rpTech" type="checkbox" checked style="margin-top:3px"><span>Include technical details (app version, device and screen size). It never includes your records, names or documents.</span></label>' +
    '<details style="margin:0 0 10px"><summary style="cursor:pointer">See exactly what is included</summary><pre id="rpPre" style="white-space:pre-wrap;word-break:break-word;font-size:12px;margin:6px 0 0"></pre></details>' +
    '<div class="mkact"><a class="btn" id="rpMail" href="#">Email it to support</a><button type="button" class="btn ghost" id="rpCopy">Copy the report</button><button type="button" class="btn ghost" id="rpX">Cancel</button></div>' +
    '<p id="rpMsg" class="muted" role="status" style="margin:8px 0 0;min-height:18px"></p></div>';
  document.body.appendChild(ov);
  var text = function () {
    var t = String((document.getElementById('rpText') || {}).value || '').trim(),
      w = String((document.getElementById('rpWhere') || {}).value || '').trim(),
      withTech = !!(document.getElementById('rpTech') || {}).checked;
    return (
      'What went wrong:\n' +
      (t || '(please describe it here)') +
      '\n\nWhere I was: ' +
      (w || 'not sure') +
      (withTech ? '\n\nTechnical details:\n' + tech : '')
    );
  };
  var refresh = function () {
    var body = text();
    document.getElementById('rpPre').textContent = document.getElementById('rpTech').checked
      ? tech
      : 'Nothing extra: only what you typed above.';
    document.getElementById('rpMail').href =
      'mailto:support@mysimpledesk.co.uk?subject=' +
      encodeURIComponent('MySimpleDesk problem report') +
      '&body=' +
      encodeURIComponent(body.replace(/\n/g, '\r\n').slice(0, 1800));
  };
  refresh();
  ov.addEventListener('input', refresh);
  ov.addEventListener('change', refresh);
  ov.addEventListener('click', function (e) {
    var t = e.target;
    if (t === ov || (t.closest && t.closest('#rpX'))) {
      ov.remove();
      return;
    }
    if (t.closest && t.closest('#rpCopy')) {
      var m = document.getElementById('rpMsg'),
        done = function (ok) {
          if (m)
            m.textContent = ok
              ? 'Copied. Paste it into an email to support@mysimpledesk.co.uk.'
              : 'Could not copy. Select the text yourself.';
        };
      try {
        navigator.clipboard.writeText(text()).then(
          function () {
            done(true);
          },
          function () {
            done(false);
          }
        );
      } catch (x) {
        done(false);
      }
    }
  });
  setTimeout(function () {
    var f = document.getElementById('rpText');
    if (f) f.focus();
  }, 40);
}
async function cdOpenAccount(C) {
  var $ = C.$,
    ACCN = C.ACCN,
    APPN = C.APPN,
    CAL_MIN = C.CAL_MIN,
    KD_DOC = C.KD_DOC,
    KD_LEADS = C.KD_LEADS,
    LOCK_MS = C.LOCK_MS,
    SNAME = C.SNAME,
    ST = C.ST,
    TR = C.TR,
    calMg = C.calMg,
    calOn = C.calOn,
    collection = C.collection,
    diagText = C.diagText,
    esc = C.esc,
    flush = C.flush,
    idleLabel = C.idleLabel,
    importFlow = C.importFlow,
    kdLeadLabel = C.kdLeadLabel,
    kdOn = C.kdOn,
    kdSchedule = C.kdSchedule,
    kdState = C.kdState,
    kdSync = C.kdSync,
    ls = C.ls,
    lset = C.lset,
    openAcctDelete = C.openAcctDelete,
    openBackup = C.openBackup,
    openGuide = C.openGuide,
    openLocalCopy = C.openLocalCopy,
    openPin = C.openPin,
    openProfile = C.openProfile,
    openQPin = C.openQPin,
    pending = C.pending,
    pinData = C.pinData,
    profGet = C.profGet,
    pull = C.pull,
    qpinData = C.qpinData,
    rootLabel = C.rootLabel,
    signOut = C.signOut,
    st = C.st,
    startLogin = C.startLogin,
    toast = C.toast,
    tok = C.tok,
    tradeIds = C.tradeIds,
    tradeLabels = C.tradeLabels;

  var ov = document.createElement('div');
  ov.className = 'cds-ov';
  document.body.appendChild(ov);
  var t = tok() || {};
  var secOpen = {};
  function render(msg) {
    var acc = t.account || {},
      P = profGet(),
      isG = C.PROV() === 'google',
      mailOn = ls('cd.mail') === '1';
    var ini = String(P.name || acc.name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (w) {
        return w.charAt(0).toUpperCase();
      })
      .join('');
    var row = function (title, desc, act, extra) {
      return (
        '<div class="cds-row"><div class="cds-txt"><b>' +
        title +
        '</b>' +
        (desc ? '<span>' + desc + '</span>' : '') +
        (extra || '') +
        '</div>' +
        (act ? '<div class="cds-act">' + act + '</div>' : '') +
        '</div>'
      );
    };
    var grp = function (title, rows) {
      var o = !!secOpen[title];
      return (
        '<section class="cds-grp"><h3>' +
        title +
        '<button type="button" class="cds-btn cds-sec" data-a="sec" data-s="' +
        title +
        '" aria-expanded="' +
        o +
        '">' +
        (o ? 'Hide' : 'Show') +
        '</button></h3>' +
        (o ? '<div class="cds-card">' + rows + '</div>' : '') +
        '</section>'
      );
    };
    var btn = function (a, label, pri) {
      return (
        '<button type="button" class="cds-btn' +
        (pri ? ' pri' : '') +
        '" data-a="' +
        a +
        '">' +
        label +
        '</button>'
      );
    };
    var on = function (yes, txt) {
      return '<i class="cds-badge ' + (yes ? 'on' : 'off') + '">' + (txt || (yes ? 'On' : 'Off')) + '</i>';
    };
    var syncTxt = esc((($('syncState') || {}).textContent || '').trim()) || 'Ready';
    var pend = pending() ? pending() + ' change(s) waiting to upload.' : 'Everything is uploaded.';
    /* the old app password is retired: anyone who still has one is asked to swap it for a PIN; everyone else just has the quick PIN */
    var sec = pinData()
      ? row(
          'App password ' + on(true, 'Being retired'),
          'Choose a PIN to replace it. You then log in with your ' +
            (isG ? 'Gmail' : 'Outlook') +
            ' account, and the PIN unlocks this device.',
          btn('pin', 'Switch to a PIN', 1)
        )
      : '';
    var qrow = qpinData()
      ? row(
          'Quick PIN ' + on(true),
          'Unlocks this device after the app locks (' +
            LOCK_MS / 60000 +
            ' minutes with no activity). It works on this device only.',
          btn('qpin', 'Change')
        )
      : row(
          'Quick PIN ' + on(false, 'Not set'),
          '<span class="cds-warn">Set a PIN: without one, anyone who picks up this device while you are signed in can see your records. It is 4 to 6 digits and works on this device only.</span>',
          btn('qpin', 'Set PIN', 1)
        );
    ov.innerHTML =
      '<div class="cds" role="dialog" aria-modal="true" aria-labelledby="cdsT">' +
      '<div class="cds-head"><h2 id="cdsT">Settings</h2><button type="button" class="cds-x" data-a="close" aria-label="Close settings">&times;</button></div>' +
      '<div class="cds-body">' +
      '<div class="cds-acct"><div class="cds-av" aria-hidden="true">' +
      esc(ini) +
      '</div><div class="cds-who"><b>' +
      esc(P.name || acc.name || '') +
      '</b><span>' +
      esc(acc.mail || '') +
      '</span><span class="cds-prov">' +
      (isG ? 'Google account' : 'Microsoft account') +
      (P.biz ? ' &middot; ' + esc(P.biz) : '') +
      '</span></div>' +
      '<div class="cds-sync"><span class="cds-dot"></span>' +
      syncTxt +
      '</div></div>' +
      '<p id="mdAccMsg" class="cds-msg" role="status">' +
      esc(msg || '') +
      '</p>' +
      '<section class="cds-grp"><h3>Customise menu' +
      btn('menu', 'Customise', true) +
      '</h3><p class="cds-note" style="margin:4px 0 12px">Choose which tabs sit in the top menu, the left menu, or are hidden.</p></section>' +
      grp(
        'Your details',
        row(
          'My profile',
          esc(
            P.name
              ? P.name + (P.phone ? ' · ' + P.phone : '') + (P.email ? ' · ' + P.email : '')
              : 'Add your name, mobile number and email.'
          ),
          btn('profile', P.name ? 'Edit' : 'Set up', !P.name)
        ) +
          (TR().tenancyMode
            ? row(
                'Your accountant',
                esc(
                  (ACCN() || 'Name, phone, email and address') + '. Used for the rent and expenses report.'
                ),
                btn('acc', 'Edit')
              )
            : '') +
          ((window.CD_TRADES || {}).only
            ? ''
            : window.CD_tradesLocked && window.CD_tradesLocked()
              ? row(
                  'Change your second trade',
                  esc(tradeLabels()) +
                    '. Your first trade is locked. You can change the second one. To change your trade itself, email support@mysimpledesk.co.uk.',
                  btn('trade', 'Change second trade')
                )
              : row(
                  tradeIds().length > 1 ? 'Change your trades' : 'Change your trade',
                  esc(tradeLabels()) +
                    '. Sets the fields, stages and reminders. You can work in up to two trades at no extra charge. Once two are chosen they are locked.',
                  btn('trade', 'Change or add')
                )) +
          row(
            'Business details and logo',
            'Name, address, logo, VAT and payment details shown on your documents.',
            btn('biz', 'Edit')
          ) +
          row(
            'Appointment reminders',
            'A bar shows in the app when an appointment is tomorrow, so you can send the client a reminder. ' +
              (window.CD_rmOn && window.CD_rmOn()
                ? '<b>Device notifications are on.</b> You are also told on this device when the app is open.'
                : 'Turn on notifications to be told on this device too (when the app is open).'),
            btn('rmnote', window.CD_rmOn && window.CD_rmOn() ? 'Turn off' : 'Turn on')
          ) +
          row(
            'Invoices',
            esc((window.CD_invSummary && window.CD_invSummary()) || 'Bank accounts and invoice numbers.'),
            btn('inv', 'Edit invoice details')
          )
      ) +
      grp('Security', sec + qrow) +
      grp(
        'Your records and backup',
        row(
          'Where your records are saved',
          esc(rootLabel()) + '. ' + esc(pend),
          btn('folder', 'Open folder') + ' ' + btn('sync', 'Sync now'),
          isG
            ? '<span class="cds-note">Google asks you to confirm access about once an hour. A yellow bar appears when it does, and your changes wait safely on this device.</span>'
            : ''
        ) +
          row(
            'Safety copies',
            'Your records and documents are kept in your online drive, optionally in a folder on this computer, and in locked backups you can restore from.',
            btn('safety', 'Open')
          ) +
          (window.CD_import
            ? row(
                'Import or export a spreadsheet',
                (window.CD_imKind && window.CD_imKind()
                  ? 'Bring in a list from an Excel or CSV file made in another app (the columns are matched for you, and you check them before anything is added), or '
                  : '') + 'save all your records as a CSV.',
                (window.CD_imKind && window.CD_imKind() ? btn('imp', 'Import from Excel or CSV') + ' ' : '') +
                  btn('csvx', 'Export CSV')
              )
            : '') +
          row(
            'Add records from a backup file',
            'Restore after a mistake, or add records from a ' +
              esc(APPN) +
              ' backup (.json). Restore replaces matching records. Add only leaves records you already have as they are.',
            '<label class="cds-btn" for="mdRes">Restore</label><input type="file" id="mdRes" accept=".json,application/json" class="cds-file"> <label class="cds-btn" for="mdImp">Add only</label><input type="file" id="mdImp" accept=".json,application/json" class="cds-file">'
          )
      ) +
      grp(
        'Email and calendar',
        (isG
          ? row(
              'Emailing documents ' + on(false, 'Email app'),
              'With a Google account, invoices and reports open in your email app (or use Share PDF on a phone) and you attach the PDF yourself.',
              ''
            )
          : row(
              'Email documents from Outlook ' + on(mailOn),
              mailOn
                ? 'Invoices and reports are sent from your own Outlook with the PDF attached. A copy goes to your Sent folder.'
                : 'Send invoices and reports from your own Outlook with the PDF attached. Microsoft asks you to allow it once.',
              btn(mailOn ? 'mailoff' : 'mailon', mailOn ? 'Turn off' : 'Turn on', !mailOn)
            )) +
          (isG
            ? row(
                'Calendar reminders ' + on(false, 'Outlook only'),
                'Adding appointments to a calendar works with Microsoft accounts. Your appointments are still kept and reminded in the app.',
                ''
              )
            : row(
                'Calendar reminders ' + on(calOn()),
                (calOn()
                  ? 'Booked appointments are added to your Outlook calendar'
                  : 'Add booked appointments to your Outlook calendar') +
                  ' with a ' +
                  CAL_MIN +
                  '-minute reminder, so your phone alerts you even when the app is closed.',
                btn(calOn() ? 'caloff' : 'calon', calOn() ? 'Turn off' : 'Turn on', !calOn()),
                calMg()
                  ? '<span class="cds-note">Each event holds the client name, time, type, method and place, the appointment notes and your dated client notes, and goes only to your own Outlook calendar.</span>'
                  : '<span class="cds-note">Only the name, time, type, method and place go to the calendar, never your notes.</span>'
              ) +
              (calOn()
                ? row(
                    'Key dates in Outlook ' + on(kdOn()),
                    kdOn()
                      ? 'Rent due, deposit deadlines, safety certificates, renewals and tasks with a due date are in your Outlook calendar at 9am, with a phone alert <b>' +
                          kdLeadLabel(kdState().lead) +
                          '</b>.'
                      : 'Put rent due, deposit deadlines, safety certificates, renewals and tasks into your Outlook calendar, so your phone reminds you even when the app is closed.',
                    (kdOn()
                      ? '<select data-kdlead aria-label="When to alert you" style="padding:7px;border:1px solid #D4DBDF;border-radius:8px;font:inherit;background:#fff;margin-right:6px">' +
                        KD_LEADS.map(function (l) {
                          return (
                            '<option value="' +
                            l[0] +
                            '"' +
                            (l[0] === kdState().lead ? ' selected' : '') +
                            '>Alert ' +
                            l[1] +
                            '</option>'
                          );
                        }).join('') +
                        '</select>'
                      : '') + btn(kdOn() ? 'kdoff' : 'kdon', kdOn() ? 'Turn off' : 'Turn on', !kdOn()),
                    '<span class="cds-note">Shown as free time, so your diary is not blocked. Each event has the reminder and the property or client name only. Install the Outlook app on your phone and allow its notifications.</span>'
                  )
                : ''))
      ) +
      grp(
        'Sign-in and devices',
        row(
          'How you sign in',
          'You sign in with your ' +
            (isG ? 'Google' : 'Microsoft') +
            ' account, on its own secure page. ' +
            esc(APPN) +
            " never sees your password and does not keep one. Your account's own protection applies: its sign-in checks, alerts and lock-outs.",
          ''
        ) +
          row(
            'Two-step verification',
            'Strongly recommended. It stops someone getting into your account, and so your records, with just a password. Turn it on in your ' +
              (isG ? 'Google' : 'Microsoft') +
              ' account.',
            '<a class="cds-btn pri" href="' +
              (isG ? 'https://myaccount.google.com/security' : 'https://account.microsoft.com/security') +
              '" target="_blank" rel="noopener">Open</a>'
          ) +
          row(
            'Your devices',
            'See every device signed in to your account, and remove any you do not recognise.',
            '<a class="cds-btn" href="' +
              (isG
                ? 'https://myaccount.google.com/device-activity'
                : 'https://account.microsoft.com/devices') +
              '" target="_blank" rel="noopener">Open</a>'
          ) +
          row(
            'Recent sign-ins',
            'Check for sign-ins you do not recognise.',
            '<a class="cds-btn" href="' +
              (isG ? 'https://myaccount.google.com/notifications' : 'https://account.live.com/activity') +
              '" target="_blank" rel="noopener">Open</a>'
          ) +
          row(
            'Sign out everywhere',
            'Removing ' +
              esc(APPN) +
              "'s access signs it out on every device at once. Your records are not deleted, and you can log in again whenever you like.",
            '<a class="cds-btn" href="' +
              (isG ? 'https://myaccount.google.com/connections' : 'https://account.live.com/consent/Manage') +
              '" target="_blank" rel="noopener">Open</a>'
          ) +
          row(
            'This device',
            (C.SHARED()
              ? 'This is a shared or public computer, so you are signed out after ' +
                idleLabel() +
                ' with no activity, and nothing is kept on it when you close the browser.'
              : 'This is your own device, so you stay logged in until ' +
                idleLabel() +
                ' have passed with no use of the app.') +
              (qpinData() || pinData()
                ? ' The screen also locks after ' +
                  LOCK_MS / 60000 +
                  ' minutes with no activity until you enter your PIN.'
                : ' To protect it if someone else picks it up, set a quick PIN under Security: the screen then locks after ' +
                  LOCK_MS / 60000 +
                  ' minutes.') +
              ' On a shared or public computer, tick that box when you log in and nothing is kept on it.',
            btn('out', 'Log out of this device')
          )
      ) +
      grp(
        'Help',
        row('Quick guide', 'A short tour of the main screens.', btn('guide', 'Open')) +
          row(
            'Report a problem',
            'Something not working or looking wrong? Tell us what happened. Nothing is sent until you press Send in your email app.',
            btn('report', 'Report')
          ) +
          row(
            'Contact MySimpleDesk',
            'Questions, problems or ideas? Email support@mysimpledesk.co.uk and we will reply.',
            '<a class="cds-btn" href="mailto:support@mysimpledesk.co.uk?subject=' +
              encodeURIComponent('MySimpleDesk help') +
              '">Email us</a>'
          ) +
          row(
            'Privacy policy',
            'What is stored, where, and your rights.',
            '<a class="cds-btn" href="privacy.html" target="_blank" rel="noopener">Open</a>'
          ) +
          row(
            'App version',
            esc(window.MD_BUILD || 'unknown') +
              '<details style="margin-top:6px"><summary style="cursor:pointer">Support details (send a screenshot if something does not load)</summary><pre style="white-space:pre-wrap;font-size:11px;margin:6px 0 0;max-height:180px;overflow:auto">' +
              esc(diagText()) +
              '</pre></details>',
            ''
          )
      ) +
      '<div class="cds-out"><div><b>Save a copy of everything</b><span>One file with every client, their details, notes and tasks, for keeping or taking elsewhere. A PDF to read, or a CSV that opens in Excel.</span></div><span><button type="button" class="cds-btn" data-a="cpdf">PDF</button> <button type="button" class="cds-btn" data-a="ccsv">CSV</button></span></div>' +
      '<div class="cds-out"><div><b>Log out of this device</b><span>Removes your records from this device. They stay safe in your ' +
      SNAME() +
      '.</span></div><button type="button" class="cds-btn danger" data-a="out">Log out</button></div>' +
      '<div class="cds-out"><div><b>Delete my account</b><span>Removes your details from our list and logs you out. You choose whether to delete your records from your ' +
      SNAME() +
      ' as well.</span></div><button type="button" class="cds-btn danger" data-a="delacct">Delete</button></div>' +
      '</div></div>';
  }
  render('');
  var say = function (m) {
    var e = $('mdAccMsg');
    if (e) e.textContent = m;
  };
  ov.addEventListener('mousedown', function (e) {
    if (e.target === ov) ov.remove();
  });
  ov.addEventListener('change', async function (e) {
    if (e.target.hasAttribute && e.target.hasAttribute('data-kdlead')) {
      var lead = +e.target.value,
        S0 = kdState();
      collection('settings').doc(KD_DOC).set({ lead: lead, ev: S0.ev, updatedAt: Date.now() });
      render('Phone alerts will now come ' + kdLeadLabel(lead) + ', at 9am. Updating Outlook…');
      kdSchedule(500);
      return;
    }
    var isRes = e.target.id === 'mdRes';
    if ((e.target.id !== 'mdImp' && !isRes) || !e.target.files[0]) return;
    var impFile = e.target.files[0];
    e.target.value = '';
    importFlow(impFile, isRes, say);
  });
  ov.addEventListener('click', async function (e) {
    var a = e.target.closest && e.target.closest('[data-a]');
    if (!a) return;
    var ael = a;
    a = a.getAttribute('data-a');
    if (a === 'sec') {
      var sk = ael.getAttribute('data-s');
      secOpen[sk] = !secOpen[sk];
      var bd0 = ov.querySelector('.cds-body'),
        st0 = bd0 ? bd0.scrollTop : 0,
        mm = $('mdAccMsg');
      render(mm ? mm.textContent : '');
      var bd1 = ov.querySelector('.cds-body');
      if (bd1) bd1.scrollTop = st0;
      return;
    }
    if (a === 'close') ov.remove();
    else if (a === 'safety') {
      ov.remove();
      window.CD_safetyOpen();
    } else if (a === 'menu') {
      ov.remove();
      window.CD_menuCustom();
    } else if (a === 'mirror') {
      ov.remove();
      openLocalCopy();
    } else if (a === 'backup') {
      var bb = $('backupBtn');
      if (bb) bb.click();
    } else if (a === 'sync') {
      say('Syncing…');
      await flush();
      await pull();
      say(st.err || (st.offline ? 'Offline. Will retry.' : 'Up to date.'));
    } else if (a === 'folder') {
      e.preventDefault();
      try {
        var u = await ST.folderUrl();
        if (u) window.open(u, '_blank', 'noopener');
        else say('Folder not created yet.');
      } catch (x) {
        say('Could not reach ' + SNAME() + '.');
      }
    } else if (a === 'calon') {
      lset('cd.calwant', '1');
      startLogin();
    } else if (a === 'caloff') {
      say('Removing upcoming key dates from Outlook…');
      await kdSync(true);
      lset('cd.cal', null);
      render(
        'Calendar reminders turned off. Upcoming key dates were removed from Outlook. Appointments already there stay.'
      );
    } else if (a === 'kdon') {
      lset('cd.calkd', null);
      render('Key dates are being added to your Outlook calendar. This can take a minute.');
      kdSchedule(500);
    } else if (a === 'kdoff') {
      say('Removing upcoming key dates from Outlook…');
      lset('cd.calkd', '0');
      await kdSync(true);
      render('Key dates turned off and removed from Outlook.');
    } else if (a === 'pdfbk') {
      ov.remove();
      openBackup();
    } else if (a === 'profile') {
      ov.remove();
      openProfile();
    } else if (a === 'biz') {
      ov.remove();
      if (window.CD_openBiz) window.CD_openBiz();
    } else if (a === 'rmnote') {
      if (window.CD_rmToggle)
        window.CD_rmToggle().then(function () {
          var bt = ov.querySelector('[data-a="rmnote"]'),
            on = window.CD_rmOn && window.CD_rmOn();
          if (bt) bt.textContent = on ? 'Turn off' : 'Turn on';
          var sp = bt && bt.closest('.cds-row') && bt.closest('.cds-row').querySelector('.cds-txt span');
          if (sp)
            sp.innerHTML =
              'A bar shows in the app when an appointment is tomorrow, so you can send the client a reminder. ' +
              (on
                ? '<b>Device notifications are on.</b> You are also told on this device when the app is open.'
                : 'Turn on notifications to be told on this device too (when the app is open).');
        });
    } else if (a === 'imp') {
      ov.remove();
      if (window.CD_import) window.CD_import();
    } else if (a === 'cpdf' || a === 'ccsv') {
      if (window.CD_saveCopy)
        window.CD_saveCopy(a === 'cpdf' ? 'pdf' : 'csv', '').then(function (r) {
          toast(r && r.empty ? 'There are no records to save.' : 'Saved to your Downloads');
        });
    } else if (a === 'csvx') {
      if (window.CD_exportCsv) window.CD_exportCsv();
    } else if (a === 'inv') {
      ov.remove();
      if (window.CD_openInv) window.CD_openInv();
    } else if (a === 'acc') {
      ov.remove();
      if (window.CD_openAcc) window.CD_openAcc();
    } else if (a === 'mailon') {
      lset('cd.mailwant', '1');
      startLogin();
    } else if (a === 'mailoff') {
      lset('cd.mail', null);
      ov.remove();
      toast('Emailing invoices is off.');
    } else if (a === 'trade') {
      ov.remove();
      if (window.CD_openTrade) window.CD_openTrade();
    } else if (a === 'pin') {
      ov.remove();
      openPin();
    } else if (a === 'qpin') {
      ov.remove();
      openQPin();
    } else if (a === 'report') {
      e.preventDefault();
      reportProblemOpen(diagText);
    } else if (a === 'guide') {
      e.preventDefault();
      openGuide();
    } else if (a === 'out') {
      ov.remove();
      signOut();
    } else if (a === 'delacct') {
      ov.remove();
      openAcctDelete();
    }
  });
}
