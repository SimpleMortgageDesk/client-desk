const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [nm,opt] of [['pc',{viewport:{width:1280,height:900}}],['phone',devices['iPhone 13']]]){
 const ctx=await b.newContext(opt);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 await p.evaluate(()=>{const r=document.querySelector('#view tbody tr');r.click()});await p.waitForTimeout(800);
 const g=await p.evaluate(()=>{const ids=[...document.querySelectorAll('#caseForm fieldset')].map(f=>({t:(f.querySelector('legend')||{}).textContent.replace(/\s+/g,' ').trim().slice(0,30),side:!!f.closest('.llside'),closed:f.classList.contains('col-closed'),btn:(f.querySelector('.colbtn')||{}).textContent}));
  const tn=document.getElementById('tnFs'),dz=document.querySelector('[data-sec="docs"]');
  return {ids,after:!!(tn&&dz&&(tn.compareDocumentPosition(dz)&4)),adjacent:tn&&tn.nextElementSibling===dz,inMain:!!dz.closest('.llmain'),open:!dz.classList.contains('col-closed'),upload:!!dz.querySelector('[data-dz="other"] button, [data-dz="other"] label, [data-dz="other"] input')}});
 ok(nm+': Property documents sits directly under Tenants in the main column',g.adjacent&&g.inMain,JSON.stringify(g.ids));
 ok(nm+': every section of an existing property starts folded away, and Property documents still has its upload controls',g.ids.every(x=>x.closed)&&!g.open&&g.upload,JSON.stringify(g));
 await p.screenshot({path:'propdocs-'+nm+'.png',fullPage:false});
 ok(nm+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
