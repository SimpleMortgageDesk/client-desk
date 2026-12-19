const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,opt] of [['computer',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone 13']}]]){
const ctx=await b.newContext({...opt,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const L=mode+' garage: ';
await p.goto('http://localhost:8766/?test=garage');await p.waitForTimeout(2800);
ok(L+'it is the Garage trade, with Customers and Jobs',await p.evaluate(()=>{const t=CD_T();return t.id==='garage'&&t.short==='Garage'&&t.noun[1]==='Jobs'&&t.person[1]==='Customers'}));
ok(L+'it is offered in the trade chooser',await p.evaluate(()=>CD_TRADES.order.includes('garage')&&CD_TRADES.all.garage.label==='Garage or car repairs'));
ok(L+'the stages run Booked in to Paid, with Waiting for parts and Ready to collect',await p.evaluate(()=>CD_T().stages.map(s=>s.label).join()==='Booked in,Quote sent,In progress,Waiting for parts,Ready to collect,Invoiced,Paid'));
ok(L+'the vehicle fields are there',await p.evaluate(()=>['regNo','makeModel','fuel','mileageIn','motExpiry','serviceDue','taxDue'].every(k=>CD_T().byKey[k])));
ok(L+'every date field has a reminder (MOT, service, road tax, warranty, payment)',await p.evaluate(()=>{const r=CD_T().reminders.map(x=>x.k);return ['motExpiry','serviceDue','taxDue','warrantyEnd','payDue'].every(k=>r.includes(k))}));
ok(L+'the warranty date is worked out from the completed date',await p.evaluate(()=>{const f=CD_T().byKey.warrantyEnd;return f.auto&&f.auto.from==='completedDate'&&f.auto.m===12}));
await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(600);
const txt=await p.evaluate(()=>document.body.innerText);
ok(L+'the Jobs list shows the sample jobs and their registrations',/AB12 CDE/.test(txt)&&/Ford Fiesta|XY34 ZAB/.test(txt),txt.slice(0,200));
await p.evaluate(()=>{const b=document.querySelector('[data-open]');b&&b.click()});await p.waitForTimeout(900);
await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(300);
const dr=await p.evaluate(()=>document.querySelector('#drawer')?document.querySelector('#drawer').innerText:'');
ok(L+'a job opens with the vehicle, work and billing sections',/the vehicle/i.test(dr)&&/the work and warranty/i.test(dr)&&/quote, invoice and payment/i.test(dr)&&!/undefined|NaN|\[object/.test(dr),dr.slice(0,150));
ok(L+'there are ready-made messages: MOT, service, quote, ready, review',await p.evaluate(()=>CD_T().msgs.map(m=>m.title).join()==='MOT reminder,Service reminder,Quote waiting for your OK,Your car is ready,Ask for a review'));
ok(L+'no script errors',er.length===0,er.join('|'));
await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
