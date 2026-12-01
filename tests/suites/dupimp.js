const {chromium}=require('playwright');const fs=require('fs');
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/dupimp.csv',`clients,dob,clientNo,propertyAddress,loanAmount
Mrs Bea Testtwo,03/03/1985,C700,10 Dup Street AB1 1AB,100000
Beatrice Testtwo,03/03/1985,C701,10 Dup Street AB1 1AB,100000
Mr Single Person,01/01/1970,C702,11 Dup Street AB1 1AB,50000
`);
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(400);
await p.evaluate(()=>imOpen());await p.waitForSelector('#imFile',{state:'attached'});
await p.setInputFiles('#imFile','docs/dupimp.csv');await p.waitForSelector('[data-immap]');
await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>/^Import \d+ case/.test(x.textContent)).click());
await p.waitForTimeout(5000);console.log(await p.evaluate(()=>JSON.stringify({g:dupGroups(),imOv:!!document.getElementById('imOv'),mdOv:!!document.getElementById('mdImpOv'),n:cases.filter(c=>/70\d/.test(c.clientNo)).map(c=>[c.clientNo,c.applicants.map(a=>a.name),c.propertyAddress])})));await p.waitForSelector('#dupOv',{timeout:15000});
const t=await p.evaluate(()=>document.getElementById('dupOv').innerText);
ok('after an import the duplicate review opens by itself and shows the pair',/Possible duplicates/.test(t)&&/C700/.test(t)&&/C701/.test(t)&&/spelled differently/.test(t),t.slice(0,200));
ok('no script errors',er.length===0,er.join('|'));console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
