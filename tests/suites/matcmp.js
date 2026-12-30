const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const [nm, opt] of [
    ['pc', { viewport: { width: 1280, height: 900 }, acceptDownloads: true }],
    ['phone', { ...devices['iPhone 13'], acceptDownloads: true }]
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
      nm + ': with nothing on the list there is no compare button',
      await p.evaluate(() => !document.getElementById('prMatCmp'))
    );
    const add = async (id, vals) => {
      await p.selectOption('#prcSel', id);
      for (const [k, v] of Object.entries(vals)) await p.fill('#mc-' + k, String(v));
      await p.click('#prcAdd');
      await p.waitForTimeout(120);
    };
    await add('brick', { l: 10, h: 2.4 });
    await add('paint', { a: 40, c: 2 });
    await add('board', { a: 30 });
    await p.click('#prMatCmp');
    await p.waitForSelector('#cmpOv .cmpitem');
    const info = () =>
      p.evaluate(() => ({
        items: document.querySelectorAll('#cmpOv .cmpitem').length,
        inputs: document.querySelectorAll('#cmpOv input[data-cmp]').length,
        rows: [...document.querySelectorAll('#cmpOv .cmprow')].map((r) => r.innerText.replace(/\s+/g, ' ')),
        low: [...document.querySelectorAll('#cmpOv .cmprow.low')].length,
        note: !!document.querySelector('#cmpOv .cmpnote'),
        mix: (document.querySelector('#cmpOv .cmpmix') || {}).innerText || ''
      }));
    let i = await info();
    ok(
      nm + ': every item can be priced at four shops (3 items, 12 price boxes)',
      i.items === 3 && i.inputs === 12,
      JSON.stringify(i)
    );
    ok(
      nm + ': the four shops are named in the totals',
      ['Screwfix', 'Wickes', 'B&Q', 'Toolstation'].every((s, j) => i.rows[j].startsWith(s)),
      i.rows.join(' | ')
    );
    const guide = await p.evaluate(() => matTotal(projItems[0]));
    /* the app's own way of writing an amount (no pence on whole pounds) */
    const moneyIn = (n) => p.evaluate((x) => money(x), n);
    const gm = await moneyIn(guide);
    ok(
      nm + ': before any price is typed all four show the guide total and none is called lowest',
      i.rows.every((r) => r.includes(gm)) && i.low === 0 && i.note && i.mix === '',
      i.rows.join(' | ')
    );
    ok(
      nm + ': every price box shows the guide price as a hint, and star-marks it',
      await p.evaluate(
        () =>
          [...document.querySelectorAll('#cmpOv input[data-cmp]')].every(
            (x) => x.placeholder !== '' && x.value === ''
          ) && [...document.querySelectorAll('#cmpOv .cmplt')].every((x) => x.textContent.endsWith('*'))
      )
    );
    ok(
      nm + ': each item has links to the shops\u2019 own search pages',
      await p.evaluate(() => document.querySelectorAll('#cmpOv .cmpitem .prfind a').length === 12)
    );
    /* type a cheaper price for the bricks at Wickes and a dearer one at Screwfix */
    const m0 = await p.evaluate(() => ({
      q: projItems[0].materials[0].qty,
      p: projItems[0].materials[0].price
    }));
    await p.fill('#cmpOv input[data-cmp="0:wk"]', String(r2(m0.p - 0.05)));
    await p.fill('#cmpOv input[data-cmp="0:sf"]', String(r2(m0.p + 0.1)));
    function r2(n) {
      return Math.round(n * 100) / 100;
    }
    i = await info();
    const wk = r2(guide - m0.q * m0.p + m0.q * r2(m0.p - 0.05)),
      sf = r2(guide - m0.q * m0.p + m0.q * r2(m0.p + 0.1));
    const wkm = await moneyIn(wk),
      sfm = await moneyIn(sf);
    ok(
      nm + ': typing a price changes that shop\u2019s total straight away',
      i.rows[1].includes(wkm) && i.rows[0].includes(sfm),
      i.rows.slice(0, 2).join(' | ')
    );
    ok(
      nm + ': the cheapest shop is marked "lowest"',
      i.low === 1 && /lowest/.test(i.rows[1]),
      i.rows.join(' | ')
    );
    ok(
      nm + ': it says how many prices are still the guide (*)',
      /2 of 3 still guide price\*/.test(i.rows[1]) && /2 of 3/.test(i.rows[0]) && /3 of 3/.test(i.rows[2]),
      i.rows.join(' | ')
    );
    ok(
      nm + ': it shows the total for buying each item where it is cheapest',
      /Buying each item where it is cheapest/.test(i.mix) && i.mix.includes(wkm),
      i.mix
    );
    ok(
      nm + ': the line under the box drops the star once the price is typed',
      await p.evaluate(
        () =>
          !document.querySelector('#cmpOv [data-cmplt="0:wk"]').textContent.endsWith('*') &&
          document.querySelector('#cmpOv [data-cmplt="0:bq"]').textContent.endsWith('*')
      )
    );
    /* clearing a price goes back to the guide */
    await p.fill('#cmpOv input[data-cmp="0:sf"]', '');
    i = await info();
    ok(
      nm + ': clearing a box goes back to the guide price',
      i.rows[0].includes(gm) && (await p.evaluate(() => !projItems[0].materials[0].sp.sf)),
      i.rows[0]
    );
    /* the PDF */
    const pdf = await p.evaluate(() => {
      const u = matCmpPdf(pjSubj(prId));
      let s = '';
      for (let k = 0; k < u.length; k++) s += String.fromCharCode(u[k]);
      return s;
    });
    ok(nm + ': the PDF is a real PDF', pdf.startsWith('%PDF-') && pdf.includes('%%EOF'));
    ok(
      nm + ': the PDF names the project and all four shops',
      ['Kitchen extension', 'Screwfix', 'Wickes', 'B&Q', 'Toolstation', 'Materials price comparison'].every(
        (s) => pdf.includes(s.replace(/&/g, '&'))
      ),
      'missing'
    );
    ok(
      nm + ': the PDF shows every item and each shop\u2019s total',
      pdf.includes(
        '243' + wk.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      ),
      'no total'
    );
    ok(
      nm + ': the PDF explains the star and says these are not quotes',
      pdf.includes('Guide price') && pdf.includes('not quotes')
    );
    const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await p.click('#cmpOv [data-cmppdf="dl"]');
    const d = await dl;
    ok(
      nm + ': Download PDF saves a file named after the project',
      d && /^Materials-Kitchen-extension\.pdf$/.test(d.suggestedFilename()),
      d && d.suggestedFilename()
    );
    if (d) await d.saveAs('/tmp/claude-0/s/742327030747/scratchpad/matcmp-' + nm + '.pdf');
    /* kept with the project */
    await p.click('#cmpOv [data-cmpclose]');
    await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('#prOv [data-prclose]').click());
    await p.evaluate(() => document.querySelector('[data-propen]').click());
    await p.waitForTimeout(300);
    await p.click('#prMatCmp');
    await p.waitForSelector('#cmpOv .cmpitem');
    ok(
      nm + ': the typed prices are still there when it is opened again',
      await p.evaluate(() => document.querySelector('#cmpOv input[data-cmp="0:wk"]').value !== '')
    );
    ok(
      nm + ': no sideways scroll and nothing wider than the window',
      await p.evaluate(() => {
        const o = document.querySelector('#cmpOv .mkpanel') || document.getElementById('cmpOv');
        return (
          o.scrollWidth <= o.clientWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1
        );
      })
    );
    ok(
      nm + ': every price box has a name for screen readers and is big enough to tap',
      await p.evaluate(
        (phone) =>
          [...document.querySelectorAll('#cmpOv input[data-cmp], #cmpOv button')].every((e) => {
            const r = e.getBoundingClientRect();
            return (
              (!phone || r.height >= 40) &&
              (e.tagName === 'BUTTON' || (e.labels && e.labels[0] && e.labels[0].textContent.trim()))
            );
          }),
        nm === 'phone'
      )
    );
    await p.screenshot({ path: '/tmp/claude-0/s/742327030747/scratchpad/matcmp-' + nm + '.png' });
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
