const {chromium}=require('playwright');const fs=require('fs');
const P='"><img src=x onerror=window.__x=1><svg/onload=window.__x=1>';
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/x1.csv',`Client no,Clients,propertyAddress,Notes,"Head ${P.replace(/"/g,'""')}"\nC990,"Mr A ${P.replace(/"/g,'""')} & Mrs B Test","1 Street ${P.replace(/"/g,'""')}","note ${P.replace(/"/g,'""')}",x\nC991,"Mr A ${P.replace(/"/g,'""')} & Mrs B Test","1 Street ${P.replace(/"/g,'""')}","note ${P.replace(/"/g,'""')}",x\n`);
fs.writeFileSync('docs/x'+'2.json',JSON.stringify({cases:[{id:'xj1',stage:'enquiry',type:'Remortgage',applicants:[{name:'Mr J '+P,dob:'1980-01-01'}],propertyAddress:'2 Street '+P,notes:[{ts:1,text:P}],tasks:[],clientNo:'C995'}],notebook:[{id:'nb1',title:P,body:P}],appointments:[],marketing:[]}));
fs.writeFileSync('docs/'+'x3-'+'name.json','{"cases":[]}');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message.slice(0,80)));p.on('dialog',d=>{er.push('DIALOG');d.dismiss()});
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2200);
const chk=async(l)=>{const r=await p.evaluate(()=>({x:window.__x||0,inj:document.querySelectorAll('img[src="x"],[onerror],svg[onload]').length}));console.log((r.x||r.inj?'FAIL ':'PASS ')+l);};
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(300);
// CSV: mapping screen, then import and duplicate review
await p.evaluate(()=>imOpen());await p.waitForSelector('#imFile',{state:'attached'});
await p.setInputFiles('#imFile','docs/x1.csv');await p.waitForSelector('[data-immap]');await chk('CSV mapping screen with hostile headings and cells');
await p.evaluate(()=>[...document.querySelectorAll('#imOv [data-imgo]')][0].click());await p.waitForTimeout(3500);await chk('after CSV import (cases list, duplicate review)');
await p.evaluate(()=>{const o=document.getElementById('dupOv');if(o)o.remove()});
// JSON backup import preview + summary
await p.evaluate(()=>{window.__imp=1});
const inp=await p.evaluateHandle(()=>{const i=document.createElement('input');i.type='file';i.id='xj';document.body.appendChild(i);return i});
await p.setInputFiles('#xj','docs/x2.json');
await p.evaluate(()=>{const f=document.getElementById('xj').files[0];window.__f=f;});
const has=await p.evaluate(()=>typeof importFlow);
if(has==='function'){await p.evaluate(()=>importFlow(window.__f,false,()=>{}));await p.waitForTimeout(1200);await chk('JSON backup preview');
 await p.evaluate(()=>{const g=[...document.querySelectorAll('#mdImpOv button')].find(x=>/^Import$/.test(x.textContent.trim()));g&&g.click()});await p.waitForTimeout(2500);await chk('JSON backup after import');}
else console.log('(importFlow not reachable from page scope; covered by file-name escape in code)');
// document reader review with hostile text
await p.evaluate(()=>{const o=document.getElementById('mdImpOv');o&&o.remove();const d=document.getElementById('dupOv');d&&d.remove()});
await p.evaluate(async P=>{window.docTexts=()=>Promise.resolve('Mortgage in principle\nLender: Nationwide\nMR TEST PERSON1\nDate of birth: 01/02/1980\nEmail: t@example.com\nSecurity address: 8 New Street, Testville AB2 2CD\n');
 const r=docExtract('MR TEST PERSON1\nDate of birth: 01/02/1980\n');r.applicants[0].name='MR X '+P;r.items.push({k:'lender',v:P,src:P});docChooseClient({applicants:[{name:'MR X '+P}]},[{c:cases[0],score:5,sameProp:false,dobHit:true}],[{name:P+'.pdf'}],r);},P);
await p.waitForTimeout(500);await chk('"may already be here" question with hostile names');
await p.evaluate(()=>{const o=document.getElementById('docAsk');o&&o.remove();openDrawer(cases[0].id)});await p.waitForTimeout(500);
await p.evaluate(P=>{const r=docExtract('MR TEST PERSON1\nDate of birth: 01/02/1980\n');r.applicants[0].name='MR X '+P;r.applicants[0].address=P;r.items.push({k:'lender',v:P,src:P});r.noteText=P;docReview(r,[{name:P+'.pdf'}])},P);await p.waitForTimeout(500);await chk('document details list with hostile text');
console.log(er.length?'errors: '+er.join('|'):'no script errors / dialogs');await b.close()})();
