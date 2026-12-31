/* Lenders: the criteria page column. A link to the lender's own criteria page (built in where confirmed, else pasted by the adviser), the date it was last checked, and care with what is typed. */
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
    await p.evaluate(() => {
      view = 'lenders';
      render();
    });
    await p.waitForTimeout(500);
    const change = (sel, v) =>
      p.evaluate(
        ([s, x]) => {
          const e = document.querySelector(s);
          e.value = x;
          e.dispatchEvent(new Event('change', { bubbles: true }));
        },
        [sel, v]
      );
    const search = async (q) => {
      await p.fill('#lenQ', q);
      await p.waitForTimeout(250);
    };
    const get = (nm) =>
      p.evaluate((n) => {
        const cu = document.querySelector('input[data-lenlogin="' + n + '"][data-f="cu"]'),
          ck = document.querySelector('input[data-lenlogin="' + n + '"][data-f="ck"]'),
          td = cu && cu.closest('td'),
          a = td && td.querySelector('a.lencl');
        return {
          cu: cu && cu.value,
          ck: ck && ck.value,
          href: a ? a.getAttribute('href') : null,
          target: a ? a.target : null,
          rel: a ? a.rel : null,
          top: td ? td.querySelector('.lentop').innerText : null,
          age: td ? td.querySelector('.lenage').innerText : null
        };
      }, nm);
    ok(
      mode +
        ': the Lenders table has a Criteria page column, with an address box and a date for every lender',
      await p.evaluate(() => {
        const n = document.querySelectorAll('a.lenb').length;
        return (
          [...document.querySelectorAll('.lentbl th')].some(
            (t) => t.textContent.trim() === 'Criteria page'
          ) &&
          document.querySelectorAll('input[data-f="cu"]').length === n &&
          document.querySelectorAll('input[data-f="ck"][type="date"]').length === n
        );
      })
    );
    await search('natwest');
    let g = await get('NatWest');
    ok(
      mode + ': NatWest opens its own criteria page, from the address supplied, in a new tab',
      g.href === 'https://www.intermediary.natwest.com/lending-criteria.html' &&
        g.target === '_blank' &&
        /noopener/.test(g.rel),
      JSON.stringify(g)
    );
    ok(
      mode + ': the NatWest box is empty, with a note that a built-in address is used',
      g.cu === '' &&
        /built-in/i.test(
          await p.evaluate(
            () => document.querySelector('input[data-lenlogin="NatWest"][data-f="cu"]').placeholder
          )
        )
    );
    /* every built-in address belongs to a real lender in the list and is a clean https web address */
    const bi = await p.evaluate(() => {
      const names = LENDERS.map((x) => x[0]);
      const bad = Object.keys(LEN_CRIT).filter(
        (k) =>
          names.indexOf(k) < 0 || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(lenUrl(LEN_CRIT[k]))
      );
      return { n: Object.keys(LEN_CRIT).length, bad: bad };
    });
    ok(
      mode + ': built-in addresses are all valid and name real lenders',
      bi.n > 50 && bi.bad.length === 0,
      JSON.stringify(bi)
    );
    await search('3mc');
    g = await get('3MC');
    ok(
      mode + ': a lender with no address yet says so, and has no link',
      g.href === null && /No criteria address yet/.test(g.top),
      JSON.stringify(g)
    );
    /* pasting an address */
    await change('input[data-lenlogin="3MC"][data-f="cu"]', 'www.example.co.uk/criteria');
    g = await get('3MC');
    ok(
      mode + ': a pasted address is kept in the safe https form, and the link appears at once',
      g.cu === 'https://www.example.co.uk/criteria' &&
        g.href === 'https://www.example.co.uk/criteria' &&
        g.target === '_blank',
      JSON.stringify(g)
    );
    await search('');
    await search('3mc');
    g = await get('3MC');
    ok(
      mode + ': the address is still there after searching again',
      g.cu === 'https://www.example.co.uk/criteria' && g.href === 'https://www.example.co.uk/criteria',
      JSON.stringify(g)
    );
    ok(
      mode + ': it is saved with the adviser\u2019s own records',
      await p.evaluate(
        () => ((BIZ.lenders || {}).login || {})['3MC'].cu === 'https://www.example.co.uk/criteria'
      )
    );
    /* things that are not web addresses are refused */
    for (const bad of [
      'not a web address',
      'javascript:alert(1)',
      'data:text/html,<b>x</b>',
      'ftp://example.com/x'
    ]) {
      await change('input[data-lenlogin="3MC"][data-f="cu"]', bad);
      g = await get('3MC');
      ok(
        mode + ': "' + bad.slice(0, 22) + '" is refused and the earlier address is kept',
        g.cu === 'https://www.example.co.uk/criteria' && g.href === 'https://www.example.co.uk/criteria',
        JSON.stringify(g)
      );
    }
    /* an adviser's own address beats the built-in one, and clearing it brings the built-in one back */
    await search('natwest');
    await change('input[data-lenlogin="NatWest"][data-f="cu"]', 'https://www.example.org/natwest-criteria');
    g = await get('NatWest');
    ok(
      mode + ': an adviser\u2019s own address replaces the built-in one',
      g.href === 'https://www.example.org/natwest-criteria',
      JSON.stringify(g)
    );
    await change('input[data-lenlogin="NatWest"][data-f="cu"]', '');
    g = await get('NatWest');
    ok(
      mode + ': clearing it brings the built-in address back',
      g.href === 'https://www.intermediary.natwest.com/lending-criteria.html' && g.cu === '',
      JSON.stringify(g)
    );
    /* the date last checked */
    await search('3mc');
    const iso = (d) => d.toISOString().slice(0, 10);
    const today = iso(new Date());
    await change('input[data-lenlogin="3MC"][data-f="ck"]', today);
    g = await get('3MC');
    ok(
      mode + ': a date checked today is kept and says so',
      g.ck === today && /Checked today/.test(g.age),
      JSON.stringify(g)
    );
    const old = iso(new Date(Date.now() - 100 * 864e5));
    await change('input[data-lenlogin="3MC"][data-f="ck"]', old);
    g = await get('3MC');
    ok(
      mode + ': a date over 60 days old says it is worth checking again',
      /Worth checking again/.test(g.age) && /100 days ago/.test(g.age),
      JSON.stringify(g)
    );
    ok(
      mode + ': that note is readable (not pale)',
      await p.evaluate(() => {
        const e = document.querySelector('.lenstale');
        const c = getComputedStyle(e)
          .color.match(/[\d.]+/g)
          .map(Number);
        const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
        const L = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
        let bg = e;
        while (bg && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor))
          bg = bg.parentElement;
        const k = (bg ? getComputedStyle(bg).backgroundColor : 'rgb(255,255,255)')
          .match(/[\d.]+/g)
          .map(Number);
        const L2 = 0.2126 * lin(k[0]) + 0.7152 * lin(k[1]) + 0.0722 * lin(k[2]);
        return (Math.max(L, L2) + 0.05) / (Math.min(L, L2) + 0.05) >= 4.5;
      })
    );
    /* a saved copy keeps the new boxes, and a copy with rubbish in it is cleaned */
    const copy = await p.evaluate(() => {
      const m = lenMine(),
        c = lenClean(m);
      const dirty = lenClean({
        login: {
          Evil: { cu: 'javascript:alert(1)', ck: 'not a date', nt: 'ok' },
          Fine: { cu: 'example.com/c', ck: '2026-01-02' }
        }
      });
      return { saved: c.login['3MC'], dirty: dirty.login };
    });
    ok(
      mode + ': a saved copy keeps the address and the date',
      copy.saved && copy.saved.cu === 'https://www.example.co.uk/criteria' && copy.saved.ck === old,
      JSON.stringify(copy)
    );
    ok(
      mode + ': a copy with a bad address or date is cleaned when loaded',
      copy.dirty.Evil &&
        !copy.dirty.Evil.cu &&
        !copy.dirty.Evil.ck &&
        copy.dirty.Evil.nt === 'ok' &&
        copy.dirty.Fine.cu === 'https://example.com/c' &&
        copy.dirty.Fine.ck === '2026-01-02',
      JSON.stringify(copy.dirty)
    );
    /* the other tab does not get the criteria column */
    await p.evaluate(() => document.querySelector('[data-lentab="prot"]').click());
    await p.waitForTimeout(300);
    ok(
      mode + ': Protection Providers has no criteria column',
      await p.evaluate(
        () =>
          !document.querySelector('input[data-f="cu"]') &&
          ![...document.querySelectorAll('.lentbl th')].some((t) => /Criteria/.test(t.textContent))
      )
    );
    await p.evaluate(() => document.querySelector('[data-lentab="len"]').click());
    await p.waitForTimeout(300);
    /* layout and names */
    await search('');
    ok(
      mode + ': the page itself does not scroll sideways',
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
    );
    ok(
      mode + ': every new box and link has a name, and none is tiny',
      await p.evaluate(() =>
        [...document.querySelectorAll('input[data-f="cu"], input[data-f="ck"], a.lencl')]
          .slice(0, 60)
          .every((e) => {
            const r = e.getBoundingClientRect();
            return (e.getAttribute('aria-label') || '').length > 8 && r.height >= 20 && r.width >= 40;
          })
      )
    );
    ok(
      mode + ': the reminder that criteria must be checked on the lender\u2019s page is shown',
      await p.evaluate(() =>
        /does not hold or check any lender/.test(document.querySelector('.lennote').textContent)
      )
    );
    ok(mode + ': no page errors', er.length === 0, er.join(' | '));
    await p.screenshot({ path: '/tmp/claude-0/s/742327030747/scratchpad/mkt/lenders-' + mode + '.png' });
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
