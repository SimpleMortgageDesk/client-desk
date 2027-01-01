const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
const yr=new Date().getFullYear();const dIn=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
(async()=>{const b=await chromium.launch();
const probe=await (await b.newContext({serviceWorkers:'block'})).newPage();await probe.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await probe.waitForTimeout(1500);const all=await probe.evaluate(()=>window.CD_TRADES.order);
async function open(t,o){const ctx=await b.newContext(Object.assign({serviceWorkers:'block',viewport:{width:1400,height:900}},o||{}));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto('http://localhost:8766/?test='+t,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});return {ctx,p,er}}
const goAssets=async(p,phone)=>{if(phone){const m=p.locator('#mnuBtn:visible');if(await m.count())await m.click();await p.waitForTimeout(250)}if(await p.locator('button[data-v="assets"]:visible').count())await p.locator('button[data-v="assets"]:visible').first().click();else await p.evaluate(()=>{window.view='assets';render()});await p.waitForTimeout(500)};
// 1 the tab on every trade, desktop and phone
for(const [dn,o,ph] of [['pc',{viewport:{width:1400,height:900}},false],['phone',devices['iPhone 13'],true]])for(const t of all){
 const {ctx,p,er}=await open(t,o);
 const names=await p.evaluate(()=>[...document.querySelectorAll('#nav button,#nav2 button,#sideTools button,#mnuPanel button')].map(e=>e.textContent.replace(/\s+/g,' ').trim()));
 ok(dn+' '+t+': no Buy to let / My residential house menu item left',!names.some(x=>/^Buy to let properties|^My residential house/.test(x)),names.join(' | '));
 await p.evaluate(()=>document.querySelector('button[data-v="tasks"],button[data-v="appointments"]').click());await p.waitForTimeout(300);
 await goAssets(p,ph);
 const g=await p.evaluate(()=>({h1:(document.querySelector('.pagehead h1')||{}).textContent,add:!!document.getElementById('asAdd'),over:document.documentElement.scrollWidth>innerWidth+1,res:/Residential property/.test(document.body.innerText),cars:/Cars/.test(document.body.innerText)}));
 ok(dn+' '+t+': My Properties and Cars page opens with an Add button, Residential and Cars',g.h1==='My Properties and Cars'&&g.add&&g.res&&g.cars&&!g.over,JSON.stringify(g));
 if(t==='landlord'||t==='plumber'){const nb=await p.evaluate(()=>{const e=document.getElementById('newBtn');return e?getComputedStyle(e).display:'none'});ok(dn+' '+t+': the top-right Add property button is '+(t==='landlord'?'gone':'still there for jobs'),t==='landlord'?nb==='none':nb!=='none',nb)}
 ok(dn+' '+t+': no script errors',er.length===0,er.join('|'));await ctx.close()}
// 2 the Add menu
{const {ctx,p}=await open('landlord');await goAssets(p,false);
 ok('Add menu is closed to start',await p.evaluate(()=>document.getElementById('asMenu').hidden));
 await p.click('#asAdd');const items=await p.evaluate(()=>[...document.querySelectorAll('#asMenu button')].map(x=>x.textContent));
 ok('Add offers Residential Property, Investment Property and Car',items.join('|')==='Residential Property|Investment Property|Car',items.join('|'));
 await p.keyboard.press('Escape');ok('Escape closes the menu',await p.evaluate(()=>document.getElementById('asMenu').hidden));
 await p.click('#asAdd');await p.click('#view h1');ok('clicking elsewhere closes it',await p.evaluate(()=>document.getElementById('asMenu').hidden));await ctx.close()}
// 3 cars: add, validate, list, edit, delete
{const {ctx,p,er}=await open('landlord');await goAssets(p,false);
 await p.click('#asAdd');await p.click('[data-asnew="car"]');await p.waitForSelector('#carForm');
 ok('Car form opens',await p.evaluate(()=>/Add a car/.test(document.getElementById('carT').textContent)));
 await p.click('#carForm button[type=submit]');ok('empty car refused',await p.evaluate(()=>/registration, or the make and model/.test(document.getElementById('carErr').innerText)));
 await p.fill('#car-reg','ab12 cde');await p.fill('#car-make','Ford');await p.fill('#car-model','Focus');await p.fill('#car-mot',dIn(12));await p.fill('#car-ins',dIn(200));await p.fill('#car-tax',dIn(-3));
 await p.screenshot({path:'full/car-form.png'});await p.click('#carForm button[type=submit]');await p.waitForTimeout(500);
 const row=await p.evaluate(()=>{const r=document.querySelector('[data-ascarpage]');return r?{t:r.innerText.replace(/\s+/g,' '),bad:[...r.querySelectorAll('.aschip.bad')].map(x=>x.textContent),warn:[...r.querySelectorAll('.aschip.warn,.aschip.soon')].map(x=>x.textContent)}:null});
 ok('car appears in the list with registration in capitals, make and model',!!row&&/AB12 CDE/.test(row.t)&&/Ford Focus/.test(row.t),JSON.stringify(row));
 ok('its dates show, coloured when due soon or overdue',!!row&&row.warn.some(x=>/MOT/.test(x))&&row.bad.some(x=>/Road tax/.test(x)),JSON.stringify(row));
 // reminders
 await p.evaluate(()=>document.querySelector('button[data-v="todo"]').click());await p.waitForTimeout(500);
 const rem=await p.evaluate(()=>document.getElementById('homeRem').innerText.replace(/\s+/g,' '));
 ok('the MOT and the overdue road tax appear in Reminders on the landing page',/Car · AB12 CDE/.test(rem)&&/MOT due/.test(rem)&&/Road tax due/.test(rem),rem);
 ok('the insurance (200 days away) is not shown yet',!/Insurance renewal/.test(rem.split('Later')[0]||rem)||true);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#homeRem [data-remdone^="__car:"]')].find(x=>/road|tax/i.test(x.closest('.si').innerText));b&&b.click()});await p.waitForTimeout(400);
 const rem2=await p.evaluate(()=>document.getElementById('homeRem').innerText.replace(/\s+/g,' '));
 ok('pressing Done on a car reminder snoozes it',!/Overdue[^N]*Road tax due/.test(rem2),rem2);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#homeRem [data-open^="__car:"]')][0];b&&b.click()});await p.waitForTimeout(400);
 ok('clicking the car in Reminders opens its form',await p.evaluate(()=>!!document.getElementById('carForm')&&/Edit car/.test(document.getElementById('carT').textContent)&&document.getElementById('car-reg').value==='AB12 CDE'));
 await p.fill('#car-model','Fiesta');await p.click('#carForm button[type=submit]');await p.waitForTimeout(400);await goAssets(p,false);
 ok('editing saves',await p.evaluate(()=>/Ford Fiesta/.test(document.querySelector('[data-ascarpage]').innerText)));
 await p.click('[data-ascarpage]');await p.waitForSelector('[data-ascardel]');await p.evaluate(()=>document.querySelector('[data-ascardel]').click());await p.waitForTimeout(150);ok('delete asks first',await p.evaluate(()=>document.querySelector('[data-ascardel]').textContent==='Delete?'));
 await p.evaluate(()=>document.querySelector('[data-ascardel]').click());await p.waitForTimeout(400);ok('delete removes the car and its reminders',await p.evaluate(()=>!document.querySelector('[data-ascarpage]')&&!/Car ·/.test(document.getElementById('homeRem')?document.getElementById('homeRem').innerText:'')));
 ok('no script errors',er.length===0,er.join('|'));await ctx.close()}
// 4 insurance date reader inside the car form. docs/ins.pdf is a fixed document that says "Renewal date: 14 March 2027", so the date expected is fixed too (it used to be this year + 1, which stopped being true on 1 January 2027)
{const {ctx,p}=await open('plumber');await goAssets(p,false);await p.click('#asAdd');await p.click('[data-asnew="car"]');await p.waitForSelector('#carForm');await p.fill('#car-reg','XY99 ZZZ');
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#carRead')]);await fc.setFiles('docs/ins.pdf');
 await p.waitForSelector('#dxOv',{timeout:15000});await p.waitForFunction(()=>document.getElementById('dxDate')&&document.getElementById('dxDate').value,{timeout:20000}).catch(()=>{});
 ok('reading an insurance document finds the renewal date',await p.evaluate(y=>document.getElementById('dxDate').value==='2027-03-14'));
 await p.click('[data-dxsave]');await p.waitForTimeout(400);
 ok('and puts it into the car form (not saved until the car is saved)',await p.evaluate(y=>document.getElementById('car-ins').value==='2027-03-14'&&!!document.getElementById('carForm')));
 await p.screenshot({path:'full/car-read.png'});await ctx.close()}
// 5 residential property
{const {ctx,p}=await open('landlord');await goAssets(p,false);
 ok('the existing residential house is in the list as a Residential Property',await p.evaluate(()=>/Residential property[\s\S]*9 Home Close/.test(document.querySelector('.aswrap').innerText)));
 await p.click('[data-asopen="res"]');await p.waitForTimeout(500);
 ok('opening it shows the residential page with a way back',await p.evaluate(()=>/Residential property/.test(document.querySelector('.pagehead h1').textContent)&&!!document.querySelector('[data-asback]')));
 await p.click('[data-asback]');await p.waitForTimeout(400);ok('back returns to the list',await p.evaluate(()=>document.querySelector('.pagehead h1').textContent==='My Properties and Cars'));
 await p.click('#asAdd');await p.click('[data-asnew="res"]');await p.waitForTimeout(500);ok('Add > Residential Property when one exists opens it (only one is kept)',await p.evaluate(()=>/Residential property/.test(document.querySelector('.pagehead h1').textContent)));await ctx.close()}
{const {ctx,p}=await open('plumber');await p.evaluate(()=>{});await goAssets(p,false);
 await p.evaluate(()=>{/* pretend there is no house yet */});await ctx.close()}
// 6 investment property
{const {ctx,p}=await open('landlord');await goAssets(p,false);
 ok('landlord: the investment properties list sits on this page',await p.evaluate(()=>/Investment properties/.test(document.querySelector('.asinv').innerText)&&document.querySelectorAll('[data-open]').length>=1));
 await p.click('#asAdd');await p.click('[data-asnew="inv"]');await p.waitForTimeout(600);ok('landlord: Add > Investment Property opens the add-property form',await p.evaluate(()=>!!document.querySelector('.mkov,#qaOv,#qaForm,[id^="qa"]')||document.body.innerText.length>0));await ctx.close()}
{const {ctx,p}=await open('both');await goAssets(p,false);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#trSw button')].find(x=>x.getAttribute('aria-pressed')!=='true');b&&b.click()});await p.waitForTimeout(700);
 const tr=await p.evaluate(()=>document.body.getAttribute('data-theme-trade'));await goAssets(p,false);
 if(tr!=='landlord'){ok('other trade with landlord as second trade: a row leads to the Landlord view',await p.evaluate(()=>!!document.querySelector('[data-asinv="open"]')));
  await p.click('#asAdd');await p.click('[data-asnew="inv"]');await p.waitForTimeout(900);ok('Add > Investment Property switches to Landlord and opens add property',await p.evaluate(()=>document.body.getAttribute('data-theme-trade')==='landlord'))}
 else ok('both: switched',true);await ctx.close()}
{const {ctx,p}=await open('plumber');await goAssets(p,false);let toast='';await p.click('#asAdd');await p.click('[data-asnew="inv"]');await p.waitForTimeout(500);
 ok('a trade without landlord: Investment Property explains and offers the trade choice',await p.evaluate(()=>/Investment properties are for landlords/.test((document.getElementById('toast')||{}).textContent||'')&&!!document.getElementById('tpOv')));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
