const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const tr of ['mortgage','accountant','landlord']){
const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2800);
await p.evaluate(()=>apOpen(null,iso(TODAY)));await p.waitForSelector('#apWho');await p.waitForTimeout(300);
ok(tr+' phone: the keyboard is not forced open when the form appears',await p.evaluate(()=>document.activeElement!==document.getElementById('apWho')));
await p.tap('#apWho');await p.keyboard.type('Walk In Visitor');
ok(tr+' phone: any name can be typed',await p.inputValue('#apWho')==='Walk In Visitor');
await p.selectOption('#apType','__other');await p.waitForTimeout(200);
ok(tr+' phone: choosing Other shows a box to type your own type',await p.evaluate(()=>document.getElementById('apTypeOw').style.display===''));
await p.fill('#apTypeOther','Lunch meeting');
await p.evaluate(()=>document.getElementById('apSave').click());await p.waitForTimeout(1500);
const t=await p.evaluate(()=>{const a=apAll.filter(x=>x.who==='Walk In Visitor')[0];return a&&a.type});
await p.evaluate(()=>apOpen(null,iso(TODAY)));await p.waitForSelector('#apWho');await p.fill('#apWho','No Type Person');await p.evaluate(()=>{const d=new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+3);document.getElementById('apDate').value=iso(d)});
ok(tr+': Type is optional and starts as No type',await p.evaluate(()=>document.getElementById('apType').value===''));
await p.evaluate(()=>document.getElementById('apSave').click());await p.waitForTimeout(1200);
ok(tr+': an appointment can be booked with no type',await p.evaluate(()=>{const a=apAll.filter(x=>x.who==='No Type Person')[0];return !!a&&!a.type}));
ok(tr+': the appointment is saved with the typed type',t==='Lunch meeting',t);
await p.evaluate(()=>{const a=apAll.filter(x=>x.who==='Walk In Visitor')[0];apOpen(a.id)});await p.waitForTimeout(500);
ok(tr+': editing it shows the typed type again',await p.evaluate(()=>document.getElementById('apType').value==='__other'&&document.getElementById('apTypeOther').value==='Lunch meeting'));
ok(tr+': no page errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
