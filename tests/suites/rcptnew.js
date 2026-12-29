const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const t of ['mortgage', 'accountant']) {
    const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=' + t);
    await p.waitForTimeout(3000);
    if (t === 'mortgage') {
      /* mortgage advisers asked for it to come off the top bar (each case still has its own Request Client Documents button) */
      ok(
        t + ': Request Documents is no longer on the top menu',
        await p.evaluate(
          () =>
            ![...document.querySelectorAll('#nav button')].some((x) => /Request Documents/.test(x.innerText))
        )
      );
      await ctx.close();
      continue;
    }
    ok(
      t + ': Request Documents is on the top menu',
      await p.evaluate(() =>
        [...document.querySelectorAll('#nav button')].some((x) => /Request Documents/.test(x.innerText))
      )
    );
    const n0 = await p.evaluate(() => casesAll.length);
    await p.evaluate(() =>
      [...document.querySelectorAll('#nav button')].find((x) => /Request Documents/.test(x.innerText)).click()
    );
    await p.waitForSelector('#rcOv');
    await p.waitForFunction(() => !document.getElementById('rcCopyMsg').disabled, null, { timeout: 5000 });
    ok(
      t + ': one general link is made (no name asked, no client added yet)',
      await p.evaluate(
        (n) => /\/r\/[a-z0-9]{8,}/.test(document.getElementById('rcLink').value) && casesAll.length === n,
        n0
      )
    );
    ok(
      t + ': the message contains the link, ready to paste into WhatsApp',
      await p.evaluate(
        () => document.getElementById('rcTxt').value.indexOf(document.getElementById('rcLink').value) > -1
      )
    );
    const l1 = await p.evaluate(() => document.getElementById('rcLink').value);
    await p.evaluate(() => document.getElementById('rcX').click());
    await p.evaluate(() =>
      [...document.querySelectorAll('#nav button')].find((x) => /Request Documents/.test(x.innerText)).click()
    );
    await p.waitForSelector('#rcOv');
    ok(
      t + ': the same link is shown next time',
      (await p.evaluate(() => document.getElementById('rcLink').value)) === l1
    );
    // documents arriving on the general link
    const res = await p.evaluate(async () => {
      window.rcptFetch = async () => ({ ok: true, blob: async () => new Blob(['x']) });
      window.CD_files = { upload: async () => ({ id: 'f1', name: 'x.pdf', url: '' }) };
      const tok = BIZ.rcptGen,
        n = casesAll.length;
      await rcptFile({
        id: 's1',
        token: tok,
        note: 'From Alex Newclient. fuel receipts',
        pages: 2,
        created: Date.now()
      });
      const a = casesAll.filter((c) => c.rcptAuto);
      await rcptFile({ id: 's2', token: tok, note: 'From Alex Newclient.', pages: 1, created: Date.now() });
      const a2 = casesAll.filter((c) => c.rcptAuto);
      return {
        added: casesAll.length - n,
        one: a.length,
        same: a2.length,
        receipts: (a2[0] && a2[0].receipts.length) || 0,
        name: a2[0] && a2[0].applicants[0].name,
        note: a2[0] && a2[0].receipts[0].note
      };
    });
    ok(
      t + ': documents from the link add the sender as a new client',
      res.added === 1 && res.one === 1 && res.name === 'Alex Newclient',
      JSON.stringify(res)
    );
    ok(
      t + ': a second batch from the same name goes on the same client',
      res.same === 1 && res.receipts === 2,
      JSON.stringify(res)
    );
    ok(t + ': their own note is kept without the "From" prefix', res.note === 'fuel receipts', res.note);
    ok(t + ': no page errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  // the client's page asks for a name when the link is a general one
  const ctx2 = await b.newContext({ viewport: { width: 400, height: 800 }, serviceWorkers: 'block' });
  const q = await ctx2.newPage();
  await q.goto('http://localhost:8766/receipts.html#t=abcdefgh234&b=Test%20Firm');
  await q.waitForTimeout(800);
  ok(
    'the client page asks for the sender name on a general link',
    await q.evaluate(() => !document.getElementById('namebox').hidden)
  );
  await q.goto('http://localhost:8766/receipts.html#t=abcdefgh234&b=Test%20Firm&c=Sam');
  await q.waitForTimeout(800);
  ok(
    'and does not ask when the link is for a named client',
    await q.evaluate(() => document.getElementById('namebox').hidden)
  );
  await b.close();
  process.exit(R.every(Boolean) ? 0 : 1);
})();
