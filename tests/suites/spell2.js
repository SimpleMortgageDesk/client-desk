const {chromium}=require('playwright');
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general','both'];
(async()=>{const b=await chromium.launch();let f=0;
for(const id of IDS){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:1000}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const g=s=>{const e=document.querySelector(s);return e?(e.getAttribute('spellcheck')+'|'+e.getAttribute('lang')):'missing'};return {task:g('#tkText'),note:g('#ntText')||'',pr:g('#prText')}});
const okv=v=>v==='true|en-GB';const good=(okv(r.task)||r.task==='missing')&&(okv(r.note)||okv(r.pr)||(r.note==='missing'&&r.pr==='missing'));
if(!good||er.length){f++;console.log('FAIL',id,JSON.stringify(r),er[0]||'')}else console.log('ok',id,JSON.stringify(r));await p.close()}
console.log(f+' failed');await b.close()})();
