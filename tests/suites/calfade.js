/* Calendar days outside the month are faded, but the appointment chips on them must stay readable (contrast 4.5 or more), in light and dark mode. */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({
      viewport: { width: 1280, height: 800 },
      serviceWorkers: 'block',
      colorScheme: scheme
    });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    await p.goto('http://localhost:8766/?test=garage');
    await p.waitForTimeout(2200);
    const r = await p.evaluate(() => {
      const rgb = (c) => c.match(/[\d.]+/g).map(Number);
      const lin = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const lum = (a) => 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2]);
      /* a week-style cell (amber chips) and an ordinary cell, both outside the month, made with the app's own classes */
      const host = document.createElement('div');
      host.className = 'apgrid';
      host.style.cssText = 'position:fixed;left:0;top:0;width:600px;z-index:9999';
      host.innerHTML =
        '<div class="apcell wk out"><span class="apn">3</span><span class="apchip">09:00 A. Sample</span></div><div class="apcell out"><span class="apn">4</span><span class="apchip">10:00 B. Test</span></div>';
      document.body.appendChild(host);
      const page = rgb(getComputedStyle(document.body).backgroundColor);
      const page2 = page.length > 3 && page[3] === 0 ? [255, 255, 255] : page;
      const out = [];
      host.querySelectorAll('.apcell').forEach((cell) => {
        const op = +getComputedStyle(cell).opacity;
        const chip = cell.querySelector('.apchip');
        const cs = getComputedStyle(chip);
        const fg = rgb(cs.color).slice(0, 3);
        let bg = rgb(cs.backgroundColor);
        const base = rgb(getComputedStyle(cell).backgroundColor);
        const under = base.length > 3 && base[3] === 0 ? page2 : base.slice(0, 3);
        const a = bg.length > 3 ? bg[3] : 1;
        bg = bg.slice(0, 3).map((v, i) => v * a + under[i] * (1 - a));
        /* what the eye sees: the whole cell is drawn at its opacity over the page */
        const eff = (c) => c.map((v, i) => v * op + page2[i] * (1 - op));
        const L1 = lum(eff(fg)),
          L2 = lum(eff(bg));
        out.push({ op, ratio: (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) });
      });
      host.remove();
      return out;
    });
    ok(
      scheme + ': an amber chip on a faded day is readable (4.5 or more)',
      r[0].ratio >= 4.5,
      JSON.stringify(r)
    );
    ok(
      scheme + ': an ordinary chip on a faded day is readable (4.5 or more)',
      r[1].ratio >= 4.5,
      JSON.stringify(r)
    );
    ok(
      scheme + ': days outside the month are still dimmed a little',
      r[0].op < 1 && r[0].op >= 0.8,
      JSON.stringify(r)
    );
    ok(scheme + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
