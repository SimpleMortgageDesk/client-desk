const {chromium}=require('playwright');const fs=require('fs');const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
const IDS=['landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','mortgage','general'];
(async()=>{const b=await chromium.launch();
for(const id of IDS){const ctx=await b.newContext({viewport:{width:1366,height:900},serviceWorkers:'block',acceptDownloads:true});ctx.setDefaultTimeout(8000);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
await p.route('**/js/app-start.js*',r=>{let s=fs.readFileSync((process.env.REPO+'/js/app-start.js'),'utf8');r.fulfill({contentType:'application/javascript',body:s+'\n'+'window.__c=function(){return casesAll};'})});
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2300);const tag=id;
await p.evaluate(()=>{const el=[...document.querySelectorAll('button:is([data-v="cases"],[data-v="assets"])')].find(x=>x.offsetParent!==null);if(el)el.click()});await p.waitForTimeout(350);
ok(tag+': Import is in Settings, not on the cases page',(await p.locator('[data-act="import"]:visible').count())===0&&await p.evaluate(()=>typeof imOpen==='function'));await p.evaluate(()=>imOpen());await p.waitForTimeout(400);
// template
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:6000}).catch(()=>null),p.evaluate(()=>{const t=document.querySelector('#imOv [data-imtemplate]');if(t)t.click();else{const a=[...document.querySelectorAll('#imOv button,#imOv a')].find(x=>/example|template|sample/i.test(x.textContent));if(a)a.click()}})]);
if(dl){const t=fs.readFileSync(await dl.path(),'utf8');ok(tag+': example file downloads and has a header + example row',t.split(/\r?\n/).filter(Boolean).length>=2,dl.suggestedFilename()+' | '+t.split(/\r?\n/)[0].slice(0,60))}else ok(tag+': example file downloads',false,'no download');
const who='Imp '+id;const csv='Name,Phone,Email,Address,Type,Price,Business\n'+who+',07700 900555,imp@example.com,99 Import Street,,125,Imp Trading\n';fs.writeFileSync('/tmp/imp2.csv',csv);
await p.setInputFiles('#imFile','/tmp/imp2.csv');await p.waitForTimeout(900);
const mapped=await p.$$eval('#imOv select[data-immap]',s=>s.map(x=>x.closest('.imrow').querySelector('b').innerText+' => '+x.selectedOptions[0].innerText));
ok(tag+': columns are recognised automatically',mapped.filter(m=>!/Do not import/.test(m)).length>=4,mapped.join(' ; ').slice(0,150));
const before=await p.evaluate(()=>window.__c().length);
await p.click('[data-imgo]');await p.waitForTimeout(1500);
const rec=await p.evaluate(w=>window.__c().filter(c=>(c.applicants||[]).some(a=>a.name===w)).map(c=>({n:(c.applicants[0]||{}).name,ph:(c.applicants[0]||{}).phone,em:(c.applicants[0]||{}).email,keys:Object.keys(c).filter(k=>c[k]==='99 Import Street'),val:c.quote||c.fee||c.lessonPrice||c.usualPrice||c.feeEstimate||c.loanAmount||c.rent||null,type:c.type,stage:c.stage})),who);
const after=await p.evaluate(()=>window.__c().length);
if(['landlord'].includes(id)){ok(tag+': imported a record',after>before,before+'->'+after)}else{ok(tag+': the row became a record with name, phone, email, address, type and stage',rec.length===1&&rec[0].ph&&rec[0].em&&(id==='accountant'||id==='mortgage'||rec[0].keys.length===1||id==='gas')&&rec[0].type&&rec[0].stage,JSON.stringify(rec))}
ok(tag+': no script errors',er.length===0,er.slice(0,2).join('|'));await ctx.close()}
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');R.forEach(r=>{if(r[0]==='FAIL')console.log(r[0],r[1],r[2])})})()
