const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const trade of ['gas','builder','architect','general','travel','beauty','mortgage']){
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2800);
 const on=await p.evaluate(()=>!!T.dob);
 await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{const b=document.querySelector('[data-open]');b&&b.click()});await p.waitForTimeout(900);
 const f=await p.evaluate(()=>{const i=document.querySelector('#drawer input[data-a="dob"]');return i?{label:i.closest('label').innerText.replace(/\s+/g,' ').trim(),val:i.value}:null});
 ok(trade+': the customer record has a Date of birth box'+(on?'':' marked optional'),!!f&&/Date of birth/.test(f.label)&&(on||/optional/.test(f.label)),JSON.stringify(f));
 const menu0=await p.evaluate(()=>/Birthdays/.test(document.body.innerText));
 if(!on){
  ok(trade+': no Birthdays page until a date of birth has been saved',!menu0);
  await p.evaluate(()=>{const i=document.querySelector('#drawer input[data-a="dob"]');i.value='1985-06-15';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))});
  await p.waitForTimeout(400);
  await p.evaluate(()=>{[...document.querySelectorAll('#drawer button')].filter(x=>/^Save$/.test(x.textContent.trim()))[0]?.click()});await p.waitForTimeout(1200);
  const has=await p.evaluate(()=>cases.some(c=>(c.applicants||[]).some(a=>a.dob==='1985-06-15')));
  ok(trade+': a date of birth can be saved',has);
  await p.evaluate(()=>{closeDrawer&&closeDrawer();renderNav&&renderNav();view='cases';render()});await p.waitForTimeout(500);
  ok(trade+': the Birthdays page then appears in the menu',await p.evaluate(()=>/Birthdays/.test(document.body.innerText)));
 } else ok(trade+': the Birthdays page is there from the start',menu0);
 ok(trade+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
