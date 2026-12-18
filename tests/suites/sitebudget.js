const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const FILL=[['Take-home pay','2400','m'],['Other income','150','m'],['Council tax','1800','y'],['Gas and electricity','30','w'],['Food and household','100','w'],['Water','120','q'],['Savings','65','f'],['Mortgage or rent','820','m']];
let siteSum=null;
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[],posts=[];p.on('pageerror',e=>er.push(e.message));p.on('request',r=>{if(r.method()!=='GET'&&!/localhost/.test('x'))posts.push(r.method()+' '+r.url())});
 await p.goto('http://localhost:8766/calculators/budget-planner.html');await p.waitForTimeout(1200);const L=mode+': ';
 ok(L+'the page has four groups of lines',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#budget .budgh h3')].map(h=>h.innerText)))==='["Money coming in","Your home","Living costs","Debts and savings"]');
 await p.evaluate(F=>{for(const [label,val,freq] of F){const r=[...document.querySelectorAll('#budget .budrow')].find(r=>r.querySelector('.budl').value===label);const a=r.querySelector('.buda');a.value=val;a.dispatchEvent(new Event('input',{bubbles:true}));const f=r.querySelector('.budf');f.value=freq;f.dispatchEvent(new Event('change',{bubbles:true}))}},FILL);
 await p.waitForTimeout(300);
 const out=await p.evaluate(()=>document.getElementById('out').innerText.replace(/\s+/g,' '));
 // in 2550 ; out 820+150+130+433.33+40+70.42 = 1643.75 ; left 906.25
 ok(L+'the sums are right (weekly, every 4 weeks, quarterly and yearly turned into a month)',/£2,550\.00/.test(out)&&/£1,643\.75/.test(out)&&/£906\.25/.test(out)&&/£10,875\.00 a year/.test(out),out);
 siteSum=out;
 ok(L+'it shows where the money goes by group',/Your home/.test(out)&&/Living costs/.test(out)&&/Debts and savings/.test(out)&&/% of what comes in/.test(out),out);
 await p.evaluate(()=>{const r=[...document.querySelectorAll('#budget .budrow')].find(r=>r.querySelector('.budl').value==='Take-home pay');const a=r.querySelector('.buda');a.value='900';a.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(200);
 ok(L+'when more goes out than comes in it says Short in solid red',await p.evaluate(()=>{const e=document.querySelector('#out .budleft');return /neg/.test(e.className)&&/Short/.test(e.innerText)&&getComputedStyle(e).backgroundColor==='rgb(198, 40, 40)'}));
 await p.evaluate(()=>{const r=[...document.querySelectorAll('#budget .budrow')].find(r=>r.querySelector('.budl').value==='Take-home pay');const a=r.querySelector('.buda');a.value='2400';a.dispatchEvent(new Event('input',{bubbles:true}))});
 await p.evaluate(()=>document.querySelector('[data-badd="living"]').click());await p.waitForTimeout(200);
 ok(L+'a line can be added',await p.evaluate(()=>document.querySelectorAll('[data-bg="living"] .budrow').length===6));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-bg="living"] [data-bdel]')];b[b.length-1].click()});await p.waitForTimeout(200);
 ok(L+'a line can be removed',await p.evaluate(()=>document.querySelectorAll('[data-bg="living"] .budrow').length===5));
 ok(L+'nothing is kept by default',await p.evaluate(()=>localStorage.getItem(BUD.key)===null));
 await p.evaluate(()=>{const k=document.getElementById('budkeep');k.checked=true;k.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(200);
 ok(L+'ticking the box keeps the figures in this browser',await p.evaluate(()=>!!localStorage.getItem(BUD.key)));
 await p.reload();await p.waitForTimeout(1000);
 ok(L+'after a reload the figures are still there',await p.evaluate(()=>[...document.querySelectorAll('#budget .budrow')].some(r=>r.querySelector('.budl').value==='Take-home pay'&&r.querySelector('.buda').value==='2400')&&document.getElementById('budkeep').checked));
 await p.evaluate(()=>document.querySelector('[data-breset]').click());await p.waitForTimeout(300);
 ok(L+'Start again clears the figures and what was kept',await p.evaluate(()=>localStorage.getItem(BUD.key)===null&&![...document.querySelectorAll('#budget .buda')].some(a=>a.value!=='')));
 ok(L+'with nothing entered the printout says so instead of printing zeros',await p.evaluate(()=>/No figures have been entered yet/.test(document.getElementById('printsum').innerText)&&!document.querySelector('#printsum .pbsum')));
 ok(L+'the print summary lists the lines',await p.evaluate(()=>{const a=[...document.querySelectorAll('#budget .budrow')].find(r=>r.querySelector('.budl').value==='Take-home pay').querySelector('.buda');a.value='1000';a.dispatchEvent(new Event('input',{bubbles:true}));return /Take-home pay/.test(document.getElementById('printsum').innerText)&&!!document.querySelector('#printsum .pbsum')&&!!document.querySelector('#printsum .pbgrp table')}));
 ok(L+'no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok(L+'nothing was sent anywhere',posts.length===0,posts.join('|'));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// the same lines and sums as the Budget planner inside the app
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=general');await p.waitForTimeout(2600);
 const app=await p.evaluate(F=>{HOME=Object.assign({},HOME,{addr1:'9 Home Close',payment:0,files:[]});delete HOME.budget;budOpen();for(const [label,val,freq] of F){const r=[...document.querySelectorAll('#budOv .budrow')].find(r=>r.querySelector('.budl').value===label);const a=r.querySelector('.buda');a.value=val;a.dispatchEvent(new Event('input',{bubbles:true}));const f=r.querySelector('.budf');f.value=freq;f.dispatchEvent(new Event('change',{bubbles:true}))}return document.getElementById('budSum').innerText.replace(/\s+/g,' ')},FILL.filter(x=>x[0]!=='Mortgage or rent').concat([['Mortgage or rent','820','m']]));
 ok('the website planner and the app planner give the same totals',/£2,550\.00/.test(app)&&/£1,643\.75/.test(app)&&/£906\.25/.test(app),app);
 const lines=await p.evaluate(()=>BUD_DEFAULT.map(x=>x.join('|')));
 const site=await (await b.newPage()).goto('http://localhost:8766/calculators/budget-planner.html').then(async()=>null);
 await ctx.close()}
{const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();await p.goto('http://localhost:8766/calculators/budget-planner.html');await p.waitForTimeout(800);
 const s=await p.evaluate(()=>BUD.lines.map(x=>x.join('|')));
 const q=await ctx.newPage();await q.goto('http://localhost:8766/?test=general');await q.waitForTimeout(2400);
 const a=await q.evaluate(()=>BUD_DEFAULT.map(x=>x.join('|')));
 ok('the website and the app start with the same lines',JSON.stringify(s)===JSON.stringify(a),JSON.stringify([s.length,a.length]));
 const hub=await (await ctx.newPage()).goto('http://localhost:8766/calculators/index.html');
 await ctx.close()}
{const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();await p.goto('http://localhost:8766/calculators/index.html');await p.waitForTimeout(600);
 ok('the Free tools page lists the budget planner',await p.evaluate(()=>!!document.querySelector('a.toolcard[href="/calculators/budget-planner"]')));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
