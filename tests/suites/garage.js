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
// the job list: ready-made jobs, and "Other (type your own)" with a box for the name
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=garage');await p.waitForTimeout(2800);await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);
await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(300);
const opts=await p.evaluate(()=>[...document.querySelectorAll('#f-typeSel option')].map(o=>o.textContent));
ok('the job list has the 15 ready-made garage jobs, then Other (type your own)',JSON.stringify(opts)===JSON.stringify(['MOT','Full service','Interim service','Oil and filter change','Brakes','Tyres','Wheel alignment','Clutch','Exhaust','Battery','Suspension','Timing belt or chain','Air conditioning','Diagnostics','Bodywork','Other (type your own)']),JSON.stringify(opts));
ok('an existing job shows its own type (Brakes) and no name box',await p.evaluate(()=>document.querySelector('#f-typeSel').value==='Brakes'&&document.querySelector('#f-typeOtherWrap').hidden&&document.querySelector('#f-type').value==='Brakes'));
ok('the vehicle section has a link to the GOV.UK MOT history page',await p.evaluate(()=>{const a=document.querySelector('#caseForm a.vehlink');return !!a&&a.href==='https://www.gov.uk/check-mot-history'&&a.target==='_blank'&&/noopener/.test(a.rel)}));
await p.selectOption('#f-typeSel','__other');await p.waitForTimeout(200);
ok('choosing Other (type your own) shows a box for the job name',await p.evaluate(()=>!document.querySelector('#f-typeOtherWrap').hidden&&document.querySelector('#f-type').value==='Other'));
await p.fill('#f-typeOther','Cam belt and water pump');await p.waitForTimeout(200);
ok('what is typed becomes the job type',await p.evaluate(()=>document.querySelector('#f-type').value==='Cam belt and water pump'&&collectForm().type==='Cam belt and water pump'));
await p.evaluate(()=>{[...document.querySelectorAll('button')].find(b=>/^Save$/.test(b.innerText.trim())).click()});await p.waitForTimeout(900);
await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(600);
ok('the job list shows the typed name',/Cam belt and water pump/.test(await p.evaluate(()=>document.body.innerText)));
await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test|Cam belt/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(300);
ok('opening it again shows Other (type your own) with the name filled in',await p.evaluate(()=>document.querySelector('#f-typeSel').value==='__other'&&document.querySelector('#f-typeOther').value==='Cam belt and water pump'&&!document.querySelector('#f-typeOtherWrap').hidden));
await p.selectOption('#f-typeSel','MOT');await p.waitForTimeout(200);
ok('going back to a ready-made job hides the box and uses that job',await p.evaluate(()=>document.querySelector('#f-typeOtherWrap').hidden&&document.querySelector('#f-type').value==='MOT'));
ok('no script errors',er.length===0,er.join('|'));await ctx.close()}
// the notes box is open on every job
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=garage');await p.waitForTimeout(2800);await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);
await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
ok('a job opens with the vehicle section and the notes box already showing (nothing to press first)',await p.evaluate(()=>{const v=e=>!!e&&e.offsetParent!==null&&!e.closest('.col-closed');return v(document.querySelector('#ntText'))&&v(document.querySelector('#f-typeSel'))}));
await p.fill('#ntText','Customer wants the old discs kept. Rang at 9, no answer.');await p.click('#ntAdd');await p.waitForTimeout(800);
ok('a note typed in the box is added to the job',await p.evaluate(()=>/old discs kept/.test(document.querySelector('#liveNotes').innerText)&&/notes \(1\)/i.test(document.querySelector("#liveNotes").innerText)),await p.evaluate(()=>document.querySelector('#liveNotes').innerText.slice(0,120)));
await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
ok('the note is still there when the job is opened again',await p.evaluate(()=>/old discs kept/.test(document.querySelector('#liveNotes').innerText)));
ok('no script errors',er.length===0,er.join('|'));await ctx.close()}
// the job sheet
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=garage');await p.waitForTimeout(2800);await p.evaluate(()=>{window.__pr=0;window.print=()=>{window.__pr++}});
await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);
await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
ok('an open garage job has a Job sheet button in its More menu (the top row stays short)',await p.evaluate(()=>{const b=document.getElementById('jobSheetBtn');return !!b&&!!b.closest('#moreMenu')}));
await p.click('#moreBtn');await p.click('#jobSheetBtn');await p.waitForTimeout(400);
const t=await p.evaluate(()=>({h:document.getElementById('printArea')?document.getElementById('printArea').innerText:'',pr:window.__pr,printing:document.body.classList.contains('printing')}));
ok('it opens the print window with the sheet',t.pr===1&&/JOB SHEET/.test(t.h),JSON.stringify(t).slice(0,150));
ok('the sheet has the customer, the vehicle and the job',/B\. Test/.test(t.h)&&/XY34 ZAB/.test(t.h)&&/Vauxhall Astra/.test(t.h)&&/Brakes/.test(t.h)&&/68,400/.test(t.h)&&/Front pads and discs/.test(t.h),t.h.slice(0,300));
ok('it shows the quote, and has places for parts, extra work and signatures',/£320/.test(t.h)&&/parts and labour/i.test(t.h)&&/extra work agreed/i.test(t.h)&&/I authorise the work described above/.test(t.h)&&/vehicle collected/i.test(t.h));
ok('it uses what is typed on the screen even before it is saved',await p.evaluate(async()=>{const f=document.getElementById('f-regNo');f.value='ZZ99 TST';f.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('jobSheetBtn').click();await new Promise(r=>setTimeout(r,300));return /ZZ99 TST/.test(document.getElementById('printArea').innerText)}));
ok('no script errors',er.length===0,er.join('|'));await ctx.close()}
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();
await p.goto('http://localhost:8766/?test=builder');await p.waitForTimeout(2800);await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);
await p.evaluate(()=>{const r=document.querySelector('[data-open]');r&&r.click()});await p.waitForTimeout(1000);
ok('other trades do not get a Job sheet button',await p.evaluate(()=>!document.getElementById('jobSheetBtn')));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
