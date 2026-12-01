const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [id,lab] of [['mortgage','mortgage'],['gas','gas']]){
 const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 await p.evaluate(()=>{[...document.querySelectorAll('#caseForm legend')].forEach(l=>{if(/^NOTES/i.test(l.innerText.trim())){const b=l.querySelector('button');if(b&&/Show/.test(b.textContent))b.click()}})});await p.waitForTimeout(300);
 const before=await p.evaluate(()=>currentCase().notes.length);
 await p.fill('#ntText','Spoke to client about the remortgage.\nHe wants a 5 year fix.\n\nNext: send the fact find.');
 await p.click('#ntAdd');await p.waitForTimeout(900);
 const r=await p.evaluate(()=>{const c=currentCase();const n=c.notes[c.notes.length-1];const box=document.getElementById('liveNotes');const items=[...box.querySelectorAll('.np')];return {count:c.notes.length,text:n.text,blocks:items.length,first:items[0]&&items[0].innerText,ws:items[0]&&getComputedStyle(items[0]).whiteSpace,notesShown:box.innerText.match(/Notes \((\d+)\)/)?.[1]}});
 ok(lab+': it is saved as ONE note',r.count===before+1&&r.text==='Spoke to client about the remortgage.\nHe wants a 5 year fix.\n\nNext: send the fact find.',JSON.stringify(r));
 if(id==='mortgage'){ok(lab+': it is shown as one block with the line breaks kept',r.blocks===1&&r.ws==='pre-wrap'&&/remortgage\.\nHe wants a 5 year fix\.\n\nNext: send/.test(r.first),JSON.stringify(r));}
 else ok(lab+': other trades still show it the way they did (a block per line)',r.blocks===3,JSON.stringify(r));
 if(id==='mortgage'){
  await p.fill('#ntText','Quote\tAmount\nBroker fee\t695\nProc fee\t0\n\nChecked with lender.');await p.click('#ntAdd');await p.waitForTimeout(900);
  const t=await p.evaluate(()=>{const box=document.getElementById('liveNotes');const first=box.querySelector('.np');return {tables:box.querySelectorAll('table').length,blocks:box.querySelectorAll('.np').length,html:first?first.outerHTML.slice(0,120):''}});
  ok(lab+': a table pasted from Excel still shows as a table, with the text around it in its own block',t.tables>=1&&t.blocks>=2,JSON.stringify(t));
  // edit keeps the text intact
  await p.evaluate(()=>{const e=document.querySelector('#liveNotes [data-ntedit],#liveNotes [data-edit],#liveNotes button.btn.ghost.sm');});
 }
 ok(lab+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
