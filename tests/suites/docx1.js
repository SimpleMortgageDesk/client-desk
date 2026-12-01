const {chromium,devices}=require('playwright');const DOCS=process.argv[2];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const IDS=['mortgage','gas','accountant','plumber','driving'];
async function read(p,file){await p.evaluate(()=>drStart());await p.waitForSelector('#drFile');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>document.getElementById('drFile').click())]);await fc.setFiles(DOCS+file);await p.waitForSelector('#drAddr',{timeout:15000});
 return p.evaluate(()=>({name:(document.getElementById('drName')||{}).value,dob:(document.getElementById('drDob')||{}).value,phone:(document.getElementById('drPhone')||{}).value,email:(document.getElementById('drEmail')||{}).value,addr:(document.getElementById('drAddr')||{}).value,dates:[...document.querySelectorAll('[data-drdv]')].map(x=>x.value),rest:(document.getElementById('drRest')||{}).value,restOn:!!(document.getElementById('drRestOn')||{}).checked}))}
for(const id of IDS){const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:950}});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 let f=await read(p,'client1.docx');
 ok(id+': paragraph client sheet: name, phone, email, address',/Fatima Khan/.test(f.name)&&f.phone==='07700 900321'&&f.email==='fatima.khan@example.com'&&/22 Sample Street/.test(f.addr)&&/AB3 4EF/.test(f.addr),JSON.stringify(f));
 if(id==='mortgage')ok(id+': date of birth found (12 March 1984)',f.dob==='1984-03-12',f.dob);
 ok(id+': the other notes are offered and ticked',f.restOn&&/Prefers evening calls/.test(f.rest)&&/Teacher/.test(f.rest)&&!/fatima\.khan@/.test(f.rest)&&!/07700 900321/.test(f.rest),JSON.stringify(f.rest));
 ok(id+': the deal end date is offered as a reminder',f.dates.includes('2027-04-30'),JSON.stringify(f.dates));
 await p.evaluate(()=>document.getElementById('drNew').click());await p.waitForTimeout(3500);
 const rec=await p.evaluate(()=>{const c=cases.filter(x=>(x.notes||[]).some(n=>/Prefers evening calls/.test(n.text)))[0];return c&&{ap:c.applicants&&c.applicants[0],notes:(c.notes||[]).map(n=>n.text.slice(0,60)),tasks:(c.tasks||[]).map(t=>t.text)}});
 ok(id+': a new '+(id==='mortgage'?'case':'record')+' is created with the person'+(id==='mortgage'?' and date of birth':'')+' and the notes in the note section',!!rec&&/Fatima Khan/.test(rec.ap.name)&&rec.ap.email==='fatima.khan@example.com'&&(id!=='mortgage'||rec.ap.dob==='1984-03-12'),JSON.stringify(rec));
 if(id==='mortgage'||id==='gas'){
  f=await read(p,'client2.docx');ok(id+': label/value table: name, phone, email, address',/John Sample/.test(f.name)&&f.phone==='01632 960123'&&f.email==='john.sample@example.com'&&/9 Demo Lane/.test(f.addr),JSON.stringify(f));
  if(id==='mortgage')ok(id+': table: DOB 5 June 1979',f.dob==='1979-06-05',f.dob);
  ok(id+': table: the notes line is kept',/buy to let purchase/.test(f.rest||''),f.rest);await p.evaluate(()=>document.getElementById('drX').click());
  f=await read(p,'client3.docx');ok(id+': heading-row table: Priya Demo, phone, email',/Priya Demo/.test(f.name)&&f.phone==='07700 900555'&&f.email==='priya.demo@example.com',JSON.stringify(f));
  if(id==='mortgage')ok(id+': heading table: DOB 1990-01-20',f.dob==='1990-01-20',f.dob);await p.evaluate(()=>document.getElementById('drX').click());
  f=await read(p,'client4.docx');ok(id+': a Word file made by Word-style software (python-docx) reads too',/Amir Example/.test(f.name)&&f.phone==='07700 900777'&&f.email==='amir.example@example.com'&&/14 Example Close/.test(f.addr),JSON.stringify(f));
  if(id==='mortgage')ok(id+': python-docx: DOB 3 Nov 1975',f.dob==='1975-11-03',f.dob);await p.evaluate(()=>document.getElementById('drX').click());}
 ok(id+': no script errors',er.length===0,er.join('|'));await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
