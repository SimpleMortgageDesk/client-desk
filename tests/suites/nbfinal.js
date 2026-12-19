const {chromium,devices}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['touch',{...devices['iPhone 13']}]]){for(const id of IDS){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);const tag=mode+'/'+id;const tap=async(s)=>mode==='touch'?p.tap(s):p.click(s);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 for(const t of ['One','Two']){await tap('#nbNew');await p.waitForTimeout(350);await p.fill('#nbTitle',t);await p.evaluate(()=>nbFlush());await p.waitForTimeout(250)}
 ok(tag+': no Insert date and time button',await p.evaluate(()=>!document.getElementById('nbStamp')&&!/Insert date and time/i.test(document.getElementById('view').innerText)));
 ok(tag+': no Delete button beside the notes in the list',await p.evaluate(()=>!/Delete/.test(document.getElementById('nbList').innerText)));
 const n0=await p.evaluate(()=>notes.length);await p.locator('#nbDel').scrollIntoViewIfNeeded();await tap('#nbDel');await p.waitForTimeout(150);await tap('#nbDel');await p.waitForTimeout(700);
 ok(tag+': Delete note under the editor still works (asks twice)',await p.evaluate(n=>notes.length===n-1,n0));
 ok(tag+': no script errors',er.length===0,er.join('|'));await p.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
