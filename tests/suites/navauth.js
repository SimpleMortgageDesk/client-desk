const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('about:blank');await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(4200);
 await p.addStyleTag({content:'#mdTest{display:none!important}'});
 const st=()=>p.evaluate(()=>({v:view,stk:navStk.length,btn:!document.getElementById('navBack').hidden,url:location.href.slice(0,30)}));
 // move through some pages so there are steps to go back to
 await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(400);
 await p.evaluate(()=>{view='reminders';render()});await p.waitForTimeout(600);
 const before=await st();
 ok(mode+': there are steps before signing out ('+before.stk+')',before.stk>=2&&before.btn,JSON.stringify(before));
 // the sign-in screen appears over the app (as after signing out or locking)
 await p.evaluate(()=>{const d=document.createElement('div');d.id='mdSign';d.setAttribute('style','position:fixed;left:0;top:0;right:0;bottom:0;z-index:300;background:#fff');d.innerHTML='<div role="dialog" style="padding:20px"><h2>Log in</h2><button>Log in with Microsoft</button></div>';document.body.appendChild(d)});
 await p.waitForTimeout(500);
 const s1=await p.evaluate(()=>({inner:!!document.querySelector('#mdSign .navback-in'),hdr:!document.getElementById('navBack').hidden,stk:navStk.length,txt:/Back/.test(document.getElementById('mdSign').innerText)}));
 ok(mode+': the sign-in screen has no Back button',!s1.inner&&!s1.txt,JSON.stringify(s1));
 ok(mode+': the Back button in the page header is hidden and the steps are forgotten',!s1.hdr&&s1.stk===0,JSON.stringify(s1));
 // the browser Back must not lead from the sign-in screen into the app
 await p.goBack();await p.waitForTimeout(800);
 const s2=await p.evaluate(()=>({v:view,sign:!!document.getElementById('mdSign'),url:location.href.slice(0,30)}));
 ok(mode+': browser Back on the sign-in screen does not move into the app',s2.sign&&s2.v===before.v&&s2.url.startsWith('http://localhost'),JSON.stringify([before,s2]));
 // bars are not windows
 await p.evaluate(()=>{document.getElementById('mdSign').remove();const d=document.createElement('div');d.id='mdOffBar';d.setAttribute('style','position:fixed;left:0;right:0;bottom:0;height:44px;z-index:150;background:#fee');d.textContent='You are offline';document.body.appendChild(d)});
 await p.waitForTimeout(500);
 ok(mode+': a bar at the bottom of the screen gets no Back button',await p.evaluate(()=>!document.querySelector('#mdOffBar .navback-in')&&!/Back/.test(document.getElementById('mdOffBar').innerText)));
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
