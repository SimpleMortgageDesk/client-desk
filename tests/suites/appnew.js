const {chromium}=require('playwright');const fs=require('fs');
const D=process.cwd()+'/docs/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [f,chk] of [['app1.pdf',v=>v.names.length===2&&/Testy Appleton/.test(v.names[0])&&v.price===''&&v.loan==='210000'&&v.term==='22'&&/12 Sample Street/.test(v.addr)&&v.dobs[0]==='1985-03-14'],['app2.pdf',v=>v.names.length===2&&/Dean Sampleton/.test(v.names[0])&&v.price==='275000'&&v.loan==='220000'&&v.term==='30'&&v.dobs[1]==='1983-02-18'],['app3.pdf',v=>v.names.length===1&&/Pat Landlord/.test(v.names[0])&&v.loan==='180000'&&v.term==='25'&&v.bt==='spv']]){
 const p=await (await b.newContext({viewport:{width:1300,height:900},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
 const b64=fs.readFileSync(D+f).toString('base64');
 await p.evaluate(b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);importPdfs([new File([u],'x.pdf',{type:'application/pdf'})])},b64);
 await p.waitForSelector('#docAsk,#caseForm',{timeout:30000});
 if(await p.$('#docAsk')){await p.evaluate(()=>[...document.querySelectorAll('#docAsk button')].find(x=>/Create a new client anyway/.test(x.innerText)).click())}
 await p.waitForSelector('#caseForm',{timeout:20000});await p.waitForTimeout(1500);
 const v=await p.evaluate(()=>({names:[...document.querySelectorAll('#apps .app [data-a=name]')].map(x=>x.value),dobs:[...document.querySelectorAll('#apps .app [data-a=dob]')].map(x=>x.value),price:(document.getElementById('f-purchasePrice')||{}).value,loan:(document.getElementById('f-loanAmount')||{}).value,term:(document.getElementById('f-termYears')||{}).value,addr:(document.getElementById('f-propertyAddress')||{}).value,bt:(document.getElementById('f-borrowerType')||{}).value,toast:document.getElementById('toast').textContent}));
 console.log(f,JSON.stringify(v));
 ok(f+': the new case is filled in from the form',chk(v),JSON.stringify(v));
 ok(f+': the message says what was not found (or nothing missing)',/Case created from the document/.test(v.toast),v.toast);
 ok(f+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
