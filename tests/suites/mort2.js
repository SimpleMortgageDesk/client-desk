const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1360,height:900}});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(500);
// residence fields in the drawer
await p.evaluate(()=>[...document.querySelectorAll('tbody tr.stc')].find(r=>/1 Example Road/.test(r.innerText)).click());await p.waitForTimeout(700);
await p.evaluate(()=>{const b=document.querySelector('#peopleFs>legend .colbtn');if(b&&/Show/.test(b.textContent))b.click()});await p.waitForTimeout(200);
const d=await p.evaluate(()=>{const a=document.querySelector('#apps .app');return {st:a.querySelector('[data-a=resStatus]').value,mort:a.querySelector('[data-a=resMort]').value,lender:a.querySelector('[data-a=resLender]').value,rate:a.querySelector('[data-a=resRate]').value,mortVis:!a.querySelector('.resm').hidden,ownVis:!a.querySelector('.resown').hidden}});
ok('an owner with a mortgage shows lender, rate and the other residence questions',d.st==='owner'&&d.mort==='yes'&&d.lender==='Sample Building Society'&&d.rate==='4.1'&&d.mortVis&&d.ownVis,JSON.stringify(d));
await p.selectOption('#apps .app [data-a=resStatus]','renting');await p.waitForTimeout(200);
ok('choosing Renting hides the mortgage questions',await p.evaluate(()=>document.querySelector('#apps .app .resown').hidden&&document.querySelector('#apps .app .resm').hidden));
await p.selectOption('#apps .app [data-a=resStatus]','owner');await p.waitForTimeout(150);
ok('choosing Owner shows the mortgage question again; the saved details are kept',await p.evaluate(()=>!document.querySelector('#apps .app .resown').hidden&&document.querySelector('#apps .app [data-a=resLender]').value==='Sample Building Society'));
await p.click('#backBtn');await p.waitForTimeout(600);
// main residence table
await p.fill('#q','Sample');await p.press('#q','Enter');await p.waitForTimeout(600);
const res=await p.evaluate(()=>{const h=document.querySelector('.resprops');return h?h.innerText.replace(/\s+/g,' '):''});
ok('searching shows a Main residence table with the mortgage details',/Main residence/.test(res)&&/Sample Building Society/.test(res)&&/Repayment/.test(res)&&/4.1%/.test(res)&&/£150,000/.test(res)&&/Joint names/.test(res),res.slice(0,300));
// directors' personal properties
await p.fill('#q','01234567');await p.press('#q','Enter');await p.waitForTimeout(600);
const dp=await p.evaluate(()=>{const h=document.querySelector('.dirprops');return h?h.innerText.replace(/\s+/g,' '):''});
ok("searching a company shows the directors' own properties, with the joint one under 'with someone else'",/Properties the directors of Sample Holdings Ltd hold personally/.test(dp)&&/D\. Director/.test(dp)&&/Owned by a director with someone else.*1/.test(dp)&&/6 Sample Close/.test(dp),dp.slice(0,400));
await p.fill('#q','');await p.waitForTimeout(400);
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
