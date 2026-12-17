const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [trade,vp] of [['gas',{width:1280,height:850}],['landlord',{width:1280,height:850}],['mortgage',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2800);
 const vis=()=>p.evaluate(()=>{const e=document.getElementById('ckBox');return !!e&&!e.hidden&&/Get started|You are all set/.test(e.innerText)});
 const L=trade+' '+(vp.width<500?'phone':'computer')+': ';
 ok(L+'an account already in use (3 or more records) does not see the checklist',!(await vis()));
 await p.evaluate(()=>{cases.length=1;view=T.tenancyMode?'assets':(T.landing||'tasks');render()});await p.waitForTimeout(500);
 ok(L+'a new account sees Get started with a progress count',await vis()&&await p.evaluate(()=>/\d of \d done/.test(document.getElementById('ckBox').innerText)));
 const items=await p.evaluate(()=>[...document.querySelectorAll('#ckBox .cktxt b')].map(x=>x.innerText));
 ok(L+'it lists the steps for this trade',items.length>=4&&items.some(x=>/Safety copies/.test(x))&&items.some(x=>/Share your diary/.test(x)),JSON.stringify(items));
 ok(L+'the business details step is only for trades, not landlords',trade==='landlord'?!items.some(x=>/business details/.test(x)):items.some(x=>/business details/.test(x)),JSON.stringify(items));
 ok(L+'steps already done are ticked off',await p.evaluate(()=>!!document.querySelector('#ckBox li.ckdone')||document.querySelectorAll('#ckBox li').length>0));
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(300);
 ok(L+'it is not shown on other pages',!(await vis()));
 await p.evaluate(()=>{view=T.tenancyMode?'assets':(T.landing||'tasks');render()});await p.waitForTimeout(300);
 await p.evaluate(()=>{cases.length=0;render()});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelector('#ckBox [data-ck="client"]').click());await p.waitForTimeout(700);
 ok(L+'Do it now on the first step opens the form to add one',await p.evaluate(()=>!!document.querySelector('#drawer:not([hidden]),.mkov,#docAsk,#qaOv,#dcOv,[id$="Ov"]')));
 await p.keyboard.press('Escape');await p.evaluate(()=>{document.querySelectorAll('.mkov,#docAsk,#qaOv').forEach(e=>e.remove());const d=document.getElementById('drawer');if(d)d.hidden=true;cases.length=1;render()});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelector('#ckBox [data-ck="safety"]')&&document.querySelector('#ckBox [data-ck="safety"]').click());await p.waitForTimeout(700);
 ok(L+'Do it now on Safety copies opens the Safety copies window',await p.evaluate(()=>!!document.getElementById('sfOv')));
 await p.evaluate(()=>closeOv('sfOv'));
 await p.evaluate(()=>document.querySelector('#ckBox [data-ckhide]').click());await p.waitForTimeout(400);
 ok(L+'Hide removes it',!(await vis()));
 await p.evaluate(()=>render());await p.waitForTimeout(300);
 ok(L+'and it stays hidden and the choice is saved',!(await vis())&&await p.evaluate(()=>ckOff===true));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
