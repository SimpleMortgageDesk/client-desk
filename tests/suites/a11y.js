const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const tr of ['gas','landlord','mortgage']){
 const ctx=await b.newContext({viewport:{width:1280,height:850},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2600);
 const views=await p.evaluate(()=>[...new Set(menuEntries().map(i=>i[0]).filter(v=>!['bookappt','sharediary','rcptnew','gendocs','clients'].includes(v)))]);
 const bad=[];
 for(const v of views){await p.evaluate(x=>{view=x;render()},v);await p.waitForTimeout(450);
  const h=await p.evaluate(()=>[...document.querySelectorAll('h1')].filter(e=>!e.hidden&&e.offsetParent!==null||(!e.hidden&&getComputedStyle(e).position==='absolute')).length);if(h<1)bad.push(v)}
 ok(tr+': every page has a main heading for screen readers ('+views.length+' pages)',!bad.length,bad.join(','));
 const dlg=[];
 for(const [n,fn] of [['menu',()=>window.CD_menuCustom()],['safety',()=>window.CD_safetyOpen()],['diary',()=>dsOpenWin()],['book',()=>apOpen(null,iso(TODAY))]]){
  await p.evaluate(()=>{view=T.landing||'tasks';render()});await p.evaluate(fn);await p.waitForTimeout(500);
  const r=await p.evaluate(()=>[...document.querySelectorAll('[role=dialog]')].map(d=>{const l=d.getAttribute('aria-label')||(d.getAttribute('aria-labelledby')&&(document.getElementById(d.getAttribute('aria-labelledby'))||{}).innerText);return !!(l&&l.trim())}));
  if(!r.length||r.some(x=>!x))dlg.push(n);
  await p.evaluate(()=>{document.querySelectorAll('.mkov,#sfOv,#shdOv,#menuOv,#apOv').forEach(e=>e.remove())})}
 ok(tr+': pop-up windows have a name for screen readers',!dlg.length,dlg.join(','));
 ok(tr+': no script errors',er.length===0,er.join('|'));await ctx.close()}
// website: the trade slider dots are big enough to tap
{const ctx=await b.newContext({viewport:{width:390,height:800},serviceWorkers:'block'});const p=await ctx.newPage();await p.goto('http://localhost:8766/home.html');await p.waitForTimeout(1200);
 const s=await p.evaluate(()=>[...document.querySelectorAll('.dot')].map(e=>{const r=e.getBoundingClientRect();return Math.min(r.width,r.height)}));
 ok('website: the slider dots are at least 24px to tap',s.length>5&&s.every(x=>x>=23.5),JSON.stringify(s.slice(0,3)));await ctx.close()}
// app: the small links and boxes in a record are at least 24px
{const ctx=await b.newContext({viewport:{width:390,height:800},serviceWorkers:'block',isMobile:true,hasTouch:true});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2600);
 await p.evaluate(()=>{view='invoices';render()});await p.waitForTimeout(500);
 const s=await p.evaluate(()=>[...document.querySelectorAll('.chips button')].map(e=>e.getBoundingClientRect().height));
 ok('phone: the invoice filter buttons are at least 34px tall',s.length>3&&s.every(x=>x>=34),JSON.stringify(s));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
