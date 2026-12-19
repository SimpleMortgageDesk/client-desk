const {chromium}=require('playwright');
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general'];
(async()=>{const b=await chromium.launch();let bad=0;
for(const id of IDS){
 const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 const views=await p.evaluate(()=>[...new Set([...document.querySelectorAll('[data-v]')].map(x=>x.dataset.v))]);
 const seen={};
 for(const v of views.concat(['__drawer'])){
  await p.evaluate(v=>{try{if(v==='__drawer'){view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)}else{const e=[...document.querySelectorAll('[data-v="'+v+'"]')][0];e&&e.click()}}catch(e){}},v);await p.waitForTimeout(500);
  const d=await p.evaluate(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>{c[e.id]=(c[e.id]||0)+1});return Object.entries(c).filter(([k,n])=>n>1).map(([k,n])=>k+'x'+n)});
  d.forEach(x=>{seen[x]=(seen[x]||[]).concat(v)});
  await p.evaluate(()=>{try{closeDrawer()}catch(e){}});
 }
 const s=Object.entries(seen);if(s.length||er.length){bad++;console.log(id,JSON.stringify(s),er.slice(0,2).join('|'))}else console.log(id,'ok ('+views.length+' pages)');
 await p.close()}
console.log(bad+' trades with duplicate ids or errors');await b.close()})();
