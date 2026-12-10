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
 ok(mode+': three tabs in order',JSON.stringify(tabs)===JSON.stringify(['Calculator (Standard)','Payment calculator','Affordability calculator']),JSON.stringify(tabs));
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
