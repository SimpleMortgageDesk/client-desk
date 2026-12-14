const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const has=(buf,s)=>buf.toString('latin1').indexOf(s)>-1;
async function grab(p,fn){const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),fn()]);return {name:d.suggestedFilename(),buf:fs.readFileSync(await d.path())}}
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2800);
 const first=await p.evaluate(()=>{const c=cases[0];return {n:(c.applicants||[])[0]&&c.applicants[0].name}});
 let f=await grab(p,()=>p.evaluate(()=>{window.CD_saveCopy('pdf','')}));
 ok(mode+': a PDF of every record can be saved',f.buf.slice(0,4).toString()==='%PDF'&&/\.pdf$/.test(f.name)&&has(f.buf,'Notes')||has(f.buf,'record backup'),f.name+' '+f.buf.length);
 ok(mode+': the PDF is not locked when no password is given',!has(f.buf,'/Encrypt'));
 f=await grab(p,()=>p.evaluate(()=>{window.CD_saveCopy('pdf','correct horse')}));
 ok(mode+': a password locks the PDF',f.buf.slice(0,4).toString()==='%PDF'&&has(f.buf,'/Encrypt'));
 f=await grab(p,()=>p.evaluate(()=>{window.CD_saveCopy('csv','')}));
 const csv=f.buf.toString('utf8');
 ok(mode+': a CSV of every record can be saved, with notes and a header Excel can read',/\.csv$/.test(f.name)&&csv.charCodeAt(0)===0xfeff&&/client number/.test(csv)&&/notes/.test(csv)&&csv.split('\n').length>3,f.name+' '+csv.slice(0,80));
 // from Settings
 await p.evaluate(()=>document.querySelector('[data-sideacct="1"]').click());await p.waitForTimeout(700);
 const hasRow=await p.evaluate(()=>!![...document.querySelectorAll('.cds-ov [data-a]')].find(x=>x.getAttribute('data-a')==='cpdf'));
 ok(mode+': Settings has a Save a copy of everything row',hasRow||await p.evaluate(()=>/Save a copy of everything/.test(document.body.innerText)));
 // the delete window
 const opened=await p.evaluate(()=>{const x=document.querySelector('[data-a="delacct"]');if(x){x.click();return true}return false});
 if(!opened){await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov [data-a="sec"]')].forEach(s=>s.click())});await p.waitForTimeout(300);await p.evaluate(()=>{const x=document.querySelector('[data-a="delacct"]');if(x)x.click()})}
 await p.waitForSelector('#mdDelAcct',{timeout:8000}).catch(()=>{});
 ok(mode+': the Delete my account window offers to save a copy first',await p.evaluate(()=>{const o=document.getElementById('mdDelAcct');return !!o&&/Before you go: save a copy/.test(o.innerText)&&!!o.querySelector('[data-d="savepdf"]')&&!!o.querySelector('[data-d="savecsv"]')}));
 f=await grab(p,()=>p.click('#mdDelAcct [data-d="savecsv"]'));await p.waitForFunction(()=>/Saved \d+ record/.test(document.getElementById('mdSaveMsg').textContent),null,{timeout:5000}).catch(()=>{});
 ok(mode+': its CSV button saves a file and does not delete anything',/\.csv$/.test(f.name)&&await p.evaluate(()=>!!document.getElementById('mdDelAcct')&&/Saved \d+ record/.test(document.getElementById('mdSaveMsg').textContent)),f.name);
 await p.fill('#mdSavePw','short');await p.click('#mdDelAcct [data-d="savepdf"]');await p.waitForTimeout(200);
 ok(mode+': a password under 8 characters is refused for the PDF',/at least 8/.test(await p.evaluate(()=>document.getElementById('mdSaveMsg').textContent)));
 await p.fill('#mdSavePw','a long password');f=await grab(p,()=>p.click('#mdDelAcct [data-d="savepdf"]'));await p.waitForFunction(()=>/need your password/.test(document.getElementById('mdSaveMsg').textContent),null,{timeout:5000}).catch(()=>{});
 ok(mode+': a good password locks the PDF from this window',has(f.buf,'/Encrypt')&&await p.evaluate(()=>/need your password/.test(document.getElementById('mdSaveMsg').textContent)));
 ok(mode+': there is no option to delete records from their own drive, and the window says they stay',await p.evaluate(()=>{const o=document.getElementById('mdDelAcct');return !o.querySelector('#mdDelFiles')&&!/Recycle bin|\bBin\b/.test(o.innerText)&&/records and documents stay in your own/.test(o.innerText)}));
 ok(mode+': the how-to-delete steps are folded away until opened',await p.evaluate(()=>{const d=document.querySelector('#mdDelAcct details');return !!d&&!d.open}));
 ok(mode+': the window explains how to delete the records by hand, in their own drive',await p.evaluate(()=>{const d=document.querySelector('#mdDelAcct details');return !!d&&/How to delete records from your drive/.test(d.textContent)&&/onedrive\.live\.com/.test(d.textContent)&&/Recycle bin/.test(d.textContent)&&/cannot delete them for you/.test(d.textContent)}));
 ok(mode+': nothing was deleted by saving a copy',await p.evaluate(()=>cases.length>0&&!!document.getElementById('mdDelAcct')));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
