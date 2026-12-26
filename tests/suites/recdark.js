const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const lum = (c) => {
    const m = c.match(/[\d.]+/g).map(Number);
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
  };
  const ratio = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const scheme of ['dark', 'light']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: scheme, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    await p.evaluate(() => {
      mrItems = [
        {
          id: 'r1',
          kind: 'record',
          name: 'Sample council tax bill',
          date: iso(TODAY),
          size: 255000,
          url: 'https://example.com/a'
        },
        {
          id: 'r2',
          kind: 'record',
          name: 'Sample boiler warranty',
          date: iso(TODAY),
          size: 177000,
          note: 'Kept in the kitchen drawer',
          url: 'https://example.com/b'
        }
      ];
      view = 'myrecords';
      render();
    });
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const li = document.querySelector('.mrlist li');
      const bg = getComputedStyle(li).backgroundColor;
      const pick = (sel) => {
        const e = li.querySelector(sel);
        return e ? getComputedStyle(e).color : '';
      };
      const q = document.getElementById('mrQ');
      const box = document.querySelector('.mrbox');
      return {
        bg,
        title: pick('.mrtitle b'),
        meta: pick('.muted'),
        open: pick('.mract a'),
        edit: pick('.mract button'),
        share: pick('.mrtitle .btn'),
        note: pick('.mrnote'),
        qbg: q ? getComputedStyle(q).backgroundColor : '',
        qfg: q ? getComputedStyle(q).color : '',
        boxbg: getComputedStyle(box).backgroundColor,
        boxfg: getComputedStyle(box).color
      };
    });
    const rows = [
      ['title', r.title, r.bg],
      ['details line', r.meta, r.bg],
      ['View', r.open, r.bg],
      ['Edit', r.edit, r.bg],
      ['Share', r.share, r.bg]
    ];
    rows.forEach(([n, fg, bg]) =>
      ok(
        scheme + ': the ' + n + ' text can be read on its card (contrast 4.5 or more)',
        fg && ratio(fg, bg) >= 4.5,
        n + ' ' + fg + ' on ' + bg + ' = ' + (fg ? ratio(fg, bg).toFixed(2) : '')
      )
    );
    ok(
      scheme + ': the search box text can be read on its background',
      ratio(r.qfg, r.qbg) >= 4.5,
      r.qfg + ' on ' + r.qbg
    );
    ok(
      scheme + ': the upload box text can be read on its background',
      ratio(r.boxfg, r.boxbg) >= 4.5,
      r.boxfg + ' on ' + r.boxbg
    );
    ok(
      scheme + ': the button that opens a record is called View, not Open',
      await p.evaluate(() => {
        const a = document.querySelector('.mrlist li .mract a');
        return !!a && a.textContent.trim() === 'View';
      })
    );
    if (scheme === 'dark') await p.screenshot({ path: 'recdark.png' });
    ok(scheme + ': no script errors', er.length === 0, er.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
