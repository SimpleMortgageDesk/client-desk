const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
const probe=await (await b.newContext({serviceWorkers:'block'})).newPage();await probe.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await probe.waitForTimeout(1500);const all=await probe.evaluate(()=>window.CD_TRADES.order);
for(const [dn,o] of [['pc',{viewport:{width:1400,height:900}}],['phone',devices['iPhone 13']]])for(const t of all.filter(x=>x!=='landlord')){
 const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},o));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+t,{waitUntil:'load'});await p.waitForTimeout(2300);
 const st=await p.evaluate(()=>({todo:!!document.getElementById('tdForm'),cur:(document.querySelector('#nav [aria-current="page"],#nav2 [aria-current="page"]')||{}).dataset&&(document.querySelector('#nav [aria-current="page"],#nav2 [aria-current="page"]')||{dataset:{}}).dataset.v,empty:/Nothing to do today/.test(document.body.innerText),over:document.documentElement.scrollWidth>innerWidth+1}));
 ok(dn+' '+t+': opens on '+(t==='mortgage'?'Tasks (the agenda)':'To do')+' with nothing added',t==='mortgage'?st.cur==='tasks':(st.todo&&st.cur==='todo'),JSON.stringify(st));
 ok(dn+' '+t+': empty page explains itself, fits the screen',t==='mortgage'||(st.empty&&!st.over));
 if(dn==='pc'){await p.evaluate(()=>document.querySelector('button:is([data-v="cases"],[data-v="assets"]),button[data-v="clients"]').click());await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.brand').click());await p.waitForTimeout(400);ok(t+': clicking the logo returns to the first page',await p.evaluate(m=>m?(window.view==='tasks'):!!document.getElementById('tdForm'),t==='mortgage'))}
 ok(dn+' '+t+': no script errors',er.length===0,er.join('|'));await ctx.close()}
// second trade switch
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1400,height:900}});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=both',{waitUntil:'load'});await p.waitForTimeout(2300);
 ok('both: opens on My Properties and Cars (landlord is first)',await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent==='My Properties and Cars'));
 await p.evaluate(()=>document.querySelector('button:is([data-v="cases"],[data-v="assets"])').click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#trSw button')].find(x=>x.getAttribute('aria-pressed')!=='true');if(b)b.click()});await p.waitForTimeout(700);
 ok('both: switching to the other trade lands on To do',await p.evaluate(()=>!!document.getElementById('tdForm')));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
