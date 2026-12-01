const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const id of ['gas','solicitor','mortgage','landlord','driving']){
 for(const [vl,vp] of [['desk',{width:1300,height:1000}],['phone',{width:390,height:800}]]){
 if(id!=='gas'&&vl==='phone')continue;
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});await ctx.grantPermissions(['notifications']).catch(()=>{});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=id+'/'+vl;
 const base=await p.evaluate(()=>rmDue().length);
 const setup=await p.evaluate(async()=>{
  const t=iso(TODAY),tm=addDays(t,1),nx=addDays(t,5),py=addDays(t,-2);
  const c0=cases[0];const phoneCase=cases.find(c=>(c.applicants||[]).some(a=>a.phone))||c0;
  const mk=(id,o)=>apCol.doc(id).set(Object.assign({caseId:phoneCase.id,who:'Sample Client',type:'Other',time:'10:00',dur:30,status:'booked',mode:'',where:'',notes:'',created:Date.now(),updatedAt:Date.now()},o));
  await mk('rA',{date:tm,time:'10:00'});await mk('rB',{date:tm,time:'15:30',who:'Second Client'});
  await mk('rC',{date:nx});await mk('rD',{date:py});await mk('rE',{date:tm,status:'cancelled'});await mk('rF',{date:tm,remindedAt:Date.now()});
  return {tm,n:rmDue().length,ids:rmDue().map(a=>a.id)}});
 await p.waitForTimeout(600);
 ok(tag+': only booked appointments tomorrow that have not been reminded are due (not next week, past, cancelled or already reminded)',setup.n===base+2&&setup.ids.includes('rA')&&setup.ids.includes('rB')&&!['rC','rD','rE','rF'].some(x=>setup.ids.includes(x)),JSON.stringify(setup)+' base '+base);
 const bar=await p.evaluate(()=>{const b=document.getElementById('rmBar');return {hidden:b.hidden,txt:b.innerText}});
 ok(tag+': a bar shows on every screen with the count and who',!bar.hidden&&new RegExp((base+2)+' appointment reminders to send').test(bar.txt)&&/10:00/.test(bar.txt),JSON.stringify(bar));
 if(vl==='desk'){
  await p.evaluate(()=>{view=(T.tenancyMode?'assets':'cases');render()});await p.waitForTimeout(300);
  ok(tag+': it is still there on another screen',await p.evaluate(()=>!document.getElementById('rmBar').hidden));
  await p.evaluate(()=>document.querySelector('[data-rmopen]').click());await p.waitForSelector('#rmOv');
  ok(tag+': Send reminders lists each appointment with Send reminder and Skip',await p.evaluate((n)=>document.querySelectorAll('#rmOv [data-rmsend]').length===n+2&&document.querySelectorAll('#rmOv [data-rmskip]').length===n+2,base));
  await p.evaluate(()=>document.querySelector('#rmOv [data-rmsend="rA"]').click());await p.waitForSelector('#waOv');
  const d=await p.evaluate(()=>({txt:document.getElementById('waTxt').value,btns:[...document.querySelectorAll('#waOv button')].map(x=>x.textContent.trim()),kind:document.getElementById('waKind').value}));
  ok(tag+': the reminder message is ready, in the trade-neutral wording, with WhatsApp, text and email buttons',/friendly reminder about your/.test(d.txt)&&/tomorrow at 10:00/.test(d.txt)&&['Open WhatsApp','Send as a text','Send by email'].every(x=>d.btns.includes(x))&&d.kind==='remind',JSON.stringify(d).slice(0,300));
  // stub window.open (WhatsApp) and send
  await p.evaluate(()=>{window.__o=[];window.open=u=>{window.__o.push(u);return null};});
  const hasPhone=await p.evaluate(()=>{const s=document.getElementById('waNum');return !s});
  if(!hasPhone)await p.fill('#waNum','07700900123');
  await p.evaluate(()=>document.getElementById('waGo').click());await p.waitForTimeout(3000);
  const w=await p.evaluate(()=>({o:window.__o.slice(),a:appts.find(x=>x.id==='rA')}));
  ok(tag+': sending marks it reminded and opens WhatsApp with the message',w.a&&w.a.remindedAt&&w.o.some(u=>/wa\.me\/447/.test(u)),JSON.stringify(w).slice(0,200));
  ok(tag+': the list and the bar update (one fewer)',await p.evaluate((n)=>rmDue().length===n+1&&new RegExp((n+1)+' appointment reminder').test(document.getElementById('rmBar').innerText),base));
  for(let i=0;i<8;i++){const more=await p.evaluate(()=>!!document.querySelector('#rmOv [data-rmskip]'));if(!more)break;await p.evaluate(()=>document.querySelector('#rmOv [data-rmskip]').click());await p.waitForTimeout(300)}
  ok(tag+': Skip clears them one by one, and the bar goes away',await p.evaluate(()=>rmDue().length===0&&document.getElementById('rmBar').hidden&&/All done/.test(document.getElementById('rmOv').innerText)));
 }
 ok(tag+': no script errors',er.length===0,er.join('|'));await ctx.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
