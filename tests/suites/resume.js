const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>{R.push([v?'PASS':'FAIL',n,i||'']);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
for(const [trade,label] of [['gas','Gas'],['landlord','Landlord'],['plumber','Plumber']]){
 for(const [dn,o] of [['pc',{viewport:{width:1300,height:900}}],['phone',devices['iPhone 13']]]){
  if(dn==='phone'&&trade!=='gas')continue;const tag=trade+'/'+dn;
  const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},o));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.addInitScript(()=>{try{if(!localStorage.getItem('cd.owner'))localStorage.setItem('cd.owner','ms:test@example.com')}catch(e){}});
  await p.goto('http://localhost:8766/?test='+trade,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});
  ok(tag+': nothing offered when nothing was saved',await p.locator('#resumeBar').count()===0);
  // go to a record: first list item that opens a drawer
  await p.evaluate(()=>{const b=document.querySelector('button:is([data-v="cases"],[data-v="assets"])');if(b)b.click()});await p.waitForTimeout(800);
  const opened=await p.evaluate(async()=>{const links=[...document.querySelectorAll('[data-open]')].filter(e=>e.offsetParent);const t=links[0];if(!t)return null;t.click();await new Promise(r=>setTimeout(r,900));const d=document.getElementById('drawer');return d&&!d.hidden?(window.CD_resumeGet()||{}).id:null});
  ok(tag+': a record opened',!!opened,String(opened));
  await p.waitForTimeout(4500);
  const saved=await p.evaluate(()=>localStorage.getItem('cd.resume'));const sj=saved&&JSON.parse(saved);
  ok(tag+': position saved with ids only (no names)',!!sj&&sj.s.id===opened&&!/Sample|Test User/.test(saved),saved);
  // "log back in" = fresh load
  await p.goto('http://localhost:8766/?test='+trade,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(sv=>{const e=document.getElementById('mdTest');if(e)e.remove();localStorage.setItem('cd.resume',sv);window.CD_resumeOffer()},saved);await p.waitForTimeout(1200);
  const bar=await p.evaluate(()=>{const e=document.getElementById('resumeBar');return e?{t:e.innerText.replace(/\s+/g,' '),over:document.documentElement.scrollWidth>innerWidth+1,r:Math.round(e.getBoundingClientRect().right),vw:innerWidth}:null});
  ok(tag+': after login it offers to pick up where you left off, naming the client',!!bar&&/Pick up where you left off/.test(bar.t)&&/Continue/.test(bar.t)&&/No thanks/.test(bar.t),bar&&bar.t);
  ok(tag+': offer fits the screen',!!bar&&!bar.over&&bar.r<=bar.vw);
  if(trade==='gas'&&dn==='pc')await p.screenshot({path:'full/resume-pc.png'});if(trade==='gas'&&dn==='phone')await p.screenshot({path:'full/resume-phone.png'});
  await p.click('#resumeBar .rb-go',{timeout:3000}).catch(()=>{});await p.waitForTimeout(1200);
  const after=await p.evaluate(()=>{const d=document.getElementById('drawer');return {open:d&&!d.hidden,id:(window.CD_resumeGet()||{}).id,bar:!!document.getElementById('resumeBar'),keep:localStorage.getItem('cd.resume')}});
  ok(tag+': Continue reopens the same client',after.open&&after.id===opened,JSON.stringify(after));ok(tag+': offer gone after Continue',!after.bar);
  // No thanks path
  await p.goto('http://localhost:8766/?test='+trade,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(sv=>{localStorage.setItem('cd.resume',sv);window.CD_resumeOffer()},saved);await p.waitForTimeout(1200);
  if(await p.locator('#resumeBar').count()){await p.click('#resumeBar .rb-no');await p.waitForTimeout(300);ok(tag+': No thanks removes the offer and the saved position',await p.locator('#resumeBar').count()===0&&!(await p.evaluate(()=>localStorage.getItem('cd.resume'))))}else ok(tag+': second offer shown',false);
  ok(tag+': no script errors',er.length===0,er.join('|'));await ctx.close()}}
// different account must not see it; old one expires
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}});const p=await ctx.newPage();
 await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{localStorage.setItem('cd.owner','ms:other@example.com');localStorage.setItem('cd.resume',JSON.stringify({a:'ms:test@example.com',s:{trade:'gas',view:'cases',id:null,sc:0,home:false},t:Date.now()}));window.CD_resumeOffer()});await p.waitForTimeout(1200);
 ok('another account on the same device is not offered someone else\'s position',await p.locator('#resumeBar').count()===0);await ctx.close()}
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}});const p=await ctx.newPage();
 await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{localStorage.setItem('cd.owner','ms:test@example.com');localStorage.setItem('cd.resume',JSON.stringify({a:'ms:test@example.com',s:{trade:'gas',view:'cases',id:null,sc:0,home:false},t:Date.now()-8*864e5}));window.CD_resumeOffer()});await p.waitForTimeout(1200);
 ok('a position older than 7 days is not offered',await p.locator('#resumeBar').count()===0);await ctx.close()}
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');f.forEach(r=>console.log(r.join(' | ')))})()
