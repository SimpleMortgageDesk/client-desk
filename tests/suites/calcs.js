const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['desk',{viewport:{width:1280,height:900}}],['touch',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2400);
 if(mode==='touch'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}
 const nav=await p.evaluate(()=>[...document.querySelectorAll('[data-v]')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()).filter(Boolean));
 ok(mode+': the menu says Calculators, not Mortgage Calculator',nav.includes('Calculators')&&!nav.includes('Mortgage Calculator'),JSON.stringify(nav));
 if(mode==='desk'){const vis=await p.evaluate(()=>{const bt=[...document.querySelectorAll('[data-v]')].find(x=>x.innerText.trim()==='Lenders'&&x.getClientRects().length);const r=bt.getBoundingClientRect(),q=document.getElementById('q').getBoundingClientRect();return r.right<=q.left+1});ok('desk: Stamp duty and Lenders are not hidden behind the search box at 1280 wide',vis)}
 await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-v]')].find(x=>x.innerText.trim()==='Calculators'&&x.getClientRects().length);x.click()});await p.waitForTimeout(500);
 const tabs=await p.evaluate(()=>[...document.querySelectorAll('[data-calctab]')].map(x=>x.innerText.trim()));
 ok(mode+': four tabs in order',JSON.stringify(tabs)===JSON.stringify(['Calculator (Standard)','Payment calculator','Affordability calculator','Stamp duty calculator']),JSON.stringify(tabs));
 ok(mode+': opens on the payment calculator',await p.evaluate(()=>!!document.getElementById('calcAmt')&&document.querySelector('[data-calctab="pay"]').getAttribute('aria-selected')==='true'));
 await p.fill('#calcAmt','250000');await p.fill('#calcRate','4.5');await p.fill('#calcYrs','25');await p.waitForTimeout(250);
 ok(mode+': payment calculator still works',/£1,389\.5\d/.test(await p.evaluate(()=>document.getElementById('calcOut').innerText)),await p.evaluate(()=>document.getElementById('calcOut').innerText.slice(0,120)));
 await p.click('[data-calctab="std"]');
 const press=async ks=>{for(const k of ks)await p.click('[data-std="'+k+'"]')};const disp=()=>p.textContent('#stdDisp');
 await press(['1','2','5','*','3','+','7','=']);ok(mode+': standard: 125 × 3 + 7 = 382',await disp()==='382',await disp());
 await press(['clear','0','.','1','+','0','.','2','=']);ok(mode+': standard: 0.1 + 0.2 = 0.3',await disp()==='0.3',await disp());
 await press(['clear','1','/','0','=']);ok(mode+': standard: dividing by zero is caught',await disp()==='Error'&&/zero/.test(await p.textContent('#stdHist')));
 await press(['clear','2','0','0','+','1','0','pct','=']);ok(mode+': standard: 200 + 10% = 220',await disp()==='220',await disp());
 await press(['clear','9','back','back','5','neg']);ok(mode+': standard: backspace and plus/minus',await disp()==='-5',await disp());
 await press(['clear','1','2','3','4','5','6','7']);ok(mode+': standard: big numbers get commas',await disp()==='1,234,567',await disp());
 if(mode==='desk'){await p.keyboard.press('Escape');await p.keyboard.type('6*7');await p.keyboard.press('Enter');ok('desk: standard: keyboard works',await disp()==='42',await disp())}
 ok(mode+': standard: the sums are listed in a box beside the calculator',await p.evaluate(()=>{const t=document.getElementById('stdLog').innerText;return /375 \+ 7/.test(t)&&/382/.test(t)&&/0\.1 \+ 0\.2/.test(t)}));
 ok(mode+': standard: the box sits next to the keypad on a wide screen',mode==='touch'||await p.evaluate(()=>{const a=document.getElementById('stdMain').getBoundingClientRect(),b=document.querySelector('.stdlog').getBoundingClientRect();return b.left>=a.right-1&&Math.abs(b.top-a.top)<30}));
 await p.evaluate(()=>{const k='msd_stdlog',a=JSON.parse(localStorage.getItem(k));a.push({t:Date.now()-8*864e5,e:'1 + 1',r:'2'});a.push({t:Date.now()-6*864e5,e:'9 + 9',r:'18'});localStorage.setItem(k,JSON.stringify(a))});
 await p.click('[data-calctab="pay"]');await p.click('[data-calctab="std"]');await p.waitForTimeout(150);
 ok(mode+': standard: sums are kept for 7 days and older ones drop off',await p.evaluate(()=>{const t=document.getElementById('stdLog').innerText;return /9 \+ 9/.test(t)&&!/1 \+ 1 =/.test(t)&&/382/.test(t)}));
 await p.click('#stdLogClear');await p.waitForTimeout(100);
 ok(mode+': standard: Clear empties the box',await p.evaluate(()=>!/382/.test(document.getElementById('stdLog').innerText)&&JSON.parse(localStorage.getItem('msd_stdlog')).length===0));
 await p.click('[data-calctab="aff"]');
 await p.fill('#afI1','45000');await p.fill('#afI2','30000');await p.fill('#afDebt','250');await p.fill('#afChild','400');await p.fill('#afDep','40000');await p.waitForTimeout(250);
 const ao=await p.evaluate(()=>document.getElementById('affOut').innerText);
 ok(mode+': affordability: borrows about £208,000 and could buy up to £248,000',/£208,000/.test(ao)&&/£248,000/.test(ao)&&/test rate/i.test(ao),ao.slice(0,200));
 await p.fill('#afStress','3');await p.waitForTimeout(250);
 ok(mode+': affordability: a lower test rate lets the income multiple limit it',/£337,500/.test(await p.evaluate(()=>document.getElementById('affOut').innerText))&&/multiple/i.test(await p.evaluate(()=>document.getElementById('affOut').innerText)));
 await p.fill('#afI1','');await p.fill('#afI2','');await p.waitForTimeout(250);
 ok(mode+': affordability: no income gives a prompt, not a number',/Enter the income/.test(await p.evaluate(()=>document.getElementById('affOut').innerText)));
 await p.fill('#afI1','45000');await p.fill('#afI2','30000');await p.fill('#afStress','7.5');await p.fill('#afChild','0');await p.fill('#afDebt','0');await p.waitForTimeout(200);
 ok(mode+': compare lenders starts empty, nothing pre-filled',await p.evaluate(()=>!document.querySelector('.afctbl')&&/No lenders added yet/.test(document.getElementById('affCmp').innerText)));
 await p.selectOption('#afcPick','Barclays');await p.click('#afcAdd');await p.waitForTimeout(200);
 ok(mode+': a lender can be added, and with no rules of its own it follows the rules above',await p.evaluate(()=>{const c=document.querySelector('[data-afb="Barclays"]');return !!c&&/£29\d,\d00/.test(c.textContent)}),await p.evaluate(()=>document.getElementById('affCmp').innerText.slice(0,300)));
 await p.fill('input[data-afr="Barclays"][data-f="m"]','3');await p.evaluate(()=>document.querySelector('input[data-afr="Barclays"][data-f="m"]').dispatchEvent(new Event('change',{bubbles:true})));await p.waitForTimeout(250);
 ok(mode+': the lender\'s own income multiple is used (3 x £75,000 = £225,000)',await p.evaluate(()=>document.querySelector('[data-afb="Barclays"]').textContent==='£225,000'));
 await p.fill('input[data-afr="Barclays"][data-f="ac"]','javascript:alert(1)');await p.evaluate(()=>document.querySelector('input[data-afr="Barclays"][data-f="ac"]').dispatchEvent(new Event('change',{bubbles:true})));await p.waitForTimeout(200);
 ok(mode+': an unsafe link is refused',await p.evaluate(()=>!document.querySelector('.afco')));
 await p.fill('input[data-afr="Barclays"][data-f="ac"]','example.com/afford');await p.evaluate(()=>document.querySelector('input[data-afr="Barclays"][data-f="ac"]').dispatchEvent(new Event('change',{bubbles:true})));await p.waitForTimeout(200);
 ok(mode+': a pasted link gets an Open button that opens in a new tab',await p.evaluate(()=>{const a=document.querySelector('.afco');return !!a&&a.href==='https://example.com/afford'&&a.target==='_blank'&&/noopener/.test(a.rel)}));
 await p.fill('#afI1','60000');await p.waitForTimeout(200);
 ok(mode+': changing the income updates every lender',await p.evaluate(()=>document.querySelector('[data-afb="Barclays"]').textContent==='£270,000'));
 await p.click('[data-calctab="pay"]');await p.click('[data-calctab="aff"]');await p.waitForTimeout(200);
 ok(mode+': the lender and its rules are remembered',await p.evaluate(()=>document.querySelector('input[data-afr="Barclays"][data-f="m"]').value==='3'));
 await p.evaluate(()=>document.querySelector('[data-afcdel="Barclays"]').click());await p.waitForTimeout(150);
 ok(mode+': a lender can be removed',await p.evaluate(()=>!document.querySelector('[data-afb="Barclays"]')));
 if(mode==='desk'){await p.setViewportSize({width:1500,height:900});await p.waitForTimeout(250);
  await p.selectOption('#afcPick','Barclays');await p.click('#afcAdd');await p.fill('input[data-afr="Barclays"][data-f="ac"]','https://www.example.com/a-long-link-to-a-calculator');await p.evaluate(()=>document.querySelector('input[data-afr="Barclays"][data-f="ac"]').dispatchEvent(new Event('change',{bubbles:true})));await p.waitForTimeout(250);
  ok('desk: on a wide screen the boxes run across the page, then Compare lenders, then the answer at the bottom',await p.evaluate(()=>{const a=document.querySelector('#affMain .calcin').getBoundingClientRect(),c=document.getElementById('affCmp').getBoundingClientRect(),o=document.getElementById('affOut').getBoundingClientRect(),f=[...document.querySelectorAll('#afI1,#afDebt,#afDep')].map(e=>e.getBoundingClientRect().top);return c.top>=a.bottom-2&&o.top>=c.bottom-2&&Math.max(...f)-Math.min(...f)<40&&a.width>900}));
  ok('desk: the lender table fits its column with no sideways scrolling',await p.evaluate(()=>{const w=document.querySelector('#affCmp .tw');return !w||w.scrollWidth<=w.clientWidth+1}));
  for(const [t,sel] of [['pay','#calcMain'],['sdlt','#sdMain'],['aff','#affMain']]){await p.click('[data-calctab="'+t+'"]');await p.waitForTimeout(200);
   ok('desk: the '+t+' calculator uses the screen width',await p.evaluate(s=>document.querySelector(s).getBoundingClientRect().width>900,sel));}
  await p.setViewportSize({width:1300,height:1000});}
 ok(mode+': no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
