const {chromium,devices}=require('playwright');
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['touch',{...devices['iPhone 13']}]]){
for(const id of IDS){
 if(mode==='touch'&&!['gas','mortgage','landlord'].includes(id))continue;
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=mode+'/'+id;
 const tap=s=>mode==='touch'?p.tap(s):p.click(s);
 await p.evaluate(()=>{tdItems=[];view='todo';render()});await p.waitForTimeout(300);
 ok(tag+': Time box sits right after Day',await p.evaluate(()=>{const d=document.getElementById('td-date').getBoundingClientRect(),t=document.getElementById('td-time').getBoundingClientRect();return Math.abs(d.top-t.top)<4&&t.left>d.left}) || mode==='touch');
 await p.fill('#td-text','Ring the supplier');await p.fill('#td-time','14:30');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 await p.fill('#td-text','Early job');await p.fill('#td-time','08:15');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('.tdlist .tdrow')].map(r=>r.innerText.replace(/\s+/g,' ')));
 ok(tag+': times shown and earlier time first',rows.length===2&&/Early job.*08:15/.test(rows[0])&&/Ring the supplier.*14:30/.test(rows[1]),JSON.stringify(rows));
 await tap('[data-tdedit]');await p.waitForTimeout(250);
 await p.fill('[data-tdf=time]','07:00');await tap('[data-tdsave]');await p.waitForTimeout(300);
 ok(tag+': edit can change the time',await p.evaluate(()=>tdItems.some(x=>x.time==='07:00')),await p.evaluate(()=>JSON.stringify(tdItems.map(x=>x.time))));
 ok(tag+': no script errors',er.length===0,er.join('|'));await p.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
