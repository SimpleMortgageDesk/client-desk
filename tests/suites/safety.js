const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
// 1. the device store never answers
{const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{window.CD_DEMO=false;indexedDB.open=function(){return {}}});
 const t0=Date.now();await p.goto('http://localhost:8766/?p=login');
 await p.waitForSelector('#lgForm,#mdSign',{timeout:15000});const dt=Date.now()-t0;
 ok('a device store that never answers does not stop the Log in screen appearing (within ~6 seconds)',dt<8000,dt+'ms');
 ok('no script errors (device store hang)',er.length===0,er.join('|'));await ctx.close()}
// 2. Microsoft never answers the sign-in code
{const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/config.js*',async r=>{const resp=await r.fetch();const t=await resp.text();r.fulfill({response:resp,body:t+'\nwindow.MD_CONFIG=window.MD_CONFIG||{};window.MD_CONFIG.authTimeoutSeconds=2;'})});
 await p.route('https://login.microsoftonline.com/**',()=>{/* never answers */});
 await p.addInitScript(()=>{window.CD_DEMO=false;try{localStorage.setItem('cd.pkce',JSON.stringify({st:'S1',v:'verifier'}))}catch(e){}});
 await p.goto('http://localhost:8766/?code=abc&state=S1');
 await p.waitForSelector('#mdLoad',{timeout:5000});
 ok('while Microsoft is slow, a "Signing you in" message is shown',await p.evaluate(()=>/Signing you in/.test(document.getElementById('mdLoad').textContent)));
 await p.waitForSelector('#lgForm,#mdSign',{timeout:15000});await p.waitForTimeout(500);
 const txt=await p.evaluate(()=>(document.getElementById('mdSign')||document.body).innerText.replace(/\s+/g,' '));
 ok('after 45 seconds (2 here) it stops waiting and tells the person, with the Log in screen',/did not answer in time|NetworkError|Microsoft/i.test(txt)&&!(await p.evaluate(()=>!!document.getElementById('mdLoad'))),txt.slice(0,200));
 ok('no script errors (Microsoft hang)',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
