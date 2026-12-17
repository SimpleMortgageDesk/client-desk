const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const trade of ['mortgage','landlord','beauty']){
const ctx=await b.newContext({viewport:{width:1360,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2500);
// the Local copy setting is offered to every trade
await p.click('[data-sideacct="1"]');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(x=>x.getAttribute('data-s')==='Your records and backup');b.click()});await p.waitForTimeout(500);
ok(trade+': Local copy setting is shown',await p.evaluate(()=>/Local copy \(if/.test(document.querySelector('.cds-ov').innerText)));
await p.keyboard.press('Escape');
const r=await p.evaluate(async()=>{
 const root=await navigator.storage.getDirectory();const d=await root.getDirectoryHandle('mirtest'+Date.now(),{create:true});
 window.CD_mirTestSet(d);
 const f=new File(['hello'],'gas cert.pdf',{type:'application/pdf'});
 await window.CD_files.upload('12 High Street','gas cert.pdf',f,'Certificates');
 await window.CD_files.upload('Mr Test','plain.txt',new File(['x'],'plain.txt'));
 const out=[];async function walk(h,pre){for await(const [n,e] of h.entries()){if(e.kind==='directory')await walk(e,pre+n+'/');else out.push(pre+n)}}
 await walk(d,'');return out});
ok(trade+': an uploaded document is also saved in the local folder',r.some(x=>/^Documents\/.+\/12 High Street\/Certificates\/gas cert\.pdf$/.test(x)),JSON.stringify(r));
ok(trade+': a document with no sub-folder is saved too',r.some(x=>/\/Mr Test\/plain\.txt$/.test(x)),JSON.stringify(r));
ok(trade+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
