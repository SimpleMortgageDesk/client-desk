const {chromium}=require('playwright');
const IDS=['gas','landlord','accountant','plumber','general','mortgage'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const id of IDS){
 const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2400);
 await p.addStyleTag({content:'#mdTest{display:none!important}'});
 // the invoice details window has an account name box for each account, and saves them
 await p.evaluate(()=>{BIZ.savedAt=0;CD_openInv()});await p.waitForTimeout(500);
 ok(id+': the invoice details window has the account name for each account',await p.evaluate(()=>!!document.getElementById('iv-label')&&!!document.getElementById('iv-label2')));
 await p.fill('#iv-label','Example Plumbing Ltd');await p.fill('#iv-pay','Bank transfer, sort code 00-00-00, account 00000000');
 await p.evaluate(()=>document.querySelector('[data-ivsave]').click());await p.waitForTimeout(500);
 const pf=await p.evaluate(()=>({name:BIZ.payLabel,pay:payFor({})}));
 ok(id+': it is saved and goes on the line above the sort code and account number',pf.name==='Example Plumbing Ltd'&&pf.pay==='Account name: Example Plumbing Ltd\nBank transfer, sort code 00-00-00, account 00000000',JSON.stringify(pf));
 // the invoice itself (the preview HTML) shows it, and without a name nothing changes
 const html=await p.evaluate(()=>{const d={kind:'invoice',number:'INV-1',status:'sent',lines:[{d:'Work',q:1,p:100}],due:iso(TODAY),date:iso(TODAY),toName:'Mr Test'};try{return dcHtml(d)}catch(e){return 'ERR '+e.message}});
 ok(id+': the invoice shows "Account name: Example Plumbing Ltd" next to the sort code and account number',/Account name: Example Plumbing Ltd<br>Bank transfer, sort code 00-00-00, account 00000000/.test(html),html.slice(0,200));
 await p.evaluate(()=>{BIZ.payLabel='';});
 ok(id+': with no account name the invoice shows just the payment details as before',await p.evaluate(()=>payFor({})==='Bank transfer, sort code 00-00-00, account 00000000'));
 // second account
 await p.evaluate(()=>{BIZ.payLabel2='Client Money Account';BIZ.payDetails2='sort code 11-11-11, account 11111111';});
 ok(id+': the second account has its own name',await p.evaluate(()=>payFor({payAcc:2})==='Account name: Client Money Account\nsort code 11-11-11, account 11111111'));
 ok(id+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
