const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:1000}}],['touch',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2400);
 if(mode==='touch'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}
 const nav=await p.evaluate(()=>[...document.querySelectorAll('#mnuPanel button,#sideTools button,#nav2 button,#nav button,[data-v]')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()).filter(Boolean));
 const i1=nav.indexOf('Calculators');
 ok(mode+': Stamp duty is no longer a menu item of its own',i1>-1&&!nav.includes('Stamp duty'),JSON.stringify(nav));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-v]')].find(x=>x.innerText.trim()==='Calculators'&&x.getClientRects().length);b.click()});await p.waitForTimeout(400);
 ok(mode+': it is a tab under Calculators called Stamp duty calculator',await p.evaluate(()=>[...document.querySelectorAll('[data-calctab]')].map(x=>x.textContent).join('|')==='Calculator (Standard)|Payment calculator|Affordability calculator|Stamp duty calculator'));
 await p.click('[data-calctab="sdlt"]');await p.waitForTimeout(400);
 const tot=async(price,type,nr)=>{await p.fill('#sdPrice',String(price));await p.selectOption('#sdType',type);await p.evaluate(v=>{const c=document.getElementById('sdNR');c.checked=v;c.dispatchEvent(new Event('change',{bubbles:true}))},!!nr);await p.waitForTimeout(80);return p.evaluate(()=>{const e=document.querySelector('#sdOut .cbig');return e?e.innerText:''})};
 if(mode==='desk'){
  ok('empty shows prompt',await p.evaluate(()=>/Enter the purchase price/.test(document.getElementById('sdOut').innerText)));
  const cases=[[300000,'mover',0,'£5,000.00'],[500000,'mover',0,'£15,000.00'],[400000,'ftb',0,'£5,000.00'],[500000,'ftb',0,'£10,000.00'],[550000,'ftb',0,'£17,500.00'],[300000,'extra',0,'£20,000.00'],[1000000,'mover',0,'£43,750.00'],[2000000,'mover',0,'£153,750.00'],[100000,'mover',0,'£0.00'],[300000,'company',0,'£20,000.00'],[300000,'mover',1,'£11,000.00']];
  for(const [pr,ty,nr,exp] of cases){const g=await tot(pr,ty,nr);ok('£'+pr+' '+ty+(nr?' non-UK':'')+' = '+exp,g===exp,g)}
  await p.fill('#sdPrice','');await p.waitForTimeout(80);
  ok('clearing the price clears the answer',await p.evaluate(()=>/Enter the purchase price/.test(document.getElementById('sdOut').innerText)));
 } else {
  const g=await tot(300000,'mover',0);ok('touch: works on a phone',g==='£5,000.00',g);
  ok('touch: no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
// other trades don't get it
for(const id of ['gas','landlord','accountant']){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 ok(id+': no stamp duty calculator in the menu',await p.evaluate(()=>![...document.querySelectorAll('button,a')].some(x=>/Stamp duty calculator/.test(x.innerText))));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
