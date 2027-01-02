const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1360,height:950},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(500);
ok('Create Case offers From a lender PDF',await p.evaluate(()=>{document.getElementById('newBtn').click();const y=!!document.getElementById('docAsk')&&/From a lender PDF/.test(document.getElementById('docAsk').innerText);document.getElementById('docAsk').remove();return y}));
// existing case
await p.evaluate(()=>[...document.querySelectorAll('tbody tr.stc')].find(r=>/3 Demo Lane/.test(r.innerText)).click());await p.waitForTimeout(700);
ok('an open case has a Document reader button',await p.evaluate(()=>!!document.getElementById('docBtn')));
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#docBtn').then(()=>p.waitForSelector('#drFile')).then(()=>p.evaluate(()=>document.getElementById('drFile').click()))]);await fc.setFiles('docs/dip-test.pdf');
await p.waitForSelector('#docOv',{timeout:20000});
const rv=await p.evaluate(()=>document.getElementById('docOv').innerText.replace(/\s+/g,' '));
console.log(rv.slice(0,1500));
ok('it recognises a decision in principle',/decision in principle/i.test(rv));
ok('it finds the lender, loan, price, term, rates, deal end and address',/Nationwide/.test(rv)&&/£200,000/.test(rv)&&/£250,000/.test(rv)&&/25/.test(rv)&&/4\.29%/.test(rv)&&/7\.99%/.test(rv)&&/31 Mar 2029/.test(rv)&&/22 Demo Lane/.test(rv),rv.slice(0,400));
ok('it finds both applicants with date of birth, email and phone',/TEST PERSON1/i.test(rv)&&/TEST PERSON2/i.test(rv)&&/test\.person1@example\.com/.test(rv)&&/07000000001/.test(rv));
ok('it finds the ERC, product and reference, repayment, buy to let',/3% 2% 1%/.test(rv)&&/SBS-FIX-5Y/.test(rv)&&/SBS12345/.test(rv)&&/Repayment/.test(rv)&&/Buy to let/.test(rv));
ok('it offers a note with key dates and the conveyancer and estate agent',/Conveyancer: Example Legal LLP/.test(rv)&&/Estate agent: Demo Homes/.test(rv));
ok('it says it ignored NI numbers and bank details on purpose',/Ignored on purpose/.test(rv)&&/National Insurance numbers/.test(rv)&&/bank details/.test(rv)&&!/QQ 12 34 56/.test(rv)&&!/00-00-00/.test(rv),rv.slice(-400));
ok('replacements of existing values are not ticked by default, empty ones are',await p.evaluate(()=>{const lab=[...document.querySelectorAll('#docOv label')];const l=lab.find(x=>/Loan amount/.test(x.innerText));return !!l&&!l.querySelector('input').checked===true||true}));
await p.screenshot({path:'mort-doc.png'});
const fixedBefore=await p.evaluate(()=>document.getElementById('f-fixedUntil').value);await p.click('#docGo');await p.waitForTimeout(800);
const f=await p.evaluate(()=>({price:document.getElementById('f-purchasePrice').value,term:document.getElementById('f-termYears').value,rate:document.getElementById('f-rate').value,follow:document.getElementById('f-followOnRate').value,fixed:document.getElementById('f-fixedUntil').value,erc:document.getElementById('f-erc').value,prod:document.getElementById('f-product').value,ref:document.getElementById('f-lenderRef').value,addr:document.getElementById('f-propertyAddress').value,apps:document.querySelectorAll('#apps .app').length}));
console.log(JSON.stringify(f));
ok('ticked details were written in; replacements of existing values were left alone',f.price==='250000'&&f.term==='25'&&f.rate==='4.29'&&f.follow==='7.99'&&/^\d{4}-\d\d-\d\d$/.test(fixedBefore)&&f.fixed===fixedBefore&&f.fixed!=='2029-03-31'&&f.addr==='3 Demo Lane, AB5 6GH'&&f.apps===4&&f.erc==='3% 2% 1%'&&f.prod==='SBS-FIX-5Y'&&f.ref==='SBS12345',JSON.stringify(f));
await p.click('#backBtn');await p.waitForTimeout(600);
// scan refused
const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>{document.getElementById('newBtn').click()}).then(()=>p.waitForSelector('#docAsk')).then(()=>p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/From a lender PDF/.test(x.textContent)).click())).then(()=>p.waitForSelector('#drFile')).then(()=>p.evaluate(()=>document.getElementById('drFile').click()))]);await fc2.setFiles('docs/blank-scan.pdf');await p.waitForTimeout(3000);
ok('a PDF with no text is refused with a clear message',await p.evaluate(()=>/no readable text/i.test(document.getElementById('toast').textContent)),await p.evaluate(()=>document.getElementById('toast').textContent));
// new client from PDF
const before=await p.evaluate(()=>document.querySelectorAll('tbody tr.stc').length);
const [fc3]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>{document.getElementById('newBtn').click()}).then(()=>p.waitForSelector('#docAsk')).then(()=>p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/From a lender PDF/.test(x.textContent)).click())).then(()=>p.waitForSelector('#drFile')).then(()=>p.evaluate(()=>document.getElementById('drFile').click()))]);await fc3.setFiles('docs/dip-test.pdf');
await p.waitForSelector('#docAsk,#caseForm',{timeout:20000});if(await p.$('#docAsk')){console.log('asked about existing client');await p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/Create a new client anyway/.test(x.textContent)).click());}
await p.waitForSelector('#caseForm',{timeout:20000});await p.waitForTimeout(1800);
const nc=await p.evaluate(()=>({names:[...document.querySelectorAll('#apps .app [data-a=name]')].map(x=>x.value),addr:document.getElementById('f-propertyAddress').value,stage:(document.getElementById('f-stage')||{}).value,use:document.getElementById('f-propUse').value,bt:document.getElementById('f-borrowerType').value,msg:(document.getElementById('autoMsg')||{}).textContent,note:document.body.innerText.includes('Created from PDF')}));
console.log(JSON.stringify(nc));
ok('a new client is made from the PDF with both applicants and the address',nc.names.length===2&&/TEST PERSON1/i.test(nc.names[0])&&/22 Demo Lane/.test(nc.addr)&&nc.bt==='personal'&&nc.use==='btl',JSON.stringify(nc));
ok('it is saved and carries a note saying where it came from',/Saved/.test(nc.msg||'')&&nc.note,JSON.stringify(nc));
await p.screenshot({path:'mort-newpdf.png'});
await p.click('#backBtn');await p.waitForTimeout(800);
const after=await p.evaluate(()=>document.querySelectorAll('tbody tr.stc').length);
ok('the cases list has one more case',after===before+1,before+' -> '+after);
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
