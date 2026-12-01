const {chromium,devices}=require('playwright');const fs=require('fs');const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
(async()=>{const b=await chromium.launch();
async function open(prov,opts){const ctx=await b.newContext(Object.assign({serviceWorkers:'block',viewport:{width:1100,height:900}},opts||{}));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
if(prov==='google')await p.route('**/sync.js*',r=>{let s=fs.readFileSync((process.env.REPO+'/sync.js'),'utf8').replace("PROV = 'ms';\n    var put","PROV = 'google';\n    var put");r.fulfill({contentType:'application/javascript',body:s})});
await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2400);
if(opts&&opts.isMobile){await p.click('#mnuBtn');await p.waitForTimeout(250);await p.click('#mnuPanel [data-mnuset]')}else await p.locator('#sideTools [data-sideacct]').first().click();await p.waitForTimeout(700);
await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov .cds-grp')].forEach(g=>{if(/Sign-in and devices/.test(g.querySelector('h3').textContent)){const bt=g.querySelector('button[data-a="sec"]');if(bt&&/Show/.test(bt.textContent))bt.click()}})});await p.waitForTimeout(300);return {p,ctx,er}}
for(const prov of ['ms','google']){const {p,ctx,er}=await open(prov);
const g=await p.evaluate(()=>{const x=[...document.querySelectorAll('.cds-ov .cds-grp')].find(g=>/Sign-in and devices/.test(g.querySelector('h3').textContent));if(!x)return null;return {text:x.innerText.replace(/\s+/g,' '),links:[...x.querySelectorAll('a')].map(a=>({t:a.textContent,h:a.href,tg:a.target,rel:a.rel})),out:!!x.querySelector('[data-a="out"]')}});
ok(prov+': Sign-in and devices group is in Settings',!!g);
const want=prov==='google'?['myaccount.google.com/security','myaccount.google.com/device-activity','myaccount.google.com/notifications','myaccount.google.com/connections']:['account.microsoft.com/security','account.microsoft.com/devices','account.live.com/activity','account.live.com/consent/Manage'];
ok(prov+': four links go to the right '+(prov==='google'?'Google':'Microsoft')+' pages',!!g&&want.every(w=>g.links.some(l=>l.h.includes(w))),g&&g.links.map(l=>l.h.replace('https://','')).join(' | '));
ok(prov+': links open in a new tab safely',!!g&&g.links.every(l=>l.tg==='_blank'&&/noopener/.test(l.rel)));
ok(prov+': names the right provider and has no password talk of its own',!!g&&new RegExp(prov==='google'?'Google':'Microsoft').test(g.text)&&!/Microsoft.*Google.*account on its/.test(g.text));
ok(prov+': states the real timings (15 minutes lock, 30 days stay logged in on your own device)',!!g&&/15 minutes/.test(g.text)&&/30 days/.test(g.text),g&&g.text.slice(g.text.indexOf('This device'),g.text.indexOf('This device')+160));
ok(prov+': has a Log out of this device button',!!g&&g.out);
ok(prov+': no script errors',er.length===0,er.join('|'));
if(prov==='ms')await p.screenshot({path:'sec-settings.png'});await ctx.close()}
// phone width
{const {p,ctx}=await open('ms',devices['iPhone 13']);ok('phone: the Security group fits the screen',!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)));await ctx.close()}
// admin page banner
{const ctx=await b.newContext({viewport:{width:1200,height:800},serviceWorkers:'block'});const p=await ctx.newPage();
for(const hardened of [false,true]){await p.route('**/api/admin/users**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({admin:'boss@example.com',hardened,users:[{user_no:1,name:'Pat',email:'pat@example.com',trade:'Plumber',signed_up:new Date().toISOString(),first_seen:new Date().toISOString(),last_seen:new Date().toISOString(),days_active:1}],deleted:[]})}));
await p.goto('http://localhost:8766/admin/index.html',{waitUntil:'load'});await p.waitForTimeout(900);const t=await p.innerText('#out');ok('admin page: warning '+(hardened?'hidden when ADMIN_EMAILS is set':'shown when it is not'),hardened?!/Protect this page/.test(t):/Protect this page/.test(t)&&/ADMIN_EMAILS/.test(t));await p.unroute('**/api/admin/users**')}
await ctx.close()}
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');R.forEach(r=>{if(r[0]==='FAIL')console.log(r[0],r[1],r[2])})})()
