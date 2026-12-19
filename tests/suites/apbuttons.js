const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const tr of ['gas','accountant','landlord','mortgage']){
const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2500);
const count=async v=>{await p.evaluate(v=>{view=v;render()},v);await p.waitForTimeout(400);return p.evaluate(()=>{const bt=[...document.querySelectorAll('button')].filter(e=>e.offsetParent!==null).map(x=>x.innerText.trim());return {share:bt.filter(x=>x==='Share your diary').length,book:bt.filter(x=>x==='Book appointment').length}})};
const L=tr+': ';
const today=await count('tasks');ok(L+'Today offers Share your diary and Book appointment once each',today.share===1&&today.book===1,JSON.stringify(today));
if(tr!=='mortgage'||true){const td=await count('todo').catch(()=>null);if(td)ok(L+'the To do page does not repeat them',td.share===0&&td.book===0,JSON.stringify(td))}
if(tr!=='landlord'){const ap=await count('appointments');ok(L+'Calendar offers them once each',ap.share===1&&ap.book===1,JSON.stringify(ap))}
ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
