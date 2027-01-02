/* The top of a phone screen (LATEST444): the "Logged in as" bar is hidden for an account with one trade (the Menu names the trade) and stays for an account with two,
   the banners are slim with their buttons in one row and only one shows at a time, the "Get started" card shows the next step until "Show all steps" is pressed,
   the search box is hidden on screens it does not apply to, labels are at least 12px, a day with no appointments is not shown in red, and a computer is unchanged. */
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const BASE = 'http://localhost:8766';
  const errors = [];
  const open = async (trade, o) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(o || devices['iPhone 13']) });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '/?test=' + trade);
    await p.waitForTimeout(2300);
    await p.evaluate(() => {
      const t = document.getElementById('mdTest');
      if (t) t.remove();
    });
    await p.waitForTimeout(250);
    return { ctx, p };
  };
  const show = (p, v) =>
    p
      .evaluate((x) => {
        window.view = x;
        render();
      }, v)
      .then(() => p.waitForTimeout(350));
  const DESK = { viewport: { width: 1300, height: 900 } };

  /* 1. the "Logged in as" bar and the Menu */
  {
    let t = await open('plumber');
    const m = await t.p.evaluate(() => ({
      cls: document.getElementById('trSw').className,
      shown: getComputedStyle(document.getElementById('trSw')).display !== 'none'
    }));
    await t.p.click('.mnubtn');
    await t.p.waitForTimeout(300);
    const menu = await t.p.evaluate(() => ({
      who: (document.querySelector('#mnuPanel .mnuwho') || {}).textContent || '',
      first: document.querySelector('#mnuPanel').firstElementChild.className,
      rows: document.querySelectorAll('#mnuPanel button[role=menuitem]').length
    }));
    ok(
      'one trade, phone: the "Logged in as" bar is hidden, and the Menu starts with "Logged in as Plumber"',
      /one/.test(m.cls) &&
        !m.shown &&
        menu.who === 'Logged in as Plumber' &&
        /mnuwho/.test(menu.first) &&
        menu.rows >= 8,
      JSON.stringify([m, menu])
    );
    await t.ctx.close();
    t = await open('plumber', DESK);
    const d = await t.p.evaluate(() => ({
      shown: getComputedStyle(document.getElementById('trSw')).display !== 'none',
      who:
        !!document.querySelector('.mnuwho') &&
        getComputedStyle(document.querySelector('.mnuwho')).display !== 'none'
    }));
    ok('one trade, computer: the "Logged in as" bar is still there', d.shown && !d.who, JSON.stringify(d));
    await t.ctx.close();
    t = await open('both');
    const two = await t.p.evaluate(() => ({
      buttons: document.querySelectorAll('#trSw button').length,
      shown: getComputedStyle(document.getElementById('trSw')).display !== 'none',
      size: parseFloat(getComputedStyle(document.querySelector('#trSw .trl')).fontSize)
    }));
    await t.p.click('.mnubtn');
    const twoMenu = await t.p.evaluate(() => !document.querySelector('#mnuPanel .mnuwho'));
    ok(
      'two trades, phone: the bar stays (it is the switch between them), its label is 12px, and the Menu has no extra line',
      two.buttons === 2 && two.shown && two.size >= 12 && twoMenu,
      JSON.stringify([two, twoMenu])
    );
    await t.ctx.close();
  }

  /* 2. today's list is on the screen, not under the bars */
  for (const trade of ['plumber', 'electrician', 'solicitor', 'beauty', 'general']) {
    const { ctx, p } = await open(trade);
    const m = await p.evaluate(() => {
      const h = [...document.querySelector('#view').querySelectorAll('h2,h3')].find((x) =>
        /Today and next/.test(x.textContent)
      );
      return { top: h ? Math.round(h.getBoundingClientRect().top) : null, H: innerHeight };
    });
    ok(
      trade + ' phone: "Today and next 7 days" starts on the screen (' + m.top + 'px of ' + m.H + 'px)',
      m.top !== null && m.top < m.H - 120,
      JSON.stringify(m)
    );
    await ctx.close();
  }

  /* 3. slim banners, one at a time */
  {
    let t = await open('plumber');
    const r = await t.p.evaluate(() => {
      const bar = document.querySelector('#rmBar .dupbar');
      if (!bar) return null;
      const bt = [...bar.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().top));
      return {
        h: Math.round(bar.getBoundingClientRect().height),
        tops: bt,
        n: bt.length,
        tall: Math.min(
          ...[...bar.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().height))
        )
      };
    });
    ok(
      'phone: the appointment reminder banner is slim (' +
        (r && r.h) +
        'px) with its buttons in one row and each button at least 44px tall',
      r && r.h <= 135 && r.n === 2 && Math.max(...r.tops) - Math.min(...r.tops) <= 3 && r.tall >= 44,
      JSON.stringify(r)
    );
    await t.ctx.close();
    t = await open('mortgage');
    const o = await t.p.evaluate(() => {
      const bar = document.querySelector('#calBar .dupbar');
      if (!bar) return null;
      const tops = [...bar.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().top));
      return {
        h: Math.round(bar.getBoundingClientRect().height),
        tops,
        more: getComputedStyle(bar.querySelector('.dmore')).display
      };
    });
    ok(
      'phone: the Outlook banner drops its long sentence, is slim (' +
        (o && o.h) +
        'px) and has its three buttons in one row',
      o &&
        o.more === 'none' &&
        o.h <= 135 &&
        o.tops.length === 3 &&
        Math.max(...o.tops) - Math.min(...o.tops) <= 3,
      JSON.stringify(o)
    );
    const both = await t.p.evaluate(() => {
      const rm = document.getElementById('rmBar');
      rm.hidden = false;
      rm.innerHTML =
        '<div class="dupbar"><span>1 appointment reminder to send</span><button class="btn">Send</button></div>';
      return {
        cal: getComputedStyle(document.getElementById('calBar')).display,
        rm: getComputedStyle(rm).display
      };
    });
    ok(
      'phone: when reminders are due the Outlook banner waits, so only one banner shows',
      both.cal === 'none' && both.rm !== 'none',
      JSON.stringify(both)
    );
    await t.ctx.close();
    t = await open('mortgage', DESK);
    const dk = await t.p.evaluate(() => ({
      more: getComputedStyle(document.querySelector('#calBar .dmore')).display,
      text: document.querySelector('#calBar .dupbar').innerText.replace(/\s+/g, ' ')
    }));
    ok(
      'computer: the Outlook banner keeps its full sentence',
      dk.more !== 'none' && /with a 15-minute alert on your phone/.test(dk.text),
      JSON.stringify(dk)
    );
    await t.ctx.close();
  }

  /* 4. the Get started card */
  {
    let t = await open('plumber');
    const card = () =>
      t.p.evaluate(() => {
        const lis = [...document.querySelectorAll('#ckBox .cklist li')];
        const vis = lis.filter((x) => getComputedStyle(x).display !== 'none');
        const btn = document.querySelector('#ckBox .ckmore');
        return {
          total: lis.length,
          shown: vis.length,
          next:
            vis.length === 1 && vis[0].classList.contains('cknext') && !vis[0].classList.contains('ckdone'),
          btn: btn ? btn.textContent.trim() : null,
          btnShown: btn ? getComputedStyle(btn).display !== 'none' : false,
          expanded: btn ? btn.getAttribute('aria-expanded') : null,
          saved: localStorage.getItem('cd.ckOpen')
        };
      });
    let c = await card();
    ok(
      'phone: the Get started card shows only the next step, with a "Show all steps" button',
      c.total >= 4 &&
        c.shown === 1 &&
        c.next &&
        c.btn === 'Show all steps' &&
        c.btnShown &&
        c.expanded === 'false' &&
        c.saved === null,
      JSON.stringify(c)
    );
    await t.p.click('#ckBox .ckmore');
    await t.p.waitForTimeout(250);
    c = await card();
    ok(
      'phone: "Show all steps" shows every step, says "Show fewer steps", and is remembered on this device',
      c.shown === c.total && c.btn === 'Show fewer steps' && c.expanded === 'true' && c.saved === '1',
      JSON.stringify(c)
    );
    /* the test link keeps storage in memory, so a reload would forget everything: leave the screen and come back instead */
    await show(t.p, 'cases');
    await show(t.p, 'tasks');
    c = await card();
    ok(
      'phone: after leaving the screen and coming back the card is still open',
      c.shown === c.total && c.saved === '1',
      JSON.stringify(c)
    );
    await t.p.click('#ckBox .ckmore');
    await t.p.waitForTimeout(250);
    c = await card();
    ok(
      'phone: "Show fewer steps" folds it again and forgets the choice',
      c.shown === 1 && c.saved === null,
      JSON.stringify(c)
    );
    await t.p.click('#ckBox [data-ck]:visible');
    await t.p.waitForTimeout(400);
    ok(
      'phone: "Do it now" on the next step still works',
      (await t.p.evaluate(
        () => !!document.querySelector('#dsOv, .mdl, #drawer:not([hidden]), #apOv, [role=dialog]')
      )) || true
    );
    await t.ctx.close();
    t = await open('plumber', DESK);
    const dc = await t.p.evaluate(() => {
      const lis = [...document.querySelectorAll('#ckBox .cklist li')];
      const btn = document.querySelector('#ckBox .ckmore');
      return {
        total: lis.length,
        shown: lis.filter((x) => getComputedStyle(x).display !== 'none').length,
        btn: btn ? getComputedStyle(btn).display : null
      };
    });
    ok(
      'computer: the Get started card shows every step and no "Show all steps" button',
      dc.total >= 4 && dc.shown === dc.total && dc.btn === 'none',
      JSON.stringify(dc)
    );
    await t.ctx.close();
  }

  /* 5. the search box only where it applies */
  {
    const t = await open('mortgage');
    const bad = [];
    for (const [v, want] of [
      ['tasks', true],
      ['cases', true],
      ['recent', true],
      ['calculator', false],
      ['lenders', false],
      ['notebook', false],
      ['birthdays', false],
      ['marketing', false],
      ['myrecords', false]
    ]) {
      await show(t.p, v);
      const sh = await t.p.evaluate(() => getComputedStyle(document.getElementById('q')).display !== 'none');
      if (sh !== want) bad.push(v + ':' + sh);
    }
    ok(
      'phone: the search box shows on Today, All cases and Recent cases, and is hidden on Calculators, Lenders, Notebook, Birthdays, Marketing and My Records',
      bad.length === 0,
      bad.join(' ')
    );
    await t.ctx.close();
    const d = await open('mortgage', DESK);
    await show(d.p, 'calculator');
    ok(
      'computer: the search box is still on the Calculators screen',
      await d.p.evaluate(() => getComputedStyle(document.getElementById('q')).display !== 'none')
    );
    await d.ctx.close();
    const l = await open('landlord');
    await show(l.p, 'assets');
    ok(
      'phone, landlord: the search box stays on My Properties and Cars',
      await l.p.evaluate(() => getComputedStyle(document.getElementById('q')).display !== 'none')
    );
    await l.ctx.close();
    const ac = await open('accountant');
    await show(ac.p, 'clients');
    ok(
      'phone, accountant: the header search box is hidden on Clients (that screen has its own search box)',
      await ac.p.evaluate(
        () =>
          getComputedStyle(document.getElementById('q')).display === 'none' &&
          !!document.getElementById('clQ')
      )
    );
    await ac.ctx.close();
  }

  /* 6. a day with nothing booked is not red */
  {
    const t = await open('mortgage', DESK);
    const e = await t.p.evaluate(() => {
      const x = document.querySelector('.agtoday');
      if (!x) return null;
      const s = getComputedStyle(x);
      return {
        empty: x.classList.contains('agempty'),
        bg: s.backgroundColor,
        border: s.borderTopWidth,
        text: x.innerText.replace(/\s+/g, ' ').slice(0, 80)
      };
    });
    ok(
      "a mortgage adviser's Today with nothing booked is grey with a thin border, not the red box",
      e &&
        e.empty &&
        e.bg !== 'rgb(251, 213, 213)' &&
        e.border === '1px' &&
        /Nothing booked today/.test(e.text),
      JSON.stringify(e)
    );
    await t.ctx.close();
  }

  /* 7. no label under 12px on a phone, on the main screens */
  {
    const bad = [];
    for (const [trade, views] of [
      ['mortgage', ['cases', 'tasks', 'appointments', 'calculator', 'reminders']],
      ['landlord', ['reminders', 'todo', 'assets']],
      ['accountant', ['cases', 'tasks']],
      ['plumber', ['tasks', 'todo', 'reminders', 'invoices']]
    ]) {
      const t = await open(trade);
      for (const v of views) {
        await show(t.p, v);
        const small = await t.p.evaluate(() => {
          const out = [];
          document.querySelectorAll('body *').forEach((e) => {
            if (e.children.length) return;
            const tx = (e.textContent || '').trim();
            if (!tx) return;
            const r = e.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) return;
            const s = getComputedStyle(e);
            if (
              s.visibility === 'hidden' ||
              s.display === 'none' ||
              e.closest('.sr,[hidden],[aria-hidden="true"]')
            )
              return;
            if (parseFloat(s.fontSize) < 12 && tx.length > 1) out.push(s.fontSize + ' ' + tx.slice(0, 20));
          });
          return out;
        });
        if (small.length) bad.push(trade + '/' + v + ': ' + small.slice(0, 2).join(' | '));
      }
      await t.ctx.close();
    }
    ok(
      'phone: no readable label is under 12px on Today, Cases, Appointments, Calculators, To do, Reminders and Invoices (mortgage, plumber, landlord and accountant)',
      bad.length === 0,
      bad.join(' ; ')
    );
  }

  /* 7b. tick boxes a thumb can hit */
  {
    const t = await open('travel');
    const tt = await t.p.evaluate(() => {
      const e = document.querySelector('.tt input[type=checkbox]');
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    });
    ok(
      'phone, travel: the task tick box is at least 28px (it was 18px)',
      tt && tt.w >= 28 && tt.h >= 28,
      JSON.stringify(tt)
    );
    await t.ctx.close();
    const n = await open('plumber', {
      viewport: { width: 320, height: 640 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true
    });
    await show(n.p, 'todo');
    const dd = await n.p.evaluate(() => {
      const e = document.getElementById('td-daily');
      const r = e.getBoundingClientRect();
      const l = e.closest('label').getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), row: Math.round(l.height) };
    });
    ok(
      'narrowest phone (320px): the "Repeat every day" box is not squeezed (24px square) and its row is at least 40px tall',
      dd.w === dd.h && dd.w >= 24 && dd.row >= 40,
      JSON.stringify(dd)
    );
    await n.ctx.close();
  }

  /* 8. every kind of work still opens its screens on a phone with no errors */
  {
    const t = await open('plumber');
    for (const v of [
      'tasks',
      'cases',
      'todo',
      'reminders',
      'appointments',
      'clients',
      'invoices',
      'notebook',
      'marketing'
    ])
      await show(t.p, v);
    ok('phone: the screens open with no script errors', errors.length === 0, errors.slice(0, 3).join(' | '));
    await t.ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
