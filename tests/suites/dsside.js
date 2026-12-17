const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2800);
 if(mode==='phone'){await p.evaluate(()=>{const m=document.querySelector('#mnuBtn,[aria-label^="Menu"]');m&&m.click()});await p.waitForTimeout(400)}
 const sel=mode==='phone'?'#mnuPanel button[role=menuitem]':'#sideTools .sbtn',sel2=mode==='phone'?sel:'#nav button';
 const names=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(x=>x.offsetParent).map(x=>x.innerText.trim()),sel);
 ok(mode+': the menu no longer has separate Book appointment / Share your diary items',!names.includes('Book appointment')&&!names.includes('Share your diary'),JSON.stringify(names));
 await p.evaluate(s=>{const x=[...document.querySelectorAll(s)].find(y=>y.offsetParent&&y.innerText.trim()==='Calendar');x&&x.click()},sel2);await p.waitForTimeout(700);
 ok(mode+': the Calendar page has both buttons',await p.evaluate(()=>!!document.querySelector('[data-apnew]')&&!!document.querySelector('[data-shdopen]')));
 await p.evaluate(()=>{document.querySelector('[data-shdopen]').click()});await p.waitForTimeout(500);
 ok(mode+': pressing Share your diary opens the window',await p.evaluate(()=>!!document.querySelector('#shdOv')));
 if(mode==='computer'){
  const o=await p.evaluate(()=>[...document.querySelectorAll('#shdHorizon option')].map(x=>x.textContent+':'+x.value+(x.selected?'*':'')));
  ok('people can look 3 months ahead by default, with 4 and 6 months as choices',JSON.stringify(o)==='["3 months:92*","4 months:122","6 months:183"]',JSON.stringify(o));
  const h=await p.evaluate(()=>{dsGet().horizon=28;const s=dsSnap();return [s.horizon,dsGet().horizon]});
  ok('an older shorter setting is lifted to 3 months when shared',h[0]===92,JSON.stringify(h));
  const far=await p.evaluate(()=>{const d=addDays(iso(TODAY),80);apAll.push({id:'zz',date:d,time:'10:00',dur:30,status:'booked'});dsGet().horizon=92;return dsSnap().busy.some(x=>x.d===d)});
  ok('an appointment 80 days away is included in what is shared',far);
 }
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 if(process.env.BSHOT&&mode==='computer'){await p.evaluate(()=>closeOv&&closeOv('shdOv'));await p.waitForTimeout(300);await p.screenshot({path:process.env.BSHOT})}
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
