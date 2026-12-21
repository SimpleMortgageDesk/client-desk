const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const open=async(trade)=>{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2800);return {ctx,p,er}};
const mkAppt=(p,id,o)=>p.evaluate(([id,o])=>apCol.doc(id).set(Object.assign({time:'10:00',dur:60,status:'booked',updatedAt:Date.now()},o)),[id,o]);
const done=async(p,id)=>{await p.evaluate(()=>{view='appointments';render()});await p.waitForTimeout(400);await p.evaluate((id)=>{const b=document.querySelector('[data-apdone="'+id+'"]');b&&b.click()},id);await p.waitForTimeout(600)};
// ---- driving: a finished lesson counts and sets the last lesson; the rebook date follows
{const {ctx,p,er}=await open('driving');const L='driving: ';
 const before=await p.evaluate(()=>{const c=cases.find(x=>x.id==='k2');return {n:c.lessonsDone,last:c.lastLesson}});
 const day=await p.evaluate(()=>iso(TODAY));
 await mkAppt(p,'t1',{caseId:'k2',date:day,type:'Driving lesson',who:'B. Test'});await done(p,'t1');
 const a=await p.evaluate(()=>{const c=cases.find(x=>x.id==='k2');return {n:c.lessonsDone,last:c.lastLesson,rb:fv(c,'rebookBy'),exp:addDays(c.lastLesson,14)}});
 ok(L+'marking a lesson done adds one to the lessons taken',a.n===before.n+1,JSON.stringify([before,a]));
 ok(L+'and sets the last lesson to the lesson date',a.last===day,a.last);
 ok(L+'the rebook date follows the last lesson (14 days)',a.rb===a.exp,JSON.stringify(a));
 await done(p,'t1');await done(p,'t1');
 const c2=await p.evaluate(()=>cases.find(x=>x.id==='k2').lessonsDone);
 ok(L+'reopening and marking done again does not count it twice',c2===a.n,String(c2));
 await mkAppt(p,'t2',{caseId:'k2',date:day,type:'Mock test',who:'B. Test'});await done(p,'t2');
 ok(L+'a mock test is not counted as a lesson',await p.evaluate(()=>cases.find(x=>x.id==='k2').lessonsDone)===a.n);
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// ---- beauty: last visit follows; next visit is worked out again
{const {ctx,p,er}=await open('beauty');const L='beauty: ';
 await p.evaluate(()=>col.doc('b1').set({clientNo:'C1',type:'Haircut',stage:'regular',applicants:[{name:'A. Test'}],lastVisit:'2026-10-01',nextVisit:'2026-11-05',updatedAt:Date.now()}));await p.waitForTimeout(300);
 const day=await p.evaluate(()=>iso(TODAY));await mkAppt(p,'t3',{caseId:'b1',date:day,type:'Haircut',who:'A. Test'});await done(p,'t3');
 const a=await p.evaluate(()=>{const c=cases.find(x=>x.id==='b1');return {last:c.lastVisit,next:fv(c,'nextVisit'),exp:addDays(iso(TODAY),35)}});
 ok(L+'the last visit becomes the appointment date',a.last===day,JSON.stringify(a));
 ok(L+'the next visit is worked out again from it (35 days)',a.next===a.exp,JSON.stringify(a));
 await p.evaluate(()=>col.doc('b2').set({clientNo:'C2',type:'Haircut',stage:'regular',applicants:[{name:'B. Own'}],lastVisit:'2026-10-01',nextVisit:'2027-03-01',updatedAt:Date.now()}));await p.waitForTimeout(300);
 await mkAppt(p,'t4',{caseId:'b2',date:day,type:'Haircut',who:'B. Own'});await done(p,'t4');
 ok(L+'a next visit the person typed themselves is left alone',await p.evaluate(()=>cases.find(x=>x.id==='b2').nextVisit==='2027-03-01'));
 ok(L+'a visit older than the last visit does not move it back',await (async()=>{await mkAppt(p,'t5',{caseId:'b1',date:'2026-01-01',type:'Haircut',who:'A. Test'});await done(p,'t5');return (await p.evaluate(()=>cases.find(x=>x.id==='b1').lastVisit))===day})());
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// ---- gas: a finished Service sets the last service; other types do not
{const {ctx,p,er}=await open('gas');const L='gas: ';
 const day=await p.evaluate(()=>iso(TODAY));const id=await p.evaluate(()=>cases[0].id);
 await mkAppt(p,'t6',{caseId:id,date:day,type:'Quote visit',who:'x'});await done(p,'t6');
 ok(L+'an ordinary visit does not change the last service',await p.evaluate((id)=>cases.find(x=>x.id===id).lastService!==iso(TODAY),id));
 await mkAppt(p,'t7',{caseId:id,date:day,type:'Service',who:'x'});await done(p,'t7');
 ok(L+'a finished Service sets the last service',await p.evaluate((id)=>cases.find(x=>x.id===id).lastService===iso(TODAY),id));
 ok(L+'the next service is worked out from it (12 months)',await p.evaluate((id)=>{const c=cases.find(x=>x.id===id);return fv(c,'nextService')===addMonths(iso(TODAY),12)},id));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// ---- garage: collecting the car completes the job (and starts the warranty)
{const {ctx,p,er}=await open('garage');const L='garage: ';
 const day=await p.evaluate(()=>iso(TODAY));await mkAppt(p,'t8',{caseId:'g2',date:day,type:'Collection',who:'B. Test'});await done(p,'t8');
 ok(L+'a finished Collection sets Completed on, and the warranty follows (12 months)',await p.evaluate(()=>{const c=cases.find(x=>x.id==='g2');return c.completedDate===iso(TODAY)&&fv(c,'warrantyEnd')===addMonths(iso(TODAY),12)}));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// ---- the job stage moves by itself with the quote, invoice and payment
for(const trade of ['gas','garage']){
 const {ctx,p,er}=await open(trade);const L=trade+': ';
 const id=await p.evaluate(()=>cases.find(x=>x.stage==='enquiry'||x.stage==='booked')?cases.find(x=>x.stage==='enquiry'||x.stage==='booked').id:cases[0].id);
 await p.evaluate((id)=>{const c=cases.find(x=>x.id===id);col.doc(id).update({stage:T.stages[0].id})},id);await p.waitForTimeout(300);
 const fillSave=async(kind)=>{await p.evaluate(([id,kind])=>dcOpen(id,null,kind),[id,kind]);await p.waitForSelector('#dcOv');await p.waitForTimeout(400);
  await p.evaluate(()=>{const d=document.querySelector('[data-dlf="d"]');if(d&&!d.value){d.value='Work';d.dispatchEvent(new Event('input',{bubbles:true}))}const pr=document.querySelector('[data-dlf="p"]');if(pr&&!pr.value){pr.value='100';pr.dispatchEvent(new Event('input',{bubbles:true}))}});await p.waitForTimeout(200);
  await p.evaluate(()=>document.querySelector('[data-dcsave]').click());await p.waitForTimeout(900);await p.evaluate(()=>closeOv('dcOv'));await p.waitForTimeout(200)};
 const stage=()=>p.evaluate((id)=>cases.find(x=>x.id===id).stage,id);
 await fillSave('quote');ok(L+'saving a quote moves the job to Quote sent',await stage()==='quote',await stage());
 await fillSave('invoice');ok(L+'saving an invoice moves it to Invoiced',await stage()==='invoiced',await stage());
 await p.evaluate((id)=>{const c=cases.find(x=>x.id===id);const d=docsOf(c).filter(x=>x.kind==='invoice').slice(-1)[0];dcOpen(id,d.id,'invoice')},id);await p.waitForSelector('#dcOv');await p.waitForTimeout(300);
 await p.evaluate(()=>{const s=document.querySelector('#dc-status');if(s){s.value='paid';s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}))}});await p.waitForTimeout(200);
 await p.evaluate(()=>document.querySelector('[data-dcsave]').click());await p.waitForTimeout(900);
 ok(L+'a paid invoice moves it to Paid',await stage()==='paid',await stage());
 await p.evaluate((id)=>{closeOv('dcOv');dcOpen(id,null,'quote')},id);await p.waitForSelector('#dcOv');await p.waitForTimeout(300);
 await p.evaluate(()=>{const d=document.querySelector('[data-dlf="d"]');if(d&&!d.value){d.value='More work';d.dispatchEvent(new Event('input',{bubbles:true}))}const pr=document.querySelector('[data-dlf="p"]');if(pr&&!pr.value){pr.value='50';pr.dispatchEvent(new Event('input',{bubbles:true}))}});
 await p.evaluate(()=>document.querySelector('[data-dcsave]').click());await p.waitForTimeout(900);
 ok(L+'a later quote never moves a paid job backwards',await stage()==='paid',await stage());
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// ---- garage job: the registration is looked up by itself
{const {ctx,p,er}=await open('garage');const L='garage job: ';
 await p.evaluate(()=>{window.__n=0;const f=vehLookup;vehLookup=function(r){window.__n++;return f(r)};view='cases';render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-open]')].find(x=>/B\. Test/.test(x.innerText));r&&r.click()});await p.waitForTimeout(1000);
 await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(300);
 await p.evaluate(()=>{const e=document.getElementById('f-makeModel');e.value='';const m=document.getElementById('f-motExpiry');m.value='';const t=document.getElementById('f-taxDue');t.value='';});
 await p.click('#f-regNo');await p.fill('#f-regNo','');await p.keyboard.type('AB12 CD',{delay:50});await p.waitForTimeout(1500);
 ok(L+'a half-typed registration is not looked up',await p.evaluate(()=>window.__n===0));
 await p.keyboard.type('E',{delay:50});await p.waitForTimeout(2200);
 const f=await p.evaluate(()=>({n:window.__n,make:document.getElementById('f-makeModel').value,fuel:document.getElementById('f-fuel').value,mot:document.getElementById('f-motExpiry').value,tax:document.getElementById('f-taxDue').value,res:(document.getElementById('jobVehRes')||{}).innerText||''}));
 ok(L+'a full registration fills in the make, fuel, MOT and road tax dates by itself',f.n===1&&f.make==='Ford'&&/^\d{4}-/.test(f.mot)&&/^\d{4}-/.test(f.tax)&&f.fuel!==undefined&&/The DVLA says/.test(f.res),JSON.stringify(f).slice(0,260));
 await p.fill('#f-regNo','ab12 cde');await p.waitForTimeout(1500);
 ok(L+'the same registration is not looked up twice',await p.evaluate(()=>window.__n===1));
 ok(L+'what the DVLA filled in is part of the job (it saves with the form)',await p.evaluate(()=>{const c=collectForm();return c.motExpiry===document.getElementById('f-motExpiry').value&&!!c.motExpiry}));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
