const {chromium,devices}=require('playwright');
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:1000}}],['touch',{...devices['iPhone 13']}]]){
for(const id of IDS){
 if(mode==='touch'&&!['gas','landlord','mortgage'].includes(id))continue;
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=mode+'/'+id;await p.addStyleTag({content:'#mdTest{display:none!important}'});
 const tap=s=>mode==='touch'?p.tap(s):p.click(s);
 // ---- Today
 await p.evaluate(()=>{tdItems=[{id:'t1',text:'Call the plumber',date:iso(TODAY)}];view='todo';render()});await p.waitForTimeout(400);
 ok(tag+': Today row has an Edit button',await p.evaluate(()=>!!document.querySelector('[data-tdedit="t1"]')));
 await tap('[data-tdedit="t1"]');await p.waitForTimeout(300);
 await p.fill('[data-tdf=text]','Call the plumber about the boiler');
 await tap('[data-tdsave="t1"]');await p.waitForTimeout(400);
 ok(tag+': Today edit saves the new text',await p.evaluate(()=>tdItems[0].text==='Call the plumber about the boiler'&&!document.querySelector('[data-tdbox]')&&/about the boiler/.test(document.querySelector('.tdlist').innerText)),await p.evaluate(()=>JSON.stringify(tdItems)));
 await tap('[data-tdedit="t1"]');await p.waitForTimeout(200);await p.fill('[data-tdf=text]','zzz');await tap('[data-tdcancel]');await p.waitForTimeout(300);
 ok(tag+': Today edit Cancel keeps the old text',await p.evaluate(()=>tdItems[0].text==='Call the plumber about the boiler'));
 // ---- Tasks (task tray) with a task
 if(!['landlord'].includes(id)||true){
  await p.evaluate(()=>{const c=cases[0];c.tasks=[{id:'k1',text:'Send the quote',due:iso(TODAY)}];try{view=T.tenancyMode?'tasks':'tasks';render();}catch(e){}openTray&&0});await p.waitForTimeout(500);
  const has=await p.evaluate(()=>{try{if(!document.getElementById('trList'))openTray()}catch(e){}return !!document.querySelector('#trList [data-tkedit]')});await p.waitForTimeout(300);
  ok(tag+': Tasks row shows Edit without opening it',has||await p.evaluate(()=>!!document.querySelector('[data-tkedit]')));
  if(await p.evaluate(()=>!!document.querySelector('#trList [data-tkedit]'))){
   await tap('#trList [data-tkedit]');await p.waitForTimeout(300);
   ok(tag+': Tasks Edit opens the editor',await p.evaluate(()=>!!document.querySelector('[data-tkf=text]')));
   await p.fill('[data-tkf=text]','Send the revised quote');await tap('[data-tkesave]');await p.waitForTimeout(500);
   ok(tag+': Tasks edit saved',await p.evaluate(()=>cases.some(c=>(c.tasks||[]).some(t=>t.text==='Send the revised quote'))));
  }
 }
 // ---- Reminders
 await p.evaluate(()=>{const x=document.querySelector('[data-trclose]');x&&x.click()});await p.waitForTimeout(200);
 await p.evaluate(()=>{const c=cases[0];c.tasks=[{id:'k2',text:'Chase the tenant',due:iso(new Date(Date.now()+2*864e5))}];view='reminders';render()});await p.waitForTimeout(500);
 const n=await p.evaluate(()=>({edits:document.querySelectorAll('.evrow>button.btn[data-remedit],.evrow>button.btn[data-apedit]').length,rows:document.querySelectorAll('.evrow').length}));
 ok(tag+': every Reminders row has Edit ('+JSON.stringify(n)+')',n.edits===n.rows,JSON.stringify(n));
 const tb=await p.evaluate(()=>!!document.querySelector('[data-remedit$="|task"]'));
 if(tb){await tap('[data-remedit$="|task"]');await p.waitForTimeout(700);
  ok(tag+': Reminders Edit on a task opens that task in edit mode',await p.evaluate(()=>!!document.querySelector('[data-tkf=text]')&&document.querySelector('[data-tkf=text]').value==='Chase the tenant'),await p.evaluate(()=>(document.querySelector('[data-tkf=text]')||{}).value));
 }
 const kd=await p.evaluate(()=>{const e=document.querySelector('[data-remedit]:not([data-remedit$="|task"])');return !!e});
 ok(tag+': no script errors',er.length===0,er.slice(0,2).join('|'));await p.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
