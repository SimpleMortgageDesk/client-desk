const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const open=async(o)=>{const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2400);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});return {ctx,p,er}};
// an old-style password saved on this device: the same scrambled form the app makes
const setPw=(p,pw)=>p.evaluate(async(pw)=>{const salt=crypto.getRandomValues(new Uint8Array(16));const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);const h=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256));const b64=a=>btoa(String.fromCharCode(...a));localStorage.setItem('cd.pin',JSON.stringify({kind:'pw',s:b64(salt),h:b64(h)}));localStorage.removeItem('cd.auth');localStorage.removeItem('cd.qpin')},pw);
for(const [mode,o] of [['computer',{viewport:{width:1200,height:850}}],['phone',devices['iPhone 13']]]){
 const L=mode+': ';
 // ---- 1. an existing password user: unlock, then a PIN must be chosen, and the password goes
 {const {ctx,p,er}=await open(o);await setPw(p,'Old-Pass-77!');
  await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(500);
  ok(L+'a password user still unlocks with their password (the old lock screen)',await p.evaluate(()=>!!document.getElementById('mdLockPin')));
  await p.fill('#mdLockPin','Old-Pass-77!');await p.click('#mdLockGo');await p.waitForTimeout(1500);
  const d=await p.evaluate(()=>{const q=document.getElementById('mdQpin');return {open:!!q,text:q?q.innerText.replace(/\s+/g,' '):'',cancel:!!document.getElementById('qpX'),remove:!!document.getElementById('qpR')}});
  ok(L+'after unlocking they must choose a PIN to replace the password',d.open&&/Choose a PIN to replace your password/.test(d.text),d.text.slice(0,120));
  ok(L+'that window has no Cancel or Not now, and no Remove PIN',!d.cancel&&!d.remove);
  await p.fill('#qpA','2580');await p.fill('#qpB','2580');await p.click('#mdQpin button[type=submit]');await p.waitForTimeout(900);
  const s=await p.evaluate(()=>({pin:localStorage.getItem('cd.pin'),auth:localStorage.getItem('cd.auth'),q:!!localStorage.getItem('cd.qpin'),dlg:!!document.getElementById('mdQpin')}));
  ok(L+'the PIN is saved, the old password is removed, and the account sign-in is used',s.q&&s.pin===null&&s.auth==='acct'&&!s.dlg,JSON.stringify(s));
  await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(400);
  ok(L+'the next lock asks for the PIN',await p.evaluate(()=>!!document.getElementById('mdLockQ')));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
 // ---- 2. a password user who already has a PIN: the password is dropped quietly
 {const {ctx,p,er}=await open(o);await setPw(p,'Old-Pass-77!');
  await p.evaluate(async()=>{const salt=crypto.getRandomValues(new Uint8Array(16));const k=await crypto.subtle.importKey('raw',new TextEncoder().encode('2580'),'PBKDF2',false,['deriveBits']);const h=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256));const b64=a=>btoa(String.fromCharCode(...a));localStorage.setItem('cd.qpin',JSON.stringify({s:b64(salt),h:b64(h),n:4}))});
  await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(500);await p.fill('#mdLockQ','2580');await p.waitForTimeout(1800);
  const s=await p.evaluate(()=>({pin:localStorage.getItem('cd.pin'),auth:localStorage.getItem('cd.auth'),dlg:!!document.getElementById('mdQpin'),locked:!!document.getElementById('mdLock')}));
  ok(L+'with a PIN already set, unlocking drops the old password by itself (nothing to choose)',!s.locked&&s.pin===null&&s.auth==='acct'&&!s.dlg,JSON.stringify(s));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
 // ---- 3. everyone without a PIN is reminded every week until one is set
 {const {ctx,p,er}=await open(o);await p.evaluate(()=>{localStorage.removeItem('cd.pin');localStorage.removeItem('cd.qpin');localStorage.setItem('cd.auth','acct');localStorage.removeItem('cd.pinAsk')});
  await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(400);
  ok(L+'a person who unlocks with their account (no PIN yet) is offered a PIN',await p.evaluate(()=>/Protect this device with a PIN/.test((document.getElementById('mdQpin')||{}).innerText||'')));
  await p.click('#qpX');await p.waitForTimeout(200);await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(300);
  ok(L+'after Not now it waits',await p.locator('#mdQpin').count()===0);
  await p.evaluate(()=>localStorage.setItem('cd.pinAsk',String(Date.now()-6*864e5)));await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(300);
  ok(L+'after 6 days it still waits',await p.locator('#mdQpin').count()===0);
  await p.evaluate(()=>localStorage.setItem('cd.pinAsk',String(Date.now()-8*864e5)));await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(300);
  ok(L+'after a week it asks again',await p.locator('#mdQpin').count()===1);
  await p.fill('#qpA','2580');await p.fill('#qpB','2580');await p.click('#mdQpin button[type=submit]');await p.waitForTimeout(700);
  await p.evaluate(()=>localStorage.setItem('cd.pinAsk',String(Date.now()-30*864e5)));await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(300);
  ok(L+'once a PIN is set the reminders stop',await p.locator('#mdQpin').count()===0);
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
 // ---- 4. Settings: no app password row for most people; a switch row for those who still have one
 {const {ctx,p,er}=await open(o);await p.evaluate(()=>{localStorage.removeItem('cd.pin');localStorage.removeItem('cd.qpin');localStorage.setItem('cd.auth','acct')});
  await p.evaluate(()=>{const b=document.getElementById('settingsBtn');b&&b.click()});await p.waitForSelector('.cds',{timeout:6000}).catch(()=>{});await p.waitForTimeout(400);await p.evaluate(()=>{const b=document.querySelector('.cds [data-a="sec"][data-s="Security"]');b&&b.click()});await p.waitForTimeout(400);
  const t=await p.evaluate(()=>{const e=document.querySelector('.cds');return e?e.innerText.replace(/\s+/g,' '):''});
  ok(L+'Settings has no app password row; the Quick PIN row says Not set and asks you to set it',!/App password/i.test(t)&&/Quick PIN/i.test(t)&&/Not set/i.test(t),t.slice(0,300));
  await ctx.close()}
 {const {ctx,p,er}=await open(o);await setPw(p,'Old-Pass-77!');
  await p.evaluate(()=>{const b=document.getElementById('settingsBtn');b&&b.click()});await p.waitForSelector('.cds',{timeout:6000}).catch(()=>{});await p.waitForTimeout(400);await p.evaluate(()=>{const b=document.querySelector('.cds [data-a="sec"][data-s="Security"]');b&&b.click()});await p.waitForTimeout(400);
  const t=await p.evaluate(()=>{const e=document.querySelector('.cds');return e?e.innerText.replace(/\s+/g,' '):''});
  ok(L+'someone who still has a password sees it marked as being retired, with a button to switch',/App password/i.test(t)&&/Being retired/i.test(t)&&/Switch to a PIN/i.test(t),t.slice(0,300));
  await p.evaluate(()=>{const b=document.querySelector('.cds [data-a="pin"]');b&&b.click()});await p.waitForTimeout(500);
  ok(L+'Switch to a PIN opens the PIN window for swapping the password (it can be cancelled)',await p.evaluate(()=>{const q=document.getElementById('mdQpin');return !!q&&/replace your password/.test(q.innerText)&&!!document.getElementById('qpX')}));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
}
await b.close();process.exit(R.every(Boolean)?0:1)})();
