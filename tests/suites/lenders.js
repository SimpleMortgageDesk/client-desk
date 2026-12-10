const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:1000}}],['touch',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2400);
 if(mode==='touch'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}
 const nav=await p.evaluate(()=>[...document.querySelectorAll('[data-v]')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()).filter(Boolean));
 const i=nav.indexOf('Stamp duty');
 ok(mode+': Lenders is next to Stamp duty',i>-1&&nav[i+1]==='Lenders',JSON.stringify(nav));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('[data-v]')].find(x=>x.innerText.trim()==='Lenders'&&x.getClientRects().length);x.click()});await p.waitForTimeout(500);
 const all=await p.evaluate(()=>[...document.querySelectorAll('.lenb')].map(a=>({t:a.textContent,h:a.getAttribute('href'),g:a.target,r:a.rel})));
 ok(mode+': lists many lenders',all.length>=80,String(all.length));
 ok(mode+': every link is a secure address opening in a new tab',all.every(a=>/^https:\/\/[a-z0-9.-]+$/.test(a.h)&&a.g==='_blank'&&/noopener/.test(a.r)),JSON.stringify(all.find(a=>!/^https:\/\/[a-z0-9.-]+$/.test(a.h))));
 ok(mode+': no lender is listed twice',new Set(all.map(a=>a.t)).size===all.length);
 await p.fill('#lenQ','barclays');await p.waitForTimeout(250);
 const f=await p.evaluate(()=>[...document.querySelectorAll('.lenb')].map(a=>a.textContent));
 ok(mode+': searching narrows the list',f.length===1&&f[0]==='Barclays',JSON.stringify(f));
 await p.fill('#lenQ','zzzz');await p.waitForTimeout(250);
 ok(mode+': no match says so',/No lender matches/.test(await p.evaluate(()=>document.getElementById('lenList').innerText)));
 ok(mode+': no script errors',er.length===0,er.join('|'));
}
const p2=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();
await p2.goto('http://localhost:8766/?test=accountant');await p2.waitForTimeout(2200);
ok('other trades do not get a Lenders tab',!(await p2.evaluate(()=>[...document.querySelectorAll('[data-v]')].some(x=>x.innerText.trim()==='Lenders'))));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
