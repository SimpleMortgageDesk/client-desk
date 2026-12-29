const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const [nm, opt] of [
    ['pc', { viewport: { width: 1280, height: 900 } }],
    ['phone', devices['iPhone 13']]
  ]) {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2500);
    await p.evaluate(() => {
      openDrawer(casesAll[0].id);
    });
    await p.waitForTimeout(900);
    /* where it is */
    ok(
      nm + ': the Documents required section comes straight after Applicants and residential address',
      await p.evaluate(() => {
        const a = document.getElementById('peopleFs'),
          d = document.getElementById('drFs');
        return !!a && !!d && a.nextElementSibling === d;
      })
    );
    ok(
      nm + ': it is folded away at first, like the other sections',
      await p.evaluate(() => document.getElementById('drFs').classList.contains('col-closed'))
    );
    await p.evaluate(() => {
      const f = document.getElementById('drFs');
      if (f.classList.contains('col-closed')) f.querySelector('[data-coltoggle]').click();
    });
    await p.waitForTimeout(200);
    /* tick what is needed */
    await p.evaluate(() => document.querySelector('#drFs details.drgrp').setAttribute('open', ''));
    for (const k of ['id', 'poa']) await p.check('#drFs [data-drneed="' + k + '"]');
    await p.evaluate(() => document.querySelectorAll('#drFs details.drgrp')[1].setAttribute('open', ''));
    await p.check('#drFs [data-drneed="pay"]');
    ok(
      nm + ': ticking a document makes it needed and shows a Received box',
      await p.evaluate(
        () =>
          !!document.querySelector('#drFs [data-drgot="pay"]') &&
          document.getElementById('drOut').textContent === '3 documents still to arrive'
      )
    );
    ok(
      nm + ': what is ticked is saved on the case',
      await p.evaluate(() => currentCase().docReq.filter((x) => x.need).length === 3)
    );
    /* a document not on the list */
    await p.fill('#drNew', 'Letter from your employer');
    await p.press('#drNew', 'Enter');
    ok(
      nm + ': a document typed in is added to the list as needed',
      await p.evaluate(
        () =>
          currentCase().docReq.some((x) => x.custom && x.n === 'Letter from your employer' && x.need) &&
          /Letter from your employer/.test(document.getElementById('drFs').innerText)
      )
    );
    ok(
      nm + ': there is a Customer documents section where a document can be named',
      await p.evaluate(
        () =>
          /Customer documents/.test(document.querySelector('#drFs .drother').innerText) &&
          !!document.getElementById('drNew')
      )
    );
    /* the email */
    await p.click('#drSend');
    await p.waitForTimeout(300);
    const txt = await p.evaluate(() => (document.getElementById('drTxt') || {}).value || '');
    ok(
      nm + ': the email lists exactly the four documents asked for, numbered',
      /1\. Photo ID/.test(txt) &&
        /2\. Proof of address/.test(txt) &&
        /3\. Last 3 months of payslips/.test(txt) &&
        /4\. Letter from your employer/.test(txt) &&
        !/5\./.test(txt),
      txt
    );
    ok(
      nm + ': the message is addressed to the client by first name and is in plain words',
      /^Hi \S+,/.test(txt) && /please could you send me the following documents/.test(txt),
      txt.slice(0, 80)
    );
    /* sending: the mailto link is cancelled so the test page stays open */
    await p.evaluate(() => {
      document.getElementById('drTxt').value += '\nP.S. Test line';
    });
    let mail = '';
    p.on('request', (r) => {
      if (/^mailto:/.test(r.url())) mail = decodeURIComponent(r.url());
    });
    await p.evaluate(() => document.getElementById('drGo').click());
    await p.waitForTimeout(700);
    ok(
      nm + ': the email app opens with the client address, the subject and the edited message',
      /^mailto:a\.sample@example\.com\?subject=Documents I need for your mortgage&body=Hi /.test(mail) &&
        /P\.S\. Test line/.test(mail) &&
        /4\. Letter from your employer/.test(mail),
      mail.slice(0, 120)
    );
    ok(
      nm + ': opening the email app marks the four as asked for today and adds a note to the case',
      await p.evaluate(
        () =>
          currentCase().docReq.filter((x) => x.sent).length === 4 &&
          currentCase().notes.some((n) => /Asked for documents \(email\): 4 documents/.test(n.text))
      )
    );
    ok(
      nm + ': each row now says when it was asked',
      await p.evaluate(() => document.querySelectorAll('#drFs .drst .chip').length === 4)
    );
    /* received */
    await p.check('#drFs [data-drgot="id"]');
    await p.check('#drFs [data-drgot="pay"]');
    ok(
      nm + ': ticking Received shows the date and the count',
      await p.evaluate(
        () =>
          /2 of 4 received/.test(document.getElementById('drSum').textContent) &&
          /Received/.test(document.querySelector('#drFs [data-drgot="id"]').closest('.drrow').innerText) &&
          document.getElementById('drOut').textContent === '2 documents still to arrive'
      )
    );
    /* a second email asks only for what is missing */
    await p.click('#drSend');
    await p.waitForTimeout(300);
    const t2 = await p.evaluate(() => document.getElementById('drTxt').value);
    ok(
      nm + ': a second email lists only the documents still missing',
      /1\. Proof of address/.test(t2) &&
        /2\. Letter from your employer/.test(t2) &&
        !/Photo ID/.test(t2) &&
        !/payslips/.test(t2),
      t2
    );
    await p.evaluate(() => document.querySelector('#drOv [data-drclose]').click());
    /* untick and remove */
    await p.evaluate(() => document.querySelector('#drFs [data-drdel]').click());
    ok(
      nm + ': Remove takes a typed-in document off the list',
      await p.evaluate(() => !currentCase().docReq.some((x) => x.custom))
    );
    await p.uncheck('#drFs [data-drneed="id"]');
    ok(
      nm + ': unticking a needed document takes it off and forgets that it arrived',
      await p.evaluate(() => {
        const x = currentCase().docReq.find((y) => y.id === 'id');
        return !x || (!x.need && !x.got);
      })
    );
    /* everything received */
    await p.check('#drFs [data-drgot="poa"]');
    await p.click('#drSend');
    ok(
      nm + ': when everything has arrived it says so and opens nothing',
      await p.evaluate(
        () =>
          !document.getElementById('drOv') &&
          /All the documents you asked for have arrived/.test(document.body.innerText)
      )
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
