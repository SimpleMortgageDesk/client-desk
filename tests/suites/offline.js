const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
async function open(withCopy){
 const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();
  t=t.replace('function pinData() {','function pinData() { if (window.__fakePin) return {salt:"x"};').replace('async function loadCache() {','async function loadCache() { if (window.__fakeMem) { mem.cases.c1={data:{applicants:[{name:"Invented Person"}],stage:"dip"},etag:null,itemId:null}; }');
  r.fulfill({response:resp,body:t})});
 await p.addInitScript(w=>{window.CD_DEMO=false;if(w){window.__fakePin=1;window.__fakeMem=1;try{localStorage.setItem('cd.qpin','{"x":1}')}catch(e){}}},withCopy);
 await p.goto('http://localhost:8766/?p=login');await p.waitForSelector('#lgForm',{timeout:15000});return {p,ctx,er}}
{const {p,ctx,er}=await open(true);
 ok('with a PIN and a copy on this device, the Log in screen offers to open without logging in',await p.evaluate(()=>!!document.getElementById('lgOff')&&/behind your app PIN/.test(document.getElementById('mdSign').innerText)));
 await p.click('#lgOff');await p.waitForTimeout(1500);
 ok('it opens the app behind the PIN lock and says the person is not logged in',await p.evaluate(()=>!document.getElementById('mdSign')&&!!document.getElementById('mdOffBar')&&/Not logged in/.test(document.getElementById('mdOffBar').innerText)),await p.evaluate(()=>document.body.innerText.slice(0,200)));
 ok('the PIN screen is up first, so the records are not shown without the PIN',await p.evaluate(()=>!!document.getElementById('mdLock')),await p.evaluate(()=>Object.keys(window).length+''));
 ok('no script errors',er.length===0,er.join('|'));await ctx.close()}
{const {p,ctx,er}=await open(false);
 ok('without a PIN or a copy there is no such button',await p.evaluate(()=>!document.getElementById('lgOff')));
 ok('no script errors (no copy)',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
