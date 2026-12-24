const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const open = async (tr, opt) => {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.errs = [];
    p.on('pageerror', (e) => p.errs.push(e.message));
    await p.goto('http://localhost:8766/?test=' + tr);
    await p.waitForTimeout(2500);
    return p;
  };
  /* ---- accountants ---- */
  let p = await open('accountant', { viewport: { width: 1280, height: 900 } });
  let r = await p.evaluate(() => {
    const base = { id: 'x', applicants: [{ name: 'A. Test' }] };
    const y = TODAY.getFullYear();
    const t = iso(TODAY);
    const sole = Object.assign({}, base, { bizType: 'Sole trader' }),
      sole2 = Object.assign({}, sole, { stSaYear: '2025/26' }),
      ltd = Object.assign({}, base, { bizType: 'Limited company' }),
      poa = Object.assign({}, sole, { stPoa: 'Yes' }),
      nopoa = Object.assign({}, sole, { stPoa: 'No' }),
      own = Object.assign({}, sole, { saDue: '2026-12-01' });
    const nextJ = [y + '-01-31', y + '-07-31', y + 1 + '-01-31', y + 1 + '-07-31'].filter((d) => d >= t)[0];
    const mtd = Object.assign({}, sole, { stMtd: 'In scope from April 2026 (income over £50,000)' });
    return {
      sole: fv(sole, 'saDue'),
      sole2: fv(sole2, 'saDue'),
      ltd: fv(ltd, 'saDue'),
      poa: fv(poa, 'stPoaDue'),
      nopoa: fv(nopoa, 'stPoaDue'),
      own: fv(own, 'saDue'),
      nextJ,
      nextJan: [y + '-01-31', y + 1 + '-01-31'].filter((d) => d >= t)[0],
      mtd: acMtdItems(mtd).map((x) => x.date)
    };
  });
  ok(
    'a sole trader with no return on record gets the next 31 January',
    r.sole === r.nextJan,
    JSON.stringify([r.sole, r.nextJan])
  );
  ok(
    'a sole trader whose latest return is 2025/26 is next due 31 January 2028',
    r.sole2 === '2028-01-31',
    r.sole2
  );
  ok('a limited company gets no Self Assessment date', r.ltd === '');
  ok(
    'payments on account: the next 31 January or 31 July, only when Yes',
    r.poa === r.nextJ && r.nopoa === '',
    JSON.stringify([r.poa, r.nextJ, r.nopoa])
  );
  ok('a date typed in by hand is kept', r.own === '2026-12-01');
  ok(
    'Making Tax Digital quarterly deadlines are the 7th (7 Aug, 7 Nov, 7 Feb, 7 May), never the 5th',
    r.mtd.length === 1 && /-(02|05|08|11)-07$/.test(r.mtd[0]),
    JSON.stringify(r.mtd)
  );
  ok('accountants: no script errors', p.errs.length === 0, p.errs.join('|'));
  await p.context().close();
  /* ---- travel agents ---- */
  p = await open('travel', { viewport: { width: 1280, height: 900 } });
  r = await p.evaluate(() => {
    const c = { id: 't', departDate: '2027-06-20', applicants: [{ name: 'B. Test' }] };
    return {
      bal: fv(c, 'balanceDue'),
      tix: fv(c, 'ticketBy'),
      visaNo: fv(c, 'visaBy'),
      visaYes: fv(Object.assign({}, c, { visaNeeded: 'Yes' }), 'visaBy'),
      own: fv(Object.assign({}, c, { balanceDue: '2027-05-01' }), 'balanceDue'),
      none: fv({ id: 'n', applicants: [] }, 'balanceDue')
    };
  });
  ok('balance due is 10 weeks before departure', r.bal === '2027-04-11', r.bal);
  ok('tickets by is 28 days before departure', r.tix === '2027-05-23', r.tix);
  ok(
    'visa date is only worked out when a visa is needed (10 weeks before)',
    r.visaNo === '' && r.visaYes === '2027-04-11',
    JSON.stringify([r.visaNo, r.visaYes])
  );
  ok(
    'a date typed in by hand is kept, and no departure date means no worked-out dates',
    r.own === '2027-05-01' && r.none === ''
  );
  /* ---- messages due this week ---- */
  await p.evaluate(() => {
    const t = iso(TODAY);
    patch(casesAll[0].id, {
      departDate: addDays(t, 10),
      paidDate: '',
      balanceDue: addDays(t, 40),
      applicants: [{ name: 'B. Test', phone: '07123456789', email: 'b@example.com' }],
      msgDone: {}
    });
    if (casesAll[1])
      patch(casesAll[1].id, {
        departDate: addDays(t, 10),
        applicants: [{ name: 'No Contact' }],
        msgDone: {}
      });
    view = 'reminders';
    render();
  });
  await p.waitForTimeout(700);
  let t = await p.evaluate(() => document.querySelector('#view').innerText);
  ok(
    'Messages to send this week lists the travel reminder that falls due before departure',
    /Messages to send this week/.test(t) && /Travel reminder/.test(t),
    t.slice(0, 300)
  );
  ok(
    'it gives WhatsApp and Email buttons with the message ready',
    await p.evaluate(() => {
      const a = document.querySelector('.msgdue a[href^="https://wa.me/"]'),
        m = document.querySelector('.msgdue a[href^="mailto:"]');
      return !!a && /text=/.test(a.href) && !!m && /subject=/.test(m.href);
    })
  );
  ok(
    'a record with no phone or email is not listed',
    await p.evaluate(() => msgDueList().every((x) => x.kind !== 'msg' || msgPerson(x.c)))
  );
  const key0 = await p.evaluate(() => {
    const l = msgDueList();
    const i = l.findIndex((x) => x.kind === 'msg');
    return i < 0 ? '' : l[i].c.id + '|' + l[i].key;
  });
  await p.evaluate(() => {
    const l = msgDueList();
    const i = l.findIndex((x) => x.kind === 'msg');
    document.querySelector('[data-msgdone="' + i + '"]').click();
  });
  await p.waitForTimeout(700);
  const keys = await p.evaluate(() =>
    msgDueList()
      .filter((x) => x.kind === 'msg')
      .map((x) => x.c.id + '|' + x.key)
  );
  ok(
    'Done hides that message and leaves the others',
    !!key0 && keys.indexOf(key0) < 0,
    key0 + ' / ' + keys.join()
  );
  /* an appointment in the next 7 days */
  const ap = await p.evaluate(() => {
    const t = iso(TODAY);
    const c = casesAll[0];
    appts.push({
      id: 'zz1',
      caseId: c.id,
      who: 'B. Test',
      date: addDays(t, 3),
      time: '10:00',
      dur: 30,
      status: 'booked'
    });
    return msgDueList().filter((x) => x.kind === 'appt').length;
  });
  ok('an appointment in the next 7 days is offered for a reminder', ap >= 1, ap);
  ok('travel: no script errors', p.errs.length === 0, p.errs.join('|'));
  await p.context().close();
  /* ---- garage and a trade with no rules ---- */
  p = await open('garage', { viewport: { width: 1280, height: 900 } });
  r = await p.evaluate(() => {
    const t = iso(TODAY);
    const c = casesAll[0];
    c.motExpiry = addDays(t, 20);
    c.applicants = [{ name: 'C. Test', phone: '07123456789' }];
    delete c.msgDone;
    return msgDueList().filter((x) => x.kind === 'msg' && x.tp.id === 'd1').length;
  });
  ok('garage: an MOT that runs out in 20 days brings the MOT reminder into this week', r >= 1, r);
  await p.context().close();
  p = await open('beauty', { viewport: { width: 1280, height: 900 } });
  ok(
    'a trade with no message rules shows no messages section unless there are appointments',
    await p.evaluate(() => {
      view = 'reminders';
      render();
      return typeof msgDueList === 'function' && msgDueList().every((x) => x.kind === 'appt');
    })
  );
  ok('beauty: no script errors', p.errs.length === 0, p.errs.join('|'));
  await p.context().close();
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
