const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general','both'];
(async()=>{const b=await chromium.launch();
for(const id of IDS){const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},devices['iPhone 13']));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2500);const tag=id;
ok(tag+': Menu button shown, old rows hidden',(await p.isVisible('#mnuBtn'))&&!(await p.isVisible('#nav'))&&!(await p.isVisible('#nav2')));
ok(tag+': panel closed at start',!(await p.isVisible('#mnuPanel')));
await p.click('#mnuBtn');await p.waitForTimeout(200);
const items=await p.$$eval('#mnuPanel button',e=>e.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
ok(tag+': panel opens with sections, Settings and Log out',(await p.isVisible('#mnuPanel'))&&items.length>=5&&items.includes('Settings')&&items.includes('Log out'),items.join(' | '));
// go to a section
const first=await p.$$eval('#mnuPanel button[data-v]',e=>e.map(x=>x.dataset.v).filter(v=>!['bookappt','gendocs'].includes(v)));
const pick=first.find(v=>v!==(first[0]))||first[0];
await p.click('#mnuPanel button[data-v="'+pick+'"]');await p.waitForTimeout(500);
ok(tag+': choosing an item closes the menu and opens that page',!(await p.isVisible('#mnuPanel'))&&(await p.locator('#view').innerText()).trim().length>10);
// outside click closes
await p.click('#mnuBtn');await p.waitForTimeout(150);await p.mouse.click(4,4);await p.waitForTimeout(200);
ok(tag+': tapping outside closes it',!(await p.isVisible('#mnuPanel')));
// settings
await p.click('#mnuBtn');await p.waitForTimeout(250);await p.click('#mnuPanel [data-mnuset]',{timeout:5000});await p.waitForTimeout(600);
ok(tag+': Settings opens from the menu',(await p.locator('.cds-ov').count())>=1);
await p.evaluate(()=>document.querySelectorAll('.cds-ov').forEach(x=>x.remove()));
ok(tag+': no script errors',er.length===0,er.slice(0,2).join(' | '));
if(id==='gas'){await p.click('#mnuBtn');await p.waitForTimeout(250);await p.screenshot({path:'mnu-open.png'})}
await ctx.close()}
// desktop unchanged
const pc=await (await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'})).newPage();await pc.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await pc.waitForTimeout(2300);
ok('desktop: no Menu button, normal nav shown',!(await pc.isVisible('#mnuBtn'))&&(await pc.isVisible('#nav')));
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');R.forEach(r=>{if(r[0]==='FAIL')console.log(r[0],r[1],r[2]?'| '+r[2]:'')})})()
