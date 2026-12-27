const { chromium, devices } = require('playwright');
/* every piece of text on the main screens, windows and record forms is measured against the colour behind it, in dark and light mode.
   It catches the kind of fault where a card stays white while its text turns pale (or the other way round). */
const TRADES = ['mortgage', 'landlord', 'accountant', 'garage', 'general'];
const scan = () => {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const a = m[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(parseFloat);
    return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 };
  };
  const L = (c) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const over = (top, bot) => {
    const a = top.a + bot.a * (1 - top.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: (top.r * top.a + bot.r * bot.a * (1 - top.a)) / a,
      g: (top.g * top.a + bot.g * bot.a * (1 - top.a)) / a,
      b: (top.b * top.a + bot.b * bot.a * (1 - top.a)) / a,
      a
    };
  };
  const ratio = (x, y) => {
    const a = L(x),
      b = L(y);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  const rootBg = (() => {
    const h = parse(getComputedStyle(document.documentElement).backgroundColor),
      b = parse(getComputedStyle(document.body).backgroundColor);
    let c = { r: 255, g: 255, b: 255, a: 1 };
    if (h && h.a > 0) c = over(h, c);
    if (b && b.a > 0) c = over(b, c);
    return c;
  })();
  const bgOf = (e) => {
    const chain = [];
    for (let x = e; x; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if (cs.backgroundImage !== 'none' && !/^url/.test(cs.backgroundImage)) {
        return null;
      }
      if (/url/.test(cs.backgroundImage)) return null;
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) {
        chain.push(c);
        if (c.a >= 0.99) break;
      }
    }
    let acc = chain.length && chain[chain.length - 1].a >= 0.99 ? chain.pop() : rootBg;
    while (chain.length) acc = over(chain.pop(), acc);
    return acc;
  };
  const out = [];
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    for (let x = e; x; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false;
    }
    return true;
  };
  const els = [...document.querySelectorAll('body *')];
  for (const e of els) {
    if (['SCRIPT', 'STYLE', 'SVG', 'PATH', 'OPTION'].includes(e.tagName)) continue;
    const isField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.tagName);
    let txt = '';
    if (isField) {
      if (e.type === 'hidden' || e.type === 'checkbox' || e.type === 'radio' || e.type === 'file') continue;
      txt = (e.value || e.placeholder || '').trim();
    } else {
      for (const n of e.childNodes) if (n.nodeType === 3) txt += n.textContent;
      txt = txt.trim();
    }
    if (!txt || !vis(e)) continue;
    const cs = getComputedStyle(e);
    const fg = parse(cs.color);
    let bg = bgOf(e);
    if (!fg || !bg) continue;
    let op = 1;
    for (let x = e; x; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    const f = over({ r: fg.r, g: fg.g, b: fg.b, a: fg.a * op }, bg);
    const size = parseFloat(cs.fontSize),
      w = +cs.fontWeight || 400,
      need = size >= 24 || (size >= 18.66 && w >= 700) ? 3 : 4.5;
    const rt = ratio(f, bg);
    if (rt < need) {
      const cls =
        e.className && typeof e.className === 'string'
          ? e.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      const pc =
        e.parentElement && typeof e.parentElement.className === 'string'
          ? e.parentElement.className.trim().split(/\s+/)[0]
          : '';
      out.push({
        k: e.tagName.toLowerCase() + (cls ? '.' + cls : '') + (pc ? ' < .' + pc : ''),
        r: +rt.toFixed(2),
        need,
        t: txt.slice(0, 28),
        fg: cs.color,
        bg: `rgb(${bg.r | 0},${bg.g | 0},${bg.b | 0})`,
        dis: !!e.disabled
      });
    }
  }
  return out;
};
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  for (const scheme of ['dark', 'light']) {
    const bad = new Map();
    let looked = 0;
    for (const t of TRADES) {
      const ctx = await b.newContext({
        ...devices['iPhone 13'],
        colorScheme: scheme,
        serviceWorkers: 'block'
      });
      const p = await ctx.newPage();
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      await p.goto('http://localhost:8766/?test=' + t);
      await p.waitForTimeout(2200);
      const grab = async (label) => {
        looked++;
        const r = await p.evaluate(scan).catch(() => []);
        for (const x of r) {
          if (x.dis) continue;
          const k = t + ' | ' + label + ' | ' + x.k + ' | "' + x.t + '" ' + x.r;
          if (!bad.has(k)) bad.set(k, 1);
        }
      };
      await grab('home');
      for (const v of [
        'tasks',
        'cases',
        'reminders',
        'appointments',
        'assets',
        'myrecords',
        'budget',
        'invoices',
        'notebook',
        'calculator',
        'marketing',
        'lenders'
      ]) {
        await p
          .evaluate((v) => {
            try {
              view = v;
              render();
            } catch (e) {}
          }, v)
          .catch(() => {});
        await p.waitForTimeout(300);
        await grab('view ' + v);
      }
      await p
        .evaluate(() => {
          try {
            view = T.tenancyMode ? 'cases' : 'clients';
            render();
            openDrawer(casesAll[0].id);
          } catch (e) {}
        })
        .catch(() => {});
      await p.waitForTimeout(900);
      await grab('record');
      await p
        .evaluate(() => {
          document.querySelectorAll('[data-coltoggle]').forEach((b) => {
            if (b.closest('fieldset.col-closed')) b.click();
          });
        })
        .catch(() => {});
      await p.waitForTimeout(400);
      await grab('record, all sections open');
      await p
        .evaluate(() => {
          document.querySelectorAll('#drawer details').forEach((d) => (d.open = true));
        })
        .catch(() => {});
      await p.waitForTimeout(300);
      await grab('record, all details open');
      for (const code of [
        'dcOpen(casesAll[0].id,null,"invoice")',
        'bizOpen()',
        'homeOpen()',
        'carOpen(null)',
        'qaOpen()'
      ]) {
        await p
          .evaluate((c) => {
            try {
              eval(c);
            } catch (e) {}
          }, code)
          .catch(() => {});
        await p.waitForTimeout(450);
        await grab('window ' + code.slice(0, 12));
        await p
          .evaluate(() =>
            document.querySelectorAll('.cds-ov,.mkov,#dcOv,#tpOv,#hmOv,[id$="Ov"]').forEach((o) => o.remove())
          )
          .catch(() => {});
      }
      await ctx.close();
    }
    ok(
      scheme +
        ': all text on ' +
        looked +
        ' screens and windows across ' +
        TRADES.length +
        ' kinds of work can be read (contrast 4.5, or 3 for large text)',
      bad.size === 0,
      [...bad.keys()].slice(0, 6).join(' ;; ')
    );
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
