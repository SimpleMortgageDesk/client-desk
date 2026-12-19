const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const id of IDS){for(const [lab,vp] of [['desk',{width:1280,height:900}],['phone',{width:390,height:780}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2000);const tag=id+'/'+lab;
 // list page
 await p.evaluate(()=>{const e=[...document.querySelectorAll('button[data-v="cases"],button[data-v="assets"]')][0];e&&e.click();if(window.view!=='cases'&&window.view!=='assets'){try{view=T.tenancyMode?'assets':'cases';render()}catch(x){}}});await p.waitForTimeout(500);
 ok(tag+': list page has no Import, Export CSV or Find duplicates buttons',await p.evaluate(()=>!document.querySelector('[data-act="import"],[data-act="export"]')&&![...document.querySelectorAll('button')].some(x=>/^Find duplicates/.test(x.textContent.trim()))));
 // client page
 const r=await p.evaluate(()=>new Promise(res=>{try{openDrawer(cases[0].id)}catch(e){res({err:e.message});return}setTimeout(()=>{const dh=[...document.querySelectorAll('#drawer .dhb > button, #drawer .dhb > a, #drawer .dhb > span > button')];const top=[...document.querySelectorAll('#drawer .dhb > button')].map(x=>x.textContent.trim());const more=[...document.querySelectorAll('#moreMenu button')].map(x=>x.textContent.trim());const save=document.getElementById('saveCloseBtn');res({top,more,save:save&&save.textContent.trim(),hasMore:!!document.getElementById('moreBtn')})},600)}));
 ok(tag+': the button that closes a client page says Save',r.save==='Save',JSON.stringify(r));
 if(id!=='landlord'){ok(tag+': top row is short (at most 4 buttons, 5 with Request Client Documents)',r.top.filter(x=>x!=='Request Client Documents').length<=4,r.top.join('|'));
  if(r.hasMore){await p.evaluate(()=>document.getElementById('moreBtn').click());await p.waitForTimeout(200);
   const o=await p.evaluate(()=>{const m=document.getElementById('moreMenu');const r=m.getBoundingClientRect();return {open:!m.hidden,inView:r.right<=innerWidth+1&&r.left>=-1&&r.height>0,n:m.querySelectorAll('button').length}});
   ok(tag+': More opens a menu that stays on screen',o.open&&o.inView&&o.n>0,JSON.stringify(o));
   await p.evaluate(()=>document.querySelector('#drawer h2, #drawer .dhead, #drawer').click());await p.waitForTimeout(150);
   ok(tag+': clicking elsewhere closes it',await p.evaluate(()=>document.getElementById('moreMenu').hidden));}
 }
 ok(tag+': no script errors',er.length===0,er.join('|'));await ctx.close()}}
// settings row, import/export, empty list, for a sample of trades
for(const id of ['gas','mortgage','landlord','solicitor']){const ctx=await b.newContext({viewport:{width:1300,height:950},serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2000);
 await p.click('[data-sideacct="1"]');await p.waitForTimeout(600);
 for(let i=0;i<8;i++){const d=await p.evaluate(()=>!!document.querySelector('.cds-ov [data-a="csvx"]'));if(d)break;await p.evaluate(()=>{const o=document.querySelector('.cds-ov');const b=o&&[...o.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Show')[0];b&&b.click()});await p.waitForTimeout(200)}
 ok(id+': Settings has Import and Export CSV side by side',await p.evaluate(()=>{const r=[...document.querySelectorAll('.cds-ov .cds-row')].find(x=>/Import or export a spreadsheet/.test(x.innerText));return !!r&&!!r.querySelector('[data-a="imp"]')&&!!r.querySelector('[data-a="csvx"]')}));
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.evaluate(()=>document.querySelector('.cds-ov [data-a="csvx"]').click())]);
 ok(id+': Export CSV from Settings downloads a file',!!dl&&/\.csv$/i.test(dl.suggestedFilename()),dl&&dl.suggestedFilename());
 await p.evaluate(()=>document.querySelector('.cds-ov [data-a="imp"]').click());await p.waitForSelector('#imFile',{state:'attached',timeout:5000}).catch(()=>{});
 ok(id+': Import from Settings opens the import window',await p.evaluate(()=>!!document.getElementById('imFile')));
 await ctx.close()}
{const p=await (await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'})).newPage();await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2000);
 await p.evaluate(()=>{cases.length=0;view='cases';render()});await p.waitForTimeout(400);
 ok('an empty list shows no filter, sort or column boxes, only the friendly start message',await p.evaluate(()=>!document.querySelector('.filters')&&!document.getElementById('sortSel')&&/No jobs yet|Add your first/.test(document.body.innerText)&&/Settings › Your records and backup › Import/.test(document.body.innerText)));}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
