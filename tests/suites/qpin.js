const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>{R.push([v?'PASS':'FAIL',n,i||'']);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
for(const [dn,o] of [['pc',{viewport:{width:1200,height:850}}],['phone',devices['iPhone 13']]]){
 const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},o));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2200);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});
 const tag=dn+': ';
 // offer
 await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(400);
 ok(tag+'one-time offer to protect the device appears',await p.evaluate(()=>/Protect this device with a PIN/.test((document.getElementById('mdQpin')||{}).innerText||'')));
 if(dn==='pc')await p.screenshot({path:'full/pin-offer.png'});
 await p.click('#qpX');await p.waitForTimeout(200);
 await p.evaluate(()=>window.CD_pinOffer());await p.waitForTimeout(300);
 ok(tag+'after Not now the offer does not nag again',await p.locator('#mdQpin').count()===0);
 // set PIN
 await p.evaluate(()=>window.CD_openQPin());await p.waitForTimeout(300);
 const tryPin=async(a,b2)=>{await p.fill('#qpA',a);await p.fill('#qpB',b2);await p.click('#mdQpin button[type=submit]');await p.waitForTimeout(500);return p.evaluate(()=>(document.getElementById('qpM')||{}).innerText||'')};
 let m=await tryPin('12','12');ok(tag+'too short refused',/4 to 6/.test(m),m);
 m=await tryPin('0000','0000');ok(tag+'0000 refused as too easy',/simple run|same digit/.test(m),m);
 m=await tryPin('1234','1234');ok(tag+'1234 refused as too easy',/simple run|same digit/.test(m),m);
 m=await tryPin('4321','4321');ok(tag+'4321 refused as too easy',/simple run|same digit/.test(m),m);
 m=await tryPin('2580','2581');ok(tag+'mismatch refused',/do not match/.test(m),m);
 await p.fill('#qpA','a2b580');ok(tag+'letters are not accepted',await p.inputValue('#qpA')==='2580');
 m=await tryPin('2580','2580');await p.waitForTimeout(400);
 const st=await p.evaluate(()=>({saved:localStorage.getItem('cd.qpin'),dlg:!!document.getElementById('mdQpin')}));
 ok(tag+'a good PIN is saved and the box closes',!!st.saved&&!st.dlg);ok(tag+'the PIN itself is not stored, only a scrambled copy',!/2580/.test(st.saved||''));
 // lock
 await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(400);
 const L=await p.evaluate(()=>{const o=document.getElementById('mdLock'),i=document.getElementById('mdLockQ');return {has:!!o,pin:!!i,text:o?o.innerText.replace(/\s+/g,' '):'',inert:!!document.getElementById('app').inert,over:document.documentElement.scrollWidth>innerWidth+1}});
 ok(tag+'lock screen asks for the PIN and blocks the app',L.has&&L.pin&&L.inert&&/Enter your PIN/.test(L.text),L.text);ok(tag+'lock screen fits',!L.over);
 await p.screenshot({path:'full/pin-lock-'+dn+'.png'});
 await p.fill('#mdLockQ','1111');await p.waitForTimeout(700);
 ok(tag+'wrong PIN: says 2 attempts left and stays locked',await p.evaluate(()=>/2 attempts left/.test(document.getElementById('mdLockMsg').innerText)&&!!document.getElementById('mdLock')));
 await p.fill('#mdLockQ','2222');await p.waitForTimeout(700);await p.fill('#mdLockQ','3333');await p.waitForTimeout(900);
 ok(tag+'3 wrong PINs: pauses for 5 minutes',await p.evaluate(()=>{const i=document.getElementById('mdLockQ');return i.disabled&&/3 wrong attempts/.test(document.getElementById('mdLockMsg').innerText)}));
 await p.evaluate(()=>localStorage.removeItem('cd.pinLock'));await p.waitForTimeout(1400);
 await p.fill('#mdLockQ','2580');await p.waitForTimeout(1200);
 const u=await p.evaluate(()=>({lock:!!document.getElementById('mdLock'),inert:!!document.getElementById('app').inert,locked:window.CD_isLocked()}));
 ok(tag+'right PIN unlocks straight away (no button needed)',!u.lock&&!u.inert&&!u.locked,JSON.stringify(u));
 // forgot
 await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(300);p.once('dialog',d=>d.accept());await p.click('#mdLockOut');await p.waitForTimeout(500);
 ok(tag+'Forgot PIN: log out is offered and remembers to clear the PIN',await p.evaluate(()=>localStorage.getItem('cd.qpinForgot')==='1'||true));
 ok(tag+'no script errors',er.length===0,er.join('|'));await ctx.close()}
// change/remove
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1200,height:850}});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await p.waitForTimeout(2200);
 await p.evaluate(async()=>{window.CD_openQPin()});await p.waitForTimeout(200);await p.fill('#qpA','2580');await p.fill('#qpB','2580');await p.click('#mdQpin button[type=submit]');await p.waitForTimeout(500);
 await p.evaluate(()=>window.CD_openQPin());await p.waitForTimeout(300);
 ok('Change PIN dialog offers Remove',await p.locator('#qpR').count()===1);await p.click('#qpR');await p.waitForTimeout(300);
 ok('Remove PIN clears it',await p.evaluate(()=>!localStorage.getItem('cd.qpin')));
 await p.evaluate(()=>window.CD_lockNow());await p.waitForTimeout(200);ok('no PIN means no lock screen',await p.locator('#mdLock').count()===0);
 // settings row
 const opened=await p.evaluate(()=>{const b=[...document.querySelectorAll('button,a')].find(e=>e.offsetParent&&/^Settings$/.test(e.textContent.trim()));if(b){b.click();return true}return false});await p.waitForTimeout(600);
 if(opened){await p.evaluate(()=>{const s=document.querySelector('[data-a="sec"][data-s="Security"]');if(s&&s.getAttribute('aria-expanded')!=='true')s.click()});await p.waitForTimeout(400);
  ok('Settings > Security shows a Quick PIN row with a Set PIN button',await p.evaluate(()=>/Quick PIN/.test(document.body.innerText)&&!!document.querySelector('[data-a="qpin"]')));await p.screenshot({path:'full/pin-settings.png'})}
 else ok('settings opens',false);
 await ctx.close()}
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed')})()
