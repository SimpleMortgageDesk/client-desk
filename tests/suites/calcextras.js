const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const BASE='http://localhost:8766';
const ctx0=await b.newContext({serviceWorkers:'block'});const s=await ctx0.newPage();await s.goto(BASE+'/calculators/income-tax.html');await s.waitForTimeout(400);
const f=await s.evaluate(()=>{const C=SITECALC,P=C.parseCode,th=(g,k,pc,sac,o)=>C.takeHome(g,k,pc,sac,o);
 return{def:th(45000,'emp',5,false).net,c1257:th(45000,'emp',5,false,{code:P('1257L')}).net,
 sl2:th(45000,'emp',0,false,{code:P(''),plan:'p2'}).sl,pg:th(45000,'emp',0,false,{code:P(''),pg:true}).sl,both:th(45000,'emp',0,false,{code:P(''),plan:'p1',pg:true}).sl,
 br:th(40000,'emp',0,false,{code:P('BR')}).tax,k:th(40000,'emp',0,false,{code:P('K475')}).tax,nt:th(40000,'emp',0,false,{code:P('NT')}).tax,zt:th(40000,'emp',0,false,{code:P('0T')}).tax,
 bad:['ABC','1257','S1257L','12345L','L1257','1257LL','BR1'].map(x=>P(x).ok),good:['1257L','1257l',' 1257 L ','K475','BR','D0','D1','NT','0T','C1257L','1257LW1','1257LM1','1257LX','1100M','1257N'].map(x=>P(x).ok),under:th(20000,'emp',0,false,{code:P(''),plan:'p2'}).sl}});
ok('calcextras: code 1257L gives the same answer as no code (34,119.60)',Math.abs(f.def-34119.6)<0.01&&Math.abs(f.c1257-f.def)<0.001,JSON.stringify(f));
ok('calcextras: student loan figures (Plan 2 on 45,000 = 1,405.35; postgraduate = 1,440; Plan 1 + postgraduate; under the threshold = 0)',Math.abs(f.sl2-1405.35)<0.01&&Math.abs(f.pg-1440)<0.01&&Math.abs(f.both-(Math.floor(45000-26900)*0.09+1440))<0.01&&f.under===0,JSON.stringify(f));
ok('calcextras: BR, K475, NT and 0T tax on 40,000',Math.abs(f.br-8000)<0.01&&Math.abs(f.k-10360)<0.01&&f.nt===0&&Math.abs(f.zt-(37700*.2+(40000-37700)*.4))<0.01,JSON.stringify(f));
ok('calcextras: invalid codes are refused and valid ones accepted',f.bad.every(x=>x===false)&&f.good.every(x=>x===true),JSON.stringify([f.bad,f.good]));
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:375,height:700}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{window.__pr=0;window.print=()=>{window.__pr++}});
 await p.goto(BASE+'/calculators/income-tax.html');await p.waitForTimeout(400);
 await p.fill('#gross','45000');await p.waitForTimeout(150);
 const base=await p.evaluate(()=>document.querySelector('#out').innerText);
 await p.fill('#code','abc');await p.waitForTimeout(150);
 const bad=await p.evaluate(()=>({msg:document.querySelector('#codeMsg').innerText,out:document.querySelector('#out').innerText}));
 ok(mode+': a wrong tax code shows a message and no answer',/not a valid tax code/.test(bad.msg)&&/Check the tax code/.test(bad.out)&&!/£3\d,/.test(bad.out),JSON.stringify(bad));
 await p.fill('#code','s1257l');await p.waitForTimeout(150);
 ok(mode+': a Scottish code is explained, not guessed',/Scottish/.test(await p.evaluate(()=>document.querySelector('#codeMsg').innerText)));
 await p.fill('#code','');await p.waitForTimeout(150);
 ok(mode+': clearing the code goes back to the standard answer with no message',(await p.evaluate(()=>document.querySelector('#out').innerText))===base&&(await p.evaluate(()=>document.querySelector('#codeMsg').innerText))==='');
 await p.selectOption('#loan','p2');await p.fill('#code','1257l');await p.waitForTimeout(200);
 const o=await p.evaluate(()=>document.querySelector('#out').innerText);
 ok(mode+': student loan shows as its own line (£1,405.35) and the code is named',/Student loan/.test(o)&&/1,405\.35/.test(o)&&/tax code 1257L/.test(o),o.slice(0,400));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
 await p.click('#savepdf');await p.waitForTimeout(200);
 const sm=await p.evaluate(()=>({pr:window.__pr,t:document.querySelector('#printsum').innerText}));
 ok(mode+': Save as PDF opens the print window with a summary of the figures entered',sm.pr===1&&/45000/.test(sm.t)&&/Plan 2/.test(sm.t)&&/1257L/i.test(sm.t)&&/Rates checked/.test(sm.t),JSON.stringify(sm));
 if(mode==='computer'){
  await p.emulateMedia({media:'print'});await p.waitForTimeout(150);
  const pv=await p.evaluate(()=>({form:getComputedStyle(document.querySelector('form.fields')).display,hdr:getComputedStyle(document.querySelector('header')).display,sum:getComputedStyle(document.querySelector('#printsum')).display,btn:getComputedStyle(document.querySelector('.pdfbar')).display}));
  ok('calcextras: the printout hides the form, menu and button and shows the summary',pv.form==='none'&&pv.hdr==='none'&&pv.sum==='block'&&pv.btn==='none',JSON.stringify(pv));
  const pdf=await p.pdf({format:'A4'});ok('calcextras: a real PDF can be made from the page',pdf.slice(0,4).toString()==='%PDF'&&pdf.length>5000,pdf.length);
  await p.emulateMedia({media:'screen'});
 }
 for(const pg of ['stamp-duty','mortgage-payment']){
  await p.goto(BASE+'/calculators/'+pg+'.html');await p.waitForTimeout(300);
  if(pg==='stamp-duty')await p.fill('#price','350000');else{await p.fill('#amt','250000');await p.fill('#rate','4.5');await p.fill('#years','25')}
  await p.waitForTimeout(200);await p.click('#savepdf');await p.waitForTimeout(150);
  const t=await p.evaluate(()=>document.querySelector('#printsum').innerText);
  ok(mode+': '+pg+' Save as PDF summary lists what was entered',(pg==='stamp-duty'?/350000/.test(t)&&/Where is the property/.test(t):/250000/.test(t)&&/4\.5/.test(t)&&/25/.test(t)),t);
 }
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
/* the out-of-date notice: nothing now, a notice once the tax year has ended or the rates are over 200 days old */
for(const [when,page,want] of [['2026-12-20T10:00:00','income-tax',false],['2027-04-20T10:00:00','income-tax',true],['2026-12-20T10:00:00','stamp-duty',false],['2027-05-01T10:00:00','stamp-duty',false],['2027-08-01T10:00:00','stamp-duty',true]]){
 const c=await b.newContext({serviceWorkers:'block'});const p=await c.newPage();await p.clock.install({time:new Date(when)});
 await p.goto(BASE+'/calculators/'+page+'.html');await p.waitForTimeout(400);
 const n=await p.evaluate(()=>{const e=document.querySelector('#ratesnote');return {vis:!!e&&!e.hidden&&e.offsetParent!==null,t:e?e.textContent:''}});
 ok('calcextras: out-of-date notice on '+page+' at '+when.slice(0,10)+(want?' is shown':' is not shown'),n.vis===want&&(!want||/(ended|last checked)/.test(n.t)),JSON.stringify(n));await c.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
