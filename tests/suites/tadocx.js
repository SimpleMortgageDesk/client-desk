const { chromium } = require('playwright');
const fs = require('fs'),
  cp = require('child_process');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const ctx = await b.newContext({
    viewport: { width: 1280, height: 900 },
    serviceWorkers: 'block',
    acceptDownloads: true
  });
  const p = await ctx.newPage();
  const er = [];
  p.on('pageerror', (e) => er.push(e.message));
  await p.goto('http://localhost:8766/?test=landlord');
  await p.waitForTimeout(2800);
  await p.evaluate(() => {
    const c = cases[0];
    taOpen(c.id);
  });
  await p.waitForTimeout(800);
  ok(
    'agreement window opens with the GOV.UK guidance link',
    await p.evaluate(
      () =>
        !!document.querySelector(
          '#taOv .dnote a[href*="renters-rights-act-overview-for-tenants#other-changes-from-1-may-2026"]'
        )
    )
  );
  ok(
    'window links the Information Sheet and has a Download Word button',
    await p.evaluate(
      () =>
        !!document.querySelector('#taOv .dnote a[href*="the-renters-rights-act-information-sheet-2026"]') &&
        !!document.querySelector('#taOv [data-tadocx]') &&
        !!document.querySelector('#taOv [data-tapdf="dl"]')
    )
  );
  const txt = await p.evaluate(() =>
    taBlocks(taRead())
      .map((b) =>
        [b.title, b.sub, b.h, b.p, (b.li || []).join(' '), (b.kv || []).map((x) => x.join(' ')).join(' ')]
          .filter(Boolean)
          .join(' ')
      )
      .join('\n')
  );
  const has = (n, re) => ok(n, re.test(txt), String(re));
  has(
    'Form 4A, once a year, not in first 12 months',
    /once a year[\s\S]*first 12 months[\s\S]*Form 4A[\s\S]*2 months/
  );
  has(
    'rent in advance: nothing before signing, max 1 month after',
    /before this agreement has been signed[\s\S]*no more than 1 month/
  );
  has('tenant notice: in writing, day rent due or day before', /the day the rent is due or the day before/);
  has(
    'section 190: similar terms point and definitions',
    /does not apply if this agreement already includes terms that do a similar thing[\s\S]*section 6[\s\S]*190\(9\)/
  );
  has(
    'guidance link text is in the agreement',
    /renters-rights-act-overview-for-tenants#other-changes-from-1-may-2026/
  );
  has('template disclaimer in the agreement', /produced from a template[\s\S]*not legal advice/);
  has(
    'Information Sheet headline and body are added',
    /The Renters’ Rights Act Information Sheet 2026[\s\S]*Form 4A[\s\S]*Keeping a pet[\s\S]*ground 4A/
  );
  const g = await p.evaluate(() => TA_GROUNDS.map((x) => x[0]).join(','));
  ok(
    'all the prior-notice grounds are offered',
    g === '2ZA,2ZB,2ZC,2ZD,4,4A,5,5A,5B,5C,5D,5E,5F,5G,5H,18',
    g
  );
  ok(
    'ticked ground shows with its meaning',
    await p.evaluate(() => {
      const d = taRead();
      d.grounds = { '4A': 1 };
      return taBlocks(d).some((b) => b.p && /Ground 4A \(properties rented to students/.test(b.p));
    })
  );
  ok(
    'Information Sheet can be left out',
    await p.evaluate(() => {
      const d = taRead();
      d.infoSheet = '';
      return !taBlocks(d).some((b) => b.title && /Information Sheet/.test(b.title));
    })
  );
  // Download Word
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#taOv [data-tadocx]')]);
  const f = '/tmp/claude-0/s/742327030747/scratchpad/cp/agreement.docx';
  await dl.saveAs(f);
  ok('file name ends .docx', /\.docx$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  const z = cp.spawnSync(
    'python3',
    [
      '-I',
      '-c',
      `
import zipfile,sys,re
import xml.dom.minidom as m
z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None
names=z.namelist();assert '[Content_Types].xml' in names and 'word/document.xml' in names and '_rels/.rels' in names
for n in names: m.parseString(z.read(n))
t=re.sub(r'<[^>]+>',' ',z.read('word/document.xml').decode())
print(len(t))
for k in ['Assured Periodic Tenancy Agreement','Form 4A','Renters’ Rights Act Information Sheet 2026','Important: this is a template','Signatures']:
  assert k in t,k
print('GOOD')
`,
      f
    ],
    { encoding: 'utf8' }
  );
  ok(
    'Word file is a valid zip with well-formed XML and the right words',
    /GOOD/.test(z.stdout),
    z.stdout + z.stderr
  );
  const pdf = await p.evaluate(() => {
    const b = taPdf(taRead());
    return b.length;
  });
  ok('PDF still builds', pdf > 3000, pdf);
  ok(
    'no sideways scroll',
    await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
  );
  ok('no script errors', er.length === 0, er.join('|'));
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
  await b.close();
})();
