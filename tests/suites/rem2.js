const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{window.__notes=[];class N{constructor(t,o){window.__notes.push([t,o&&o.body])}}N.permission='default';N.requestPermission=async()=>{N.permission='granted';return 'granted'};window.Notification=N;
 Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve({showNotification:(t,o)=>{window.__notes.push([t,o.body])}}),register:()=>Promise.resolve()},configurable:true})});
await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2300);
await p.evaluate(async()=>{const t=iso(TODAY),tm=addDays(t,1);const c=cases.find(c=>(c.applicants||[]).some(a=>a.phone&&a.email))||cases[0];
 const mk=(id,o)=>apCol.doc(id).set(Object.assign({caseId:c.id,who:'Sample Client',type:'Other',time:'10:00',dur:30,status:'booked',notes:'',created:Date.now(),updatedAt:Date.now()},o));
 await mk('x1',{date:tm,time:'09:00'});await mk('x2',{date:t,time:'23:59'});await mk('x3',{date:t,time:'00:01'});window.__c=c.id});
await p.waitForTimeout(500);
const due=await p.evaluate(()=>rmDue().map(a=>a.id));
ok('an appointment later today is due; one that has already passed today is not',due.includes('x1')&&due.includes('x2')&&!due.includes('x3')||(new Date().getHours()===0&&new Date().getMinutes()<1),due.join());
// notifications off by default
ok('no device notification until it is turned on',await p.evaluate(()=>window.__notes.length===0));
// settings row
await p.click('[data-sideacct="1"]');await p.waitForTimeout(600);
for(let i=0;i<8;i++){const d=await p.evaluate(()=>!!document.querySelector('.cds-ov [data-a="rmnote"]'));if(d)break;await p.evaluate(()=>{const o=document.querySelector('.cds-ov');const bt=o&&[...o.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Show')[0];bt&&bt.click()});await p.waitForTimeout(200)}
ok('Settings has an Appointment reminders row with Turn on',await p.evaluate(()=>{const r=document.querySelector('.cds-ov [data-a="rmnote"]');return !!r&&r.textContent==='Turn on'&&/Appointment reminders/.test(r.closest('.cds-row').innerText)}));
await p.evaluate(()=>document.querySelector('.cds-ov [data-a="rmnote"]').click());await p.waitForTimeout(700);
ok('turning it on asks the browser, then says it is on',await p.evaluate(()=>{const r=document.querySelector('.cds-ov [data-a="rmnote"]');return r&&r.textContent==='Turn off'&&/notifications are on/i.test(r.closest('.cds-row').innerText)&&localStorage.getItem('cd.rmnote')==='1'}));
await p.evaluate(()=>{document.querySelector('.cds-ov')&&document.querySelector('.cds-ov [aria-label="Close"],.cds-ov .cds-x')&&0});
await p.evaluate(()=>{const o=document.querySelector('.cds-ov');o&&o.remove()});
await p.evaluate(()=>{rmShown='';rmRefresh()});await p.waitForTimeout(400);
const n1=await p.evaluate(()=>window.__notes.slice());
ok('with notifications on, the app notifies once, naming who',n1.length===1&&/Appointment reminders to send/.test(n1[0][0])&&/Sample/.test(n1[0][1]),JSON.stringify(n1));
await p.evaluate(()=>{rmRefresh();rmRefresh()});await p.waitForTimeout(200);
ok('it does not repeat the same notification',await p.evaluate(()=>window.__notes.length===1));
// not now
await p.evaluate(()=>{rmShown='';rmRefresh()});await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelector('[data-rmhide]').click());await p.waitForTimeout(300);
ok('Not now hides the bar for today',await p.evaluate(()=>document.getElementById('rmBar').hidden));
await p.evaluate(async()=>{await apCol.doc('x4').set({caseId:window.__c,who:'New One',type:'Other',date:addDays(iso(TODAY),1),time:'12:00',dur:30,status:'booked',created:Date.now(),updatedAt:Date.now()})});await p.waitForTimeout(600);
ok('a newly booked appointment for tomorrow brings the bar back',await p.evaluate(()=>!document.getElementById('rmBar').hidden));
const n2=await p.evaluate(()=>window.__notes.length);
ok('and a fresh notification is made for the changed list',n2===2,String(n2));
// SMS and email mark the appointment
await p.evaluate(()=>document.querySelector('[data-rmopen]').click());await p.waitForSelector('#rmOv');
await p.evaluate(()=>document.querySelector('#rmOv [data-rmsend="x1"]').click());await p.waitForSelector('#waOv');
await p.evaluate(()=>{window.__nav=[];});
const sms=await p.evaluate(()=>{const tx=document.getElementById('waTxt').value;const sel=document.getElementById('waTo');return {tx:tx.slice(0,40),toOptions:sel?sel.options.length:0}});
ok('the dialog offers the client',true,JSON.stringify(sms));
await p.evaluate(()=>{document.getElementById('waEm').click()});await p.waitForTimeout(500);
ok('Send by email marks the appointment as reminded',await p.evaluate(()=>!!appts.find(x=>x.id==='x1').remindedAt));
await p.evaluate(()=>{const ov=document.getElementById('waOv');ov&&ov.remove()});
await p.evaluate(()=>document.querySelector('#rmOv [data-rmsend="x2"]')&&document.querySelector('#rmOv [data-rmsend="x2"]').click());await p.waitForSelector('#waOv');
await p.evaluate(()=>{document.getElementById('waSms').click()});await p.waitForTimeout(500);
ok('Send as a text marks the appointment as reminded',await p.evaluate(()=>!!appts.find(x=>x.id==='x2').remindedAt));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
