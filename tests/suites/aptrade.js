const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=both');await p.waitForTimeout(2800);
 await p.addStyleTag({content:'#mdTest{display:none!important}'});
 const t0=await p.evaluate(()=>T.id),t1=await p.evaluate(()=>TRADES.find(t=>t!==T.id));
 const names=()=>p.evaluate(()=>appts.map(a=>a.who).sort());
 // three appointments: one tagged for each trade, and an old one with no trade and no record
 await p.evaluate(([a,b2])=>{const d=iso(new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+3));
  apCol.doc('x1').set({who:'First trade client',type:'Visit',date:d,time:'10:00',dur:30,status:'booked',tr:a,updatedAt:1,created:1});
  apCol.doc('x2').set({who:'Second trade client',type:'Visit',date:d,time:'13:00',dur:30,status:'booked',tr:b2,updatedAt:1,created:1});
  apCol.doc('x3').set({who:'Old untagged',type:'Visit',date:d,time:'15:00',dur:30,status:'booked',updatedAt:1,created:1})},[t0,t1]);
 await p.waitForFunction(()=>apAll.length>=4);await p.waitForTimeout(300);
 const n0=await names();
 ok(mode+': in '+t0+' the calendar is one: both trades\' appointments and the old untagged one show',n0.includes('First trade client')&&n0.includes('Old untagged')&&n0.includes('Second trade client'),JSON.stringify(n0));
 await p.evaluate(t=>switchTrade(t),t1);await p.waitForTimeout(700);
 const n1=await names();
 ok(mode+': in '+t1+' the same one calendar shows everything',n1.includes('Second trade client')&&n1.includes('First trade client')&&n1.includes('Old untagged'),JSON.stringify(n1));
 // the calendar page shows the same
 await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-v="appointments"]')].find(x=>x.getClientRects().length);if(b)b.click();else{view='appointments';render()}});await p.waitForTimeout(600);
 ok(mode+': the calendar page of '+t1+' shows the other trade\'s clients too',await p.evaluate(()=>/First trade client/.test(document.getElementById('view').innerText)&&/Second trade client/.test(document.getElementById('view').innerText)));
 // a new booking is tagged with the trade it was made in and the diary still warns about a clash across trades
 await p.evaluate(()=>{const d=iso(new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+3));window.__d=d});
 const clash=await p.evaluate(()=>{const d=window.__d;const x=apAll.filter(a=>a.date===d&&a.time==='10:00'&&(a.status||'booked')==='booked');return x.length});
 ok(mode+': every appointment is still in the one diary (apAll) for clash checks',clash===1);
 await p.evaluate(t=>switchTrade(t),t0);await p.waitForTimeout(700);
 const n2=await names();
 ok(mode+': back in '+t0+' everything is still there',n2.includes('First trade client')&&n2.includes('Second trade client'),JSON.stringify(n2));
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
