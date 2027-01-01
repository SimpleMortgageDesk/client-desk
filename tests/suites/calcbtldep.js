/* The buy to let page's two tabs: the Buy to let calculator and the Buy to let deposit calculator, each with a Simple calculator and an Advanced calculator.
   The deposit sums (against figures worked out by hand), both tabs on a computer and a phone, the buttons and the keys, and the address ending #deposit. */
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const near = (a, x, e) => Math.abs(a - x) <= (e || 0.005);
  const BASE = 'http://localhost:8766';
  const ROOT = path.resolve(__dirname, '..', '..');
  const money0 = (x) => '£' + x.toLocaleString('en-GB', { maximumFractionDigits: 0 });
  /* England stamp duty on an additional property, worked out here by hand: the bands, then 5% more on the whole price */
  const byHand = (price, pct) => {
    const bands = [
      [125000, 0],
      [250000, 2],
      [925000, 5],
      [1500000, 10],
      [Infinity, 12]
    ];
    let tax = 0,
      from = 0;
    for (const [to, r] of bands) {
      if (price > from) tax += ((Math.min(price, to) - from) * r) / 100;
      from = to;
    }
    tax += (price * 5) / 100;
    return { dep: (price * pct) / 100, stamp: tax, total: (price * pct) / 100 + tax + 3000 };
  };

  /* 1. the sums */
  {
    const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(500);
    const dep = (o) =>
      p.evaluate(
        (x) =>
          SITECALC.btlDeposit(
            Object.assign(
              {
                price: 200000,
                pct: 25,
                country: 'eng',
                buyer: 'extra',
                legal: 2000,
                adviser: 700,
                valuation: 300
              },
              x
            )
          ),
        o
      );
    const A = await dep({});
    ok(
      'deposit sums: £200,000 at 25% is a £50,000 deposit, £11,500 stamp duty and £3,000 of fees: £64,500 in all, borrowing £150,000',
      near(A.dep, 50000) &&
        near(A.stamp, 11500) &&
        near(A.buy, 3000) &&
        near(A.funds, 64500) &&
        near(A.loan, 150000),
      JSON.stringify(A)
    );
    const B = await dep({ buyOther: 999 });
    ok(
      'deposit sums: other costs of £999 are added (£3,999 of costs, £65,499 in all)',
      near(B.buy, 3999) && near(B.funds, 65499),
      JSON.stringify(B)
    );
    const C = await dep({ pct: 100 });
    ok(
      'deposit sums: a 100% deposit is the whole price, no loan, £214,500 in all',
      near(C.dep, 200000) && near(C.loan, 0) && near(C.funds, 214500),
      JSON.stringify(C)
    );
    const same = await p.evaluate(() => {
      let bad = '';
      for (const country of ['eng', 'sco', 'wal'])
        for (const buyer of ['extra', 'company', 'std'])
          for (const price of [39999, 60000, 200000, 350000, 925000, 1600000]) {
            const o = { price, country, buyer, legal: 2000, adviser: 700, valuation: 300, buyOther: 111 };
            const d = SITECALC.btlDeposit(Object.assign({ pct: 25 }, o));
            const t = SITECALC.sdTotal(SITECALC.sdBands(price, buyer, false, country));
            const c = SITECALC.btlCalc(
              Object.assign({ dep: price / 4, rent: 1000, rate: 5, kind: 'io', cover: 125, test: NaN }, o)
            );
            if (
              Math.abs(d.stamp - t) > 1e-6 ||
              Math.abs(d.funds - c.funds) > 1e-6 ||
              Math.abs(d.stamp - c.stamp) > 1e-6
            )
              bad += country + '/' + buyer + '/' + price + ' ';
          }
      return bad;
    });
    ok(
      'deposit sums: the stamp duty is the stamp duty calculator’s own sum for all 54 combinations of country, buyer and price, and the total funds match the buy to let calculator’s',
      same === '',
      same
    );
    const E = await dep({ price: 450000, pct: 15 });
    const h = byHand(450000, 15);
    ok(
      'deposit sums: £450,000 at 15% worked out by hand: deposit £' +
        h.dep +
        ', stamp duty £' +
        h.stamp +
        ', £' +
        h.total +
        ' in all',
      near(E.dep, h.dep) && near(E.stamp, h.stamp) && near(E.funds, h.total),
      JSON.stringify([E, h])
    );
    await p.context().close();
  }

  /* 2. the page on a computer and a phone */
  for (const [mode, o] of [
    ['desk', { viewport: { width: 1280, height: 900 } }],
    ['phone', { ...devices['iPhone SE'] }]
  ]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...o });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/cloudflare|Failed to load resource/.test(m.text())) er.push(m.text());
    });
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(600);
    const out = () => p.evaluate(() => document.querySelector('#out').innerText.replace(/\s+/g, ' '));
    const fill = async (o2) => {
      for (const k of Object.keys(o2)) {
        if (k === 'kind' || k === 'country' || k === 'buyer') await p.selectOption('#' + k, o2[k]);
        else if (k === 'nonres') await p.setChecked('#nonres', !!o2[k]);
        else await p.fill('#' + k, String(o2[k]));
      }
      await p.waitForTimeout(150);
    };
    const shown = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('form.fields input, form.fields select')]
          .filter((e) => e.offsetParent !== null)
          .map((e) => e.id)
          .join()
      );
    const sel = () =>
      p.evaluate(() =>
        [document.getElementById('tabBtl'), document.getElementById('tabDep')]
          .map((t) => t.getAttribute('aria-selected'))
          .join()
      );
    const pressed = () =>
      p.evaluate(() =>
        [document.getElementById('modeSimple'), document.getElementById('modeAdv')]
          .map((x) => x.getAttribute('aria-pressed'))
          .join()
      );
    const hash = () => p.evaluate(() => location.hash);

    /* the buttons */
    const names = await p.evaluate(() => ({
      tabs: [...document.querySelectorAll('.tabbar [role="tab"]')].map((t) => t.textContent.trim()),
      modes: [...document.querySelectorAll('.modebar button')].map((t) => t.textContent.trim()),
      list: !!document.querySelector('.tabbar[role="tablist"]')
    }));
    ok(
      mode +
        ': the tabs are Buy to let calculator and Buy to let deposit calculator, and the versions are Simple calculator and Advanced calculator',
      names.list &&
        names.tabs.join('|') === 'Buy to let calculator|Buy to let deposit calculator' &&
        names.modes.join('|') === 'Simple calculator|Advanced calculator',
      JSON.stringify(names)
    );
    ok(
      mode +
        ': it starts on the Buy to let calculator tab in the Simple calculator, with the other tab out of the tab order',
      (await sel()) === 'true,false' &&
        (await pressed()) === 'true,false' &&
        (await shown()) === 'price,dep,rent,rate' &&
        (await p.evaluate(() => document.getElementById('tabDep').tabIndex)) === -1 &&
        (await p.evaluate(() => document.getElementById('tabBtl').tabIndex)) === 0 &&
        (await p.evaluate(() => document.body.getAttribute('data-tab'))) === 'btl'
    );
    ok(
      mode + ': the tab buttons are real buttons at least 44 pixels tall that fit the screen',
      await p.evaluate(() => {
        const bs = [...document.querySelectorAll('.tabbar button')];
        return (
          bs.length === 2 &&
          bs.every(
            (x) =>
              x.tagName === 'BUTTON' &&
              x.getBoundingClientRect().height >= 44 &&
              x.getBoundingClientRect().left >= 0 &&
              x.getBoundingClientRect().right <= innerWidth
          ) &&
          document.documentElement.scrollWidth <= innerWidth + 1
        );
      })
    );
    await fill({ price: 300000, dep: 75000, rent: 1200, rate: 5 });
    const main1 = await out();
    ok(
      mode + ': the Buy to let calculator tab works as before (£300,000, £75,000 deposit, £1,200 rent, 5%)',
      /Falls short|Meets the test/.test(main1) && main1.includes('Total funds needed'),
      main1.slice(0, 200)
    );

    /* the deposit tab */
    await p.click('#tabDep');
    await p.waitForTimeout(200);
    ok(
      mode +
        ': clicking the deposit tab selects it, keeps the price, shows only the price box, and the address ends #deposit',
      (await sel()) === 'false,true' &&
        (await shown()) === 'price' &&
        (await p.inputValue('#price')) === '300000' &&
        (await hash()) === '#deposit' &&
        (await p.evaluate(() => document.getElementById('tabDep').tabIndex)) === 0,
      (await shown()) + ' ' + (await hash())
    );
    let t = await out();
    const h300 = byHand(300000, 25);
    ok(
      mode +
        ': it works out 25% of the £300,000 price (£75,000), the stamp duty and the other costs, from the price alone',
      /Deposit at 25%/i.test(t) &&
        t.includes(money0(h300.dep) + ' of the £300,000 price') &&
        t.includes(
          'Add ' +
            money0(h300.stamp) +
            ' of stamp duty and £3,000 of other costs and you need ' +
            money0(h300.total) +
            ' in all'
        ) &&
        t.includes('Total funds needed ' + money0(h300.total) + '.00') &&
        t.includes('That leaves a mortgage of £225,000, which is 75.0% of the price'),
      t.slice(0, 500)
    );
    ok(
      mode +
        ': the deposit tab shows none of the rent, rate or cash flow figures, and the Simple calculator says what it assumed',
      !/Rent cover|Falls short|Meets the test|Left over|Gross yield/i.test(t) &&
        /This is the Simple calculator\. It assumes a deposit of 25% of the price/.test(t) &&
        !!(await p.$('#out button[data-mode-go="adv"]')),
      t.slice(-400)
    );
    ok(
      mode + ': the note about the rent has a button back to the Buy to let calculator tab',
      !!(await p.$('#out button[data-tab-go="btl"]')) &&
        /a low rent may mean you need more than 25% down/.test(t)
    );

    /* the Advanced calculator on the deposit tab */
    await p.click('#out button[data-mode-go="adv"]');
    await p.waitForTimeout(200);
    ok(
      mode +
        ': the Switch to the Advanced calculator button opens it on this tab and moves to the deposit percentage box',
      (await pressed()) === 'false,true' &&
        (await shown()) === 'price,dpct,country,buyer,legal,adv,val,bother,nonres' &&
        (await p.evaluate(() => document.activeElement.id)) === 'dpct' &&
        (await hash()) === '#deposit-advanced',
      (await shown()) + ' ' + (await hash())
    );
    await fill({ price: 200000, dpct: 20 });
    t = await out();
    ok(
      mode + ': a 20% deposit on £200,000 is £40,000, £54,500 in all, borrowing £160,000 (80.0%)',
      /Deposit at 20%/i.test(t) &&
        t.includes('£40,000 of the £200,000 price') &&
        t.includes('you need £54,500 in all') &&
        t.includes('That leaves a mortgage of £160,000, which is 80.0% of the price') &&
        !/This is the Simple calculator/.test(t),
      t.slice(0, 400)
    );
    await fill({ dpct: 17.5 });
    t = await out();
    ok(
      mode + ': 17.5% keeps its half (£35,000, £49,500 in all)',
      /Deposit at 17\.5%/i.test(t) &&
        t.includes('£35,000 of the £200,000 price') &&
        t.includes('you need £49,500 in all'),
      t.slice(0, 200)
    );
    await fill({ dpct: '' });
    t = await out();
    ok(
      mode + ': an empty percentage is 25%',
      /Deposit at 25%/i.test(t) && t.includes('you need £64,500 in all'),
      t.slice(0, 200)
    );
    await fill({ dpct: 100 });
    t = await out();
    ok(
      mode + ': 100% is the whole price: no mortgage, £214,500 in all',
      /Deposit at 100%/i.test(t) && t.includes('no mortgage') && t.includes('£214,500 in all'),
      t.slice(0, 300)
    );
    await fill({ dpct: 101 });
    t = await out();
    ok(
      mode + ': more than 100% is turned away politely',
      /outside what this calculator can work out/.test(t) && !/NaN|undefined|Infinity/.test(t),
      t
    );
    await fill({ dpct: 25 });
    await fill({ country: 'sco' });
    t = await out();
    const sco = await p.evaluate(() => SITECALC.sdTotal(SITECALC.sdBands(200000, 'extra', false, 'sco')));
    ok(
      mode +
        ': Scotland: the tax is called LBTT and matches the stamp duty calculator’s sum (£' +
        sco.toLocaleString('en-GB') +
        ')',
      /of LBTT/.test(t) &&
        t.includes('Add ' + money0(sco) + ' of LBTT') &&
        /Land and Buildings Transaction Tax/.test(t),
      t.slice(0, 300)
    );
    await fill({ country: 'wal' });
    t = await out();
    const wal = await p.evaluate(() => SITECALC.sdTotal(SITECALC.sdBands(200000, 'extra', false, 'wal')));
    ok(
      mode + ': Wales: LTT, and the sum matches (£' + wal.toLocaleString('en-GB') + ')',
      /of LTT/.test(t) && t.includes('Add ' + money0(wal) + ' of LTT'),
      t.slice(0, 300)
    );
    await fill({ country: 'eng', buyer: 'company' });
    t = await out();
    const comp = await p.evaluate(() => SITECALC.sdTotal(SITECALC.sdBands(200000, 'company', false, 'eng')));
    ok(
      mode + ': a limited company pays the company rate (£' + comp.toLocaleString('en-GB') + ')',
      /bought by a company/.test(t) && t.includes('Add ' + money0(comp) + ' of stamp duty'),
      t.slice(0, 300)
    );
    await fill({ buyer: 'extra', legal: 1000, adv: 500, val: 250, bother: 1500 });
    t = await out();
    ok(
      mode +
        ': each cost can be changed: £1,000 + £500 + £250 + £1,500 = £3,250 of other costs, so £64,750 in all with the £50,000 deposit and £11,500 stamp duty',
      t.includes('£3,250 of other costs') &&
        t.includes('you need £64,750 in all') &&
        /Other costs of buying £1,500\.00/.test(t),
      t.slice(0, 400)
    );
    await fill({ legal: '', adv: '', val: '', bother: '' });
    t = await out();
    ok(
      mode + ': with the costs emptied it is the deposit plus stamp duty only (£61,500)',
      /you need £61,500 in all/.test(t) && !/other costs/.test(t.split('in all')[0]),
      t.slice(0, 300)
    );
    await fill({ legal: 2000, adv: 700, val: 300 });
    await p.setChecked('#nonres', true);
    await p.waitForTimeout(150);
    t = await out();
    const nr = await p.evaluate(() => SITECALC.sdTotal(SITECALC.sdBands(200000, 'extra', true, 'eng')));
    ok(
      mode + ': a non-UK resident buyer adds the extra (£' + nr.toLocaleString('en-GB') + ')',
      /non-UK resident/.test(t) && t.includes('Add ' + money0(nr) + ' of stamp duty'),
      t.slice(0, 300)
    );
    await p.setChecked('#nonres', false);

    /* round figures, worked out by hand */
    let badSum = '';
    for (const [price, pct] of [
      [60000, 25],
      [95000, 10],
      [125000, 25],
      [180000, 20],
      [250000, 25],
      [310000, 30],
      [450000, 15],
      [600000, 25],
      [925000, 25],
      [1000000, 35],
      [1500000, 25],
      [2000000, 40]
    ]) {
      await fill({ price: price, dpct: pct });
      const x = await out();
      const e = byHand(price, pct);
      for (const w of [
        'Deposit at ' + pct + '%',
        money0(e.dep) + ' of the ' + money0(price) + ' price',
        'Add ' +
          money0(e.stamp) +
          ' of stamp duty and £3,000 of other costs and you need ' +
          money0(e.total) +
          ' in all',
        'Total funds needed ' + money0(e.total) + '.00'
      ])
        if (!x.toLowerCase().includes(w.toLowerCase()))
          badSum += price + '/' + pct + ' missing "' + w + '" ;; ';
    }
    ok(
      mode + ': twelve prices and percentages, worked out by hand, agree to the pound with the page',
      badSum === '',
      badSum
    );

    /* Simple ignores what was typed in Advanced, and Advanced keeps it */
    await fill({ price: 200000, dpct: 50, legal: 9999, country: 'sco' });
    await p.click('#modeSimple');
    await p.waitForTimeout(200);
    t = await out();
    ok(
      mode +
        ': back in the Simple calculator, a hidden 50%, £9,999 legal costs and Scotland are ignored (25%, £64,500 in all)',
      /Deposit at 25%/i.test(t) &&
        t.includes('you need £64,500 in all') &&
        /Stamp duty \(SDLT\)/.test(t) &&
        (await shown()) === 'price' &&
        (await hash()) === '#deposit',
      t.slice(0, 300)
    );
    await p.click('#modeAdv');
    await p.waitForTimeout(200);
    t = await out();
    ok(
      mode + ': going back to the Advanced calculator brings them back (50%, Scotland)',
      /Deposit at 50%/i.test(t) && /of LBTT/.test(t) && (await p.inputValue('#legal')) === '9999',
      t.slice(0, 200)
    );
    await fill({ dpct: 25, legal: 2000, country: 'eng' });
    await p.click('#modeSimple');

    /* back to the other tab: the price and the figures are kept, and so is the version */
    await p.click('#out button[data-tab-go="btl"]');
    await p.waitForTimeout(200);
    ok(
      mode +
        ': the button in the answer goes back to the Buy to let calculator tab, with the price and the other figures kept, and the price box has the focus',
      (await sel()) === 'true,false' &&
        (await shown()) === 'price,dep,rent,rate' &&
        (await p.inputValue('#price')) === '200000' &&
        (await p.inputValue('#dep')) === '75000' &&
        (await p.inputValue('#rent')) === '1200' &&
        (await p.evaluate(() => document.activeElement.id)) === 'price' &&
        (await hash()) === '',
      (await shown()) + ' ' + (await hash())
    );
    t = await out();
    ok(
      mode + ': and the Buy to let calculator answer is back',
      /Falls short|Meets the test/.test(t) && t.includes('Total funds needed') && !/Deposit at/i.test(t),
      t.slice(0, 200)
    );
    await p.click('#out button[data-tab-go="dep"]');
    await p.waitForTimeout(200);
    ok(
      mode + ': the link under the total funds opens the deposit tab',
      (await sel()) === 'false,true' && /Deposit at 25%/i.test(await out())
    );
    await p.click('#tabBtl');
    await p.click('#modeAdv');
    await p.click('#tabDep');
    ok(
      mode + ': the version is shared: Advanced stays Advanced when the tab changes',
      (await pressed()) === 'false,true' && (await shown()).includes('dpct')
    );
    await p.click('#tabBtl');
    ok(
      mode + ': and on the other tab the Advanced boxes are there, without the deposit percentage',
      (await shown()).includes('kind') &&
        (await shown()).includes('agent') &&
        !(await shown()).includes('dpct'),
      await shown()
    );
    await p.click('#modeSimple');

    /* the keys */
    await p.focus('#tabBtl');
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(150);
    ok(
      mode + ': the right arrow moves to the deposit tab and gives it the focus',
      (await sel()) === 'false,true' && (await p.evaluate(() => document.activeElement.id)) === 'tabDep'
    );
    await p.keyboard.press('ArrowLeft');
    await p.waitForTimeout(150);
    ok(
      mode + ': the left arrow moves back',
      (await sel()) === 'true,false' && (await p.evaluate(() => document.activeElement.id)) === 'tabBtl'
    );
    await p.keyboard.press('End');
    await p.waitForTimeout(150);
    ok(mode + ': End goes to the last tab and Home to the first', (await sel()) === 'false,true');
    await p.keyboard.press('Home');
    await p.waitForTimeout(150);
    ok(mode + ': Home goes to the first tab', (await sel()) === 'true,false');
    await p.keyboard.press('Tab');
    ok(
      mode + ': Tab leaves the tabs for the Simple calculator button (the other tab is not a stop)',
      (await p.evaluate(() => document.activeElement.id)) === 'modeSimple'
    );

    /* the printout names the tab */
    await p.click('#tabDep');
    await fill({ price: 200000 });
    const sum = await p.evaluate(() => {
      printSummary();
      return document.querySelector('#printsum').innerText.replace(/\s+/g, ' ');
    });
    ok(
      mode +
        ': the printout on the deposit tab is called Buy to let deposit calculator, lists the price and not the rent, and says what the Simple calculator assumed',
      /MySimpleDesk: Buy to let deposit calculator/.test(sum) &&
        /Purchase price\s*200000/.test(sum) &&
        !/Rent each month|Deposit\s*\d/.test(sum) &&
        /This is the Simple calculator\. It assumes a deposit of 25%/.test(sum),
      sum.slice(0, 400)
    );

    /* odd figures never show NaN, Infinity or undefined, on either tab */
    await p.click('#modeAdv');
    const odd = [
      { price: 0 },
      { price: -5 },
      { price: '1e12' },
      { price: 200000, dpct: -1 },
      { dpct: '1e9' },
      { dpct: 0 },
      { dpct: 25, legal: -1 },
      { legal: '1e12' },
      { legal: 2000, adv: -5 },
      { adv: '1e10' },
      { adv: 700, val: -5 },
      { val: '1e10' },
      { val: 300, bother: -1 },
      { bother: '1e12' },
      { bother: '' },
      { price: 0.01 },
      { price: 1e7 },
      { price: '' },
      { price: 200000 }
    ];
    let badTxt = '';
    for (const o3 of odd) {
      await fill(o3);
      const x = await out();
      if (/NaN|Infinity|undefined|\[object/.test(x))
        badTxt +=
          JSON.stringify(o3) +
          ' => ' +
          (x.match(/.{20}(NaN|Infinity|undefined).{10}/) || [x.slice(0, 60)])[0] +
          ' ;; ';
    }
    ok(
      mode + ': odd figures on the deposit tab never show NaN, Infinity or undefined',
      badTxt === '',
      badTxt
    );
    await fill({ price: '' });
    ok(mode + ': with no price the deposit tab asks for it', /^Enter the purchase price/.test(await out()));
    ok(mode + ': no script errors', er.length === 0, er.join(' | '));
    ok(
      mode + ': no sideways scrolling',
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
    );
    await ctx.close();
  }

  /* 3. the address */
  {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    const p = await c.newPage();
    const st = () =>
      p.evaluate(() => ({
        tab: document.body.getAttribute('data-tab'),
        mode: document.body.getAttribute('data-mode'),
        sel: [document.getElementById('tabBtl'), document.getElementById('tabDep')]
          .map((t) => t.getAttribute('aria-selected'))
          .join(),
        pr: [document.getElementById('modeSimple'), document.getElementById('modeAdv')]
          .map((x) => x.getAttribute('aria-pressed'))
          .join()
      }));
    for (const [h, tab, mode, sel, pr] of [
      ['', 'btl', 'simple', 'true,false', 'true,false'],
      ['#advanced', 'btl', 'adv', 'true,false', 'false,true'],
      ['#deposit', 'dep', 'simple', 'false,true', 'true,false'],
      ['#deposit-advanced', 'dep', 'adv', 'false,true', 'false,true']
    ]) {
      await p.goto(BASE + '/calculators/buy-to-let.html' + h);
      await p.waitForTimeout(500);
      const s = await st();
      ok(
        'the address ' +
          (h || '(nothing)') +
          ' opens the ' +
          (tab === 'dep' ? 'deposit' : 'buy to let') +
          ' tab in the ' +
          (mode === 'adv' ? 'Advanced' : 'Simple') +
          ' calculator',
        s.tab === tab && s.mode === mode && s.sel === sel && s.pr === pr,
        JSON.stringify(s)
      );
    }
    await p.goto(BASE + '/calculators/buy-to-let.html#deposit');
    await p.waitForTimeout(400);
    await p.fill('#price', '200000');
    await p.waitForTimeout(150);
    ok(
      'opening #deposit and typing a price gives the deposit answer straight away',
      /Deposit at 25%/i.test(await p.evaluate(() => document.querySelector('#out').innerText))
    );
    await p.evaluate(() => (location.hash = '#advanced'));
    await p.waitForTimeout(300);
    const s2 = await st();
    ok(
      'changing the address to #advanced while on the page switches tab and version (the price stays)',
      s2.tab === 'btl' && s2.mode === 'adv' && (await p.inputValue('#price')) === '200000',
      JSON.stringify(s2)
    );
    await c.close();
  }

  /* 4. the words on the page */
  {
    const h = fs.readFileSync(path.join(ROOT, 'calculators', 'buy-to-let.html'), 'utf8');
    const body = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    ok(
      'the page text calls the two versions the Simple calculator and the Advanced calculator, and names both tabs',
      /Simple calculator or Advanced calculator/.test(body) &&
        /Buy to let deposit calculator/.test(body) &&
        !/Simple version|Advanced version|Simple or Advanced|Switch to Advanced</.test(h),
      ''
    );
    const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
    await p.goto(BASE + '/calculators/buy-to-let.html');
    await p.waitForTimeout(400);
    const m = await p.evaluate(() => ({
      ld: (() => {
        try {
          const j = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
          return {
            n: j['@graph'].length,
            faq: j['@graph'].find((g) => g['@type'] === 'FAQPage').mainEntity.length
          };
        } catch (e) {
          return null;
        }
      })(),
      details: document.querySelectorAll('.faq details').length,
      notes: [...document.querySelectorAll('.modenote')]
        .map((n) => [n.getAttribute('data-t'), n.offsetParent !== null].join(':'))
        .join()
    }));
    ok(
      'the page data still has three items, and every question is shown and in the data',
      m.ld && m.ld.n === 3 && m.ld.faq === m.details && m.details >= 9,
      JSON.stringify(m)
    );
    ok('only the note for the tab on show is visible', m.notes === 'btl:true,dep:false', m.notes);
    await p.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
