const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general'];
(async()=>{const b=await chromium.launch();const bad=[];
for(const id of IDS){for(const [lab,vp] of [['desk',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];
 p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|manifest/.test(m.text()))er.push('console: '+m.text().slice(0,120))});
 p.on('dialog',d=>d.dismiss().catch(()=>{}));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(1800);
 let clicks=0;
 for(let round=0;round<3;round++){
  const labels=await p.$$eval('button:not([disabled]), [data-v], [data-act]',els=>els.filter(e=>e.offsetParent&&!/delete|log ?out|sign ?out|remove|erase|reset|clear|discard/i.test(e.textContent+(e.title||'')+(e.id||''))).map((e,i)=>{e.setAttribute('data-crawl',i);return i}).slice(0,70));
  for(const i of labels){
   try{const el=p.locator(`[data-crawl="${i}"]`).first();if(!await el.count())continue;await el.click({timeout:800,noWaitAfter:true});clicks++;await p.waitForTimeout(60);
    await p.keyboard.press('Escape');
    await p.evaluate(()=>{document.querySelectorAll('#dupOv,#mdImpOv,[role=dialog]').forEach(x=>{try{x.parentElement&&x.parentElement.id!=='app'&&x.remove()}catch(e){}})});
   }catch(e){}
  }
  await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(1200);
 }
 const u=[...new Set(er)];if(u.length)bad.push(id+'/'+lab+': '+u.slice(0,3).join(' || '));
 console.log(id+'/'+lab+' clicks '+clicks+' errors '+u.length);await ctx.close();}}
console.log('BAD:\n'+bad.join('\n'));await b.close()})();
