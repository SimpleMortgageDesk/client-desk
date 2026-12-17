const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const iso=d=>d.toISOString().slice(0,10);const today=iso(new Date()),tmr=iso(new Date(Date.now()+864e5));
const hours={};for(let w=0;w<7;w++)hours[w]=[540,720];
const view={label:'Pat',biz:'Test Mortgages',tz:'Europe/London',slot:30,notice:0,horizon:92,hours,today,nowMin:0,busy:[{d:tmr,s:570,e:600}]};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:375,height:700}]]){
 for(const needsCode of [false,true]){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const calls=[];
  await p.route('**/api/diary-view',r=>{const j=JSON.parse(r.request().postData());calls.push(j);if(needsCode&&j.pin!=='123456')return r.fulfill({status:403,contentType:'application/json',body:'{"error":"wrong code"}'});r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(view)})});
  await p.route('**/api/diary-book',r=>{const j=JSON.parse(r.request().postData());calls.push(j);r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"id":"x"}'})});
  await p.goto('http://localhost:8766/diary.html#t=abcdefghjk23&k=AAAAAAAAAAAAAAAAAAAAAA');await p.waitForTimeout(900);
  const st=await p.evaluate(()=>({gate:!document.querySelector('#gate').hidden,diary:!document.querySelector('#diary').hidden,slots:document.querySelectorAll('.slot:not(.booked)').length}));
  if(!needsCode){
   ok(mode+': a link with no code opens the diary straight away, with no code box',!st.gate&&st.diary&&st.slots>0,JSON.stringify(st));
   await p.click('.slot:not(.booked)');await p.fill('#who','Alex');await p.fill('#ph','07000 000789');await p.click('#book');await p.waitForTimeout(500);
   const bk=calls.filter(c=>c.d)[0];
   ok(mode+': and can book without a code',!!bk&&!bk.pin&&/Booked/.test(await p.evaluate(()=>document.body.innerText)),JSON.stringify(bk));
  }else{
   ok(mode+': a link that needs a code still shows the code box and no diary',st.gate&&!st.diary,JSON.stringify(st));
   await p.fill('#pin','123456');await p.click('#open');await p.waitForTimeout(500);
   ok(mode+': and opens with the right code',await p.evaluate(()=>!document.querySelector('#diary').hidden));
  }
  ok(mode+(needsCode?' (code)':' (no code)')+': no script errors',er.length===0,er.join('|'));
  await ctx.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
