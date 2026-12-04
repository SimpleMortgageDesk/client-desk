const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:950},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
await p.evaluate(()=>{TRADES=['mortgage','gas'];MAIN_TRADE='mortgage'});
ok('two trades chosen: the main trade is locked, not the whole choice',await p.evaluate(()=>CD_tradesLocked()===true));
await p.evaluate(()=>CD_openTrade());await p.waitForSelector('#tpOv [data-trade]');
const s0=await p.evaluate(()=>({txt:document.getElementById('tpOv').innerText,main:!!document.querySelector('#tpOv .mainlk[data-trade="mortgage"]'),on:[...document.querySelectorAll('#tpOv [aria-pressed="true"]')].map(x=>x.dataset.trade).sort().join(',')}));
ok('the picker opens (no "email support" wall) and marks your trade as locked',/Change your second trade/.test(s0.txt)&&s0.main&&s0.on==='gas,mortgage',JSON.stringify(s0).slice(0,300));
await p.evaluate(()=>document.querySelector('#tpOv [data-trade="mortgage"]').click());
ok('tapping the locked main trade does nothing but explain',await p.evaluate(()=>/locked/i.test(document.getElementById('tpMsg').textContent)&&[...document.querySelectorAll('#tpOv [aria-pressed="true"]')].some(x=>x.dataset.trade==='mortgage')));
await p.evaluate(()=>document.querySelector('#tpOv [data-trade="plumber"]').click());
const s1=await p.evaluate(()=>({on:[...document.querySelectorAll('#tpOv [aria-pressed="true"]')].map(x=>x.dataset.trade).sort().join(','),go:document.getElementById('tpGo').disabled}));
ok('tapping another trade swaps the second one',s1.on==='mortgage,plumber'&&!s1.go,JSON.stringify(s1));
await p.evaluate(()=>document.getElementById('tpGo').click());await p.waitForTimeout(900);
const s2=await p.evaluate(()=>({t:TRADES.join(','),main:MAIN_TRADE}));
ok('Continue saves the new second trade and keeps the main one',s2.t==='mortgage,plumber'&&s2.main==='mortgage',JSON.stringify(s2));
ok('no script errors',er.length===0,er.join('|'));
await b.close();const f=R.filter(x=>!x).length;process.exit(f?1:0)})()
