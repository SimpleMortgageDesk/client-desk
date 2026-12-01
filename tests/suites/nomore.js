const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0;
for(const [n,o] of [['desk',{viewport:{width:1300,height:900}}],['touch',devices['iPhone 13']]]){for(const id of ['landlord','both','mortgage','gas']){
const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
if(n==='touch'){const m=await p.$('#mnuBtn');if(m){await m.tap();await p.waitForTimeout(300)}}
const r=await p.evaluate((id)=>{const els=[...document.querySelectorAll('#side button,#nav button,#nav2 button,#mnuPanel button')].filter(e=>e.offsetParent);return{more:els.some(e=>/^\s*(More|Less)\b/.test(e.innerText)&&!e.id),nb:els.some(e=>/Notebook/.test(e.innerText)),ba:id==='landlord'||id==='both'?els.some(e=>/Book appointment/.test(e.innerText)):true}},id);
const bad1=r.more||!r.nb||!r.ba||er.length;if(bad1){bad++;console.log('FAIL',n,id,JSON.stringify(r),er)}else console.log('ok',n,id,JSON.stringify(r));await p.close()}}
console.log(bad+' problems');await b.close()})();
