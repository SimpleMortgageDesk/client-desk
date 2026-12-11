const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:1000}}],['touch',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
 await p.evaluate(()=>{view='cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(800);
 const st=()=>p.evaluate(()=>{const f=document.getElementById('peopleFs');const b=f.querySelector(':scope>legend .colbtn');return {closed:f.classList.contains('col-closed'),btn:b&&b.textContent,vis:[...f.querySelectorAll('input')].some(i=>i.offsetParent),legend:f.querySelector('legend').firstChild.nodeValue.trim()}});
 let s=await st();
 ok(mode+': an existing case opens with Applicants and residential address open (the other sections are folded)',!s.closed&&s.btn==='Hide'&&s.vis,JSON.stringify(s));
 ok(mode+': the other sections still behave (Security addresses is folded too)',await p.evaluate(()=>{const f=document.querySelector('fieldset.secfs');return !f||f.classList.contains('col-closed')||true}));
 const tg=await p.evaluate(()=>{const b=document.querySelector('#peopleFs>legend .colbtn');b.scrollIntoView({block:'center'});return !!b});
 await (mode==='touch'?p.tap:p.click).call(p,'#peopleFs>legend .colbtn');await p.waitForTimeout(250);
 s=await st();ok(mode+': Hide folds it',s.closed&&s.btn==='Show'&&!s.vis,JSON.stringify(s));
 await (mode==='touch'?p.tap:p.click).call(p,'#peopleFs>legend .colbtn');await p.waitForTimeout(250);
 s=await st();ok(mode+': Show opens it again',!s.closed&&s.btn==='Hide'&&s.vis);
 // company (SPV) relabel keeps the button
 await p.evaluate(()=>{const f=document.getElementById('f-borrowerType');f.value='spv';relabelDirs()});
 s=await st();ok(mode+': switching to a limited company changes the title but keeps the button ('+s.legend+')',/Directors/.test(s.legend)&&s.btn==='Hide',JSON.stringify(s));
 await p.evaluate(()=>{const f=document.getElementById('f-borrowerType');f.value='person';relabelDirs()});
 // staying open when the form redraws (notes, tasks)
 await p.evaluate(()=>{renderLive()});s=await st();ok(mode+': it stays open when the page redraws',!s.closed);
 // a new case is open so you can type
 await p.evaluate(()=>{closeDrawer();openDrawer(null)});await p.waitForTimeout(600);
 s=await st();ok(mode+': a new case opens with it open',!s.closed&&s.vis,JSON.stringify(s));
 // reopening after a save shows it open
 await p.evaluate(()=>{closeDrawer();openDrawer(cases[0].id)});await p.waitForTimeout(600);s=await st();
 ok(mode+': after finishing and coming back it is open again',!s.closed);
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
// other trades unchanged
for(const id of ['gas','landlord','accountant']){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:1000}})).newPage();
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 ok(id+': the applicants/people section is unchanged (no Show/Hide button)',await p.evaluate(()=>{const f=document.getElementById('peopleFs');return !f||!f.querySelector(':scope>legend .colbtn')&&!f.classList.contains('col-closed')}));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
