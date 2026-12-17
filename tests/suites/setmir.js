const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const trade of ['mortgage','landlord']){
const ctx=await b.newContext({viewport:{width:1360,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2500);
await p.click('[data-sideacct="1"]');await p.waitForTimeout(800);
// open the Backup and restore section
await p.evaluate(()=>{const b=[...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(x=>x.getAttribute('data-s')==='Your records and backup');b.click()});await p.waitForTimeout(500);
const has=await p.evaluate(()=>/Safety copies/.test(document.querySelector('.cds-ov')?document.querySelector('.cds-ov').innerText:''));
ok(trade+': the Local copy setting is shown',has);
if(trade==='mortgage'){await p.evaluate(()=>{const b=document.querySelector('[data-a="safety"]');if(b)b.click()});await p.waitForTimeout(900);await p.evaluate(()=>{const b=document.querySelector('[data-sf="local"]');if(b)b.click()});await p.waitForTimeout(600);
 ok('pressing Set up opens the Local copy window with its plain-English warning',await p.evaluate(()=>{const t=document.body.innerText;return /Keeps an identical copy of every record, and every document you save, in a folder on this computer/.test(t)&&/not password-protected/.test(t)&&/Choose a folder on this computer/.test(t)}),await p.evaluate(()=>document.body.innerText.slice(0,200)))}
ok(trade+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
