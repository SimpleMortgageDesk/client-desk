const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message.slice(0,80)));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2200);
await p.click('[data-sideacct="1"]');await p.waitForTimeout(700);
for(let i=0;i<7;i++){await p.evaluate(()=>{const b=[...document.querySelectorAll('.cds-ov button')].filter(x=>x.textContent.trim()==='Show')[0];b&&b.click()});await p.waitForTimeout(250)}
const ids=await p.evaluate(()=>[...document.querySelectorAll('.cds-ov input[type=file]')].map(i=>i.id));console.log('file inputs',ids.join(','));
await p.setInputFiles('#mdImp','docs/x2.json');await p.waitForTimeout(1500);
let r=await p.evaluate(()=>({x:window.__x||0,inj:document.querySelectorAll('img[src="x"],[onerror],svg[onload]').length,t:(document.getElementById('mdImpOv')||{innerText:''}).innerText.slice(0,120)}));console.log((r.x||r.inj?'FAIL':'PASS')+' JSON backup preview',JSON.stringify(r.t));
await p.evaluate(()=>{const g=[...document.querySelectorAll('#mdImpOv button')].find(x=>/^Import$/.test(x.textContent.trim()));g&&g.click()});await p.waitForTimeout(3000);
r=await p.evaluate(()=>({x:window.__x||0,inj:document.querySelectorAll('img[src="x"],[onerror],svg[onload]').length,n:cases.some(c=>c.clientNo==='C995')}));console.log((r.x||r.inj?'FAIL':'PASS')+' JSON backup after import (record present: '+r.n+')');
console.log(er.length?er.join('|'):'no errors');await b.close()})();
