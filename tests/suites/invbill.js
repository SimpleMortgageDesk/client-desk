const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const trade of ['gas','mortgage','landlord']){
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2800);const L=trade+': ';
 await p.evaluate(()=>{const c=cases[0];dcOpen(c.id,null,'invoice')});await p.waitForSelector('#dcOv');await p.waitForTimeout(500);
 await p.evaluate(()=>{const d=document.querySelector('[data-dlf="d"]');if(d&&!d.value){d.value='Work done';d.dispatchEvent(new Event('input',{bubbles:true}))}const pr=document.querySelector('[data-dlf="p"]');if(pr&&!pr.value){pr.value='100';pr.dispatchEvent(new Event('input',{bubbles:true}))}});
 ok(L+'Bill to and Date are editable boxes',await p.evaluate(()=>['dc-toName','dc-date'].every(i=>{const e=document.getElementById(i);return e&&!e.disabled&&!e.readOnly})));
 await p.evaluate(()=>{const e=document.getElementById('dc-toName');e.value='Another Customer Ltd';e.dispatchEvent(new Event('input',{bubbles:true}));const d=document.getElementById('dc-date');d.value='2026-11-03';d.dispatchEvent(new Event('input',{bubbles:true}));d.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(300);
 const prev=await p.evaluate(()=>document.getElementById('dcPrev').innerText);
 ok(L+'the preview shows the changed customer and date',/Another Customer Ltd/.test(prev)&&/3 Nov 2026/.test(prev),prev.slice(0,200));
 const pdf=await p.evaluate(()=>{const r=dcPdf(dcRead());return Array.from(r).map(c=>String.fromCharCode(c)).join('')});
 ok(L+'the PDF shows them too',/Another Customer Ltd/.test(pdf)&&/3 Nov 2026/.test(pdf));
 await p.evaluate(()=>document.querySelector('[data-dcsave]').click());await p.waitForTimeout(900);
 const sv=await p.evaluate(()=>{const c=cases.find(x=>x.id===dcCase);const d=docsOf(c).slice(-1)[0];return [d.toName,d.date]});
 ok(L+'saving keeps them',sv[0]==='Another Customer Ltd'&&sv[1]==='2026-11-03',JSON.stringify(sv));
 await p.evaluate(()=>{const c=cases.find(x=>x.id===dcCase);const d=docsOf(c).slice(-1)[0];closeOv('dcOv');dcOpen(c.id,d.id,'invoice')});await p.waitForSelector('#dcOv');await p.waitForTimeout(400);
 ok(L+'reopening it still lets you change them',await p.evaluate(()=>{const e=document.getElementById('dc-toName'),d=document.getElementById('dc-date');return e.value==='Another Customer Ltd'&&d.value==='2026-11-03'&&!e.disabled&&!d.disabled}));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
