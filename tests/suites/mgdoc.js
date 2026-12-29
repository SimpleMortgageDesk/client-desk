const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
const r=await p.evaluate(()=>new Promise(res=>{openDrawer(cases[0].id);setTimeout(()=>{const t=document.getElementById('drawer')?document.getElementById('drawer').innerText:document.body.innerText;res({docs:/documents/i.test([...document.querySelectorAll('#caseForm legend')].map(x=>x.innerText).filter(x=>!/^documents required/i.test(x)).join(' ')),up:!!document.querySelector('[data-dzup]'),dz:!!document.getElementById('dzFolder'),read:!!document.getElementById('docBtn'),save:document.getElementById('saveCloseBtn').innerText,qi:/Quotes and invoices/i.test(t),fee:!!document.getElementById('f-feeMode'),link:!!document.getElementById('fldLink')})},500)}));
ok('the mortgage client page has no Documents section (no upload zone or folder box)',!r.docs&&!r.up&&!r.dz,JSON.stringify(r));
ok('Document reader is still there',r.read);
ok('the button that used to say Done now says Save',r.save==='Save',r.save);
ok('Advice fee and invoices is there and the old Quotes and invoices list is not',r.fee&&!r.qi,JSON.stringify(r));
ok('there is no folder button either',await p.evaluate(()=>!document.getElementById('fldLink')&&!document.getElementById('cfMake')));
// save closes
await p.evaluate(()=>document.getElementById('saveCloseBtn').click());await p.waitForTimeout(800);
ok('Save saves and closes the client page',await p.evaluate(()=>!document.getElementById('caseForm')));
// other trade unchanged
const q=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();await q.goto('http://localhost:8766/?test=gas');await q.waitForTimeout(2200);
const g=await q.evaluate(()=>new Promise(res=>{openDrawer(cases[0].id);setTimeout(()=>res({dz:!!document.getElementById('dzFolder'),done:document.getElementById('saveCloseBtn').innerText}),500)}));
ok('other trades keep Documents, and also say Save',g.dz&&g.done==='Save',JSON.stringify(g));
ok('no script errors',er.length===0,er.join('|'));console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
