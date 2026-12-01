const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [lab,vp] of [['desk',{width:1280,height:900}],['phone',{width:390,height:800}]]){
const p=await (await b.newContext({viewport:vp,serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
if(lab==='phone')await p.evaluate(()=>{const e=document.querySelector('#mnuBtn');e&&e.click()});
ok(lab+': no Pipeline in the menu',await p.evaluate(()=>![...document.querySelectorAll('button,a')].some(x=>/^Pipeline$/.test(x.textContent.trim()))));
ok(lab+': All cases and Tasks are still there',await p.evaluate(()=>['All cases','Tasks'].every(t=>[...document.querySelectorAll('button')].some(x=>x.textContent.trim()===t))));
await p.evaluate(()=>{view='pipeline';render()});await p.waitForTimeout(400);
ok(lab+': going to the pipeline by any other route shows All cases instead',await p.evaluate(()=>!/Pipeline/.test(document.querySelector('.pagehead h1')?document.querySelector('.pagehead h1').innerText:'')&&/All cases/i.test(document.querySelector('.pagehead h1')?document.querySelector('.pagehead h1').innerText:'')));
ok(lab+': no script errors',er.length===0,er.join('|'));await p.close()}
const q=await (await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'})).newPage();await q.goto('http://localhost:8766/?test=gas');await q.waitForTimeout(2200);
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
