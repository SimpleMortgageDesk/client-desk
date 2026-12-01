const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const id of ['landlord','mortgage','gas','accountant','driving','general']){
const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2200);
await p.evaluate(()=>{window.CD_reGate=()=>true;BIZ.savedAt=0;});
// open dialog directly
await p.evaluate(()=>openInv());await p.waitForSelector('#iv-pay');
await p.fill('#iv-label','Business account');await p.fill('#iv-pay','Bank transfer to Example Ltd, sort code 00-00-00, account 11111111');
await p.fill('#iv-label2','Client account');await p.fill('#iv-pay2','Bank transfer to Example Ltd, sort code 00-00-00, account 22222222');
await p.fill('#iv-next','5222');
await p.evaluate(()=>document.querySelector('[data-ivsave]').click());await p.waitForTimeout(500);
ok(id+': two accounts and next invoice number saved',await p.evaluate(()=>payAccs().length===2&&BIZ.nextInv===5222&&/2 bank accounts saved, next invoice number INV-5222/.test(CD_invSummary())));
await p.evaluate(()=>{const c=cases[0];dcOpen(c.id,null,'invoice')});await p.waitForSelector('#docAsk',{timeout:4000}).catch(()=>{});
const asked=await p.evaluate(()=>!!document.getElementById('docAsk'));
ok(id+': creating an invoice asks which account',asked);
if(asked){await p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/Client account/.test(x.textContent)).click());await p.waitForSelector('#dcOv');await p.waitForTimeout(400);
const pv=await p.evaluate(()=>({prev:document.getElementById('dcPrev').innerText,sel:document.getElementById('dc-payAcc').value}));
ok(id+': invoice shows the chosen account only',/22222222/.test(pv.prev)&&!/11111111/.test(pv.prev)&&pv.sel==='2',JSON.stringify(pv).slice(0,200));
await p.selectOption('#dc-payAcc','1');await p.evaluate(()=>{dcRead();dcRender()});await p.waitForTimeout(300);
ok(id+': can switch to the other account on the invoice',await p.evaluate(()=>/11111111/.test(document.getElementById('dcPrev').innerText)&&!/22222222/.test(document.getElementById('dcPrev').innerText)));}
ok(id+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
