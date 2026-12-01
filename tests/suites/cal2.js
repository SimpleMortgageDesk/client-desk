const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const id of ['mortgage','gas']){
 const ctx=await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const reqs=[];const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();
  t=t.replace("if (window.CD_TEST)\n      return {\n        ok: false,\n        status: 503,","if (window.CD_TEST && !window.__gf)\n      return {\n        ok: false,\n        status: 503,");
  const i=t.lastIndexOf('})();');t=t.slice(0,i)+"\nwindow.__cal={calSync:calSync,calOn:calOn,lset:lset,calBody:calBody,calText:calText,tok:tok,st:st,mem:mem,TR:TR};\n"+t.slice(i);
  r.fulfill({response:resp,body:t})});
 await p.route('https://graph.microsoft.com/**',async r=>{const q=r.request();reqs.push({m:q.method(),u:q.url().replace('https://graph.microsoft.com/v1.0',''),b:q.postData()});
  if(q.method()==='POST')return r.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'evt-1'})});
  return r.fulfill({status:200,contentType:'application/json',body:'{}'})});
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2500);
 const info=await p.evaluate(async()=>{window.__gf=1;__cal.lset('cd.cal','1');
  const t=iso(TODAY),d=addDays(t,2);const c=cases[0];
  await apCol.doc('c1').set({caseId:c.id,who:'Mr Calendar Test',type:'Fact-find',date:d,time:'11:30',dur:45,mode:'Phone',where:'',notes:'Wants to remortgage',status:'booked',created:Date.now(),updatedAt:Date.now()});
  return {calOn:__cal.calOn(),tok:!!__cal.tok(),off:__cal.st.offline,trade:__cal.TR().id,subject:__cal.TR().apptSubject,hasAppt:!!__cal.mem.appointments.c1}});
 await p.evaluate(()=>__cal.calSync());await p.waitForTimeout(2500);
 console.log('=== '+id,JSON.stringify(info));
 reqs.forEach(r=>console.log('   ',r.m,r.u,(r.b||'').slice(0,330)));
 console.log('    errors:',er.join('|')||'none');await ctx.close()}
await b.close()})();
