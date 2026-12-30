const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const R = [];
  const ok = (n, c, d) => {
    R.push(!!c);
    console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + (d || '')));
  };
  const PLAN = {
    ok: true,
    plan: {
      summary: 'A single storey rear extension, 5 m by 3 m.',
      drawing_ok: true,
      has_dimensions: true,
      jobs: [
        {
          job: 'brick',
          label: 'New side wall',
          l: 5,
          h: 2.4,
          w: 0,
          t: 0,
          a: 0,
          c: 0,
          y: 0,
          r: 0,
          basis: 'Written dimension 5000 on the plan',
          confidence: 'high'
        },
        {
          job: 'concrete',
          label: 'Base slab',
          l: 5,
          w: 3,
          h: 0,
          t: 150,
          a: 0,
          c: 0,
          y: 0,
          r: 0,
          basis: 'Slab 150 thick noted',
          confidence: 'low'
        }
      ],
      other_items: [{ what: 'Windows', qty: 2, unit: 'windows', basis: 'Two shown on the rear elevation' }],
      warnings: ['No scale shown on the drawing']
    }
  };
  for (const [nm, opt] of [
    ['pc', { viewport: { width: 1280, height: 900 } }],
    ['phone', devices['iPhone 13']]
  ]) {
    const ctx = await b.newContext({ ...opt, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const er = [];
    p.on('pageerror', (e) => er.push(e.message));
    const posts = [];
    let mode = 'ok';
    let getBody = { on: true };
    let postBody = PLAN;
    await p.route('**/api/plan', async (route) => {
      const rq = route.request();
      if (rq.method() === 'GET')
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(getBody)
        });
      posts.push(JSON.parse(rq.postData() || '{}'));
      if (mode === 'free used')
        return route.fulfill({
          status: 402,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'free used', free_total: 10 })
        });
      if (mode === 'daily')
        return route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'daily' })
        });
      if (mode === 'closed')
        return route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'not available yet' })
        });
      if (mode === 'busy')
        return route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'too many' })
        });
      if (mode === 'fail')
        return route.fulfill({
          status: 424,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'unavailable', why: 'the reading service declined this file' })
        });
      await new Promise((r) => setTimeout(r, 600));
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(postBody) });
    });
    await p.goto('http://localhost:8766/?test=landlord');
    await p.waitForTimeout(2500);
    await p.evaluate(() => {
      window.__can = false;
      window.__up = [];
      window.CD_files = {
        can: () => window.__can,
        max: 50 * 1024 * 1024,
        where: () => 'Test storage',
        upload: async (folder, name, blob, cat, root) => {
          window.__up.push({ folder, name, root, size: blob.size });
          return {
            name,
            url: 'https://example.invalid/' + encodeURIComponent(name),
            id: 'fid' + window.__up.length,
            folder: { name: folder }
          };
        }
      };
    });
    await p.evaluate(() => {
      view = 'assets';
      render();
    });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-prnew]').click());
    await p.waitForTimeout(400);
    await p.fill('#prOv input[data-f="name"]', 'Rear extension');
    ok(
      nm + ': when reading is on, the Materials section has a Read a plan or drawing button',
      await p.evaluate(() => !!document.getElementById('prPlanBtn'))
    );
    const pdf = {
      name: 'rear-extension.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n' + 'x'.repeat(2000))
    };
    const choose = async (file) => {
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#prPlanBtn')]);
      await fc.setFiles(file);
      await p.waitForTimeout(250);
    };
    /* the permission window comes first */
    await choose(pdf);
    const ask = await p.evaluate(() =>
      document.getElementById('plOv') ? document.getElementById('plOv').innerText : ''
    );
    ok(
      nm +
        ': a permission window names the file and says where it goes (Anthropic), that we do not keep it, and that it can be wrong',
      /rear-extension\.pdf/.test(ask) &&
        /Anthropic/.test(ask) &&
        /does not keep it/.test(ask) &&
        /can be wrong/.test(ask),
      ask.slice(0, 160)
    );
    ok(nm + ': nothing is sent until the person agrees', posts.length === 0);
    await p.click('#plOv [data-plclose]');
    ok(
      nm + ': Cancel closes it and sends nothing',
      !(await p.evaluate(() => !!document.getElementById('plOv'))) && posts.length === 0
    );
    /* wrong file type and too big */
    await choose({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    ok(
      nm + ': a text file is refused with a message',
      await p.evaluate(
        () => !document.getElementById('plOv') && /Choose a PDF or a photo/.test(document.body.innerText)
      )
    );
    await choose({
      name: 'huge.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(11 * 1024 * 1024, 65)
    });
    ok(
      nm + ': a file over 10 MB is refused with a message',
      await p.evaluate(() => !document.getElementById('plOv') && /over 10 MB/.test(document.body.innerText))
    );
    ok(nm + ': and still nothing was sent', posts.length === 0);
    /* a refusal from the service */
    mode = 'busy';
    await choose(pdf);
    await p.click('#plGo');
    await p.waitForTimeout(900);
    ok(
      nm + ': too many readings gives a friendly message, not an error page',
      await p.evaluate(() => /read a lot of plans/.test(document.getElementById('plOv').innerText))
    );
    await p.click('#plOv [data-plclose]');
    mode = 'fail';
    await choose(pdf);
    await p.click('#plGo');
    await p.waitForTimeout(900);
    ok(
      nm + ': a failed reading says why and points to the job boxes',
      await p.evaluate(
        () =>
          /could not be read just now/.test(document.getElementById('plOv').innerText) &&
          /job boxes/.test(document.getElementById('plOv').innerText)
      )
    );
    await p.click('#plOv [data-plclose]');
    /* a good reading */
    mode = 'ok';
    await choose(pdf);
    await p.click('#plGo');
    await p.waitForTimeout(150);
    ok(
      nm + ': while it reads, it says to keep the window open',
      await p.evaluate(() => /Please keep this window open/.test(document.getElementById('plOv').innerText))
    );
    await p.waitForSelector('#plAdd', { timeout: 5000 });
    const sent = posts[posts.length - 1];
    ok(
      nm + ': the file went as base64 with its type, and no sign-in header was needed in the test copy',
      sent.type === 'application/pdf' &&
        sent.name === 'rear-extension.pdf' &&
        typeof sent.data === 'string' &&
        sent.data.length > 100 &&
        Buffer.from(sent.data, 'base64').toString().startsWith('%PDF')
    );
    const view = await p.evaluate(() => document.getElementById('plOv').innerText);
    ok(
      nm + ': the result shows the summary, the warning, both jobs with their confidence, and the other item',
      /single storey rear extension/.test(view) &&
        /No scale shown/.test(view) &&
        /New side wall/.test(view) &&
        /Base slab/.test(view) &&
        /high confidence/.test(view) &&
        /low confidence/.test(view) &&
        /Windows/.test(view),
      view.slice(0, 200)
    );
    ok(
      nm + ': the sizes are filled in and can be changed',
      await p.evaluate(
        () =>
          document.querySelector('#plOv input[data-plj="0"][data-plk="l"]').value === '5' &&
          document.querySelector('#plOv input[data-plj="0"][data-plk="h"]').value === '2.4' &&
          document.querySelector('#plOv input[data-plj="1"][data-plk="t"]').value === '150'
      )
    );
    /* untick the slab, change the wall length, add */
    await p.evaluate(() => document.querySelector('#plOv input[type=checkbox][data-plj="1"]').click());
    await p.fill('#plOv input[data-plj="0"][data-plk="l"]', '6');
    await p.click('#plAdd');
    await p.waitForTimeout(300);
    const mats = await p.evaluate(() =>
      projItems[0].materials.map((m) => m.what + '|' + m.qty + '|' + m.unit + '|' + m.price + '|' + m.note)
    );
    ok(
      nm + ': a 6 m by 2.4 m wall becomes 908 bricks, worked out with the same maths as the job boxes',
      mats.some((m) => /^Facing bricks\|908\|bricks\|0\.75\|/.test(m)),
      mats.join(' ;; ')
    );
    ok(nm + ': the unticked slab was not added', !mats.some((m) => /concrete/i.test(m)));
    ok(
      nm + ': the other item is added with no price, to be filled in',
      mats.some((m) => /^Windows\|2\|windows\|\|/.test(m)),
      mats.join(' ;; ')
    );
    ok(
      nm + ': each added item says it came from the plan',
      mats.every((m) => /From your plan/.test(m))
    );
    ok(
      nm + ': the window closes and the list and total show',
      await p.evaluate(
        () => !document.getElementById('plOv') && document.querySelectorAll('#prMat .prmat').length === 2
      )
    );
    /* off */
    await p.evaluate(() => {
      matPlanIs = false;
      pjDraw();
    });
    ok(
      nm + ': when reading is switched off the button is not shown',
      await p.evaluate(() => !document.getElementById('prPlanBtn'))
    );
    /* keeping a copy of the plan in the project's documents */
    await p.evaluate(() => {
      matPlanIs = true;
      pjDraw();
    });
    ok(
      nm + ': with no storage connected, the permission window has no save box',
      await (async () => {
        await choose(pdf);
        const has = await p.evaluate(() => !!document.getElementById('plSave'));
        await p.click('#plOv [data-plclose]');
        return !has;
      })()
    );
    await p.evaluate(() => {
      window.__can = true;
    });
    await choose(pdf);
    ok(
      nm + ': with storage connected, the window offers to save the plan, ticked, naming where',
      await p.evaluate(() => {
        const c = document.getElementById('plSave');
        return !!c && c.checked && /Test storage/.test(document.getElementById('plOv').innerText);
      })
    );
    await p.click('#plGo');
    await p.waitForSelector('#plAdd', { timeout: 5000 });
    await p.waitForTimeout(500);
    const up = await p.evaluate(() => window.__up);
    ok(
      nm + ': the plan was saved to the Projects folder under its own file name',
      up.length === 1 &&
        up[0].name === 'rear-extension.pdf' &&
        up[0].root === 'Projects' &&
        /Rear extension/.test(up[0].folder),
      JSON.stringify(up)
    );
    ok(
      nm + ': it is listed on the project as a plan or drawing',
      await p.evaluate(() =>
        projItems[0].files.some((f) => f.k === 'plans' && f.name === 'rear-extension.pdf')
      )
    );
    ok(
      nm + ': and it shows in the project documents list',
      await p.evaluate(() => /rear-extension\.pdf/.test(document.getElementById('prDocs').innerText))
    );
    await p.click('#plOv [data-plclose]');
    await choose(pdf);
    await p.evaluate(() => document.getElementById('plSave').click());
    await p.click('#plGo');
    await p.waitForSelector('#plAdd', { timeout: 5000 });
    await p.waitForTimeout(400);
    ok(
      nm + ': with the box unticked, nothing more is saved',
      (await p.evaluate(() => window.__up.length)) === 1
    );
    await p.click('#plOv [data-plclose]');
    /* the free readings: one a day, ten for life, then it asks to pay (not built yet) */
    const askAgain = async () => {
      await p.evaluate(() => {
        matPlanIs = true;
        pjDraw();
      });
      await choose(pdf);
      return p.evaluate(() => document.getElementById('plOv').innerText);
    };
    getBody = { on: true, can: true, owner: false, free_left: 10, today_left: 1, free_total: 10 };
    let w = await askAgain();
    ok(
      nm + ': a person sees how many free readings they have left, and that it is one a day',
      /Free readings left: 10 of 10/.test(w) &&
        /one a day/.test(w) &&
        (await p.evaluate(() => !document.getElementById('plGo').disabled)),
      w.slice(0, 200)
    );
    await p.click('#plOv [data-plclose]');
    getBody = { on: true, can: true, owner: false, free_left: 9, today_left: 0, free_total: 10 };
    w = await askAgain();
    ok(
      nm + ': when today\u2019s reading is used, it says come back tomorrow and the button is off',
      /Free readings left: 9 of 10/.test(w) &&
        /today.s free reading\. Come back tomorrow/.test(w) &&
        (await p.evaluate(() => document.getElementById('plGo').disabled)),
      w.slice(0, 220)
    );
    await p.click('#plOv [data-plclose]');
    getBody = { on: true, can: true, owner: false, free_left: 0, today_left: 0, free_total: 10 };
    w = await askAgain();
    ok(
      nm + ': when all ten are used, it says paid readings are coming soon and the button is off',
      /used your 10 free readings\. Paid readings are coming soon/.test(w) &&
        (await p.evaluate(() => document.getElementById('plGo').disabled)),
      w.slice(0, 220)
    );
    await p.click('#plOv [data-plclose]');
    getBody = { on: true, can: true, owner: true };
    w = await askAgain();
    ok(
      nm + ': the owner testing sees there is no limit',
      /Owner testing: no limit/.test(w) &&
        (await p.evaluate(() => !document.getElementById('plGo').disabled)),
      w.slice(0, 160)
    );
    await p.click('#plOv [data-plclose]');
    /* the server's answers */
    getBody = { on: true, can: true, owner: false, free_left: 10, today_left: 1, free_total: 10 };
    for (const [m, re, label] of [
      ['free used', /used your 10 free readings\. Paid readings are coming soon/, 'ten used (402)'],
      ['daily', /used today.s free reading\. Come back tomorrow/, 'one a day (429)'],
      ['closed', /not available on your account yet/, 'not open yet (403)']
    ]) {
      mode = m;
      await askAgain();
      await p.click('#plGo');
      await p.waitForTimeout(500);
      ok(
        nm + ': the answer ' + label + ' gives a plain message',
        await p.evaluate((src) => new RegExp(src).test(document.getElementById('plOv').innerText), re.source)
      );
      await p.click('#plOv [data-plclose]');
    }
    mode = 'ok';
    postBody = Object.assign({}, PLAN, { free_left: 8, today_left: 0, free_total: 10 });
    await askAgain();
    await p.click('#plGo');
    await p.waitForSelector('#plAdd', { timeout: 5000 });
    ok(
      nm + ': after a reading, the results show the free readings left',
      await p.evaluate(() => /Free readings left: 8 of 10/.test(document.getElementById('plOv').innerText))
    );
    await p.click('#plOv [data-plclose]');
    /* someone who may not use it yet does not see the button */
    getBody = { on: true, can: false };
    await p.evaluate(() => {
      matPlanIs = null;
      pjDraw();
    });
    await p.waitForTimeout(500);
    ok(
      nm + ': someone who may not use it yet does not see the button',
      await p.evaluate(() => !document.getElementById('prPlanBtn'))
    );
    await p.goto('http://localhost:8766/privacy.html');
    ok(
      nm + ': the privacy page names Anthropic and says what is sent and that we do not keep it',
      await p.evaluate(
        () =>
          /Anthropic/.test(document.body.innerText) &&
          /Read a plan or drawing/.test(document.body.innerText) &&
          /do not keep the file/.test(document.body.innerText)
      )
    );
    ok(nm + ': no page errors', er.length === 0, er.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(R.filter((x) => !x).length + ' failed of ' + R.length);
})();
