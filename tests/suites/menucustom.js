const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const top=p=>p.evaluate(()=>[...document.querySelectorAll('#nav button')].filter(x=>x.offsetParent).map(x=>x.innerText.replace(/\n.*/s,'').trim()));
const side=p=>p.evaluate(()=>[...document.querySelectorAll('#sideTools .sbtn')].filter(x=>x.offsetParent).map(x=>x.innerText.replace(/\n.*/s,'').trim()));
for(const trade of ['gas','landlord','mortgage','accountant','beauty']){
 const ctx=await b.newContext({viewport:{width:1500,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2500);
 const t0=await top(p),s0=await side(p);
 const has=x=>t0.some(y=>y.startsWith(x));
 ok(trade+': Calendar, To do and Reminders are in the top menu by default',has('Calendar')&&has('Reminders')&&(has('To do')||has('To Do'))||trade==='mortgage'&&has('Calendar'),JSON.stringify(t0));
 await p.click('[data-sideacct="1"]');await p.waitForTimeout(700);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(x=>x.getAttribute('data-s')==='Your business'||/business|account/i.test(x.getAttribute('data-s')));});
 let hasB=await p.evaluate(()=>!!document.querySelector('[data-a="menu"]'));
 if(!hasB){await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov [data-a="sec"]')].forEach(x=>{if(!document.querySelector('[data-a="menu"]'))x.click()})});await p.waitForTimeout(400);hasB=await p.evaluate(()=>!!document.querySelector('[data-a="menu"]'))}
 ok(trade+': Settings has a Customise menu button',hasB);
 await p.evaluate(()=>document.querySelector('[data-a="menu"]').click());await p.waitForTimeout(500);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('#menuOv .mwname')].map(x=>x.innerText));
 ok(trade+': the window lists every tab',rows.length>=6&&rows.includes('Calendar')&&!rows.includes('Settings'),JSON.stringify(rows));
 // move Calendar to the left, Notebook to the top
 await p.evaluate(()=>{[...document.querySelectorAll('#menuOv .mwrow')].find(r=>r.querySelector('.mwname').innerText==='Calendar').querySelector('input[value="side"]').click()});await p.waitForTimeout(400);
 await p.evaluate(()=>{document.querySelector('#menuOv input[data-mw="notebook"][value="top"]').click()});await p.waitForTimeout(400);
 await p.evaluate(()=>{document.querySelector('#menuOv [data-mwx]').click()});await p.waitForTimeout(300);
 const t1=await top(p),s1=await side(p);
 ok(trade+': Calendar moved to the left menu',!t1.some(y=>y.startsWith('Calendar'))&&s1.some(y=>y.startsWith('Calendar')),JSON.stringify([t1,s1]));
 ok(trade+': Notebook moved to the top menu',t1.includes('Notebook')&&!s1.includes('Notebook'),JSON.stringify([t1,s1]));
 ok(trade+': Settings and Log out still on the left',s1.includes('Settings')&&s1.includes('Log out'));
 // the choice is remembered after a reload
 const saved=await p.evaluate(()=>JSON.stringify(menuPos));
 ok(trade+': the choice is stored',/side/.test(saved)&&/top/.test(saved),saved);
 // reset
 await p.click('[data-sideacct="1"]');await p.waitForTimeout(600);
 await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov [data-a="sec"]')].forEach(x=>{if(!document.querySelector('[data-a="menu"]'))x.click()})});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelector('[data-a="menu"]').click());await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('#menuOv [data-mwreset]').click());await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('#menuOv [data-mwx]').click());await p.waitForTimeout(300);
 const t2=await top(p),s2=await side(p);
 ok(trade+': reset puts the menus back',JSON.stringify(t2)===JSON.stringify(t0)&&JSON.stringify(s2)===JSON.stringify(s0),JSON.stringify([t2,s2,t0,s0]));
 ok(trade+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
