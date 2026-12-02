const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const near=(a,b2,t)=>Math.abs(a-b2)<=(t||1);
for(const [mode,o] of [['desk',{viewport:{width:1300,height:1100}}],['touch',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=accountant');await p.waitForTimeout(2400);
 if(mode==='touch'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}
 const nav=await p.evaluate(()=>[...document.querySelectorAll('[data-v]')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()));
 ok(mode+': menu says Tax Calculator (no plain Calculator)',nav.includes('Tax Calculator')&&!nav.includes('Calculator'),JSON.stringify(nav));
 await p.evaluate(()=>{view='calculator';render();const m=document.getElementById('mnuPanel');if(m)m.hidden=true});await p.waitForTimeout(500);
 const yrs=await p.evaluate(()=>[...document.querySelectorAll('[data-tcyear]')].map(b=>b.innerText));
 ok(mode+': three tax years offered',yrs.length===3&&/Previous 20\d\d\/\d\d/.test(yrs[0])&&/Current/.test(yrs[1])&&/Next .*estimate/.test(yrs[2]),JSON.stringify(yrs));
 ok(mode+': current year is 2026/27',/2026\/27/.test(yrs[1]),yrs[1]);
 if(mode==='desk'){
  // sole trader
  await p.click('[data-tctab=sole]');await p.waitForTimeout(200);
  const sole=async(yr,pr)=>{await p.click('[data-tcyear='+yr+']');await p.fill('#tcGross',String(pr+10000));await p.evaluate(()=>{const b=document.querySelector('[data-tcexp=se]');if(document.getElementById('seBox').hidden)b.click()});await p.fill('#se0','4000');await p.fill('#se3','6000');await p.waitForTimeout(100);return p.evaluate(()=>[...document.querySelectorAll('#tcTaxOut .crow')].map(r=>r.innerText.replace(/\s+/g,' ')))};
  ok('sole trader: the expenses boxes are tucked away by default but the total is in view',await p.evaluate(()=>{const x=document.querySelector('[data-tcexp=se]');return !!x&&x.innerText==='Show'&&document.getElementById('seBox').hidden&&/£0\.00/.test(document.getElementById('seTot').innerText)}));
  let r=await sole('prev',45000);
  ok('sole trader £45,000: income tax £6,486 and Class 4 £1,945.80',r.some(x=>/Income tax £6,486\.00/.test(x))&&r.some(x=>/Class 4 National Insurance £1,945\.80/.test(x)),JSON.stringify(r));
  r=await sole('next',45000);ok('next year also works',r.length>3);
  ok('sole trader: expenses total shown',await p.evaluate(()=>document.getElementById('seTot').innerText==='£10,000.00'),await p.evaluate(()=>document.getElementById('seTot').innerText));
  ok('sole trader: profit line = income less expenses',await p.evaluate(()=>/Taxable profit\s*£45,000\.00/.test(document.getElementById('tcTaxOut').innerText)));
  // director 2025/26
  await p.click('[data-tctab=dir]');await p.waitForTimeout(200);
  await p.click('[data-tcyear=prev]');
  await p.fill('#dG','130000');await p.evaluate(()=>{const b=document.querySelector('[data-tcexp=de]');if(document.getElementById('deBox').hidden)b.click()});await p.fill('#de0','12000');await p.fill('#de5','18000');await p.fill('#dS','12570');await p.waitForTimeout(150);
  const get=async()=>p.evaluate(()=>{const o={};document.querySelectorAll('#tcDirOut .calcbox .crow').forEach(r=>{const s=r.querySelectorAll('span')[0].innerText.trim(),v=r.querySelector(':scope > b').innerText.replace(/[£,]/g,'');o[s]=parseFloat(v)});return o});
  let g=await get();
  ok('director 2025/26: employer NI £1,135.50',near(g['Employer National Insurance'],1135.5,0.6),JSON.stringify(g));
  ok('director 2025/26: corporation tax about £19,118',near(g['Corporation tax'],19118,3),g['Corporation tax']);
  ok('director 2025/26: cash taken home about £66,544',near(g['Cash you take home'],66544,6),g['Cash you take home']);
  await p.click('[data-tcyear=cur]');await p.waitForTimeout(150);const g2=await get();
  ok('2026/27 dividend tax is higher so take-home is lower than 2025/26',g2['Cash you take home']<g['Cash you take home']-500,g2['Cash you take home']+' vs '+g['Cash you take home']);
  ok('comparison table is shown with a best salary column',await p.evaluate(()=>/best salary/i.test(document.getElementById('tcDirOut').innerText)&&/total you keep/i.test(document.getElementById('tcDirOut').innerText)));
  // best salary should not be worse than the user's
  const keep=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#tcDirOut tbody tr')].find(r=>/Total you keep/.test(r.innerText));return [...rows.querySelectorAll('td')].slice(1).map(t=>parseFloat(t.innerText.replace(/[£,]/g,'')))});
  ok('best salary keeps at least as much as yours; extra pension column differs',keep[1]>=keep[0]-0.5&&keep.length>=3,JSON.stringify(keep));
  // dividends capped
  await p.fill('#dD','999999');await p.waitForTimeout(150);
  ok('dividends above what is available are capped with a warning',await p.evaluate(()=>/more than the company has left/.test(document.getElementById('tcDirOut').innerText)));
  await p.fill('#dD','');
  // spouse sharing
  await p.fill('#dSP','50');await p.waitForTimeout(150);
  const g3=await get();ok('sharing dividends with a spouse lowers total tax',g3['Total tax and National Insurance, company and personal']<g2['Total tax and National Insurance, company and personal'],JSON.stringify([g3['Total tax and National Insurance, company and personal'],g2['Total tax and National Insurance, company and personal']]));
  await p.fill('#dSP','');
  // all tips
  await p.click('#tcTipBtn');await p.waitForTimeout(150);
  ok('tips list shows all ways to save tax',await p.evaluate(()=>document.querySelectorAll('#tcTips li').length>=15));
  // VAT still works
  await p.click('[data-tctab=vat]');await p.waitForTimeout(150);await p.fill('#tcVat','120');await p.waitForTimeout(100);
  ok('VAT: £120 + 20% = £144',await p.evaluate(()=>/With VAT\s*£144\.00/.test(document.getElementById('tcVatOut').innerText)));
 }else{
  await p.click('[data-tctab=dir]');await p.waitForTimeout(200);await p.fill('#dG','90000');await p.evaluate(()=>{const b=document.querySelector('[data-tcexp=de]');if(document.getElementById('deBox').hidden)b.click()});await p.fill('#de0','10000');await p.waitForTimeout(150);
  ok('touch: director results show',await p.evaluate(()=>/Cash you take home/.test(document.getElementById('tcDirOut').innerText)));
  ok('touch: no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
// other trades unaffected
for(const id of ['landlord','mortgage','gas']){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 ok(id+': no Tax Calculator',await p.evaluate(()=>![...document.querySelectorAll('button,a')].some(x=>/Tax Calculator/.test(x.innerText))));
 await p.evaluate(()=>{if(T.calculator){view='calculator';render()}});await p.waitForTimeout(400);
 ok(id+': its own calculator still works',await p.evaluate(()=>!T.calculator||/Mortgage calculator/i.test(document.body.innerText)),'');await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
