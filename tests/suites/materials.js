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
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-prnew]').click());
    await p.waitForTimeout(400);
    await p.fill('#prOv input[data-f="name"]', 'Kitchen extension');
    ok(
      nm + ': a project has a Materials section with the job picker',
      await p.evaluate(
        () =>
          !!document.getElementById('prMat') &&
          !!document.getElementById('prcSel') &&
          document.querySelectorAll('#prcSel option').length === 8
      )
    );
    const add = async (id, vals) => {
      await p.selectOption('#prcSel', id);
      for (const [k, v] of Object.entries(vals)) await p.fill('#mc-' + k, String(v));
      await p.click('#prcAdd');
      await p.waitForTimeout(120);
    };
    const mats = () => p.evaluate(() => projItems[0].materials.map((m) => m.qty + ' ' + m.unit));
    await add('brick', { l: 10, h: 2.4 });
    await add('block', { l: 5, h: 2.4 });
    await add('board', { a: 30 });
    await add('paint', { a: 40, c: 2 });
    await add('tiles', { a: 8 });
    await add('floor', { a: 20 });
    await add('concrete', { l: 4, w: 3, t: 100 });
    await add('loft', { a: 30, y: 2, r: 8 });
    const m = await mats();
    ok(
      nm + ': a brick wall 10 m by 2.4 m needs 1512 bricks (60 a m² plus 5% spare)',
      m[0] === '1512 bricks',
      m[0]
    );
    ok(nm + ': a block wall 5 m by 2.4 m needs 126 blocks', m[1] === '126 blocks', m[1]);
    ok(nm + ': 30 m² of plasterboard is 12 sheets (2.88 m² each plus 10% spare)', m[2] === '12 sheets', m[2]);
    ok(nm + ': 40 m² with 2 coats is 7 litres of paint', m[3] === '7 litres', m[3]);
    ok(
      nm + ': 8 m² of tiling gives 8.8 m² of tiles, 2 bags of adhesive and 1 of grout',
      m[4] === '8.8 m²' && m[5] === '2 bags' && m[6] === '1 bags',
      m.slice(4, 7).join(' | ')
    );
    ok(
      nm + ': 20 m² of laminate is 21.6 m² with 20 m² of underlay',
      m[7] === '21.6 m²' && m[8] === '20 m²',
      m.slice(7, 9).join(' | ')
    );
    ok(nm + ': a 4 m by 3 m slab 100 mm thick is 1.26 m³ of concrete', m[9] === '1.26 m³', m[9]);
    ok(nm + ': 30 m² of loft with 2 layers on 8 m² rolls is 8 rolls', m[10] === '8 rolls', m[10]);
    const tot = await p.evaluate(() => document.getElementById('prMatTot').innerText);
    ok(nm + ': the estimated total adds up (£2,607)', /£2,607/.test(tot), tot);
    /* changing a price or a quantity changes the totals straight away */
    await p.fill('#prOv input[data-pr="materials"][data-f="price"]', '1');
    await p.waitForTimeout(150);
    ok(
      nm + ': changing a price updates that line and the total',
      await p.evaluate(
        () =>
          document.querySelector('[data-prlt="0"]').textContent === '£1,512' &&
          /£2,985/.test(document.getElementById('prMatTot').innerText)
      ),
      await p.evaluate(() => document.getElementById('prMatTot').innerText)
    );
    /* merchant links */
    const links = await p.evaluate(() => [...document.querySelectorAll('#prMat .prfind')][0].innerHTML);
    ok(
      nm + ': each item links to merchants search pages, opening in a new tab',
      /screwfix\.com\/search\?search=Facing%20bricks/.test(links) &&
        /wickes\.co\.uk/.test(links) &&
        /diy\.com/.test(links) &&
        /toolstation\.com/.test(links) &&
        (links.match(/target="_blank"/g) || []).length === 4 &&
        (links.match(/rel="noopener"/g) || []).length === 4,
      links
    );
    /* a number is needed */
    await p.selectOption('#prcSel', 'paint');
    await p.fill('#mc-a', '0');
    const before = (await mats()).length;
    await p.click('#prcAdd');
    ok(
      nm + ': a size of zero adds nothing and asks for a number',
      (await mats()).length === before &&
        (await p.evaluate(() => /Fill in every size/.test(document.body.innerText)))
    );
    /* add to costs */
    await p.click('#prMatCost');
    await p.waitForTimeout(250);
    ok(
      nm + ': Add to Costs puts the estimate in as a quote that is not counted until accepted',
      await p.evaluate(() => {
        const c = projItems[0].costs.find((x) => /Materials/.test(x.what));
        return (
          !!c &&
          c.st === 'quote' &&
          c.amt === 2985 &&
          /Quotes not accepted yet: £2,985/.test(document.getElementById('prSum').innerText)
        );
      }),
      await p.evaluate(() => document.getElementById('prSum').innerText)
    );
    /* manual item and remove */
    await p.click('#prOv [data-pradd="materials"]');
    await p.waitForTimeout(150);
    ok(
      nm + ': an item can be added by hand',
      await p.evaluate((n) => projItems[0].materials.length === n + 1, before)
    );
    await p.evaluate(() => document.querySelector('#prOv [data-prdel^="materials:"]').click());
    await p.waitForTimeout(150);
    ok(nm + ': an item can be removed', await p.evaluate((n) => projItems[0].materials.length === n, before));
    /* saved with the project */
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.evaluate(() => document.querySelector('[data-propen]').click());
    await p.waitForTimeout(300);
    ok(
      nm + ': the list is still there when the project is opened again',
      await p.evaluate(
        () =>
          document.querySelectorAll('#prMat .prmat').length === projItems[0].materials.length &&
          projItems[0].materials.length > 5
      )
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
