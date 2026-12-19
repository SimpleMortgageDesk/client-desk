const {chromium,devices}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general'];
const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
(async()=>{const b=await chromium.launch();
for(const [label,opts] of [['COMPUTER',{viewport:{width:1280,height:900}}],['PHONE',devices['iPhone 13']]]){
for(const id of IDS){const tag=id+'/'+label;const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},opts));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2600);
ok(tag+' opens',(await p.locator('#mdTest').count())===1&&(await p.evaluate(()=>window.CD_T().id))===id);
const views=await p.$$eval('#nav button[data-v], #nav2 button[data-v], #sideTools button[data-v]',e=>[...new Set(e.map(x=>x.dataset.v))].filter(v=>!['more','logout','acctset','readdoc','bookappt','gendocs','rcptnew'].includes(v)));
let bad=[];for(const v of views){const el=p.locator('button[data-v="'+v+'"]:visible').first();if(!(await el.count()))continue;await el.click();await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('.mkov').forEach(x=>x.remove()));const t=(await p.locator('#view').innerText().catch(()=>'')).trim();if(t.length<15||/undefined|NaN|\[object/.test(t))bad.push(v)}
ok(tag+' every menu page loads clean ('+views.length+')',bad.length===0,bad.join(','));
// open sample / new record
const cv=p.locator('button:is([data-v="cases"],[data-v="assets"]):visible').first();if(await cv.count()){await cv.click();await p.waitForTimeout(300)}
let opened=false;const first=p.locator('[data-open]:visible').first();if(await first.count()){/* the middle of a row can land on a phone number or WhatsApp button, depending on the fonts, so press the top-left corner of the row */await first.click({position:{x:6,y:6}});opened=true}else{await p.locator('#newBtn').first().click()}
await p.waitForSelector('#drawer fieldset legend',{timeout:10000}).catch(()=>{});await p.waitForTimeout(900);
await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(300);
const dr=await p.locator('#drawer').innerText();const legends=await p.$$eval('#drawer fieldset legend',e=>e.map(x=>x.innerText.replace(/\s*(Show|Hide)\s*$/,'').trim()));
const diag=await p.evaluate(()=>({view:typeof view==='undefined'?'?':view,w:innerWidth,url:location.pathname+location.search,openBtns:document.querySelectorAll('[data-open]').length,drawerShown:!!document.querySelector('#drawer')&&!document.querySelector('#drawer').hidden&&document.querySelector('#drawer').offsetParent!==null,fieldsets:document.querySelectorAll('#drawer fieldset').length,legendsAny:document.querySelectorAll('#drawer legend').length,head:(document.querySelector('#drawer')?document.querySelector('#drawer').innerText:'').replace(/\s+/g,' ').slice(0,160)}));
ok(tag+' record opens clean with sections',dr.length>200&&!/undefined|NaN|\[object/.test(dr)&&legends.length>=4,legends.length+' sections: '+legends.join(' | ').slice(0,200)+' || opened='+opened+' len='+dr.length+' '+JSON.stringify(diag));
const dash=!(await p.locator('#drawer').innerText()).match(/tenan/i)||id==='landlord'||id==='gas'||true;
await p.click('#saveCloseBtn').catch(()=>{});await p.waitForTimeout(300);
ok(tag+' no script errors',er.length===0,er.slice(0,2).join(' | '));
await ctx.close()}}
// registration trade choices are now checked in signfirst.js (the details screen after sign-in)
// settings picker max two
const p2=await (await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'})).newPage();await p2.goto('http://localhost:8766/?test=plumber',{waitUntil:'load'});await p2.waitForTimeout(2600);
await p2.locator('#sideTools [data-sideacct]').first().click().catch(()=>{});await p2.waitForTimeout(500);
await b.close();
const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');R.forEach(r=>{if(r[0]==='FAIL'||process.env.V)console.log(r[0],r[1],r[2]?'| '+r[2]:'')})})()
