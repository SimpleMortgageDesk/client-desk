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
      localStorage.setItem(
        'cd.profile',
        JSON.stringify({ name: 'Test Adviser', phone: '447700900123', email: 'adviser@example.com' })
      );
      openDrawer(casesAll[0].id);
    });
    await p.waitForTimeout(900);
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      const c = currentCase();
      c.applicants = c.applicants.slice(0, 1).concat([{ name: 'B. Tester', email: 'b.tester@example.com' }]);
      patch(c.id, { applicants: c.applicants });
    });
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
    await p.evaluate(() => document.querySelectorAll('#drFs details.drgrp')[5].setAttribute('open', ''));
    await p.check('#drFs [data-drneed="credit"]');
    ok(
      nm + ': ticking a document makes it needed and shows a Received box',
      await p.evaluate(
        () =>
          !!document.querySelector('#drFs [data-drgot="pay"]') &&
          document.getElementById('drOut').textContent === '4 documents still to arrive'
      )
    );
    ok(
      nm + ': what is ticked is saved on the case',
      await p.evaluate(() => currentCase().docReq.filter((x) => x.need).length === 4)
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
      nm + ': the email lists exactly the five documents asked for, numbered',
      /1\. Photo ID/.test(txt) &&
        /2\. Proof of address/.test(txt) &&
        /3\. Last 3 months of payslips/.test(txt) &&
        /4\. Free credit report/.test(txt) &&
        /5\. Letter from your employer/.test(txt) &&
        !/6\./.test(txt),
      txt
    );
    ok(
      nm +
        ': the message is friendly: it thanks them, greets both by first name and is signed by the adviser',
      /^Hi \S+ and \S+,/.test(txt) &&
        /Thank you for getting in touch with me about your mortgage/.test(txt) &&
        /Kind regards,\nTest Adviser/.test(txt),
      txt.slice(0, 200)
    );
    ok(
      nm + ': a job title and business name with the same words show only once in the signature',
      await p.evaluate(() => {
        const keep = localStorage.getItem('cd.profile');
        localStorage.setItem(
          'cd.profile',
          JSON.stringify({
            name: 'Test Adviser',
            role: 'Mortgage adviser',
            biz: 'Mortgage Adviser',
            phone: '447700900123',
            email: 'adviser@example.com'
          })
        );
        const m = drMsg(['A.'], [{ id: 'id', n: 'Photo ID' }], '', false);
        localStorage.setItem('cd.profile', keep);
        return (m.match(/mortgage adviser/gi) || []).length === 1;
      })
    );
    ok(
      nm + ': the signature carries the phone number from the profile',
      /Mobile: 07700900123/.test(txt),
      txt.slice(-160)
    );
    ok(
      nm + ': it can go to both applicants (the default) or to one of them',
      await p.evaluate(() => {
        const o = [...document.querySelectorAll('#drTo option')].map((x) => x.textContent);
        return o.length === 3 && /^Both of them/.test(o[0]) && /Only /.test(o[1]);
      })
    );
    ok(
      nm + ': with no credit link saved the credit report is listed but no link is made up',
      !/https:/.test(txt) && /4\. Free credit report/.test(txt) && !/use the link below/.test(txt)
    );
    await p.fill('#drCl', 'not a link');
    await p.evaluate(() =>
      document.getElementById('drCl').dispatchEvent(new Event('change', { bubbles: true }))
    );
    ok(nm + ': something that is not a web link is refused', await p.evaluate(() => !drCfg.creditLink));
    await p.fill('#drCl', 'https://example.invalid/credit/abc/');
    await p.evaluate(() =>
      document.getElementById('drCl').dispatchEvent(new Event('change', { bubbles: true }))
    );
    const t3 = await p.evaluate(() => document.getElementById('drTxt').value);
    ok(
      nm + ': a saved credit report link goes into the message (for each of them) and is kept for next time',
      /please each use the link below/.test(t3) &&
        /https:\/\/example\.invalid\/credit\/abc\//.test(t3) &&
        /4\. Free credit report[^\n]*\(use the link below\)/.test(t3) &&
        (await p.evaluate(() => drCfg.creditLink === 'https://example.invalid/credit/abc/')),
      t3
    );
    ok(
      nm + ': the MySimpleDesk line is off unless ticked',
      await p.evaluate(
        () =>
          !document.getElementById('drFoot').checked &&
          !/mysimpledesk\.co\.uk/i.test(document.getElementById('drTxt').value)
      )
    );
    await p.check('#drFoot');
    const t5 = await p.evaluate(() => document.getElementById('drTxt').value);
    ok(
      nm + ': ticking it adds the line and link at the very end, and the choice is remembered',
      /\n--\nPowered by MySimpleDesk: a simple diary and file organiser for home and work\nhttps:\/\/mysimpledesk\.co\.uk$/.test(
        t5
      ) && (await p.evaluate(() => drCfg.footer === true)),
      t5.slice(-140)
    );
    await p.uncheck('#drFoot');
    ok(
      nm + ': unticking takes it off again',
      await p.evaluate(
        () => !/mysimpledesk\.co\.uk/i.test(document.getElementById('drTxt').value) && drCfg.footer === false
      )
    );
    await p.selectOption('#drTo', '1');
    const t4 = await p.evaluate(() => document.getElementById('drTxt').value);
    ok(
      nm + ': choosing one person addresses only them',
      /^Hi B\.?\s?,|^Hi \S+,/.test(t4) &&
        !/ and \S+,\n/.test(t4.split('\n')[0]) &&
        /please use the link below/.test(t4),
      t4.slice(0, 60)
    );
    await p.selectOption('#drTo', 'all');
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
      nm + ': the email app opens to both applicants with the subject and the edited message',
      /^mailto:a\.sample@example\.com,b\.tester@example\.com\?subject=Your mortgage: the documents I need&body=Hi /.test(
        mail
      ) &&
        /P\.S\. Test line/.test(mail) &&
        /5\. Letter from your employer/.test(mail),
      mail.slice(0, 160)
    );
    ok(
      nm + ': opening the email app marks the five as asked for today and adds a note to the case',
      await p.evaluate(
        () =>
          currentCase().docReq.filter((x) => x.sent).length === 5 &&
          currentCase().notes.some((n) =>
            /Asked for documents \(email, to 2 people\): 5 documents/.test(n.text)
          )
      )
    );
    ok(
      nm + ': each row now says when it was asked',
      await p.evaluate(() => document.querySelectorAll('#drFs .drst .chip').length === 5)
    );
    /* received */
    await p.check('#drFs [data-drgot="id"]');
    await p.check('#drFs [data-drgot="pay"]');
    ok(
      nm + ': ticking Received shows the date and the count',
      await p.evaluate(
        () =>
          /2 of 5 received/.test(document.getElementById('drSum').textContent) &&
          /Received/.test(document.querySelector('#drFs [data-drgot="id"]').closest('.drrow').innerText) &&
          document.getElementById('drOut').textContent === '3 documents still to arrive'
      )
    );
    /* a second email asks only for what is missing */
    await p.click('#drSend');
    await p.waitForTimeout(300);
    const t2 = await p.evaluate(() => document.getElementById('drTxt').value);
    ok(
      nm + ': a second email lists only the documents still missing',
      /1\. Proof of address/.test(t2) &&
        /2\. Free credit report/.test(t2) &&
        /3\. Letter from your employer/.test(t2) &&
        !/Photo ID/.test(t2) &&
        !/payslips/.test(t2),
      t2
    );
    ok(
      nm + ': a short list shows no "message is long" note',
      await p.evaluate(() => document.getElementById('drLong').hidden === true)
    );
    await p.evaluate(() => document.querySelector('#drOv [data-drclose]').click());
    /* a very long list: the note appears, and goes when the message is made short */
    await p.evaluate(() => {
      window.__keepReq = JSON.stringify(currentCase().docReq);
      const all = [];
      DR_LIST.forEach((g) =>
        g[1].forEach((x) => all.push({ id: x[0], n: x[1], need: true, got: 0, sent: 0 }))
      );
      for (let i = 0; i < 6; i++)
        all.push({
          id: 'z' + i,
          n: 'Letter from your employer about the contract and the start date ' + i,
          need: true,
          got: 0,
          sent: 0,
          custom: true
        });
      drSave(currentCase(), all);
    });
    await p.click('#drSend');
    await p.waitForTimeout(300);
    ok(
      nm + ': a very long list shows the "message is long, use Copy the message" note',
      await p.evaluate(
        () =>
          document.getElementById('drLong').hidden === false &&
          /Copy the message/.test(document.getElementById('drLong').innerText)
      )
    );
    await p.evaluate(() => {
      const t = document.getElementById('drTxt');
      t.value = 'Short message';
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    ok(
      nm + ': the note goes away when the message is made short',
      await p.evaluate(() => document.getElementById('drLong').hidden === true)
    );
    await p.evaluate(() => document.querySelector('#drOv [data-drclose]').click());
    await p.evaluate(() => drSave(currentCase(), JSON.parse(window.__keepReq)));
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
    await p.check('#drFs [data-drgot="credit"]');
    await p.click('#drSend');
    ok(
      nm + ': when everything has arrived it says so and opens nothing',
      await p.evaluate(
        () =>
          !document.getElementById('drOv') &&
          /All the documents you asked for have arrived/.test(document.body.innerText)
      )
    );
    /* the credit report link is asked for in the section, next to the tick */
    ok(
      nm + ': the link box sits in the section, under the Free credit report tick, with the saved link in it',
      await p.evaluate(() => {
        const box = document.getElementById('drLinkIn');
        const row = document.querySelector('#drFs [data-drneed="credit"]').closest('.drrow');
        return (
          !!box &&
          row.nextElementSibling === box.closest('.drlink') &&
          box.value === 'https://example.invalid/credit/abc/'
        );
      })
    );
    await p.fill('#drLinkIn', 'not a link');
    await p.evaluate(() =>
      document.getElementById('drLinkIn').dispatchEvent(new Event('change', { bubbles: true }))
    );
    ok(
      nm + ': something that is not a web link is not saved from here either',
      await p.evaluate(() => drCfg.creditLink === 'https://example.invalid/credit/abc/')
    );
    await p.fill('#drLinkIn', 'https://example.invalid/new-link/');
    await p.evaluate(() =>
      document.getElementById('drLinkIn').dispatchEvent(new Event('change', { bubbles: true }))
    );
    ok(
      nm + ': a link typed here is saved',
      await p.evaluate(() => drCfg.creditLink === 'https://example.invalid/new-link/')
    );
    await p.uncheck('#drFs [data-drgot="credit"]');
    await p.click('#drSend');
    await p.waitForTimeout(300);
    ok(
      nm + ': the email window already has it, and the message uses it',
      await p.evaluate(
        () =>
          document.getElementById('drCl').value === 'https://example.invalid/new-link/' &&
          /https:\/\/example\.invalid\/new-link\//.test(document.getElementById('drTxt').value)
      )
    );
    await p.evaluate(() => document.querySelector('#drOv [data-drclose]').click());
    await p.uncheck('#drFs [data-drneed="credit"]');
    ok(
      nm + ': with the credit report not needed the link box is not shown',
      await p.evaluate(() => !document.getElementById('drLinkIn'))
    );
    /* a late copy of the settings from storage must not wipe what was just saved */
    await p.evaluate(() => drCfgSave({ creditLink: 'https://example.invalid/kept/' }));
    await p.evaluate(() => setCol.doc('docreq').set({ creditLink: 'https://example.invalid/old/' }));
    await p.waitForTimeout(500);
    ok(
      nm + ': a link just saved is not wiped by an older copy of the settings arriving afterwards',
      await p.evaluate(() => drCfg.creditLink === 'https://example.invalid/kept/'),
      await p.evaluate(() => drCfg.creditLink)
    );
    /* but a change made on another device is taken up once nothing was saved here for a few seconds */
    await p.evaluate(() => {
      drCfgAt = 0;
      return setCol.doc('docreq').set({ creditLink: 'https://example.invalid/other-device/' });
    });
    await p.waitForTimeout(500);
    ok(
      nm + ': a change made elsewhere is still picked up later',
      await p.evaluate(() => drCfg.creditLink === 'https://example.invalid/other-device/'),
      await p.evaluate(() => drCfg.creditLink)
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
