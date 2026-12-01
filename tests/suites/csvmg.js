const {chromium}=require('playwright');const fs=require('fs');
const csv=`Client No,First Name,Surname,DOB,Mobile,Email,Home Address,Partner,Partner DOB,Security Address,Lender,Mortgage Amount,Valuation,Rate,Term,Fixed Until,Status,Case Type,Notes,Next Action,Due Date,Company,Company No
C701,Test,Person Seven,05/06/1981,07000000007,t7@example.com,"7 Seven Street, AB7 1AA",Sample Partner,01/02/1983,"1 Alpha Road, AB1 1AA",Nationwide,"£180,000","£240,000",4.1,25,31/12/2028,Offer received,Purchase,"Spoke to client, offer expected.",Chase valuation,30/11/2026,,
C701,Test,Person Seven,05/06/1981,07000000007,t7@example.com,"7 Seven Street, AB7 1AA",Sample Partner,01/02/1983,"2 Beta Road, AB2 2BB",Demo Bank,120000,170000,5.2,20,15/05/2027,Application,Buy to let,,,,,
C702,,,,,,,,,"3 Gamma Lane, AB3 3CC",Barclays,95000,,,,,Closed lost,Remortgage,,,,Seven Holdings Ltd,01234567
C703,Another,Invented Person,,07000000008,,,,,,,,,,,,Enquiry,,,,,,
,,,,,,,,,,,,,,,,,,,,,,
`;
fs.writeFileSync('docs/other-app.csv',csv);
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(500);
const before=await p.evaluate(()=>cases.length);
await p.evaluate(()=>imOpen());await p.waitForSelector('#imFile',{state:'attached'});
await p.setInputFiles('#imFile','docs/other-app.csv');await p.waitForSelector('[data-immap]',{timeout:8000});
const map=await p.evaluate(()=>[...document.querySelectorAll('[data-immap]')].map(s=>s.closest('.imrow').querySelector('b').textContent+'→'+s.value));
console.log(JSON.stringify(map));
const want={'Client No':'cno','First Name':'fn','Surname':'sn','DOB':'dob','Mobile':'phone','Email':'email','Home Address':'address','Partner':'name2','Partner DOB':'dob2','Security Address':'addr','Lender':'lender','Mortgage Amount':'loan','Valuation':'value','Rate':'rate','Term':'term','Fixed Until':'fixed','Status':'stage','Case Type':'type','Notes':'note','Next Action':'task','Due Date':'taskdue','Company':'co','Company No':'cono'};
const got=Object.fromEntries(map.map(x=>x.split('→')));
const wrong=Object.keys(want).filter(k=>got[k]!==want[k]);
ok('columns from another app are matched to the right fields automatically',wrong.length===0,JSON.stringify(wrong.map(k=>k+':'+got[k])));
const sum=await p.evaluate(()=>document.getElementById('imOv').innerText.replace(/\s+/g,' '));
ok('a first name and surname in separate columns count as the name, so Import is allowed',!/Choose a column for/.test(sum)&&/Import 4 cases/.test(sum),sum.slice(-300));
await p.click('[data-imgo]');
await p.waitForFunction(()=>!document.getElementById('imOv'),null,{timeout:15000});
const rec=await p.evaluate(()=>{const g=n=>cases.find(c=>c.clientNo===n&&true);const all=cases.filter(c=>/^C70/.test(c.clientNo));return {n:all.length,c701:all.filter(c=>c.clientNo==='C701').length,first:all.find(c=>c.propertyAddress==='1 Alpha Road, AB1 1AA'),second:all.find(c=>c.propertyAddress==='2 Beta Road, AB2 2BB'),spv:all.find(c=>c.companyNumber==='01234567'),enq:all.find(c=>c.clientNo==='C703'),nos:all.map(c=>c.clientNo).sort()}});
console.log(JSON.stringify({n:rec.n,nos:rec.nos}));
const f=rec.first,s=rec.second,sp=rec.spv,e=rec.enq;
ok('four rows became four cases and the empty row was skipped',rec.n===4,JSON.stringify(rec.nos));
ok('the client number in the file is kept, and a second property of the same person shares it',rec.c701===2&&f&&s&&f.clientNo==='C701'&&s.clientNo==='C701',JSON.stringify(rec.nos));
ok('name, partner, dates of birth, contact details and addresses come across',f&&f.applicants.length===2&&f.applicants[0].name==='Test Person Seven'&&f.applicants[0].dob==='1981-06-05'&&f.applicants[0].phone==='07000000007'&&f.applicants[1].name==='Sample Partner'&&f.applicants[1].dob==='1983-02-01'&&f.applicants[0].address==='7 Seven Street, AB7 1AA',JSON.stringify(f&&f.applicants));
ok('money, rate, term, deal end, lender, stage and case type are read from the words and figures',f&&f.loanAmount===180000&&f.propertyValue===240000&&f.rate===4.1&&f.termYears===25&&f.fixedUntil==='2028-12-31'&&f.lender==='Nationwide'&&f.stage==='offer'&&f.type==='Purchase'&&s.stage==='application'&&s.type==='Buy to let',JSON.stringify([f&&f.loanAmount,f&&f.stage,s&&s.stage]));
ok('a note and a task in the file become a real note and a real task',f&&f.notes.length===1&&/offer expected/.test(f.notes[0].text)&&f.tasks.length===1&&f.tasks[0].text==='Chase valuation'&&f.tasks[0].due==='2026-11-30'&&!f.tasks[0].done,JSON.stringify([f&&f.notes,f&&f.tasks]));
ok('a company in the file makes the case a limited company (SPV), and "Closed lost" is read as lost',sp&&sp.borrowerType==='spv'&&sp.companyName==='Seven Holdings Ltd'&&sp.stage==='lost',JSON.stringify(sp&&[sp.borrowerType,sp.companyName,sp.stage]));
ok('a row with only a name still imports',e&&e.applicants[0].name==='Another Invented Person'&&e.stage==='enquiry');
// importing the same file again skips everything
await p.evaluate(()=>imOpen());await p.waitForSelector('#imFile',{state:'attached'});
await p.setInputFiles('#imFile','docs/other-app.csv');await p.waitForSelector('[data-immap]');
const again=await p.evaluate(()=>document.getElementById('imOv').innerText.replace(/\s+/g,' '));
ok('importing the same file again adds nothing (repeats are skipped)',/already here or repeated/.test(again)&&!/Import \d+ cases/.test(again.replace('Import 0 cases','')),again.slice(-260));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
