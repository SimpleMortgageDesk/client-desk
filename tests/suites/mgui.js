const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [lab,vp] of [['desk',{width:1280,height:900}],['phone',{width:390,height:800}]]){
const ctx=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(500);
const gone=await p.evaluate(()=>({imp:!!document.querySelector('[data-act="import"]'),exp:!!document.querySelector('[data-act="export"]'),dupBtn:!![...document.querySelectorAll('button')].find(x=>/Find duplicates/.test(x.textContent)),pf:!!document.querySelector('[data-act="portfolio"]'),pdf:!!document.querySelector('[data-act="pdfnew"]'),add:!!document.getElementById('addPdfBtn')}));
ok(lab+': All cases has no Import, Export CSV, Find duplicates, Portfolio summary or New client from a PDF buttons',Object.values(gone).every(v=>!v),JSON.stringify(gone));
// Create Case chooser
await p.evaluate(()=>document.getElementById('newBtn').click());await p.waitForSelector('#docAsk');
const t=await p.evaluate(()=>document.getElementById('docAsk').innerText);
ok(lab+': Create Case offers Blank case and From a lender PDF',/Blank case/.test(t)&&/From a lender PDF/.test(t),t.slice(0,120));
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/From a lender PDF/.test(x.textContent)).click()).then(()=>p.waitForSelector('#drFile')).then(()=>p.evaluate(()=>document.getElementById('drFile').click()))]);
ok(lab+': From a lender PDF opens the file picker',!!fc);
await p.evaluate(()=>document.getElementById('newBtn').click());await p.waitForSelector('#docAsk');await p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/Blank case/.test(x.textContent)).click());await p.waitForTimeout(500);
ok(lab+': Blank case opens an empty case form',await p.evaluate(()=>!!document.getElementById('caseForm')&&!openId));await p.evaluate(()=>closeDrawer());
// portfolio inside client
const ids=await p.evaluate(()=>cases.map(c=>[c.id,!!document.getElementById('x'),pfGroups().some(g=>g.k===clientKey(c))]));
const withBtl=ids.find(x=>x[2]),without=ids.find(x=>!x[2]);
await p.evaluate(i=>openDrawer(i),withBtl[0]);await p.waitForTimeout(500);
ok(lab+': a client with buy to let cases shows Portfolio summary on their page',await p.evaluate(()=>!!document.getElementById('pfBtn')));
await p.evaluate(()=>document.getElementById('pfBtn').click());await p.waitForSelector('#pfOv');
ok(lab+': it opens that client\'s portfolio summary',await p.evaluate(()=>/Portfolio summary/.test(document.getElementById('pfOv').innerText)));await p.evaluate(()=>document.getElementById('pfX').click());await p.evaluate(()=>closeDrawer());
if(without){await p.evaluate(i=>openDrawer(i),without[0]);await p.waitForTimeout(400);ok(lab+': a client with none does not',await p.evaluate(()=>!document.getElementById('pfBtn')));await p.evaluate(()=>closeDrawer())}
// settings
await p.click('[data-sideacct="1"]').catch(async()=>{await p.evaluate(()=>{const e=document.querySelector('#mnuBtn');e&&e.click()})});await p.waitForTimeout(700);
let found=await p.evaluate(()=>!!document.querySelector('.cds-ov'));
if(!found){await p.evaluate(()=>{const e=[...document.querySelectorAll('button,a')].find(x=>/^Settings$/.test(x.textContent.trim()));e&&e.click()});await p.waitForTimeout(700)}
for(let i=0;i<8;i++){const done=await p.evaluate(()=>/Import or export a spreadsheet/.test((document.querySelector('.cds-ov')||{innerText:''}).innerText));if(done)break;await p.evaluate(()=>{const o=document.querySelector('.cds-ov');const b=o&&[...o.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Show')[0];b&&b.click()});await p.waitForTimeout(220)}
ok(lab+': Settings > Your records and backup has Import and Export CSV side by side',await p.evaluate(()=>{const r=[...document.querySelectorAll('.cds-ov .cds-row')].find(x=>/Import or export a spreadsheet/.test(x.innerText));return !!r&&!!r.querySelector('[data-a="imp"]')&&!!r.querySelector('[data-a="csvx"]')}));
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.evaluate(()=>document.querySelector('.cds-ov [data-a="csvx"]').click())]);
ok(lab+': Export CSV from Settings downloads a file',!!dl&&/\.csv$/i.test(dl.suggestedFilename()),dl&&dl.suggestedFilename());
ok(lab+': Settings > Your records and backup has no Client numbers or Client folders rows',await p.evaluate(()=>{const t=document.querySelector('.cds-ov').innerText;return !/Client numbers|Client folders/.test(t)&&/Sync/.test(t)&&/Where your records are saved/.test(t)}));
await p.evaluate(()=>document.querySelector('.cds-ov [data-a="imp"]').click());await p.waitForSelector('#imFile',{state:'attached',timeout:5000}).catch(()=>{});
await p.evaluate(()=>{window.__s=1});
ok(lab+': Import from Settings opens the import window',await p.evaluate(()=>!!document.getElementById('imFile')&&!document.querySelector('.cds-ov')));
ok(lab+': no script errors',er.length===0,er.join('|'));await ctx.close()}
// other trades unchanged
const p2=await (await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'})).newPage();await p2.goto('http://localhost:8766/?test=gas');await p2.waitForTimeout(2200);await p2.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p2.waitForTimeout(400);
ok('other trades now match: no Import or Export CSV on the list page either',await p2.evaluate(()=>!document.querySelector('[data-act="import"]')&&!document.querySelector('[data-act="export"]')));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
