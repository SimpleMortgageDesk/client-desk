const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    if (!c) console.log('FAIL ' + n + ' ' + (d || ''));
  };
  const p = await (
    await b.newContext({ serviceWorkers: 'block', viewport: { width: 1300, height: 900 } })
  ).newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.goto('http://localhost:8766/?test=accountant');
  await p.waitForTimeout(2800);
  await p.addStyleTag({ content: '#mdTest{display:none!important}' });
  const log = { reg: [], list: 0, get: [], del: [], auth: [] };
  let regOk = true,
    delOk = true,
    curTok = '';
  const ID = 'a'.repeat(24);
  await p.route('**/api/receipt-link', async (r) => {
    const q = r.request();
    log.reg.push(JSON.parse(q.postData()));
    log.auth.push(q.headers()['authorization']);
    await r.fulfill({ status: regOk ? 200 : 500, body: '{}', contentType: 'application/json' });
  });
  await p.route('**/api/receipts', async (r) => {
    log.list++;
    log.auth.push(r.request().headers()['authorization']);
    await r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        items: [
          {
            id: ID,
            token: curTok,
            note: 'Fuel for March',
            pages: 2,
            size: 1000,
            created: Date.now() - 3600e3,
            label: 'A.'
          }
        ]
      })
    });
  });
  await p.route('**/api/receipts/*', async (r) => {
    const q = r.request();
    if (q.method() === 'DELETE') {
      log.del.push(q.url().split('/').pop());
      await r.fulfill({ status: delOk ? 200 : 500, body: '{"ok":true}', contentType: 'application/json' });
    } else {
      log.get.push(q.url().split('/').pop());
      await r.fulfill({
        status: 200,
        body: Buffer.from('%PDF-1.4\n' + 'x'.repeat(200)),
        contentType: 'application/pdf'
      });
    }
  });
  // a pretend signed-in account (not the demo), and a pretend drive that records what is saved
  await p.evaluate(() => {
    window.CD_DEMO = false;
    window.CD_idt = async () => 'proof.of.signin';
    window.__up = [];
    window.CD_files = Object.assign({}, window.CD_files, {
      upload: async (folder, fname, blob, sub, root) => {
        window.__up.push({ folder, fname, sub, root, size: blob.size });
        return { id: 'f1', name: fname, url: 'https://onedrive.example/f1', folder: {} };
      }
    });
    view = 'cases';
    render();
    openDrawer(cases[0].id);
  });
  await p.waitForTimeout(800);
  // ---- switching a link on
  await p.evaluate(() => document.getElementById('rcptBtn').click());
  await p.waitForFunction(() => /switched on/.test(document.getElementById('rcState').innerText), null, {
    timeout: 8000
  });
  curTok = await p.evaluate(
    () => cases[0].rcptToken || document.getElementById('rcLink').value.match(/([a-z0-9]{8,40})$/)[1]
  );
  ok(
    'the link is registered with our server using the sign-in proof',
    log.reg.length >= 1 &&
      log.reg[0].action === 'add' &&
      log.reg[0].t === curTok &&
      /^Bearer proof\.of\.signin$/.test(log.auth[0]),
    JSON.stringify([log.reg, log.auth])
  );
  ok(
    'the buttons are ready once it is switched on',
    await p.evaluate(
      () =>
        !document.getElementById('rcWa').disabled &&
        !document.getElementById('rcCopy').disabled &&
        document.getElementById('rcRetry').hidden
    )
  );
  await p.evaluate(() => document.getElementById('rcX').click());
  await p.waitForTimeout(300);
  regOk = false;
  await p.evaluate(() => document.getElementById('rcptBtn').click());
  await p.waitForFunction(
    () => /could not be switched on/.test(document.getElementById('rcState').innerText),
    null,
    { timeout: 8000 }
  );
  ok(
    'if our server cannot switch it on, nothing can be sent and "Try again" shows',
    await p.evaluate(
      () =>
        document.getElementById('rcWa').disabled &&
        document.getElementById('rcEm').disabled &&
        document.getElementById('rcCopy').disabled &&
        !document.getElementById('rcRetry').hidden
    )
  );
  regOk = true;
  await p.evaluate(() => document.getElementById('rcRetry').click());
  await p.waitForFunction(() => /switched on/.test(document.getElementById('rcState').innerText), null, {
    timeout: 8000
  });
  ok(
    'Try again switches it on and the buttons wake up',
    await p.evaluate(() => !document.getElementById('rcWa').disabled)
  );
  // ---- a new link switches the old one off
  const before = curTok;
  log.reg.length = 0;
  await p.evaluate(() => document.getElementById('rcNew').click());
  await p.waitForTimeout(150);
  await p.evaluate(() => document.getElementById('rcNew').click());
  await p.waitForFunction(() => /switched on/.test(document.getElementById('rcState').innerText), null, {
    timeout: 8000
  });
  await p.waitForTimeout(400);
  curTok = await p.evaluate(() => document.getElementById('rcLink').value.match(/([a-z0-9]{8,40})$/)[1]);
  ok(
    'making a new link switches the old one off and the new one on',
    curTok !== before &&
      log.reg.some((x) => x.action === 'revoke' && x.t === before) &&
      log.reg.some((x) => x.action === 'add' && x.t === curTok),
    JSON.stringify(log.reg)
  );
  await p.evaluate(() => document.getElementById('rcX').click());
  await p.waitForTimeout(300);
  // ---- collecting: the first time our "delete" fails, so the file is saved once and not twice
  delOk = false;
  await p.evaluate(() => rcptPull());
  await p.waitForTimeout(800);
  let st = await p.evaluate(() => ({
    up: window.__up,
    rec: cases[0].receipts || [],
    clientNo: cases[0].clientNo,
    nm: names(cases[0])
  }));
  ok(
    "the PDF is fetched with the proof and saved in the client's Documents folder of your drive",
    log.get.includes(ID) &&
      st.up.length === 1 &&
      st.up[0].sub === 'Documents' &&
      st.up[0].root === 'Clients' &&
      st.up[0].folder.includes(st.nm) &&
      /\(2 pages\)\.pdf$/.test(st.up[0].fname) &&
      st.up[0].size > 100,
    JSON.stringify(st.up)
  );
  ok(
    "it is noted on the client's record as new, with the note and a link",
    st.rec.length === 1 &&
      st.rec[0].state === 'new' &&
      st.rec[0].note === 'Fuel for March' &&
      st.rec[0].pages === 2 &&
      /onedrive/.test(st.rec[0].url),
    JSON.stringify(st.rec)
  );
  ok('the server is told to delete it (it said no this time)', log.del.length >= 1);
  delOk = true;
  await p.evaluate(() => rcptPull());
  await p.waitForTimeout(800);
  st = await p.evaluate(() => ({ up: window.__up.length, rec: (cases[0].receipts || []).length }));
  ok(
    'the next time it is not saved again, only deleted from the server',
    st.up === 1 && st.rec === 1 && log.del.length >= 2 && log.get.length === 1,
    JSON.stringify([st, log.del, log.get])
  );
  // ---- reviewing
  await p.waitForTimeout(300);
  ok(
    'a bar says how many receipts are waiting to be reviewed',
    await p.evaluate(() => {
      const e = document.getElementById('rcBar');
      return !e.hidden && /1 new document/.test(e.innerText);
    })
  );
  await p.evaluate(() => document.querySelector('[data-rcrev]').click());
  await p.waitForSelector('#rcptFs', { timeout: 5000 });
  ok(
    'Review opens the client with the receipt listed, marked new',
    await p.evaluate(
      () =>
        /New/.test(document.getElementById('rcptFs').innerText) &&
        /Fuel for March/.test(document.getElementById('rcptFs').innerText) &&
        !!document.querySelector('#rcptFs a[href*="onedrive"]')
    )
  );
  await p.evaluate(() => document.querySelector('[data-rcdone]').click());
  await p.waitForTimeout(500);
  ok(
    'Mark reviewed clears the bar',
    await p.evaluate(() => document.getElementById('rcBar').hidden && cases[0].receipts[0].state === 'done')
  );
  ok('no script errors', er.length === 0, er.join('|'));
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
