const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.goto('http://localhost:8766/?test=landlord');
  await p.waitForTimeout(2800);
  const item = (c) =>
    p.evaluate((c) => {
      const it = lgItems(c).find((x) => /Landlord registration/.test(x.l));
      return (
        it && {
          l: it.l,
          st: it.st,
          note: it.note,
          link: it.link && (Array.isArray(it.link) ? it.link.map((l) => l.u).join(' ') : it.link.u)
        }
      );
    }, c);
  let r = await item({ postcode: '', regNation: '' });
  ok(
    'no country yet: asks you to choose and shows all four register links',
    r &&
      r.st === 'warn' &&
      /Choose where/.test(r.note) &&
      /gov\.uk\/register-your-rental-property/.test(r.link) &&
      /landlordregistrationscotland/.test(r.link) &&
      /rentsmart/.test(r.link) &&
      /nidirect/.test(r.link),
    JSON.stringify(r)
  );
  r = await item({ regNation: 'England' });
  ok(
    'England: GOV.UK register link',
    r &&
      r.link === 'https://www.gov.uk/register-your-rental-property' &&
      /England/.test(r.l) &&
      r.st === 'warn',
    JSON.stringify(r)
  );
  r = await item({ regNation: 'Scotland' });
  ok('Scotland link', r.link === 'https://landlordregistrationscotland.gov.uk/', JSON.stringify(r));
  r = await item({ regNation: 'Wales' });
  ok('Wales link', r.link === 'https://rentsmart.gov.wales/en/home/', JSON.stringify(r));
  r = await item({ regNation: 'Northern Ireland' });
  ok('Northern Ireland link', /nidirect\.gov\.uk/.test(r.link), JSON.stringify(r));
  for (const [pc, n] of [
    ['EH1 1AA', 'Scotland'],
    ['G2 4AA', 'Scotland'],
    ['CF10 1AA', 'Wales'],
    ['BT1 1AA', 'Northern Ireland']
  ]) {
    r = await item({ postcode: pc });
    ok(
      'postcode ' + pc + ' gives ' + n,
      r && r.l.indexOf(n) > -1 && /guessed from the postcode/.test(r.note),
      JSON.stringify(r)
    );
  }
  for (const [pc, n] of [
    ['GL1 1AA', 'England'],
    ['SW1A 1AA', 'England'],
    ['AL1 3AB', 'England'],
    ['SY20 8AA', 'England'],
    ['TD5 7AA', 'Scotland'],
    ['G12 8QQ', 'Scotland'],
    ['CF10 1AA', 'Wales'],
    ['BT1 1AA', 'Northern Ireland']
  ]) {
    r = await item({ postcode: pc });
    ok(
      'postcode ' + pc + ' gives ' + n + ' with a "guessed, check it" warning',
      r && r.l.indexOf(n) > -1 && /guessed from the postcode[\s\S]*wrong near a border/.test(r.note),
      JSON.stringify(r)
    );
  }
  for (const pc of ['not a postcode', '', 'ZZ']) {
    r = await item({ postcode: pc });
    ok(
      'postcode "' + pc + '" is not guessed: asks to choose',
      r && /Choose where/.test(r.note),
      JSON.stringify(r)
    );
  }
  r = await item({ postcode: 'EH1 1AA', regNation: 'England' });
  ok(
    'a chosen country wins over the postcode guess',
    r.l.indexOf('England') > -1 && !/guessed/.test(r.note),
    JSON.stringify(r)
  );
  r = await item({ regNation: 'England', regNo: 'RRP-123' });
  ok('number saved: in order', r.st === 'ok' && /RRP-123/.test(r.note), JSON.stringify(r));
  const past = await p.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() - 5);
    return iso(d);
  });
  r = await item({ regNation: 'Wales', regNo: 'W1', regExpiry: past });
  ok('renewal date passed: problem', r.st === 'bad', JSON.stringify(r));
  const soon = await p.evaluate(() => {
    const d = new Date();
    d.setDate(d.getDate() + 20);
    return iso(d);
  });
  r = await item({ regNation: 'Wales', regNo: 'W1', regExpiry: soon });
  ok('renewal soon: to check', r.st === 'warn', JSON.stringify(r));
  const epc = (c) =>
    p.evaluate((c) => {
      const it = lgItems(c).find((x) => /Energy certificate/.test(x.l));
      return it && it.link && it.link.u;
    }, c);
  ok(
    'EPC check link: England and Wales use GOV.UK',
    (await epc({ epcRating: 'C' })) === 'https://www.gov.uk/find-energy-certificate' &&
      (await epc({ regNation: 'Wales' })) === 'https://www.gov.uk/find-energy-certificate'
  );
  ok(
    'EPC check link: Scotland has its own register',
    (await epc({ regNation: 'Scotland', epcRating: 'D' })) === 'https://www.scottishepcregister.org.uk/'
  );
  ok(
    'EPC check link also shows when no rating is recorded and when rated F',
    !!(await epc({})) && !!(await epc({ epcRating: 'F' }))
  );
  // real screen: property record shows the section and the link
  await p.evaluate(() => {
    cases[0].postcode = 'EH1 1AA';
    cases[0].regNation = '';
    openDrawer(cases[0].id);
  });
  await p.waitForTimeout(900);
  await p.evaluate(() => {
    document.querySelectorAll('#lgFs button, fieldset button').forEach((b) => {
      if (/^show$/i.test(b.innerText.trim())) b.click();
    });
  });
  await p.waitForTimeout(500);
  const txt = await p.evaluate(() => {
    const f = document.querySelector('#lgFs');
    return f ? f.innerText : '';
  });
  const href = await p.evaluate(() => {
    const a = document.querySelector('#lgFs a.reglink[href*="landlordregistration"]');
    return a ? a.href + '|' + a.target + '|' + a.rel : '';
  });
  ok(
    'property record shows Landlord registration for Scotland',
    /Landlord registration \(Scotland\)/.test(txt),
    txt.slice(0, 300)
  );
  ok(
    'link opens in a new tab safely',
    /landlordregistrationscotland\.gov\.uk/.test(href) && /_blank/.test(href) && /noopener/.test(href),
    href
  );
  await p.evaluate(() => {
    document.getElementById('lgDates').open = true;
  });
  ok(
    'the new fields are on the form',
    await p.evaluate(
      () =>
        /Landlord registration number/.test(document.body.innerText) &&
        /Registration renewal due/.test(document.body.innerText)
    )
  );
  ok('renewal is a reminder', await p.evaluate(() => T.reminders.some((x) => x.k === 'regExpiry')));
  ok(
    'no sideways scroll',
    await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
  );
  ok('no script errors', er.length === 0, er.join('|'));
  if (process.env.BSHOT) {
    await p.evaluate(() => document.querySelector('#lgFs').scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(300);
    await p.screenshot({ path: process.env.BSHOT });
  }
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
