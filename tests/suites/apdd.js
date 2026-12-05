const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [lab,opts] of [['phone',devices['iPhone 13']],['desktop',{viewport:{width:1300,height:900}}]]){
const ctx=await b.newContext({...opts,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=accountant');await p.waitForTimeout(2800);
await p.evaluate(()=>apOpen(null,iso(TODAY)));await p.waitForSelector('#apDateSel');
ok(lab+': day opens a full calendar and time is a drop-down',await p.evaluate(()=>document.getElementById('apDateSel').readOnly&&document.getElementById('apTimeSel').tagName==='SELECT'));
const n=await p.evaluate(()=>document.querySelectorAll('#apTimeSel option').length);
ok(lab+': every 15 minutes are offered',n>=56,n);
const target=await p.evaluate(()=>iso(new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+9)));
await p.evaluate(()=>document.getElementById('apDateSel').click());await p.waitForSelector('#apCalOv .apdd');
ok(lab+': the calendar shows a month and year list, arrows and every day',await p.evaluate(()=>!!document.getElementById('apCalMo')&&!!document.getElementById('apCalYr')&&document.querySelectorAll('#apCalOv [data-apcm]').length===2&&document.querySelectorAll('#apCalOv .apdd').length>=28));
await p.selectOption('#apCalYr',String(target.slice(0,4)));await p.selectOption('#apCalMo',String(+target.slice(5,7)-1));
await p.evaluate(t=>document.querySelector('#apCalOv [data-apcd="'+t+'"]').click(),target);await p.waitForTimeout(200);
ok(lab+': picking a day closes the calendar and fills the Day box',await p.evaluate(t=>!document.getElementById('apCalOv')&&document.getElementById('apDate').value===t&&/\d{4}/.test(document.getElementById('apDateSel').value),target));await p.selectOption('#apTimeSel','14:45');
await p.fill('#apWho','Dropdown Person');
ok(lab+': choosing sets the day and time and keeps the summary',await p.evaluate(t=>document.getElementById('apDate').value===t&&document.getElementById('apTime').value==='14:45'&&/14:45 to 15:15/.test(document.querySelector('.apdsum').innerText),target));
await p.evaluate(()=>document.getElementById('apSave').click());await p.waitForTimeout(1300);
const a=await p.evaluate(()=>{const x=apAll.filter(z=>z.who==='Dropdown Person')[0];return x&&[x.date,x.time].join(' ')});
ok(lab+': the appointment is saved on that day and time',a===target+' 14:45',a);
await p.evaluate(()=>{const x=apAll.filter(z=>z.who==='Dropdown Person')[0];apOpen(x.id)});await p.waitForTimeout(500);
ok(lab+': editing shows the saved day and time',await p.evaluate(t=>document.getElementById('apDate').value===t&&document.getElementById('apTimeSel').value==='14:45',target));
ok(lab+': no page errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
