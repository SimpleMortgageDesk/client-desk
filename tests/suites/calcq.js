const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [tag,o] of [['desktop',{viewport:{width:1300,height:900}}],['phone',devices['iPhone 13']]]){
const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>{const f=cases[0];f.loanAmount=153000;f.termYears=20;f.rate=4.5;f.clientNo='C079';f.propertyAddress='9 Sample Road, Testville';f.postcode='ZZ1 2AA';});
await p.evaluate(()=>{const el=document.querySelector('[data-v="calc"]');if(el)el.click();else{const x=[...document.querySelectorAll('button')].find(b=>/calculator/i.test(b.innerText));x&&x.click()}});
await p.waitForTimeout(700);
const has=await p.evaluate(()=>!!document.getElementById('calcQ'));
ok(tag+': search box instead of the drop-down',has&&await p.evaluate(()=>!document.getElementById('calcCase')));
if(!has){await p.close();continue}
const nm=await p.evaluate(()=>names(cases[0]));
await p.fill('#calcQ',nm.slice(0,3));await p.waitForTimeout(200);
ok(tag+': typing shows matching cases',(await p.$$('[data-calcpick]')).length>=1);
await p.fill('#calcQ','zz1 2aa');await p.waitForTimeout(200);
ok(tag+': finds by postcode',(await p.$$('[data-calcpick]')).length>=1);
await p.fill('#calcQ','c079');await p.waitForTimeout(200);
ok(tag+': finds by client number',(await p.$$('[data-calcpick]')).length===1);
await p.click('[data-calcpick]');await p.waitForTimeout(300);
const v=await p.evaluate(()=>({a:document.getElementById('calcAmt').value,y:document.getElementById('calcYrs').value,r:document.getElementById('calcRate').value,out:document.getElementById('calcOut').innerText.length,res:document.getElementById('calcRes').innerHTML}));
ok(tag+': picking fills the figures and shows a payment',v.a==='153000'&&v.y==='20'&&v.r==='4.5'&&v.out>20&&v.res==='',JSON.stringify(v));
await p.fill('#calcQ','qqqqq');await p.waitForTimeout(200);
ok(tag+': no match says so',await p.evaluate(()=>/No case found/.test(document.getElementById('calcRes').innerText)));
await p.fill('#calcQ','c079');await p.press('#calcQ','Enter');await p.waitForTimeout(200);
ok(tag+': Enter picks the first match',await p.evaluate(()=>document.getElementById('calcAmt').value==='153000'));
ok(tag+': no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
ok(tag+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
