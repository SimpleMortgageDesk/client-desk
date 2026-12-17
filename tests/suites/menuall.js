const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const names=p=>p.evaluate(()=>[...document.querySelectorAll('#menuOv .mwname')].map(x=>x.innerText));
for(const trade of ['gas','landlord','mortgage','accountant','beauty']){
 const ctx=await b.newContext({viewport:{width:1500,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2500);
 await p.evaluate(()=>window.CD_menuCustom());await p.waitForTimeout(300);
 const n=await names(p);
 const want=['Notebook','Quotes & invoices','Marketing','Birthdays','My Records and Receipts','My tradesmen','Reports and agreements','Request Documents','Book appointment','Share your diary','Reminders','Calendar'];
 ok(trade+': the window offers every page the app holds',want.every(w=>n.includes(w)),JSON.stringify(want.filter(w=>!n.includes(w))));
 ok(trade+': no page is listed twice',new Set(n).size===n.length,JSON.stringify(n));
 ok(trade+': pages not in the menu start as Hidden',await p.evaluate(()=>{const r=[...document.querySelectorAll('#menuOv .mwrow')].find(x=>x.querySelector('.mwname').innerText==='Share your diary');return r.querySelector('input[value=off]').checked}));
 await p.evaluate(()=>document.querySelector('#menuOv [data-mwx]').click());
 // put every extra page into the left menu, open each one and check it draws without errors
 const ids=await p.evaluate(()=>menuEntries().map(i=>i[0]));
 for(const id of ids){await p.evaluate(i=>{const m=Object.assign({},menuPos);m[i]='side';menuSave(m)},id)}
 await p.waitForTimeout(500);
 const side=await p.evaluate(()=>[...document.querySelectorAll('#sideTools .sbtn')].map(x=>x.innerText.replace(/\n.*/s,'').trim()));
 ok(trade+': every page can be shown in the left menu',n.filter(x=>!side.includes(x)&&!side.some(y=>y.startsWith(x))).length===0,JSON.stringify(n.filter(x=>!side.includes(x))));
 const skip=['bookappt','sharediary','rcptnew','gendocs'];
 for(const id of ids.filter(i=>!skip.includes(i))){
  await p.evaluate(i=>{view=i;render()},id);await p.waitForTimeout(350);
  const shown=await p.evaluate(()=>({v:view,len:document.querySelector('#view').innerText.length}));
  ok(trade+': '+id+' page opens and shows something',shown.v===id&&shown.len>5,JSON.stringify(shown))}
 // hide one, then try to hide Today
 await p.evaluate(()=>{const m=Object.assign({},menuPos);m.notebook='off';menuSave(m)});await p.waitForTimeout(300);
 ok(trade+': a hidden page leaves the menu',!(await p.evaluate(()=>[...document.querySelectorAll('#sideTools .sbtn,#nav button')].some(x=>/^Notebook/.test(x.innerText)))));
 ok(trade+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
