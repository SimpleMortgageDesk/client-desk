const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
fs.writeFileSync('client.txt','Name: Jane Example\nMobile: 07700 900123\nEmail: jane@example.com\nDate of birth: 04/05/1985\n');
for(const id of ['mortgage','plumber','accountant','landlord']){
 const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2600);await p.addStyleTag({content:'#mdTest{display:none!important}'});
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(null)});await p.waitForTimeout(700);
 if(!await p.evaluate(()=>!!document.getElementById('addAppDoc'))){ok(id+': button present (skipped for property-led trade)',!!await p.evaluate(()=>T.tenancyMode));await p.close();continue}
 const n0=await p.evaluate(()=>document.querySelectorAll('#apps .app').length);
 await p.evaluate(()=>document.getElementById('addAppDoc').click());await p.waitForSelector('#drFile');
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>document.getElementById('drFile').click())]);await fc.setFiles('client.txt');
 await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>[].map.call(document.querySelectorAll('#apps .app'),r=>['name','email','phone'].map(k=>(r.querySelector('[data-a="'+k+'"]')||{}).value||'').join('|')));
 ok(id+': the person from the document is filled in',r.some(x=>/Jane Example\|jane@example.com/.test(x)),JSON.stringify(r));
 ok(id+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
