const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=travel');await p.waitForTimeout(3000);
 /* on a phone the "Logged in as" bar is hidden for a single trade and the Menu names the trade instead, so open the Menu there */
 if(mode==='phone'){await p.click('.mnubtn');await p.waitForTimeout(300)}
 const s=await p.evaluate(()=>({id:T.id,label:T.label,cases:cases.map(c=>c.id+':'+c.stage).join(),stages:T.stages.map(x=>x.id).join(),bar:document.body.innerText.indexOf('Travel agent')>-1}));
 if(mode==='phone'){await p.keyboard.press('Escape');await p.waitForTimeout(200)}
 ok(mode+': the travel sample opens with the Travel agent trade',s.id==='travel'&&/^Travel agent$/.test(s.label)&&s.bar,JSON.stringify(s));
 ok(mode+': it has the three sample bookings and no stray extra one',s.cases==='t1:booked,t2:quoted,t3:deposit',s.cases);
 ok(mode+': the stages run from enquiry to closed',s.stages==='enquiry,quoted,deposit,booked,travelled,closed',s.stages);
 await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(400);
 const t=await p.evaluate(()=>document.querySelector('#view').innerText);
 ok(mode+': the list shows bookings, destinations and prices',/All bookings/.test(t)&&/Sample City/.test(t)&&/£2,480/.test(t)&&/Departs|DEPARTS/.test(t),t.slice(0,200));
 await p.evaluate(()=>{const b=document.querySelector('[data-open]');b&&b.click()});await p.waitForTimeout(800);
 ok(mode+': a booking opens with Customers first and the Trip, Parcel and Price sections',await p.evaluate(()=>{const d=document.querySelector('#drawer').innerText;return /CUSTOMERS/i.test(d)&&/TRIP/i.test(d)&&/PARCEL OR CARGO/i.test(d)&&/PRICE, DEPOSIT AND BALANCE/i.test(d)}));
 const rem=await p.evaluate(()=>{const r=T.reminders.map(x=>x.k);return r.join()});
 ok(mode+': it reminds about tickets, balance, visa, departure and parcels',/ticketBy/.test(rem)&&/balanceDue/.test(rem)&&/visaBy/.test(rem)&&/departDate/.test(rem)&&/parcelDue/.test(rem),rem);
 ok(mode+': it has its own messages (booking confirmation, balance, travel, parcel, review)',await p.evaluate(()=>T.msgs.length===5&&/Booking confirmation/.test(T.msgs[0].title)&&T.msgs.every(m=>/\{foot\}/.test(m.text)&&/\{sig\}/.test(m.text))));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
// it is offered to everyone
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1100,height:800}});const p=await ctx.newPage();
 await p.goto('http://localhost:8766/?test=general');await p.waitForTimeout(2500);
 ok('the Travel agent trade is in the trade picker and the register list (no longer hidden)',await p.evaluate(()=>{const A=window.CD_TRADES;return !!A.all.travel&&!A.retired.travel&&A.order.indexOf('travel')>-1&&A.all.travel.label==='Travel agent'}));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
