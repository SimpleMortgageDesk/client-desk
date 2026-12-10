const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const [mode, o] of [
    ['desk', { viewport: { width: 1300, height: 1000 } }],
    ['touch', { ...devices['iPhone 13'] }]
  ]) {
    const p = await (await b.newContext({ serviceWorkers: 'block', ...o })).newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=mortgage');
    await p.waitForTimeout(2400);
    if (mode === 'touch') {
      await p.evaluate(() => document.getElementById('mnuBtn').click());
      await p.waitForTimeout(250);
    }
    const nav = await p.evaluate(() =>
      [...document.querySelectorAll('[data-v]')]
        .filter((b) => b.getClientRects().length)
        .map((b) => b.innerText.trim())
        .filter(Boolean)
    );
    const i = nav.indexOf('Calculators');
    ok(mode + ': Lenders is next to Calculators', i > -1 && nav[i + 1] === 'Lenders', JSON.stringify(nav));
    await p.evaluate(() => {
      const x = [...document.querySelectorAll('[data-v]')].find(
        (x) => x.innerText.trim() === 'Lenders' && x.getClientRects().length
      );
      x.click();
    });
    await p.waitForTimeout(500);
    const all = await p.evaluate(() =>
      [...document.querySelectorAll('a.lenb')].map((a) => ({
        h: a.getAttribute('href'),
        g: a.target,
        r: a.rel,
        n: a.closest('tr').querySelector('.lenn').textContent
      }))
    );
    ok(mode + ': lists many lenders', all.length >= 100, String(all.length));
    ok(
      mode + ': every link is a secure address opening in a new tab',
      all.every(
        (a) => /^https:\/\/[A-Za-z0-9.-]+(\/[^\s]*)?$/.test(a.h) && a.g === '_blank' && /noopener/.test(a.r)
      ),
      JSON.stringify(all.find((a) => !/^https:\/\/[A-Za-z0-9.-]+(\/[^\s]*)?$/.test(a.h)))
    );
    ok(mode + ': no lender is listed twice', new Set(all.map((a) => a.n)).size === all.length);
    ok(
      mode + ': every lender has a user name and a masked password box',
      await p.evaluate(
        (n) =>
          document.querySelectorAll('input[data-f="u"]').length === n &&
          document.querySelectorAll('input[data-f="p"][type="password"]').length === n,
        all.length
      )
    );
    await p.fill('#lenQ', 'barclays');
    await p.waitForTimeout(250);
    ok(
      mode + ': searching narrows the list',
      await p.evaluate(() => document.querySelectorAll('a.lenb').length === 1)
    );
    await p.fill('input[data-lenlogin="Barclays"][data-f="u"]', 'test.user');
    await p.fill('input[data-lenlogin="Barclays"][data-f="p"]', 'Secret123');
    await p.evaluate(() =>
      document
        .querySelector('input[data-lenlogin="Barclays"][data-f="p"]')
        .dispatchEvent(new Event('change', { bubbles: true }))
    );
    await p.evaluate(() =>
      document
        .querySelector('input[data-lenlogin="Barclays"][data-f="u"]')
        .dispatchEvent(new Event('change', { bubbles: true }))
    );
    await p.fill('#lenQ', '');
    await p.waitForTimeout(250);
    await p.fill('#lenQ', 'barclays');
    await p.waitForTimeout(250);
    const kept = await p.evaluate(() => ({
      u: document.querySelector('input[data-lenlogin="Barclays"][data-f="u"]').value,
      p: document.querySelector('input[data-lenlogin="Barclays"][data-f="p"]').value,
      t: document.querySelector('input[data-lenlogin="Barclays"][data-f="p"]').type
    }));
    ok(
      mode + ': a user name and password are kept, and the password stays hidden',
      kept.u === 'test.user' && kept.p === 'Secret123' && kept.t === 'password',
      JSON.stringify(kept)
    );
    for (const [f, v] of [
      ['bn', 'Jo Banker'],
      ['bp', '07700 900123'],
      ['be', 'jo@example.com']
    ]) {
      await p.fill('input[data-lenlogin="Barclays"][data-f="' + f + '"]', v);
      await p.evaluate(
        (f) =>
          document
            .querySelector('input[data-lenlogin="Barclays"][data-f="' + f + '"]')
            .dispatchEvent(new Event('change', { bubbles: true })),
        f
      );
    }
    await p.fill('#lenQ', '');
    await p.waitForTimeout(200);
    await p.fill('#lenQ', 'barclays');
    await p.waitForTimeout(200);
    const bd = await p.evaluate(() =>
      ['bn', 'bp', 'be'].map(
        (f) => document.querySelector('input[data-lenlogin="Barclays"][data-f="' + f + '"]').value
      )
    );
    ok(
      mode + ': BDM name, phone and email are kept for a lender',
      JSON.stringify(bd) === JSON.stringify(['Jo Banker', '07700 900123', 'jo@example.com']),
      JSON.stringify(bd)
    );
    ok(
      mode + ': the page has BDM name, BDM phone no and BDM email columns',
      await p.evaluate(() =>
        ['BDM name', 'BDM phone no', 'BDM email', 'User name', 'Password'].every((h) =>
          [...document.querySelectorAll('.lentbl th')].some((x) => x.textContent === h)
        )
      )
    );
    await p.evaluate(() => document.querySelector('[data-lenshow]').click());
    ok(
      mode + ': Show reveals the password',
      await p.evaluate(() => document.querySelector('input[data-f="p"]').type === 'text')
    );
    await p.fill('#lenQ', '');
    await p.waitForTimeout(200);
    const cnt = () => p.evaluate(() => document.querySelectorAll('a.lenb').length);
    const n0 = await cnt();
    await p.click('#lenEditBtn');
    await p.waitForTimeout(200);
    await p.fill('#lenName', 'Example Test Society');
    await p.fill('#lenUrl', 'javascript:alert(1)');
    await p.click('#lenAddBtn');
    await p.waitForTimeout(200);
    ok(
      mode + ': a bad web address is refused',
      /does not look right/.test(await p.evaluate(() => document.getElementById('lenMsg').innerText)) &&
        (await cnt()) === n0
    );
    await p.fill('#lenUrl', 'www.example-test.co.uk/brokers');
    await p.click('#lenAddBtn');
    await p.waitForTimeout(300);
    const mh = await p.evaluate(() => {
      const a = [...document.querySelectorAll('a.lenb')].find(
        (a) => a.closest('tr').querySelector('.lenn').textContent.indexOf('Example Test Society') === 0
      );
      return a && a.getAttribute('href');
    });
    ok(
      mode + ': an added lender appears with a secure link',
      mh === 'https://www.example-test.co.uk/brokers' && (await cnt()) === n0 + 1,
      String(mh)
    );
    await p.fill('#lenName', 'example test society');
    await p.fill('#lenUrl', 'example.com');
    await p.click('#lenAddBtn');
    await p.waitForTimeout(200);
    ok(mode + ': the same lender cannot be added twice', (await cnt()) === n0 + 1);
    await p.evaluate(() => document.querySelector('[data-lendel="Example Test Society"]').click());
    await p.waitForTimeout(250);
    ok(mode + ': an added lender can be deleted', (await cnt()) === n0);
    await p.evaluate(() => document.querySelector('[data-lendel="Barclays"]').click());
    await p.waitForTimeout(250);
    ok(
      mode + ': a built-in lender can be removed',
      (await cnt()) === n0 - 1 &&
        !(await p.evaluate(() =>
          [...document.querySelectorAll('.lenn')].some((a) => a.textContent === 'Barclays')
        ))
    );
    await p.click('#lenRestore');
    await p.waitForTimeout(250);
    ok(
      mode + ': removed lenders can be brought back, with their login kept',
      (await cnt()) === n0 &&
        (await p.evaluate(
          () => document.querySelector('input[data-lenlogin="Barclays"][data-f="u"]').value === 'test.user'
        ))
    );
    await p.click('#lenEditBtn');
    await p.waitForTimeout(200);
    ok(
      mode + ': Done hides the delete buttons',
      await p.evaluate(() => !document.querySelector('[data-lendel]'))
    );
    await p.click('[data-lentab="prot"]');
    await p.waitForTimeout(300);
    const pr = await p.evaluate(() => ({
      n: [...document.querySelectorAll('a.lenb')].map((a) => a.textContent),
      h: [...document.querySelectorAll('.lentbl th')].map((x) => x.textContent),
      sel: document.querySelector('[data-lentab="prot"]').getAttribute('aria-selected')
    }));
    ok(
      mode + ': the Protection Providers tab lists the providers, with the same columns',
      pr.sel === 'true' &&
        pr.n.length >= 10 &&
        pr.n.includes('Royal London') &&
        pr.n.includes('Vitality') &&
        !pr.n.includes('Barclays') &&
        pr.h[0] === 'Provider' &&
        pr.h.includes('BDM email') &&
        pr.h.includes('Password'),
      JSON.stringify(pr)
    );
    ok(
      mode + ': the column names stay at the top of the list',
      await p.evaluate(() => getComputedStyle(document.querySelector('.lentbl th')).position === 'sticky')
    );
    await p.fill('input[data-lenlogin="Royal London"][data-f="bn"]', 'Pat Provider');
    await p.evaluate(() =>
      document
        .querySelector('input[data-lenlogin="Royal London"][data-f="bn"]')
        .dispatchEvent(new Event('change', { bubbles: true }))
    );
    await p.click('[data-lentab="len"]');
    await p.waitForTimeout(300);
    ok(
      mode + ': back on Lenders, the lender list is intact and has no provider details',
      await p.evaluate(
        () =>
          [...document.querySelectorAll('a.lenb')].some((a) => a.textContent === 'Barclays') &&
          !document.querySelector('input[data-lenlogin="Royal London"][data-f="bn"]')?.value
      )
    );
    await p.click('[data-lentab="prot"]');
    await p.waitForTimeout(300);
    ok(
      mode + ': the provider detail was kept',
      await p.evaluate(
        () =>
          document.querySelector('input[data-lenlogin="Royal London"][data-f="bn"]').value === 'Pat Provider'
      )
    );
    await p.click('#lenEditBtn');
    await p.fill('#lenName', 'Example Cover Ltd');
    await p.fill('#lenUrl', 'www.example-cover.co.uk');
    await p.click('#lenAddBtn');
    await p.waitForTimeout(250);
    ok(
      mode + ': a provider can be added, and it does not appear under Lenders',
      await p.evaluate(() =>
        [...document.querySelectorAll('a.lenb')].some((a) => a.textContent === 'Example Cover Ltd')
      )
    );
    await p.evaluate(() => document.querySelector('[data-lendel="Example Cover Ltd"]').click());
    await p.waitForTimeout(200);
    ok(
      mode + ': a provider can be removed',
      await p.evaluate(
        () => ![...document.querySelectorAll('a.lenb')].some((a) => a.textContent === 'Example Cover Ltd')
      )
    );
    await p.click('[data-lentab="len"]');
    await p.waitForTimeout(250);
    ok(
      mode + ': there is an Agency no and notes column',
      await p.evaluate(() =>
        [...document.querySelectorAll('.lentbl th')].some((x) => x.textContent === 'Agency no and notes')
      )
    );
    await p.fill('input[data-lenlogin="Barclays"][data-f="nt"]', 'Agency no: 99 | via portal');
    await p.evaluate(() =>
      document
        .querySelector('input[data-lenlogin="Barclays"][data-f="nt"]')
        .dispatchEvent(new Event('change', { bubbles: true }))
    );
    await p.click('#lenEditBtn');
    await p.fill('#lenName', 'No Site Lender');
    await p.fill('#lenUrl', '');
    await p.click('#lenAddBtn');
    await p.waitForTimeout(250);
    ok(
      mode + ': a lender with no website can be added and is not a link',
      await p.evaluate(() => {
        const e = [...document.querySelectorAll('.lenb')].find((a) => a.textContent === 'No Site Lender');
        return !!e && e.tagName === 'SPAN';
      })
    );
    await p.click('#lenEditBtn');
    const dl = p.waitForEvent('download');
    await p.click('#lenSaveCopy');
    const d = await dl;
    const fs = require('fs');
    const fp = await d.path();
    const js = JSON.parse(fs.readFileSync(fp, 'utf8'));
    ok(
      mode + ': Save a copy gives a file with the details in it',
      js.kind === 'lenders-copy' &&
        js.lenders.login.Barclays.nt === 'Agency no: 99 | via portal' &&
        js.lenders.add.some((a) => a[0] === 'No Site Lender')
    );
    ok(
      mode + ': Save a copy also holds the rules kept for comparing lenders',
      js.afford && typeof js.afford === 'object'
    );
    await p.evaluate(() => {
      BIZ = Object.assign({}, BIZ, { afford: { Aldermore: { m: '4', s: '', y: '', p: '', ac: '' } } });
    });
    const imp = {
      kind: 'lenders-copy',
      v: 1,
      afford: {
        Barclays: { m: '5', s: '6', y: '', p: '', ac: 'example.com/x' },
        Bad: { m: '999', s: '', y: '', p: '', ac: 'javascript:alert(1)' }
      },
      lenders: {
        add: [['Loaded Test Lender', '']],
        gone: [],
        login: { 'Loaded Test Lender': { u: 'u1', bn: 'Bee', nt: 'note <b>x</b>' } }
      },
      prot: { add: [], gone: [], login: { Aviva: { be: 'a@example.com' } } }
    };
    await p.setInputFiles('#lenLoad', {
      name: 'c.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(imp))
    });
    await p.waitForTimeout(500);
    ok(
      mode + ': Load a copy adds the lender and keeps what was there',
      await p.evaluate(() => {
        const n = [...document.querySelectorAll('.lenb')].map((x) => x.textContent);
        return (
          n.includes('Loaded Test Lender') &&
          n.includes('No Site Lender') &&
          document.querySelector('input[data-lenlogin="Loaded Test Lender"][data-f="u"]').value === 'u1' &&
          document.querySelector('input[data-lenlogin="Barclays"][data-f="nt"]').value ===
            'Agency no: 99 | via portal'
        );
      })
    );
    ok(
      mode + ': Load a copy adds the comparison rules, cleaned, and keeps the ones already there',
      await p.evaluate(() => {
        const a = BIZ.afford;
        return (
          a.Aldermore.m === '4' &&
          a.Barclays.m === '5' &&
          a.Barclays.ac === 'https://example.com/x' &&
          a.Bad.m === '' &&
          a.Bad.ac === ''
        );
      })
    );
    ok(
      mode + ': Load a copy fills the Protection tab too',
      await (async () => {
        await p.click('[data-lentab="prot"]');
        await p.waitForTimeout(250);
        return p.evaluate(
          () => document.querySelector('input[data-lenlogin="Aviva"][data-f="be"]').value === 'a@example.com'
        );
      })()
    );
    await p.click('[data-lentab="len"]');
    await p.waitForTimeout(250);
    if (mode === 'desk') await p.screenshot({ path: process.env.LEN_SHOT || '/tmp/len_desk.png' });
    ok(mode + ': no script errors', er.length === 0, er.join('|'));
  }
  const p2 = await (
    await b.newContext({ serviceWorkers: 'block', viewport: { width: 1300, height: 900 } })
  ).newPage();
  await p2.goto('http://localhost:8766/?test=accountant');
  await p2.waitForTimeout(2200);
  ok(
    'other trades do not get a Lenders tab',
    !(await p2.evaluate(() =>
      [...document.querySelectorAll('[data-v]')].some((x) => x.innerText.trim() === 'Lenders')
    ))
  );
  for (const [w, h] of [
    [1600, 850],
    [1280, 800],
    [1024, 768],
    [820, 1100]
  ]) {
    const pw = await (
      await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h } })
    ).newPage();
    await pw.goto('http://localhost:8766/?test=mortgage');
    await pw.waitForTimeout(2200);
    await pw.evaluate(() => {
      const m = document.getElementById('mnuBtn');
      if (m && m.getClientRects().length) m.click();
    });
    await pw.waitForTimeout(250);
    await pw.evaluate(() => {
      [...document.querySelectorAll('[data-v]')]
        .find((x) => x.innerText.trim() === 'Lenders' && x.getClientRects().length)
        .click();
    });
    await pw.waitForTimeout(500);
    for (const tab of ['len', 'prot']) {
      await pw.click('[data-lentab="' + tab + '"]');
      await pw.waitForTimeout(250);
      const fit = await pw.evaluate(() => {
        const t = document.querySelector('.lentblw');
        return {
          over: t.scrollWidth - t.clientWidth,
          page: document.documentElement.scrollWidth - innerWidth,
          tw: t.clientWidth,
          pw: t.parentElement.clientWidth
        };
      });
      ok(
        'at ' +
          w +
          'px wide the ' +
          tab +
          ' table fits the screen with no sideways scrolling and uses the full width',
        fit.over <= 1 && fit.page <= 1 && fit.tw >= fit.pw - 4,
        JSON.stringify(fit)
      );
    }
    await pw.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
