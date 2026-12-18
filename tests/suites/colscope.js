const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const tr of ['gas','mortgage','landlord']){
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2600);const L=tr+': ';
 const views=await p.evaluate(()=>['cases','tasks','todo','reminders','appointments','invoices'].filter(v=>menuEntries().some(i=>i[0]===v)));
 const hits=[];
 for(const v of views){await p.evaluate(x=>{view=x;render()},v);await p.waitForTimeout(450);
  const r=await p.evaluate(()=>[...document.querySelectorAll('.chip,.aschip,.hsug')].filter(e=>!e.closest('.homegrid,.homepage')).filter(e=>{const c=getComputedStyle(e);return c.backgroundColor==='rgb(198, 40, 40)'||c.backgroundColor==='rgb(255, 232, 204)'}).length);
  if(r)hits.push(v+':'+r)}
 ok(L+'the new red and orange date colours do not appear on the other pages ('+views.join(', ')+')',!hits.length,hits.join(','));
 // the home and a car do use them
 await p.evaluate(()=>{const t=iso(TODAY);HOME=Object.assign({},HOME,{addr1:'9 Home Close',dealEnd:addDays(t,-3),files:[]});view='myhome';render()});await p.waitForTimeout(500);
 ok(L+'the residential home uses solid red for an expired date',await p.evaluate(()=>[...document.querySelectorAll('.homepage .chip.bad')].some(e=>getComputedStyle(e).backgroundColor==='rgb(198, 40, 40)')));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
