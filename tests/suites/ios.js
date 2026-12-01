const {chromium,devices}=require('playwright');const fs=require('fs');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
const FAKE_APP=()=>{const o=window.matchMedia;window.matchMedia=function(q){const r=o.call(window,q);if(/display-mode:\s*standalone/.test(q))return Object.assign({},{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});return r}};
async function open(url,app,pre){const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},devices['iPhone 13']));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/sync.js*',r=>{let s=fs.readFileSync((process.env.REPO+'/sync.js'),'utf8');const k=s.lastIndexOf('})();');s=s.slice(0,k)+'window.__t={shared:function(){return SHARED},localStore:function(){return store()===localStorage},standalone:STANDALONE,setTokNull:function(){setTok(null)}};'+s.slice(k);r.fulfill({contentType:'application/javascript',body:s})});
 let nav='';await p.route(/login\.microsoftonline/,r=>{nav=r.request().url();r.fulfill({body:'ok'})});
 if(app)await p.addInitScript(FAKE_APP);if(pre)await p.addInitScript(pre);
 await p.goto('http://localhost:8766/'+url,{waitUntil:'load'});await p.waitForTimeout(2200);return {ctx,p,er,nav:()=>nav}}
// 1 browser: the shared choice and the details panel
{const {ctx,p,er}=await open('?p=login',false);
 ok('browser: the Shared or public computer choice is offered',await p.evaluate(()=>!!document.getElementById('lgShared')));
 await p.click('#lgDiag');const t=await p.evaluate(()=>document.getElementById('lgDiagBox').innerText);
 ok('browser: Show details lists what happened, naming the browser and storage',/opened: browser \| storage ok \| sign-in not saved \| own device/.test(t),t);
 ok('browser: it also shows the app build and device',/App /.test(t)&&/Mobile|iPhone/.test(t));
 await p.click('#lgDiag');ok('browser: pressing it again hides the details',await p.evaluate(()=>document.getElementById('lgDiagBox').hidden));
 ok('browser: no script errors',er.length===0,er.join('|'));await p.screenshot({path:'full/ios-details.png'});await ctx.close()}
// 2 installed app: no shared mode, even if it was set earlier in this window
{const {ctx,p,er}=await open('?p=login',true,()=>{try{sessionStorage.setItem('cd.shared','1')}catch(e){}});
 const st=await p.evaluate(()=>({sa:window.__t.standalone,sh:window.__t.shared(),local:window.__t.localStore(),box:!!document.getElementById('lgShared'),ss:sessionStorage.getItem('cd.shared')}));
 ok('home screen app: it is recognised',st.sa===true,JSON.stringify(st));
 ok('home screen app: shared mode is switched off and the sign-in is kept in long-term storage',st.sh===false&&st.local===true&&st.ss===null,JSON.stringify(st));
 ok('home screen app: the Shared or public computer choice is not shown',!st.box);
 await p.click('#lgDiag');ok('home screen app: the log says it is the home screen app',/opened: home screen app/.test(await p.evaluate(()=>document.getElementById('lgDiagBox').innerText)));
 ok('home screen app: no script errors',er.length===0,er.join('|'));await ctx.close()}
// 3 the event log records the sign-in journey
{const {ctx,p,nav}=await open('?p=login',true);
 await p.fill('#lgMail','a@outlook.com');await p.click('#lgGo');await p.waitForTimeout(1500);await p.goto('http://localhost:8766/?p=login',{waitUntil:'load'});await p.waitForTimeout(1500);
 const a=await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag')));
 ok('log: going to Microsoft from the home screen app is recorded',a.some(x=>x.e==='going to Microsoft'&&/home screen app/.test(x.d)),JSON.stringify(a));
  // coming back with no matching check
 await p.evaluate(()=>localStorage.removeItem('cd.pkce'));await p.goto('http://localhost:8766/?code=abc&state=nomatch',{waitUntil:'load'});await p.waitForTimeout(2000);
 const a2=await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag')));
 ok('log: a return from Microsoft with the check missing is recorded',a2.some(x=>x.e==='back from Microsoft'&&/MISSING/.test(x.d)),JSON.stringify(a2.slice(-3)));
 await p.evaluate(()=>localStorage.setItem('cd.pkce',JSON.stringify({v:'v',st:'good'})));
 await p.goto('http://localhost:8766/?code=abc&state=bad',{waitUntil:'load'});await p.waitForTimeout(2000);
 ok('log: a return where the check does not match is recorded',(await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag')))).some(x=>x.e==='back from Microsoft'&&/DOES NOT match/.test(x.d)));
 await p.evaluate(()=>window.__t&&window.__t.setTokNull());
 ok('log: the sign-in being cleared is recorded',(await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag')))).some(x=>x.e==='sign-in cleared'));
 const n=await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag')).length);ok('log: it is capped at 16 entries',n<=16,String(n));
 ok('log: the code from the address is not kept in it',!/code=abc/.test(JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('cd.diag'))))));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
