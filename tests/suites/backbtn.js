const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const trade of ['landlord','gas','accountant']){for(const [nm,opt] of [['pc',{viewport:{width:1280,height:800}}],['phone',devices['iPhone 13']]]){
 const ctx=await b.newContext(opt);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2500);
 await p.evaluate(()=>{const v=document.querySelector('[data-v="cases"]')||document.querySelector('[data-v="assets"]');v&&v.click()});await p.waitForTimeout(500);
 const row=await p.evaluate(()=>{const r=document.querySelector('#view tr[data-id],#view [data-open],#view tbody tr');if(!r)return false;r.click();return true});
 await p.waitForTimeout(700);
 const info=await p.evaluate(()=>{const bt=document.getElementById('backBtn');if(!bt)return null;const cs=getComputedStyle(bt),r=bt.getBoundingClientRect();return {bg:cs.backgroundColor,color:cs.color,vis:r.width>40&&r.height>20&&r.left>=0&&r.right<=innerWidth,text:bt.textContent.trim(),open:!document.getElementById('drawer').hidden}});
 ok(trade+'/'+nm+': a row opens a record with a light red Back button',row&&info&&info.open&&info.vis&&/253, 227, 224/.test(info.bg),JSON.stringify(info));
 if(info){await p.screenshot({path:'back-'+trade+'-'+nm+'.png'});await p.click('#backBtn');await p.waitForTimeout(700);
  ok(trade+'/'+nm+': Back closes the record',await p.evaluate(()=>document.getElementById('drawer').hidden));}
 ok(trade+'/'+nm+': no script errors',er.length===0,er.join('|'));await ctx.close()}}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
