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
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    await p.evaluate(() => {
      view = 'assets';
      render();
    });
    await p.waitForTimeout(500);
    ok(
      nm + ': the Properties page has a Projects section with an Add a project button',
      await p.evaluate(
        () => !!document.getElementById('asHP') && !!document.querySelector('#asHP ~ .add [data-prnew]')
      )
    );
    /* the Where list offers only My home and the landlord's own rentals, never another trade's clients */
    const wh = await p.evaluate(() => {
      const base = casesAll.filter((c) => trOf(c) === 'landlord')[0];
      casesAll = casesAll.concat([
        Object.assign({}, base, {
          id: 'zz-mort',
          tr: 'mortgage',
          propertyAddress: '99 Client Street, Walsall, WS1 1AA'
        })
      ]);
      const o = pjWhereOpts().map((x) => x[1]);
      const keep = pjWhereOpts('zz-mort').map((x) => x[1]);
      return {
        o,
        keep,
        rentals: casesAll.filter((c) => trOf(c) === 'landlord' && c.stage !== 'lost').length
      };
    });
    ok(
      nm + ': a mortgage client\u2019s property address is not offered',
      !wh.o.some((x) => /99 Client Street/.test(x)),
      wh.o.join(' | ')
    );
    ok(
      nm + ': the landlord\u2019s own rentals are offered, with My home and Not linked',
      wh.o.length >= 3 && wh.o[0] === 'Not linked to a place' && /^My home/.test(wh.o[1]),
      wh.o.join(' | ')
    );
    ok(
      nm + ': a project already linked to another place keeps showing it',
      wh.keep.some((x) => /99 Client Street/.test(x))
    );
    /* pressing Add and closing without typing leaves nothing behind */
    await p.evaluate(() => document.querySelector('#asHP ~ .add [data-prnew]').click());
    await p.waitForTimeout(400);
    ok(
      nm + ': Add a project opens the project window with the usual steps ready',
      await p.evaluate(
        () => !!document.getElementById('prOv') && document.querySelectorAll('#prOv .prstep').length === 8
      )
    );
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.waitForTimeout(300);
    ok(
      nm + ': an empty project is not kept when the window is closed',
      await p.evaluate(() => projItems.length === 0 && !document.getElementById('prOv'))
    );
    /* a real project */
    await p.evaluate(() => document.querySelector('#asHP ~ .add [data-prnew]').click());
    await p.waitForTimeout(400);
    await p.fill('#prOv input[data-f="name"]', 'Kitchen extension');
    await p.fill('#prOv input[data-f="budget"]', '18000');
    await p.click('#prOv [data-pradd="costs"]');
    await p.fill('#prOv input[data-f="amt"]', '6000');
    await p.selectOption('#prOv select[data-f="st"]', 'paid');
    await p.click('#prOv [data-pradd="costs"]');
    await p.locator('#prOv input[data-f="amt"]').nth(1).fill('4200');
    await p.locator('#prOv select[data-f="st"]').nth(1).selectOption('due');
    await p.click('#prOv [data-pradd="costs"]');
    await p.locator('#prOv input[data-f="amt"]').nth(2).fill('900');
    const sum = await p.evaluate(() => document.getElementById('prSum').innerText.replace(/\s+/g, ' '));
    ok(
      nm + ': the totals add up (paid 6,000, still to pay 4,200, left 7,800, a 900 quote is not counted)',
      /Agreed or paid £10,200/.test(sum) &&
        /Paid so far £6,000/.test(sum) &&
        /Still to pay £4,200/.test(sum) &&
        /Left in budget £7,800/.test(sum) &&
        /Quotes not accepted yet: £900/.test(sum),
      sum
    );
    await p.fill('#prOv input[data-f="budget"]', '9000');
    const over = await p.evaluate(() => document.getElementById('prSum').innerText.replace(/\s+/g, ' '));
    ok(
      nm + ': when the cost is above the budget it says by how much',
      /Over budget by £1,200/.test(over),
      over
    );
    ok(
      nm + ': a home project does not ask for repair or improvement',
      await p.evaluate(() => !document.querySelector('#prOv select[data-f="kind"]'))
    );
    /* people, steps */
    await p.click('#prOv [data-pradd="people"]');
    await p.fill('#prOv input[data-pr="people"][data-f="name"]', 'Sam the builder');
    await p.fill('#prOv input[data-pr="people"][data-f="phone"]', '07700 900123');
    await p.locator('#prOv input[data-pr="steps"][data-f="done"]').first().check();
    await p.waitForTimeout(900);
    ok(
      nm + ': a ticked step stays ticked and the next step is shown on the list',
      await p.evaluate(
        () =>
          projItems[0].steps[0].done === true &&
          /Next: Check if you need planning permission/.test(pjRowHtml(projItems[0]))
      )
    );
    ok(
      nm + ': a phone number gets a Call link',
      await p.evaluate(() => !!document.querySelector('#prOv a[href="tel:07700900123"]'))
    );
    /* saved */
    ok(
      nm + ': everything is saved without pressing anything',
      await p.evaluate(
        () =>
          projItems.length === 1 &&
          projItems[0].name === 'Kitchen extension' &&
          projItems[0].costs.length === 3 &&
          projItems[0].people[0].name === 'Sam the builder' &&
          +projItems[0].budget === 9000
      )
    );
    /* documents use the same file storage as cars and the home */
    await p.evaluate(() => document.querySelector('#prOv [data-dsopen]').click());
    await p.waitForTimeout(400);
    const ds = await p.evaluate(() =>
      document.getElementById('dsOv') ? document.getElementById('dsOv').innerText : ''
    );
    ok(
      nm + ': Add a document or photo opens the document list for the project',
      /Project · Kitchen extension/.test(ds) && /Quote/.test(ds) && /Completion certificate/.test(ds),
      ds.slice(0, 120)
    );
    await p.evaluate(() => document.querySelector('[data-dsclose]').click());
    ok(
      nm + ': a document saved against the project shows in its window',
      await p.evaluate(() => {
        dsPatch('__proj:' + projItems[0].id, {
          files: [
            {
              id: 'f1',
              k: 'quote',
              name: 'Quote A.pdf',
              url: 'https://example.invalid/a',
              fid: 'x',
              at: Date.now()
            }
          ]
        });
        return /Quote A\.pdf/.test(document.getElementById('prDocs').innerText);
      })
    );
    /* the list outside */
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.waitForTimeout(500);
    const row = await p.evaluate(() =>
      document.getElementById('asHP').parentElement.innerText.replace(/\s+/g, ' ')
    );
    ok(
      nm + ': the Properties page lists it with the money and the place',
      /Kitchen extension/.test(row) && /£10,200 of £9,000/.test(row) && /My home/.test(row),
      row
    );
    /* reopening shows what was typed */
    await p.evaluate(() => document.querySelector('[data-propen]').click());
    await p.waitForTimeout(300);
    ok(
      nm + ': opening it again shows the same details',
      await p.evaluate(
        () =>
          document.querySelector('#prOv input[data-f="name"]').value === 'Kitchen extension' &&
          document.querySelectorAll('#prOv input[data-f="amt"]').length === 3
      )
    );
    /* a rental property: the project is on its record, with repair or improvement */
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.evaluate(() => openDrawer(casesAll[0].id));
    await p.waitForTimeout(900);
    ok(
      nm + ': a rental property record has a Projects box (folded away at first)',
      await p.evaluate(
        () =>
          !!document.getElementById('pjFs') &&
          document.getElementById('pjFs').classList.contains('col-closed')
      )
    );
    await p.evaluate(() => {
      const f = document.getElementById('pjFs');
      const bt = f.querySelector('[data-coltoggle]');
      if (f.classList.contains('col-closed')) bt.click();
    });
    await p.evaluate(() => document.querySelector('#pjFs [data-prnew]').click());
    await p.waitForTimeout(400);
    ok(
      nm + ': a project started there is for that property and asks for repair or improvement',
      await p.evaluate(
        () =>
          /Example Road/.test(
            document.querySelector('#prOv select[data-f="where"]').selectedOptions[0].text
          ) && !!document.querySelector('#prOv [data-pradd="costs"]')
      )
    );
    await p.fill('#prOv input[data-f="name"]', 'Loft conversion');
    await p.click('#prOv [data-pradd="costs"]');
    ok(
      nm + ': a cost on a rental has the Type of cost choice',
      await p.evaluate(() => !!document.querySelector('#prOv select[data-f="kind"]'))
    );
    await p.fill('#prOv input[data-f="amt"]', '3000');
    await p.selectOption('#prOv select[data-f="st"]', 'paid');
    await p.selectOption('#prOv select[data-f="kind"]', 'improve');
    await p.waitForTimeout(300);
    ok(
      nm + ': improvements are totalled with a note that the accountant decides',
      await p.evaluate(
        () =>
          /Improvements £3,000/.test(document.getElementById('prSum').innerText) &&
          /accountant decides/.test(document.getElementById('prSum').innerText)
      )
    );
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.waitForTimeout(400);
    ok(
      nm + ': the record lists it and counts it',
      await p.evaluate(
        () =>
          /Loft conversion/.test(document.getElementById('pjBody').innerText) &&
          document.getElementById('pjSum').textContent === '1'
      )
    );
    /* deleting asks twice */
    await p.evaluate(() => document.querySelector('#pjBody [data-propen]').click());
    await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#prOv [data-prdelp]').click());
    ok(
      nm + ': Delete this project asks again before deleting',
      await p.evaluate(
        () =>
          projItems.length === 2 && /Delete\?/.test(document.querySelector('#prOv [data-prdelp]').textContent)
      )
    );
    await p.evaluate(() => document.querySelector('#prOv [data-prdelp]').click());
    await p.waitForTimeout(300);
    ok(
      nm + ': the second press deletes it',
      await p.evaluate(() => projItems.length === 1 && !document.getElementById('prOv'))
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
