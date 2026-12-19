const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [lab,vp] of [['desk',{width:1300,height:950}],['phone',{width:390,height:800}]]){
 const p=await (await b.newContext({viewport:vp,serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
 // a normal account: limit of two
 await p.evaluate(()=>CD_openTrade());await p.waitForSelector('#tpOv [data-trade]');
 const n2=await p.evaluate(()=>{const bs=[...document.querySelectorAll('#tpOv [data-trade]:not([disabled])')];bs.forEach(x=>{if(x.getAttribute('aria-pressed')!=='true')x.click()});return {on:document.querySelectorAll('#tpOv [aria-pressed="true"]').length,msg:(document.getElementById('tpMsg')||{}).textContent}});
 ok(lab+': a normal account can still only choose two trades',n2.on===2&&/up to two/.test(n2.msg),JSON.stringify(n2));
 await p.evaluate(()=>{const o=document.getElementById('tpOv');o&&o.remove()});
 // the owner's master copy
 await p.evaluate(()=>{window.CD_allAt=()=>'2026-11-25T10:00:00Z'});
 await p.evaluate(()=>CD_openTrade());await p.waitForSelector('#tpOv [data-trade]');
 const all=await p.evaluate(()=>{document.querySelectorAll('#tpOv [data-trade]:not([disabled])').forEach(x=>{if(x.getAttribute('aria-pressed')!=='true')x.click()});return {on:document.querySelectorAll('#tpOv [aria-pressed="true"]').length,txt:document.querySelector('#tpOv p.muted').textContent.slice(0,60)}});
 ok(lab+': the master account can tick all 14 trades',all.on===14&&/every trade/.test(all.txt),JSON.stringify(all));
 await p.evaluate(()=>document.getElementById('tpGo').click());await p.waitForTimeout(900);
 const sw=await p.evaluate(()=>({n:TRADES.length,sel:!!document.getElementById('trSel'),opts:[...document.querySelectorAll('#trSel option')].map(o=>o.value),locked:CD_tradesLocked()}));
 ok(lab+': all 14 are saved, the switcher is one drop-down, and nothing is locked',sw.n===14&&sw.sel&&sw.opts.length===14&&!sw.locked,JSON.stringify(sw).slice(0,200));
 // switch through every trade
 let bad=[];
 for(const id of IDS){await p.selectOption('#trSel',id);await p.waitForTimeout(350);const s=await p.evaluate(()=>({t:T.id,nav:[...document.querySelectorAll('#nav button')].filter(x=>x.offsetParent).length+document.querySelectorAll('#mnuPanel button[data-v]').length,h1:(document.querySelector('.pagehead h1')||{}).innerText,sel:document.getElementById('trSel').value}));if(s.t!==id||s.sel!==id||s.nav<1||!s.h1)bad.push(id+':'+JSON.stringify(s))}
 ok(lab+': the drop-down switches to every one of the 14 trades and each opens its own screens',bad.length===0,bad.join(' ; '));
 ok(lab+': the saved choice (what other devices will see) lists all 14',await p.evaluate(()=>TRADES.length===14));
 ok(lab+': no script errors',er.length===0,er.join('|'));await p.close()}
// invite link
{const p=await (await b.newContext({viewport:{width:1300,height:950},serviceWorkers:'block'})).newPage();await p.goto('http://localhost:8766/?trade=plumber&test=general');await p.waitForTimeout(2300);
 const h=await p.evaluate(()=>{const v=localStorage.getItem('cd.tradehint');openTradePicker(true);return {v,on:[...document.querySelectorAll('#tpOv [aria-pressed="true"]')].map(x=>x.dataset.trade)}});
 ok('an invite link /?trade=plumber ticks Home trades in the first-time chooser',h.v==='builder'&&h.on.length===1&&h.on[0]==='builder',JSON.stringify(h));
 const q=await (await b.newContext({serviceWorkers:'block'})).newPage();await q.goto('http://localhost:8766/?trade=notatrade&test=general');await q.waitForTimeout(1800);
 ok('a made-up trade in the link is ignored',await q.evaluate(()=>!localStorage.getItem('cd.tradehint')));}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
