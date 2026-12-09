const {chromium}=require('playwright');const fs=require('fs');
const now=Date.now(),D=n=>new Date(now+n*864e5).toISOString().slice(0,10);
// invented data in the shape the Mortgage Desk's own backup file has
const payload={app:'Mortgage Case Desk',exportedAt:new Date().toISOString(),count:3,
 cases:[
 {id:'imp1',clientNo:'C901',stage:'offer',type:'Purchase',propUse:'main',lender:'Nationwide',propertyAddress:'1 Import Road, AB1 2CD',loanAmount:150000,fixedUntil:D(200),applicants:[{name:'MR TEST PERSON1',dob:'1980-01-01',phone:'07000000001',email:'t1@example.com',address:'5 Old Street',resStatus:'owner',resMort:'yes',resLender:'Demo Bank'}],
  tasks:[{id:'t1',text:'Chase the valuation',due:D(-3),time:'',done:false,pri:true,created:now},{id:'t2',text:'Send the offer pack',due:D(2),time:'10:00',done:false,created:now},{id:'t3',text:'Old done task',due:D(-30),done:true,created:now}],
  notes:[{ts:now-864e5*5,text:'Spoke to the client about the offer.'},{ts:now-864e5*2,text:'Valuation booked.',table:{rows:[['a','b'],['1','2']]}}],
  protection:[{ts:now-864e5*3,text:'Life cover reviewed.'}],createdAt:now-864e6},
 {id:'imp2',clientNo:'C902',stage:'dip',type:'Buy to let',propUse:'btl',borrowerType:'spv',companyName:'Import Holdings Ltd',companyNumber:'07654321',applicants:[{name:'MS TEST PERSON2',dob:'1975-05-05'}],tasks:[],notes:[],createdAt:now-864e6},
 {id:'imp3',clientNo:'C903',stage:'completed',type:'Remortgage',lender:'Demo Society',fixedUntil:D(60),reviewDate:D(30),applicants:[{name:'MR TEST PERSON3'}],tasks:[],notes:[{ts:now,text:'Product ends soon.'}],createdAt:now-864e6}],
 notebook:[{id:'nb1',title:'Invented note',body:'Body text',createdAt:now,updatedAt:now}],
 appointments:[{id:'ap1',caseId:'imp1',who:'MR TEST PERSON1',type:'Mortgage review',date:D(3),time:'11:00',dur:60,status:'booked'}],
 marketing:[{id:'contacts',items:[{id:'m1',name:'Invented Contact',phone:'07000000009',consent:'yes'}]}]};
fs.writeFileSync('docs/md-export.json',JSON.stringify(payload,null,2));
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const two of [false,true]){
const ctx=await b.newContext({viewport:{width:1360,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+(two?'both':'mortgage'));await p.waitForTimeout(2500);
if(two)await p.evaluate(()=>{const b=document.querySelector('[data-trade="mortgage"],[data-t="mortgage"]');});
await p.click('[data-sideacct="1"]');await p.waitForTimeout(800);
await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(x=>x.getAttribute('data-s')==='Your records and backup').click()});await p.waitForTimeout(400);
await p.setInputFiles('#mdImp','docs/md-export.json');await p.waitForSelector('#mdImpOv [data-i="go"]',{timeout:8000});
const pv=await p.evaluate(()=>document.getElementById('mdImpOv').innerText.replace(/\s+/g,' '));
if(!two)console.log(pv);
ok((two?'two-trade account: ':'')+'before anything is saved the person is shown what is in the file',/3 cases/.test(pv)&&/3 tasks/.test(pv)&&/3 notes/.test(pv)&&/1 appointment/.test(pv)&&/1 notebook page/.test(pv)&&/6 new items will be added/.test(pv)&&/Cancel/.test(pv),pv);
await p.click('#mdImpOv [data-i="go"]');await p.waitForFunction(()=>/Done|Saved on this device/.test((document.getElementById('mdImpOv')||{}).innerText||''),null,{timeout:10000});
const msg=await p.evaluate(()=>document.getElementById('mdImpOv').innerText.replace(/\s+/g,' '));
ok((two?'two-trade account: ':'')+'when it finishes a summary says how many were imported',/Done/.test(msg)&&/Imported 6 items/.test(msg),msg);
await p.evaluate(()=>document.querySelector('#mdImpOv [data-i="x"]').click());
await p.evaluate(()=>document.querySelector('.cds-ov [data-a="close"]').click());
if(two){const tr=await p.evaluate(()=>casesAll.filter(c=>/^imp/.test(c.id)).map(c=>c.tr));ok('two-trade account: imported cases are tagged with the trade in use (so they do not land in the other trade)',tr.length===3&&tr.every(x=>x==='landlord'),JSON.stringify(tr));await ctx.close();continue}
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(700);
const t=await p.evaluate(()=>document.querySelector('#view').innerText.replace(/\s+/g,' '));
ok((two?'two-trade: ':'')+'the imported clients appear in All cases (client numbers are never shown)',!/C90[123]/.test(t)&&/Import Holdings Ltd/.test(t),t.slice(0,300));
const rec=await p.evaluate(()=>{const c=cases.find(x=>x.clientNo==='C901');return c?{tasks:(c.tasks||[]).length,open:(c.tasks||[]).filter(x=>!x.done).length,notes:(c.notes||[]).length,prot:(c.protection||[]).length,tbl:!!(c.notes||[]).find(n=>n.table),res:c.applicants[0].resLender,tr:c.tr||''}:null});
console.log(JSON.stringify(rec));
ok((two?'two-trade: ':'')+'tasks, notes (with a table) and protection notes came across intact',rec&&rec.tasks===3&&rec.open===2&&rec.notes===2&&rec.prot===1&&rec.tbl&&rec.res==='Demo Bank',JSON.stringify(rec));
if(two)ok('two-trade: imported cases were tagged with the mortgage trade',rec&&rec.tr==='mortgage',JSON.stringify(rec));
await p.evaluate(()=>document.querySelector('[data-v="tasks"]').click());await p.waitForTimeout(800);
await p.evaluate(()=>{var b=document.querySelector('[data-trf="open"]');if(b)b.click()});await p.waitForTimeout(400);
const tk=await p.evaluate(()=>document.querySelector('#view').innerText.replace(/\s+/g,' '));
ok((two?'two-trade: ':'')+'the open tasks show on the Tasks page and the appointment on the agenda',/Chase the valuation/.test(tk)&&/Send the offer pack/.test(tk)&&/MR TEST PERSON1/.test(tk),tk.slice(0,400));
ok((two?'two-trade: ':'')+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
