/* Lenders: the Password PIN. With a PIN on, every saved password is scrambled before it is saved, the boxes are locked, and Show asks for the PIN. */
const { chromium, devices } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const PW1 = 'Sunny-Day-77',
    PW2 = 'Moon-Walk-55',
    PW3 = 'Rain-Check-88',
    PW4 = 'Copy-Pass-12',
    PW5 = 'Stray-Pass-9',
    PIN = 'Blue-Fox-42',
    PIN2 = 'Green-Owl-91';
  for (const [mode, o] of [
    ['desk', { viewport: { width: 1300, height: 1000 } }],
    ['touch', { ...devices['iPhone 13'], acceptDownloads: true }]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', acceptDownloads: true, ...o });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2400);
    await p.evaluate(() => {
      view = 'lenders';
      render();
    });
    await p.waitForTimeout(500);
    /* The app gives a client number to every record that has none, a few seconds after it loads (a timer that runs every 8 seconds), and the page is rebuilt when
       those numbers are saved. A rebuild of the Lenders page locks the passwords and goes back to the first tab, and on a slow computer (GitHub's) that landed in the
       middle of this test, at the step that clicks Lock now. So do the numbers now, before the test starts, and wait until nothing is left to save. */
    await p.waitForFunction(() => nosReady === true, { timeout: 15000 }).catch(() => {});
    for (let i = 0; i < 4; i++) {
      const busy = await p.evaluate(() => {
        fillClientNos();
        return fillBusy;
      });
      if (!busy) break;
      await p.waitForFunction(() => !fillBusy, { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(600);
    }
    await p.waitForTimeout(400);
    /* a note of every lock and every rebuild of the Lenders page, so that a failure on a slow machine can say what locked the passwords */
    await p.evaluate(() => {
      window.__lockLog = [];
      const where = () =>
        new Error().stack
          .split('\n')
          .slice(2, 6)
          .map((x) => x.trim().replace(/https?:\/\/[^ )]*\//, ''))
          .join(' <- ');
      const lock = window.lenLock;
      window.lenLock = function (q) {
        window.__lockLog.push({
          t: Math.round(performance.now()),
          lock: true,
          quiet: !!q,
          hidden: document.hidden,
          where: where()
        });
        return lock.apply(this, arguments);
      };
      const shell = window.lenShell;
      window.lenShell = function () {
        window.__lockLog.push({ t: Math.round(performance.now()), shell: true, where: where() });
        return shell.apply(this, arguments);
      };
    });
    await p.evaluate(
      ([a, c]) => {
        const m = lenMine();
        m.login.Barclays = { u: 'sam', p: a, bn: 'Sam Sample' };
        m.prot.login.Zurich = { p: c };
        lenSave(m);
        lenUpdate();
      },
      [PW1, PW2]
    );
    const tab = async (t) => {
      await p.click('[data-lentab="' + t + '"]');
      await p.waitForTimeout(250);
    };
    const search = async (q) => {
      await p.fill('#lenQ', q);
      await p.waitForTimeout(250);
    };
    const pw = (nm) =>
      p.evaluate((n) => {
        const i = document.querySelector('input[data-lenlogin="' + n + '"][data-f="p"]');
        return i
          ? {
              type: i.type,
              value: i.value,
              ro: i.readOnly,
              locked: i.hasAttribute('data-lenlocked'),
              ph: i.placeholder
            }
          : null;
      }, nm);
    const st = () => p.evaluate(() => ({ on: !!lenPinMeta(), unl: lenUnlocked() }));
    const stored = (nm, scope) =>
      p.evaluate(
        ([n, s]) => {
          const m = lenMine();
          return ((s === 'prot' ? m.prot : m).login[n] || {}).p || '';
        },
        [nm, scope || 'len']
      );
    const wholeStore = () => p.evaluate(() => JSON.stringify(BIZ.lenders));
    const ask = async (pin) => {
      await p.waitForSelector('#lenPinOv #lenPdIn');
      await p.fill('#lenPdIn', pin);
      await p.click('#lenPdGo');
      await p.waitForFunction(
        () =>
          !document.getElementById('lenPinOv') ||
          /not right|Too many/.test(document.getElementById('lenPdMsg').textContent),
        null,
        { timeout: 20000 }
      );
    };
    const form = async (id, vals, btn) => {
      for (const k of Object.keys(vals)) await p.fill('#' + k, vals[k]);
      await p.click('#' + btn);
      await p.waitForFunction(
        (b) => {
          const e = document.getElementById(b);
          return !e || !e.disabled;
        },
        btn,
        { timeout: 25000 }
      );
      await p.waitForTimeout(150);
    };
    const waitOn = (on) => p.waitForFunction((x) => !!lenPinMeta() === x, on, { timeout: 25000 });

    /* before any PIN is set, nothing changes */
    ok(
      mode + ': there is a Password PIN tab beside Lenders and Protection Providers',
      await p.evaluate(
        () =>
          [...document.querySelectorAll('[data-lentab]')].map((x) => x.textContent).join('|') ===
          'Lenders|Protection Providers|Password PIN'
      )
    );
    await search('barclays');
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    ok(
      mode + ': with no PIN, Show works straight away (as before)',
      (await pw('Barclays')).type === 'text' &&
        (await pw('Barclays')).value === PW1 &&
        !(await p.$('#lenPinOv'))
    );

    /* setting a PIN */
    await tab('pin');
    ok(
      mode + ': the tab explains the PIN and says a forgotten PIN cannot be recovered',
      await p.evaluate(
        () =>
          /cannot be recovered/.test(document.getElementById('lenBody').innerText) &&
          !!document.getElementById('lenPinSet')
      )
    );
    const say = () => p.evaluate(() => document.getElementById('lenPinMsg').textContent);
    await form('lenPinSet', { lenPnA: '12345', lenPnB: '12345' }, 'lenPnGo');
    ok(mode + ': a PIN under 6 is refused', /at least 6/.test(await say()), await say());
    await form('lenPinSet', { lenPnA: '111111', lenPnB: '111111' }, 'lenPnGo');
    ok(mode + ': a PIN like 111111 is refused as too easy', /too easy/.test(await say()), await say());
    await form('lenPinSet', { lenPnA: '123456', lenPnB: '123456' }, 'lenPnGo');
    ok(mode + ': a counting-up PIN is refused', /too easy/.test(await say()), await say());
    await form('lenPinSet', { lenPnA: PIN, lenPnB: PIN + 'x' }, 'lenPnGo');
    ok(mode + ': two PINs that differ are refused', /do not match/.test(await say()), await say());
    ok(
      mode + ': nothing was changed by the refusals',
      !(await st()).on && (await stored('Barclays')) === PW1
    );
    await form('lenPinSet', { lenPnA: PIN, lenPnB: PIN }, 'lenPnGo');
    await waitOn(true);
    await p.waitForTimeout(300);
    const s1 = await st();
    ok(
      mode + ': the PIN is set and the passwords are locked at once',
      s1.on &&
        !s1.unl &&
        /PIN is on/.test(await p.evaluate(() => document.getElementById('lenPinSt').innerText)) &&
        /locked/.test(await p.evaluate(() => document.getElementById('lenPinSt').innerText))
    );
    const whole = await wholeStore();
    ok(
      mode +
        ': every saved password is scrambled, in both lists, and no plain password is left in what is saved',
      (await stored('Barclays')).startsWith('enc1:') &&
        (await stored('Zurich', 'prot')).startsWith('enc1:') &&
        !whole.includes(PW1) &&
        !whole.includes(PW2),
      whole.slice(0, 200)
    );
    ok(
      mode + ': user names, BDM details and the PIN record are saved, and the PIN itself is not',
      await p.evaluate((pin) => {
        const l = BIZ.lenders,
          j = JSON.stringify(l);
        return (
          l.login.Barclays.u === 'sam' &&
          l.login.Barclays.bn === 'Sam Sample' &&
          l.pin.n === 600000 &&
          !!l.pin.s &&
          !!l.pin.c &&
          !j.includes(pin)
        );
      }, PIN)
    );

    /* locked boxes */
    await tab('len');
    await search('barclays');
    let bx = await pw('Barclays');
    ok(
      mode + ': the password box is locked, empty and read-only, with dots to show one is saved',
      bx.locked && bx.ro && bx.value === '' && bx.ph.length >= 6,
      JSON.stringify(bx)
    );
    ok(
      mode + ': the password is nowhere on the page while locked',
      await p.evaluate((a) => !document.documentElement.innerHTML.includes(a), PW1)
    );
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    await p.waitForSelector('#lenPinOv');
    ok(
      mode + ': Show asks for the PIN, in a box that fits the screen',
      await p.evaluate(() => {
        const r = document.querySelector('#lenPinOv [role="dialog"]').getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth + 1 &&
          r.top >= 0 &&
          r.bottom <= innerHeight + 1 &&
          document.activeElement.id === 'lenPdIn'
        );
      })
    );
    await ask('wrong-pin-1');
    ok(
      mode + ': a wrong PIN is refused and the passwords stay locked',
      /not right/.test(await p.evaluate(() => document.getElementById('lenPdMsg').textContent)) &&
        !(await st()).unl
    );
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    ok(
      mode + ': Escape closes the box and the passwords stay locked',
      !(await p.$('#lenPinOv')) && !(await st()).unl && (await pw('Barclays')).locked
    );
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    await ask(PIN);
    await p.waitForTimeout(300);
    bx = await pw('Barclays');
    ok(
      mode + ': the right PIN shows that password',
      bx.type === 'text' && bx.value === PW1 && !bx.ro && (await st()).unl,
      JSON.stringify(bx)
    );
    ok(
      mode + ': the Protection Providers passwords are open too',
      await (async () => {
        await tab('prot');
        await search('zurich');
        const z = await pw('Zurich');
        await tab('len');
        await search('barclays');
        return z.value === PW2 && !z.ro;
      })()
    );

    /* typing a new password while open */
    const before3 = await stored('Barclays');
    await p.evaluate((n) => {
      const i = document.querySelector('input[data-lenlogin="Barclays"][data-f="p"]');
      i.value = n;
      i.dispatchEvent(new Event('change', { bubbles: true }));
    }, PW3);
    await p
      .waitForFunction((was) => ((lenMine().login.Barclays || {}).p || '') !== was, before3, {
        timeout: 15000
      })
      .catch(() => {});
    await p.waitForTimeout(300);
    const w2 = await wholeStore();
    ok(
      mode + ': a password typed while open is saved scrambled',
      (await stored('Barclays')).startsWith('enc1:') &&
        (await stored('Barclays')) !== PW3 &&
        !w2.includes(PW3)
    );

    /* locking again */
    await tab('pin');
    if (!(await p.$('#lenPinLock'))) {
      /* said as a FAIL line (the test runner shows those in full; it cuts ordinary output lines short) */
      const d = await p.evaluate(() => ({
        now: Math.round(performance.now()),
        unlocked: lenUnlocked(),
        pinOn: !!lenPinMeta(),
        tab: lenTab,
        hidden: document.hidden,
        events: (window.__lockLog || []).map(
          (e) =>
            e.t +
            (e.shell ? ' shell' : e.quiet ? ' lock-quiet' : ' lock') +
            ' <- ' +
            String(e.where || '').slice(0, 160)
        ),
        body: ((document.getElementById('lenBody') || {}).innerText || 'no lenBody').slice(0, 200)
      }));
      ok(mode + ': the Lock now button is on the page', false, 'DIAGNOSIS ' + JSON.stringify(d));
    }
    await p.click('#lenPinLock', { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(250);
    ok(
      mode + ': Lock now locks the passwords',
      !(await st()).unl &&
        /locked/.test(await p.evaluate(() => document.getElementById('lenPinSt').innerText))
    );
    await tab('len');
    await search('barclays');
    ok(
      mode + ': the new password is nowhere on the page once locked',
      await p.evaluate((a) => !document.documentElement.innerHTML.includes(a), PW3)
    );
    await p.click('input[data-lenlogin="Barclays"][data-f="p"]');
    await ask(PIN);
    await p.waitForTimeout(300);
    ok(
      mode + ': tapping a locked box asks for the PIN, then it holds the saved password',
      (await pw('Barclays')).value === PW3 && !(await pw('Barclays')).ro
    );
    await p.evaluate(() => {
      LEN_IDLE_MS = 400;
      lenTouch();
    });
    await p.waitForTimeout(900);
    ok(
      mode + ': the passwords lock again after a spell with nothing touched',
      !(await st()).unl && (await pw('Barclays')).locked
    );
    await p.evaluate(() => {
      LEN_IDLE_MS = 120000;
    });

    /* too many wrong tries */
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    for (let i = 0; i < 5; i++) await ask('nope-' + i);
    ok(
      mode + ': after five wrong PINs it asks to wait',
      /Too many tries/.test(await p.evaluate(() => document.getElementById('lenPdMsg').textContent))
    );
    await p.keyboard.press('Escape');
    await p.evaluate(() => {
      lenWaitTo = 0;
    });

    /* a copy */
    await p.click('#lenSaveCopy');
    await p.waitForSelector('#lenPinOv');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    ok(
      mode + ': saving a copy needs the PIN first (and can be cancelled)',
      /not saved/.test(await p.evaluate(() => document.getElementById('lenCopyMsg').textContent))
    );
    const dl = p.waitForEvent('download');
    await p.click('#lenSaveCopy');
    await ask(PIN);
    const file = await (await dl).path();
    const copy = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(
      mode + ': the copy holds the passwords as typed, so it can be loaded anywhere',
      copy.lenders.login.Barclays.p === PW3 &&
        copy.prot.login.Zurich.p === PW2 &&
        !JSON.stringify(copy).includes('enc1:'),
      JSON.stringify(copy).slice(0, 200)
    );
    await p.evaluate(() => lenLock());
    await p.setInputFiles('#lenLoad', {
      name: 'c.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          kind: 'lenders-copy',
          v: 1,
          lenders: { login: { 'HSBC UK': { u: 'cu', p: PW4 } } },
          prot: {}
        })
      )
    });
    await ask(PIN);
    await p.waitForTimeout(600);
    const w3 = await wholeStore();
    ok(
      mode + ': loading a copy asks for the PIN and scrambles the passwords it brings',
      (await stored('HSBC UK')).startsWith('enc1:') &&
        !w3.includes(PW4) &&
        (await p.evaluate(() => lenPlain[lenPk('len', 'HSBC UK')])) === PW4
    );

    /* a plain password from another device is tidied when the passwords are opened */
    await p.evaluate((x) => {
      lenLock(true);
      const m = lenMine();
      m.login.TSB = { p: x };
      lenSave(m);
    }, PW5);
    await tab('len');
    await search('tsb');
    await p.click('input[data-lenlogin="TSB"][data-f="p"] ~ [data-lenshow]');
    await ask(PIN);
    await p.waitForTimeout(600);
    ok(
      mode + ': a plain password found while locked is scrambled once the PIN is entered',
      (await stored('TSB')).startsWith('enc1:') &&
        !(await wholeStore()).includes(PW5) &&
        (await pw('TSB')).value === PW5
    );

    /* changing the PIN */
    await tab('pin');
    await form('lenPinChange', { lenPcO: 'wrong-one', lenPcA: PIN2, lenPcB: PIN2 }, 'lenPcGo');
    ok(
      mode + ': changing the PIN needs the right current PIN',
      /current PIN is not right/.test(await p.evaluate(() => document.getElementById('lenPcMsg').textContent))
    );
    await form('lenPinChange', { lenPcO: PIN, lenPcA: '999999', lenPcB: '999999' }, 'lenPcGo');
    ok(
      mode + ': an easy new PIN is refused',
      /too easy/.test(await p.evaluate(() => document.getElementById('lenPcMsg').textContent))
    );
    await form('lenPinChange', { lenPcO: PIN, lenPcA: PIN2, lenPcB: PIN2 }, 'lenPcGo');
    await p.waitForFunction(
      () => /PIN changed/.test((document.getElementById('lenPinSt') || {}).innerText || ''),
      null,
      { timeout: 25000 }
    );
    ok(
      mode + ': the PIN is changed, and the passwords are locked with the new one',
      !(await st()).unl && (await stored('Barclays')).startsWith('enc1:')
    );
    await tab('len');
    await search('barclays');
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    await ask(PIN);
    ok(
      mode + ': the old PIN no longer opens anything',
      /not right/.test(await p.evaluate(() => document.getElementById('lenPdMsg').textContent))
    );
    await ask(PIN2);
    await p.waitForTimeout(300);
    ok(
      mode + ': the new PIN opens the same passwords',
      (await pw('Barclays')).value === PW3 && (await pw('Barclays')).type === 'text'
    );

    /* turning the PIN off */
    await tab('pin');
    await form('lenPinOff', { lenPoO: 'nope-nope' }, 'lenPoGo');
    ok(
      mode + ': turning the PIN off needs the right PIN',
      /not right/.test(await p.evaluate(() => document.getElementById('lenPoMsg').textContent)) &&
        (await st()).on
    );
    await form('lenPinOff', { lenPoO: PIN2 }, 'lenPoGo');
    await waitOn(false);
    await p.waitForTimeout(300);
    ok(
      mode + ': with the PIN off the passwords are saved as typed again',
      (await stored('Barclays')) === PW3 && (await stored('Zurich', 'prot')) === PW2 && !(await st()).on
    );
    await tab('len');
    await search('barclays');
    await p.click('input[data-lenlogin="Barclays"][data-f="p"] ~ [data-lenshow]');
    ok(
      mode + ': Show works without a PIN again',
      (await pw('Barclays')).value === PW3 && !(await p.$('#lenPinOv'))
    );

    /* forgotten PIN: clear the passwords only */
    await tab('pin');
    await form('lenPinSet', { lenPnA: PIN, lenPnB: PIN }, 'lenPnGo');
    await waitOn(true);
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      document.querySelector('.lenforgot').open = true;
    });
    await p.click('#lenPinReset');
    await p.waitForTimeout(300);
    ok(
      mode + ': a forgotten PIN can only be reset by clearing the passwords, and the rest stays',
      await p.evaluate(() => {
        const l = BIZ.lenders;
        return (
          !l.pin &&
          !(l.login.Barclays || {}).p &&
          l.login.Barclays.u === 'sam' &&
          l.login.Barclays.bn === 'Sam Sample' &&
          !(l.prot.login.Zurich || {}).p
        );
      })
    );

    /* the page itself */
    await tab('pin');
    ok(
      mode + ': no sideways scrolling',
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
    );
    ok(mode + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
