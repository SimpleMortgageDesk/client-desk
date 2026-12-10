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
 ok(mode+': no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
