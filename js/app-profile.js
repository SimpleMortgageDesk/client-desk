'use strict';
/* MySimpleDesk app: the My profile window (name, phone, email, business name, and the password or PIN that protects them).
   It was part of sync.js and is opened from there: sync.js hands this function the few things it shares, so the window itself can live in its own file.
   All the app-*.js files share one page and are loaded in the order index.html lists. */
function cdOpenProfile(C, setup) {
  var $ = C.$,
    LOCK_MS = C.LOCK_MS,
    SNAME = C.SNAME,
    TR = C.TR,
    acctMode = C.acctMode,
    esc = C.esc,
    lockable = C.lockable,
    ls = C.ls,
    lset = C.lset,
    markAct = C.markAct,
    mem = C.mem,
    openPin = C.openPin,
    pinSet = C.pinSet,
    profGet = C.profGet,
    profPush = C.profPush,
    pwList = C.pwList,
    pwOk = C.pwOk,
    pwRules = C.pwRules,
    reFresh = C.reFresh,
    reGate = C.reGate,
    toast = C.toast,
    tok = C.tok,
    waNorm = C.waNorm,
    waShow = C.waShow;

  if (setup !== true) setup = false;
  var ov = document.createElement('div');
  ov.id = 'mdProf';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:250;background:rgba(8,14,18,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  document.body.appendChild(ov);
  var inp =
    'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #D4DBDF;border-radius:8px;font:inherit;margin:4px 0 10px';
  function draw(msg) {
    var p = profGet();
    if (setup && !p.name && mem.settings.profile && mem.settings.profile.data) {
      var sp = mem.settings.profile.data;
      p = {
        name: sp.name || '',
        role: sp.role || '',
        biz: sp.biz || '',
        reg: sp.reg || '',
        phone: '',
        email: sp.email || ''
      };
      p._ph = sp.phone || '';
    }
    var ph = p.phone || p._ph || ls('cd.bkwa') || '',
      acc = (tok() || {}).account || {},
      lk = !setup && !!(p.name || p.phone || p.biz || p.email) && !reFresh(),
      dis = lk ? ' disabled' : '',
      needPw = !lockable();
    ov.innerHTML =
      '<div style="background:#fff;color:#101C26;width:min(520px,100%);max-height:92vh;overflow:auto;border-radius:12px;padding:22px 24px;font:14px system-ui,sans-serif;box-shadow:0 8px 30px rgba(16,28,38,.3)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">' +
      (setup ? 'Create your profile' : 'My profile') +
      '</h2>' +
      '<button class="btn ghost" data-p="close">Close</button></div>' +
      (setup
        ? '<p style="margin:12px 0 0;padding:8px 10px;background:#EAF4EF;border-radius:8px;font-size:13px">' +
          (C.getnoAcct()
            ? 'We could not find an account for <b>' +
              esc(acc.mail || 'this email account') +
              '</b>. Fill in your details to register.'
            : p._ph
              ? 'Welcome back. Your details were copied from your account. Choose a password: it will be used to log in on all your devices from now on.'
              : 'Welcome. Add your name, mobile number and email, and choose a strong password. The password locks the app when you are away from it.') +
          '</p>'
        : '') +
      '<p id="prTop" role="alert" style="display:none;margin:12px 0 0;padding:8px 10px;background:#fdecea;color:#b3261e;border-radius:8px;font-size:13.5px;font-weight:600"></p>' +
      '<p style="margin:12px 0;color:#58697A;font-size:13px">Your own details. They are kept on this device and in your own ' +
      SNAME() +
      ', so your other devices can use them. They sign your messages, and your mobile number is used to send you your backup password on WhatsApp.</p>' +
      (lk
        ? '<p style="margin:0 0 10px;padding:8px 10px;background:#FFF6DD;border-radius:8px;font-size:13px">Your profile is locked. To change anything, confirm with your Microsoft account password.</p><button class="btn" data-p="unlock" style="margin-bottom:12px">Unlock to edit</button>'
        : '') +
      '<label>Your name <span style="color:#b3261e">*</span></label><input id="prName"' +
      dis +
      ' type="text" maxlength="80" value="' +
      esc(p.name || '') +
      '" style="' +
      inp +
      '">' +
      '<label>Job title or role (for example Gas Safe registered engineer)</label><input id="prRole"' +
      dis +
      ' type="text" maxlength="80" value="' +
      esc(p.role || '') +
      '" placeholder="' +
      esc(TR().label || '') +
      '" style="' +
      inp +
      '">' +
      '<label>Business name</label><input id="prBiz"' +
      dis +
      ' type="text" maxlength="80" value="' +
      esc(p.biz || '') +
      '" style="' +
      inp +
      '">' +
      '<label>Registration (optional, for example Gas Safe 123456, NICEIC, ARB, SRA or FCA number)</label><input id="prReg"' +
      dis +
      ' type="text" maxlength="80" value="' +
      esc(p.reg || '') +
      '" style="' +
      inp +
      '">' +
      '<label>Mobile number (WhatsApp) <span style="color:#b3261e">*</span></label>' +
      (p.phone
        ? '<div style="display:flex;gap:8px;align-items:center;margin:4px 0 10px"><input type="text" disabled value="+' +
          esc(waShow(p.phone)) +
          '" style="flex:1;padding:8px 10px;border:1px solid #D4DBDF;border-radius:8px;font:inherit;background:#EDF0F1"><button class="btn ghost" data-p="chg"' +
          dis +
          '>Change number</button></div><div id="prChg"></div>'
        : '<input id="prPhone" type="tel" placeholder="e.g. 07700 900123" value="' +
          esc(ph) +
          '" style="' +
          inp +
          '"><p style="margin:-6px 0 10px;color:#58697A;font-size:12px">Once saved, the number is locked. Changing it later needs your Microsoft account password.</p>') +
      '<label>Email address <span style="color:#b3261e">*</span></label><input id="prMail"' +
      (setup ? '' : ' disabled') +
      ' type="email" maxlength="120" value="' +
      esc(p.email || acc.mail || '') +
      '" style="' +
      inp +
      '">' +
      (setup
        ? ''
        : '<p style="margin:-6px 0 10px;color:#58697A;font-size:12px">Your email address cannot be changed once you are registered, because it is the account where your client documents are kept.</p>') +
      (needPw
        ? '<label>Password <span style="color:#b3261e">*</span></label>' +
          '<label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13.5px"><input type="radio" name="prMode" value="pw" checked> Create a password for this app</label>' +
          '<label style="display:flex;gap:8px;align-items:center;margin:4px 0 8px;font-size:13.5px"><input type="radio" name="prMode" value="acct"> Use the password of my ' +
          (C.getPROV() === 'google' ? 'Gmail' : 'Outlook') +
          ' account</label>' +
          '<div id="prPwBox"><input id="prPw" type="password" autocomplete="new-password" maxlength="128" placeholder="New password" style="' +
          inp +
          '"><div id="prPwChk" style="margin-top:-6px">' +
          pwList('', p) +
          '</div><label>Repeat password <span style="color:#b3261e">*</span></label><input id="prPw2" type="password" autocomplete="new-password" maxlength="128" style="' +
          inp +
          '"></div>'
        : acctMode()
          ? '<p style="margin:0 0 10px;font-size:13px"><b>Password:</b> your ' +
            (C.getPROV() === 'google' ? 'Gmail' : 'Outlook') +
            ' account password. <a href="#" data-p="pw">Use an app password instead</a></p>'
          : '<p style="margin:0 0 10px;font-size:13px"><b>App password:</b> set. <a href="#" data-p="pw">Change password</a></p>') +
      '<p style="margin:4px 0 10px;font-size:13px"><a href="#" data-p="biz"><b>Business details, logo and invoice settings</b></a>: your business address, logo, VAT number and how customers pay you, shown on quotes and invoices.</p>' +
      (setup ? '' : '<p style="margin:4px 0 10px;font-size:13px"></p>') +
      '<button class="btn" data-p="save"' +
      dis +
      '>' +
      (setup ? 'Create profile' : 'Save profile') +
      '</button><p id="prMsg" style="min-height:18px;margin:10px 0 0;color:#b3261e">' +
      esc(msg || '') +
      '</p></div>';
  }
  draw();
  /* show problems at the top and at the button, and jump to the field, so they are visible above a phone keyboard */
  var say = function (m, fid) {
    var e = $('prMsg');
    if (e) e.textContent = m;
    var t = $('prTop');
    if (t) {
      t.textContent = m;
      t.style.display = m ? 'block' : 'none';
    }
    ov.querySelectorAll('input').forEach(function (i) {
      i.style.borderColor = '';
    });
    var f = fid && $(fid),
      fe = $('prFieldErr');
    if (fe) fe.remove();
    if (f && m) {
      f.style.borderColor = '#b3261e';
      fe = document.createElement('div');
      fe.id = 'prFieldErr';
      fe.setAttribute('role', 'alert');
      fe.style.cssText = 'margin:-6px 0 10px;color:#b3261e;font-size:13px;font-weight:600';
      fe.textContent = m;
      f.parentNode.insertBefore(fe, f.nextSibling);
      try {
        f.focus({ preventScroll: true });
      } catch (x) {}
      f.scrollIntoView({ block: 'center' });
    } else if (t && m) t.scrollIntoView({ block: 'start' });
  };
  ov.addEventListener('mousedown', function (e) {
    if (e.target === ov && !setup) ov.remove();
  });
  ov.addEventListener('change', function (e) {
    if (e.target.name === 'prMode') {
      var bx = $('prPwBox');
      if (bx) bx.style.display = e.target.value === 'acct' ? 'none' : '';
    }
  });
  ov.addEventListener('input', function (e) {
    if (e.target.id === 'prPw' || e.target.id === 'prName' || e.target.id === 'prMail') {
      var c = $('prPwChk'),
        pw = $('prPw');
      if (c && pw)
        c.innerHTML = pwList(pw.value, {
          name: ($('prName') || {}).value,
          email: ($('prMail') || {}).value
        });
    }
  });
  ov.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-p]');
    if (!b) return;
    b = b.getAttribute('data-p');
    var p = profGet();
    if (b === 'close') {
      ov.remove();
      if (setup) {
        C.setsetupSkipped(true);
        toast(
          'Profile not finished. The app has no password lock until you finish it in Settings > My profile.'
        );
      }
    } else if (b === 'biz') {
      e.preventDefault();
      if (setup) {
        say('Create your profile first.');
        return;
      }
      ov.remove();
      if (window.CD_openBiz) window.CD_openBiz();
    } else if (b === 'pw') {
      e.preventDefault();
      ov.remove();
      openPin();
    } else if (b === 'unlock') {
      reGate('profile');
    } else if (b === 'save') {
      if (!setup && (p.name || p.phone || p.biz || p.email) && !reGate('profile')) return;
      var nm = (($('prName') || {}).value || '').trim(),
        mail = (($('prMail') || {}).value || '').trim();
      if (!nm) {
        say('Add your name.', 'prName');
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
        say(mail ? 'That email address does not look right.' : 'Add your email address.', 'prMail');
        return;
      }
      var ph = p.phone || '';
      if (!ph) {
        var raw = (($('prPhone') || {}).value || '').trim();
        if (!raw) {
          say('Add your mobile number.', 'prPhone');
          return;
        }
        ph = waNorm(raw);
        if (!ph) {
          say(
            'That does not look like a phone number. Use the full number, for example 07700 900123.',
            'prPhone'
          );
          return;
        }
      }
      var md = ov.querySelector('input[name=prMode]:checked');
      if (!lockable() && md && md.value === 'acct') {
        lset('cd.auth', 'acct');
        markAct();
      } else if (!lockable()) {
        var pw1 = ($('prPw') || {}).value || '',
          pw2 = ($('prPw2') || {}).value || '';
        if (!pwOk(pw1, { name: nm, email: mail })) {
          var miss = pwRules(pw1, { name: nm, email: mail })
            .filter(function (r) {
              return !r[0];
            })
            .map(function (r) {
              return r[1].toLowerCase();
            });
          say('The password still needs: ' + miss.join('; ') + '.', 'prPw');
          return;
        }
        if (pw1 !== pw2) {
          say('The two passwords do not match. Type the same password in both boxes.', 'prPw2');
          return;
        }
        try {
          await pinSet(pw1);
        } catch (x) {
          say('This browser cannot store a password here.');
          return;
        }
        markAct();
      }
      var prof = {
        name: nm,
        role: (($('prRole') || {}).value || '').trim(),
        biz: (($('prBiz') || {}).value || '').trim(),
        reg: (($('prReg') || {}).value || '').trim(),
        phone: ph,
        email: mail
      };
      lset('cd.profile', JSON.stringify(prof));
      profPush();
      C.setnoAcct(false);
      if (setup) {
        ov.remove();
        toast('Profile created. The app now locks after ' + LOCK_MS / 60000 + ' minutes with no activity.');
        return;
      }
      draw('Profile saved.' + (ph ? ' Your number is now locked and is used in the backup section.' : ''));
    } else if (b === 'chg') {
      var bx = $('prChg');
      if (!bx) return;
      if (!reGate('profile')) return;
      bx.innerHTML =
        '<input id="prNew" type="tel" placeholder="New mobile number" style="' +
        inp +
        '"><button class="btn" data-p="chgok">Change number</button>';
    } else if (b === 'chgok') {
      if (!reGate('profile')) return;
      var nn = waNorm(($('prNew') || {}).value);
      if (!nn) {
        say('That does not look like a phone number.');
        return;
      }
      p.phone = nn;
      lset('cd.profile', JSON.stringify(p));
      draw('Number changed and locked.');
    }
  });
}
