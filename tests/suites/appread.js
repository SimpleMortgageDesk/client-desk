const {chromium}=require('playwright');const fs=require('fs');
const D=process.cwd()+'/docs/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:900},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
const read=async f=>{const b64=fs.readFileSync(D+f).toString('base64');
 return p.evaluate(async b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const t=await docTexts([new File([u],'x.pdf',{type:'application/pdf'})]);const r=docExtract(t);const d={};r.items.forEach(i=>d[i.k]=i.v);return {d,apps:r.applicants,text:t}},b64)};
const show=(n,r)=>console.log(n,JSON.stringify({d:r.d,apps:r.apps}));
// layout 1: stacked, two applicants
let r=await read('app1.pdf');show('app1',r);
ok('app1: two applicants with names',r.apps.length===2&&/Testy Appleton/i.test((r.apps[0]||{}).name)&&/Tessa Appleton/i.test((r.apps[1]||{}).name),JSON.stringify(r.apps.map(a=>a.name)));
ok('app1: dob, phone, email for each',(r.apps[0]||{}).dob==='1985-03-14'&&(r.apps[1]||{}).dob==='1987-11-02'&&/07700 900111/.test((r.apps[0]||{}).phone||'')&&/07700 900222/.test((r.apps[1]||{}).phone||'')&&(r.apps[0]||{}).email==='testy.appleton@example.com'&&(r.apps[1]||{}).email==='tessa.appleton@example.com',JSON.stringify(r.apps));
ok('app1: address',/12 Sample Street.*AB1 2CD/.test((r.apps[0]||{}).address||''),(r.apps[0]||{}).address);
ok('app1: loan 210000, value 340000, term 22, repayment, property, type remortgage, lender',r.d.loanAmount===210000&&r.d.propertyValue===340000&&r.d.termYears===22&&r.d.repayment==='repayment'&&/12 Sample Street/.test(r.d.propertyAddress||'')&&r.d.type==='Remortgage'&&/Example Building Society/.test(r.d.lender||''),JSON.stringify(r.d));
// layout 2: table
r=await read('app2.pdf');show('app2',r);
ok('app2: two clients with names',r.apps.length===2&&/Dean Sampleton/.test((r.apps[0]||{}).name)&&/Michelle O'Sampleton/.test((r.apps[1]||{}).name),JSON.stringify(r.apps.map(a=>a.name)));
ok('app2: dob/phone/email',(r.apps[0]||{}).dob==='1991-08-09'&&(r.apps[1]||{}).dob==='1983-02-18'&&/07700 900333/.test((r.apps[0]||{}).phone||'')&&(r.apps[0]||{}).email==='dean.sampleton@example.com'&&(r.apps[1]||{}).email==='michelle.sampleton@example.com',JSON.stringify(r.apps));
ok('app2: address',/5 Test Grove.*B44 9PE/.test((r.apps[0]||{}).address||''),(r.apps[0]||{}).address);
ok('app2: purchase 275000, loan 220000, term 30, property address',r.d.purchasePrice===275000&&r.d.loanAmount===220000&&r.d.termYears===30&&/8 Example Close/.test(r.d.propertyAddress||''),JSON.stringify(r.d));
// layout 3: label: value pairs, one borrower, company
r=await read('app3.pdf');show('app3',r);
ok('app3: borrower name dob phone email address',r.apps.length===1&&/Pat Landlord/.test((r.apps[0]||{}).name)&&(r.apps[0]||{}).dob==='1978-06-30'&&/07700 900555/.test((r.apps[0]||{}).phone||'')&&(r.apps[0]||{}).email==='pat.landlord@example.com'&&/1 Rental Road/.test((r.apps[0]||{}).address||''),JSON.stringify(r.apps));
ok('app3: loan, value, term, rate, repayment, property, company',r.d.loanAmount===180000&&r.d.propertyValue===260000&&r.d.termYears===25&&r.d.rate===5.49&&r.d.repayment==='interest-only'&&/9 Tenant Terrace/.test(r.d.propertyAddress||'')&&r.d.companyNumber==='12345678'&&/Landlord Properties/.test(r.d.companyName||''),JSON.stringify(r.d));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
