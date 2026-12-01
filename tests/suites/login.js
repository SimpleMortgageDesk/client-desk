const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
(async()=>{const b=await chromium.launch();
const mk=async(o)=>{const c=await b.newContext(Object.assign({serviceWorkers:'block'},o||{viewport:{width:1280,height:850}}));const p=await c.newPage();p.on('pageerror',e=>R.push(['FAIL','script error',e.message]));return p};
let p=await mk();await p.goto('http://localhost:8766/?p=login',{waitUntil:'load'});await p.waitForTimeout(1500);
const t=(await p.innerText('.mdl')).replace(/\s+/g,' ');
ok('login is short: no forgot box or warning on it',!/Important: read before you reset|same password as your/.test(t)&&/Forgot your password or user ID\?/.test(t),t.slice(0,300));
ok('login keeps email, shared computer, Log in button',(await p.locator('#lgMail').count())===1&&(await p.locator('#lgShared').count())===1&&(await p.locator('#lgGo').count())===1);
await p.screenshot({path:'login-new.png'});
await p.click('[data-sp="forgot"]');await p.waitForTimeout(500);
const f=(await p.innerText('.mdl')).replace(/\s+/g,' ');
ok('forgot screen has user ID help, the warning and reset links',/User ID/.test(f)&&/Important: read before you reset/.test(f)&&/same password as your/.test(f)&&(await p.locator('a[href*="account.live.com"]').count())===1,f.slice(0,160));
ok('forgot screen has support email and back button',/support@mysimpledesk\.co\.uk/.test(f)&&(await p.locator('button[data-sp="login"]').count())===1);
await p.screenshot({path:'forgot-new.png'});
await p.click('button[data-sp="login"]');await p.waitForTimeout(400);
ok('back to log in works',(await p.locator('#lgGo').count())===1&&!(await p.locator('#lgGo').isDisabled()));
// three failures -> forgot screen + 5 minute pause
p=await mk();
await p.addInitScript(()=>{try{localStorage.setItem('cd.fails','2')}catch(e){}});
await p.goto('http://localhost:8766/?error=access_denied&error_description=Wrong+password',{waitUntil:'load'});await p.waitForTimeout(1800);
const f3=(await p.innerText('.mdl')).replace(/\s+/g,' ');
ok('3rd unsuccessful attempt shows the forgot screen with the pause message',/Forgot your password or user ID\?/.test(f3)&&/3 unsuccessful attempts/.test(f3)&&/4:5\d|5:00/.test(f3),f3.slice(0,200));
const lu=await p.evaluate(()=>+localStorage.getItem('cd.lockUntil')-Date.now());ok('pause is about 5 minutes',lu>290000&&lu<=300500,lu+' ms');
await p.click('button[data-sp="login"]');await p.waitForTimeout(500);
ok('login is paused: button disabled with a countdown',(await p.locator('#lgGo').isDisabled())&&/try again in [0-4]:\d\d/.test(await p.innerText('#lgLock')),await p.innerText('#lgLock'));
await p.screenshot({path:'login-paused.png'});
// after 5 minutes: 3 more chances
await p.evaluate(()=>localStorage.setItem('cd.lockUntil',String(Date.now()-1000)));await p.waitForTimeout(1500);
ok('after the pause login works again',!(await p.locator('#lgGo').isDisabled()));
ok('failure counter was reset',(await p.evaluate(()=>localStorage.getItem('cd.fails')))===null);
// one failure only counts, no forgot screen
p=await mk();await p.goto('http://localhost:8766/?error=access_denied&error_description=Cancelled',{waitUntil:'load'});await p.waitForTimeout(1500);
ok('1st failure just shows the login with the message',(await p.locator('#lgGo').count())===1&&(await p.evaluate(()=>localStorage.getItem('cd.fails')))==='1');
// working as bar for one trade, own colour
for(const k of ['gas','both']){p=await mk({viewport:{width:1280,height:800}});await p.goto('http://localhost:8766/?test='+k,{waitUntil:'load'});await p.waitForTimeout(2500);
const info=await p.evaluate(()=>{const t=document.querySelector('#trSw');if(!t)return null;return {bar:getComputedStyle(t).backgroundColor,accent:getComputedStyle(document.body).getPropertyValue('--accent').trim(),n:t.querySelectorAll('button').length,w:Math.round(t.getBoundingClientRect().width)}});
ok(k+': Working as bar shows',!!info,JSON.stringify(info));ok(k+': bar colour differs from the theme colour',info&&info.bar==='rgb(31, 45, 61)');
if(k==='gas')await p.screenshot({path:'bar-one.png'})}
await b.close();const fl=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+fl.length+' failed');R.forEach(r=>{if(r[0]==='FAIL')console.log(r[0],r[1],r[2]?'| '+r[2]:'')})})()
