const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const id of ['mortgage','gas']){
 const ctx=await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const reqs=[];const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('cd.cal','1')}catch(e){}});
 await p.route('https://graph.microsoft.com/**',async r=>{const q=r.request();reqs.push(q.method()+' '+q.url().replace('https://graph.microsoft.com/v1.0','').slice(0,70)+(q.postData()?' '+q.postData().slice(0,140):''));
  if(q.method()==='POST')return r.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'evt-'+Math.random().toString(36).slice(2,7)})});
  if(q.method()==='PATCH'||q.method()==='DELETE')return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({value:[]})})});
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(8000);
 const pre=reqs.length;
 // book through the real form
 await p.evaluate(()=>{apOpen(null,addDays(iso(TODAY),2))});await p.waitForSelector('#apWho',{timeout:5000}).catch(()=>{});
 await p.evaluate(()=>{document.getElementById('apWho').value='Mr Calendar Test';document.getElementById('apTime').value='11:30';apSave()});await p.waitForTimeout(500);
 const saved=await p.evaluate(()=>appts.filter(a=>/Calendar Test/.test(a.who)).length);
 await p.waitForTimeout(6000);
 console.log('=== '+id+' | saved in app:',saved,'| calendar calls before booking:',pre,'| after:',reqs.length-pre);
 reqs.slice(pre).forEach(x=>console.log('   ',x));
 console.log('    errors:',er.join('|')||'none');
 await ctx.close()}
await b.close()})();
