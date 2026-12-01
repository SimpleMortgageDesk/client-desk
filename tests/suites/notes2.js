const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [id,lab] of [['mortgage','mortgage'],['gas','gas']]){
 for(const [vl,vp] of [['desk',{width:1300,height:1000}],['phone',{width:390,height:800}]]){
 if(id==='gas'&&vl==='phone')continue;
 const p=await (await b.newContext({viewport:vp,serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=lab+'/'+vl;
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 await p.evaluate(()=>{[...document.querySelectorAll('#caseForm legend')].forEach(l=>{if(/^NOTES/i.test(l.innerText.trim())){const b=l.querySelector('button');if(b&&/Show/.test(b.textContent))b.click()}})});await p.waitForTimeout(300);
 for(const t of ['First note line 1\nline 2','Second note']){await p.fill('#ntText',t);await p.click('#ntAdd');await p.waitForTimeout(700)}
 const n0=await p.evaluate(()=>currentCase().notes.length);
 await p.evaluate(()=>{document.getElementById('ntAll')&&document.getElementById('ntAll').click()});await p.waitForTimeout(300);
 const has=await p.evaluate(()=>document.querySelectorAll('#liveNotes [data-ndel]').length);
 if(id==='mortgage'){
  ok(tag+': every note has a Delete button',has>=2&&has===await p.evaluate(()=>document.querySelectorAll('#liveNotes [data-nedit]').length),String(has));
  await p.evaluate(()=>document.querySelector('#liveNotes [data-ndel]').click());await p.waitForTimeout(200);
  ok(tag+': the first press only asks "Confirm delete" (nothing is deleted yet)',await p.evaluate(()=>/Confirm delete/.test(document.querySelector('#liveNotes [data-ndel].armed').textContent))&&await p.evaluate(()=>currentCase().notes.length)===n0);
  const gone=await p.evaluate(()=>{const b=document.querySelector('#liveNotes [data-ndel].armed');return b.getAttribute('data-ndel')});
  await p.evaluate(()=>document.querySelector('#liveNotes [data-ndel].armed').click());await p.waitForTimeout(900);
  const r=await p.evaluate((g)=>{const c=currentCase();return {n:c.notes.length,still:c.notes.some(x=>'notes|'+x.ts===g),shown:(document.getElementById('liveNotes').innerText.match(/Notes \((\d+)\)/i)||[])[1]}},gone);
  ok(tag+': the second press deletes just that one note',r.n===n0-1&&!r.still&&+r.shown===n0-1,JSON.stringify(r));
  // arming expires
  await p.evaluate(()=>{const b=document.querySelector('#liveNotes [data-ndel]');b&&b.click()});await p.waitForTimeout(4400);
  ok(tag+': if you do not confirm, it goes back to Delete by itself',await p.evaluate(()=>{const b=document.querySelector('#liveNotes [data-ndel]');return b&&!b.classList.contains('armed')&&b.textContent==='Delete'}));
 } else ok(tag+': other trades have no Delete button on notes',has===0,String(has));
 ok(tag+': no script errors',er.length===0,er.join('|'));await p.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
