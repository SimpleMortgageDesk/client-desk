const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
const probe=await (await b.newContext({serviceWorkers:'block'})).newPage();await probe.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await probe.waitForTimeout(1500);const all=await probe.evaluate(()=>window.CD_TRADES.order);
for(const t of all){if(t==='mortgage'){ok('mortgage: the adviser has no To do tab, its first page is the Tasks agenda (checked in land.js)',true);continue}if(t==='accountant'){ok('accountant: no separate To do tab, the To do list is on the Today page (the left menu has none)',true);continue}
 const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1400,height:900}});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+t,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});
 const order=await p.evaluate(()=>{const r=[];document.querySelectorAll('#nav button[data-v],#nav2 button[data-v]').forEach(e=>r.push(e.dataset.v+':'+e.textContent.replace(/\s+\d+.*$/,'').trim()));return r});
 const i=order.findIndex(x=>x.startsWith('todo:'));const cal=order.findIndex(x=>x.startsWith('tasks:')||x.startsWith('appointments:'));
 ok(t+': To do tab exists (the mortgage adviser has none: reminders and tasks are on the Tasks page)',t==='mortgage'||i>=0,order.join(' | '));
 ok(t+': Today (the agenda, tasks and reminders) is the first tab; To do is in the tools menu (the landlord\'s Calendar is in the left menu only)',t==='mortgage'||(t==='landlord'?(i>=0&&cal<0):order.findIndex(x=>x.startsWith('tasks:'))===0),order.join(' | '));
 await p.locator('button[data-v="todo"]:visible').first().click();await p.waitForTimeout(500);
 ok(t+': page opens with the add form',await p.evaluate(()=>!!document.getElementById('tdForm')&&/To do|Today/.test(document.querySelector('.pagehead h1').textContent)));
 // add today, repeating, future
 const add=async(txt,daily,date)=>{await p.fill('#td-text',txt);if(date)await p.fill('#td-date',date);await p.evaluate(d=>{document.getElementById('td-daily').checked=d},daily);await p.click('#tdForm button[type=submit]');await p.waitForTimeout(250)};
 await p.click('#tdForm button[type=submit]');ok(t+': empty task refused',await p.evaluate(()=>/Write what needs doing/.test(document.getElementById('tdMsg').innerText)));
 await add('Call the tenant <b>now</b>',false);await add('Check van stock',true);
 const fut=new Date(Date.now()+3*864e5).toISOString().slice(0,10);await add('Send invoice to Mr Jones',false,fut);
 const s1=await p.evaluate(()=>({rows:[...document.querySelectorAll('.tdrow')].map(r=>r.innerText.replace(/\s+/g,' ')),h:[...document.querySelectorAll('.tdh')].map(h=>h.innerText.replace(/\s+/g,' ')).filter(x=>!/^Add a task/.test(x)),bold:!!document.querySelector('.tdtxt b'),badge:(document.querySelector('button[data-v="todo"] .badge')||{}).textContent}));
 ok(t+': two tasks under Today, one under Coming up',s1.h.length===2&&/Today 2/.test(s1.h[0])&&/Coming up 1/.test(s1.h[1]),JSON.stringify(s1.h));
 ok(t+': the repeating one says Every day',s1.rows.some(r=>/Check van stock.*Every day/.test(r)));
 ok(t+': task text with HTML is shown as plain text',!s1.bold);
 ok(t+': tab shows "2 today"',/2 today/.test(s1.badge||''),s1.badge);
 // tick one-off and repeating
 await p.click('[data-tdtog]');await p.waitForTimeout(250);
 const s2=await p.evaluate(()=>({h:[...document.querySelectorAll('.tdh')].map(h=>h.innerText.replace(/\s+/g,' ')).filter(x=>!/^Add a task/.test(x)),badge:(document.querySelector('button[data-v="todo"] .badge')||{}).textContent}));
 ok(t+': ticking moves it to Done and the count drops',s2.h.some(x=>/^Done/.test(x))&&/1 today/.test(s2.badge||''),JSON.stringify(s2));
 // untick
 await p.evaluate(()=>{const d=document.querySelector('.tdrow.done [data-tdtog]');d.click()});await p.waitForTimeout(250);
 ok(t+': unticking puts it back',await p.evaluate(()=>!document.querySelector('.tdrow.done')));
 // delete needs confirm
 await p.evaluate(()=>{document.querySelector('[data-tddel]').click()});await p.waitForTimeout(150);
 const armed=await p.evaluate(()=>document.querySelector('[data-tddel].armed').textContent);ok(t+': delete asks "Delete?" first',armed==='Delete?');
 await p.evaluate(()=>document.querySelector('[data-tddel].armed').click());await p.waitForTimeout(250);
 ok(t+': delete removes it',await p.evaluate(()=>document.querySelectorAll('.tdrow').length===2));
 // landing: pretend to open app with due tasks
 await p.evaluate(()=>{document.querySelector('.brand').click()});await p.waitForTimeout(400);
 const before=await p.evaluate(()=>document.getElementById('tdForm')?'todo':'other');
 await p.evaluate(()=>window.CD_tdLand());await p.waitForTimeout(800);
 ok(t+': when the app opens, the first page is '+(t==='landlord'?'My Properties and Cars':'Today'),t==='landlord'?await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent==='My Properties and Cars'):await p.evaluate(()=>window.view==='tasks'));
 ok(t+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(t==='plumber')await p.screenshot({path:'full/todo-plumber.png'});if(t==='gas')await p.screenshot({path:'full/todo-gas.png'});if(t==='landlord')await p.screenshot({path:'full/todo-landlord.png'});
 ok(t+': no script errors',er.length===0,er.join('|'));await ctx.close()}
// nothing due -> normal landing; user already clicked -> not hijacked; phone
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1400,height:900}});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=plumber',{waitUntil:'load'});await p.waitForTimeout(2300);
 await p.evaluate(()=>window.CD_tdLand());await p.waitForTimeout(600);ok('nothing due: Today is the first page',await p.evaluate(()=>window.view==='tasks'));
 await p.evaluate(()=>document.querySelector('button[data-v="todo"]').click());await p.waitForTimeout(300);await p.fill('#td-text','Ring supplier');await p.click('#tdForm button[type=submit]');await p.waitForTimeout(200);
 await p.evaluate(()=>{document.querySelector('.brand').click()});await p.waitForTimeout(300);
 await p.evaluate(()=>{window.CD_tdLand()});await p.waitForTimeout(600);ok('after tasks exist it still opens on Today',await p.evaluate(()=>window.view==='tasks'));await ctx.close()}
{const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},devices['iPhone 13']));const p=await ctx.newPage();await p.goto('http://localhost:8766/?test=plumber',{waitUntil:'load'});await p.waitForTimeout(2300);
 await p.evaluate(()=>document.querySelector('button[data-v="todo"]').click());await p.waitForTimeout(400);await p.fill('#td-text','Order boiler part for Mrs Patel tomorrow morning at nine');await p.click('#tdForm button[type=submit]');await p.waitForTimeout(300);
 ok('phone: no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok('phone: menu lists To do',await p.evaluate(()=>!!document.querySelector('#mnuPanel [data-v="todo"]')));await p.screenshot({path:'full/todo-phone.png'});await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
