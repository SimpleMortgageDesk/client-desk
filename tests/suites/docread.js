const {chromium,devices}=require('playwright');const fs=require('fs');
const DOCS=process.argv[2];
const IDS=(process.argv[3]||'gas,plumber,accountant,landlord,solicitor,electrician,builder,beauty,driving,architect,general,both,mortgage').split(',');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['touch',{...devices['iPhone 13']}]]){for(const id of IDS){
 if(mode==='touch'&&!['gas','landlord','mortgage'].includes(id))continue;
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=mode+'/'+id;
 // not in the menus; it is on the new client window
 if(mode==='touch'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}
 const inMenu=await p.evaluate(()=>[...document.querySelectorAll('#mnuPanel button,#sideTools button,#nav2 button,#nav button')].some(b=>/Document reader/.test(b.innerText)&&b.offsetParent));
 ok(tag+': "Document reader" is not in the menus',!inMenu);
 if(mode==='touch'){await p.evaluate(()=>{const m=document.getElementById('mnuBtn');if(m&&document.getElementById('mnuPanel')&&!document.getElementById('mnuPanel').hidden)m.click()});await p.waitForTimeout(200)}
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(null)});await p.waitForTimeout(700);
 ok(tag+': the new client window has a Document reader button',await p.evaluate(()=>!!document.getElementById('readDocBtn')));
 await p.evaluate(()=>document.getElementById('readDocBtn').click());await p.waitForTimeout(400);
 ok(tag+': the chooser has Take a photo and Choose a file',await p.evaluate(()=>!!document.getElementById('drCam')&&!!document.getElementById('drFile')));
 ok(tag+': the camera button asks for the rear camera',await (async()=>{const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}).catch(()=>null),p.evaluate(()=>document.getElementById('drCam').click())]);if(!fc)return false;const acc=await fc.element().evaluate(e=>e.getAttribute('capture')+'|'+e.accept);await fc.setFiles([]).catch(()=>{});return /environment\|image/.test(acc)})());
 // choose the PDF
 const [fc2]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}),p.evaluate(()=>document.getElementById('drFile')?document.getElementById('drFile').click():null)]).catch(()=>[null]);
 if(!fc2){ok(tag+': file chooser opens',false);await ctx.close();continue}
 await fc2.setFiles(DOCS+'gas.pdf');
 if(id==='mortgage'){await p.waitForTimeout(6000);ok(tag+': mortgage reader takes the file without errors',er.length===0,er.join('|'));await ctx.close();continue}
 await p.waitForSelector('#drName,#drAddr',{timeout:30000}).catch(()=>{});
 const f=await p.evaluate(()=>({name:(document.getElementById('drName')||{}).value,phone:(document.getElementById('drPhone')||{}).value,email:(document.getElementById('drEmail')||{}).value,addr:(document.getElementById('drAddr')||{}).value,pc:(document.getElementById('drPc')||{}).value,dates:[...document.querySelectorAll('[data-drdv]')].map(x=>x.value+(document.querySelector('[data-drd="'+x.getAttribute('data-drdv')+'"]').checked?'*':'')),kind:(document.querySelector('#drOv p')||{}).innerText}));
 const ll=await p.evaluate(()=>T.tenancyMode);
 ok(tag+': PDF read: address and postcode',/14 Example Road/.test(f.addr)&&(ll?f.pc==='AB1 2CD':/AB1 2CD/.test(f.addr)),JSON.stringify(f));
 if(!ll)ok(tag+': PDF read: name, phone, email',/Jane Sample/.test(f.name)&&/07700 900123/.test(f.phone)&&f.email==='jane.sample@example.com',JSON.stringify(f));
 ok(tag+': PDF read: the renewal date is ticked, the old date is not',f.dates.includes('2027-03-13*')&&f.dates.includes('2026-03-14'),JSON.stringify(f.dates));
 ok(tag+': it says what kind of document it is',/Gas safety record/.test(f.kind||''),f.kind);
 await p.evaluate(()=>document.getElementById('drNew').click());await p.waitForTimeout(3500);
 const rec=await p.evaluate(()=>{const c=cases.filter(x=>(x.tasks||[]).some(t=>t.from==='document'))[0];return c&&{ap:(c.applicants||[])[0]&&c.applicants[0].name,addr:c.propertyAddress,pc:c.postcode,task:(c.tasks||[]).filter(t=>t.from==='document').map(t=>t.text+' @'+t.due),notes:(c.notes||[]).map(n=>n.text.slice(0,80))}});
 ok(tag+': a new record is created from it',!!rec&&(ll?/14 Example Road/.test(rec.addr||''):/Jane Sample/.test(rec.ap||'')),JSON.stringify(rec));
 ok(tag+': the reminder is 2 weeks before the date (27 Feb 2027) and a note is added',!!rec&&rec.task.some(t=>/@2027-02-27$/.test(t))&&rec.notes.some(n=>/GS-204851|£85/.test(n)),JSON.stringify(rec));
 if(mode==='desk'&&['gas','accountant','landlord'].includes(id)){
  // photo: the same page as a picture, through the camera button
  await p.evaluate(()=>{closeDrawer&&closeDrawer();drStart()});await p.waitForTimeout(400);
  const [fc3]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>document.getElementById('drCam').click())]);await fc3.setFiles(DOCS+'gas.png');
  await p.waitForSelector('#drAddr',{timeout:90000}).catch(()=>{});
  const g=await p.evaluate(()=>({name:(document.getElementById('drName')||{}).value,email:(document.getElementById('drEmail')||{}).value,addr:(document.getElementById('drAddr')||{}).value,pc:(document.getElementById('drPc')||{}).value,dates:[...document.querySelectorAll('[data-drdv]')].map(x=>x.value)}));
  ok(tag+': a PHOTO is read too (address, postcode, the renewal date)',/Example Road/i.test(g.addr)&&(/AB1 2CD/.test(g.addr)||g.pc==='AB1 2CD')&&g.dates.includes('2027-03-13'),JSON.stringify(g));
  if(!ll)ok(tag+': a PHOTO: name and email',/Sample/i.test(g.name)&&/example\.com/.test(g.email),JSON.stringify(g));
 }
 ok(tag+': no script errors',er.length===0,er.slice(0,2).join('|'));await ctx.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
