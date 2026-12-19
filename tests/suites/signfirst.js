const {chromium,devices}=require('playwright');const fs=require('fs');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
(async()=>{const b=await chromium.launch();
async function open(o,scn){const ctx=await b.newContext(Object.assign({serviceWorkers:'block',viewport:{width:1100,height:900}},o||{}));const p=await ctx.newPage();const er=[],calls=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/sync.js*',r=>{let s=fs.readFileSync((process.env.REPO+'/sync.js'),'utf8');const k=s.lastIndexOf('})();');s=s.slice(0,k)+'window.__t={run:function(){vState="";return vRun()},st:function(){return vState},mem:mem,sget:sget};'+s.slice(k);r.fulfill({contentType:'application/javascript',body:s})});
 await p.route('**/api/verify',r=>{const d=JSON.parse(r.request().postData()||'{}');calls.push(d);const a=d.action;
  if(a==='status')return r.fulfill({contentType:'application/json',body:JSON.stringify({status:scn.gate==='confirm'?'pending':'none',gate:scn.gate,suspended:false,no:null,since:null,pay:'trial',tu:null})});
  if(a==='proof')return scn.proof?r.fulfill({contentType:'application/json',body:'{"status":"confirmed"}'}):r.fulfill({status:403,contentType:'application/json',body:'{"error":"not proven"}'});
  if(a==='start')return r.fulfill({contentType:'application/json',body:'{"status":"pending"}'});
  r.fulfill({contentType:'application/json',body:'{}'})});
 await p.goto('http://localhost:8766/?test=plumber',{waitUntil:'load'});await p.waitForTimeout(2200);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});return {p,ctx,er,calls}}
const overlay=p=>p.evaluate(()=>{const o=document.getElementById('mdVerify');return o?o.innerText.replace(/\s+/g,' '):''});
// A new person who came from a trade link keeps that trade, and is offered the tick box for a second one
{const {p,ctx,er}=await open(null,{gate:'register',proof:true});
 await p.evaluate(()=>{localStorage.setItem('cd.tradehint','gas');delete window.__t.mem.settings.profile;window.CD_DEMO=false;window.__t.run()});await p.waitForSelector('#vdForm',{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 ok('A2: a trade link keeps its trade ticked instead of Home owner / Landlord',await p.evaluate(()=>document.getElementById('vdTrade').value==='gas'&&document.getElementById('vdLLw').style.display==='block'));
 ok('A2: no script errors',er.length===0,er.join('|'));await ctx.close()}
// A new person: details screen, validation, proof, in
{const {p,ctx,er,calls}=await open(null,{gate:'register',proof:true});
 await p.evaluate(()=>{delete window.__t.mem.settings.profile;window.CD_DEMO=false;window.__t.run()});await p.waitForSelector('#vdForm',{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 console.log(JSON.stringify(await p.evaluate(()=>({f:!!document.getElementById('vdForm'),n:(document.getElementById('vdName')||{}).value,ph:!!document.getElementById('vdPhone'),t:!!document.getElementById('vdTrade'),txt:document.getElementById('mdVerify')&&document.getElementById('mdVerify').innerText.slice(0,120)}))));
 ok('A: Home owner / Landlord is already chosen as the starting trade',await p.evaluate(()=>document.getElementById('vdTrade').value==='landlord'&&document.getElementById('vdLLw').style.display==='none'));
 ok('A: a new person is asked only for mobile and what they do (name prefilled)',await p.evaluate(()=>!!document.getElementById('vdForm')&&document.getElementById('vdName').value==='Test User'&&!!document.getElementById('vdPhone')&&!!document.getElementById('vdTrade')&&!document.getElementById('vdMail')&&/Welcome to/.test(document.getElementById('mdVerify').innerText)&&/test@example.com/.test(document.getElementById('mdVerify').innerText)));
 ok('A: no confirmation email was sent to them',!calls.some(c=>c.action==='start'));
 const opts=await p.$$eval('#vdTrade option',o=>o.map(x=>x.textContent+(x.disabled?' [disabled]':'')));ok('A: every profession is a real choice on the details screen',opts.filter(x=>/coming soon|disabled/.test(x)).length===0&&opts.length===13&&opts.includes('Travel agent'),opts.join(' | '));
 await p.screenshot({path:'full/details-pc.png'});
 const sub=async()=>{await p.click('#vdGo');await p.waitForTimeout(350);return p.evaluate(()=>document.getElementById('vdErr').innerText)};
 await p.fill('#vdName','');let m=await sub();ok('A: empty name refused',/full name/.test(m),m);
 await p.fill('#vdName','Tina Tester');m=await sub();ok('A: no mobile refused',/mobile number/.test(m),m);
 await p.fill('#vdPhone','12');m=await sub();ok('A: bad mobile refused',/does not look like a phone/.test(m),m);
 await p.fill('#vdPhone','07700 900123');await p.selectOption('#vdTrade','');m=await sub();ok('A: no trade refused with the "at least one" wording',/at least one trade/.test(m),m);
 await p.selectOption('#vdTrade','builder');ok('A: landlord tick appears for a profession',await p.evaluate(()=>document.getElementById('vdLLw').style.display==='block'));
 await p.check('#vdLL');await p.click('#vdGo');await p.waitForTimeout(900);
 const pr=calls.filter(c=>c.action==='proof');
 ok('A: proof sent once with their details',pr.length===1&&pr[0].email==='test@example.com'&&pr[0].name==='Tina Tester'&&/^\+?\d{9,}/.test(String(pr[0].mobile).replace(/\s/g,''))&&pr[0].trade==='builder',JSON.stringify(pr));
 await p.waitForTimeout(3500);
 const st=await p.evaluate(()=>({ov:!!document.getElementById('mdVerify'),state:window.__t.st(),inert:!!document.getElementById('app').inert,prof:JSON.parse(localStorage.getItem('cd.profile')||'null'),trade:(window.__t.mem.settings.trade||{}).data}));
 ok('A: they are let in straight away (no email step)',!st.ov&&st.state==='ok'&&!st.inert,JSON.stringify(st));
 ok('A: their account is set up from what they typed (name, trade and second trade = landlord)',!!st.prof&&st.prof.name==='Tina Tester'&&!!st.trade&&st.trade.trade==='builder'&&(st.trade.trades||[]).join()==='builder,landlord',JSON.stringify(st));
 ok('A: no script errors',er.length===0,er.join('|'));await ctx.close()}
// A2 phone layout
{const {p,ctx}=await open(devices['iPhone 13'],{gate:'register',proof:true});await p.evaluate(()=>{delete window.__t.mem.settings.profile;window.CD_DEMO=false;window.__t.run()});await p.waitForSelector('#vdForm',{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 ok('A2: details screen fits a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('vdGo').getBoundingClientRect().right<=innerWidth));await p.screenshot({path:'full/details-phone.png'});await ctx.close()}
// B returning person with details already in their storage
{const {p,ctx,calls}=await open(null,{gate:'register',proof:true});
 await p.evaluate(()=>{window.CD_DEMO=false;window.__t.run()});await p.waitForTimeout(10500);
 const pr=calls.filter(c=>c.action==='proof');
 ok('B: someone whose account already exists is not asked anything',!(await p.evaluate(()=>!!document.getElementById('vdForm')))&&(await p.evaluate(()=>window.__t.st()))==='ok');
 ok('B: their saved details are used for the proof',pr.length===1&&pr[0].name==='Test User'&&pr[0].trade==='plumber',JSON.stringify(pr));await ctx.close()}
// C waiting for confirmation, signed in: confirmed by proof
{const {p,ctx,calls}=await open(null,{gate:'confirm',proof:true});await p.evaluate(()=>{window.CD_DEMO=false;window.__t.run()});await p.waitForTimeout(900);
 ok('C: someone stuck waiting on an email link is confirmed by signing in',(await p.evaluate(()=>window.__t.st()))==='ok'&&!/Confirm your email/.test(await overlay(p))&&calls.some(c=>c.action==='proof')&&!calls.some(c=>c.action==='start'));await ctx.close()}
// C2 proof refused -> old email screen
{const {p,ctx,calls}=await open(null,{gate:'confirm',proof:false});await p.evaluate(()=>{window.CD_DEMO=false;window.__t.run()});await p.waitForTimeout(900);
 ok('C2: if the proof cannot be matched, the confirmation email screen still appears',/Confirm your email/.test(await overlay(p))&&(await p.evaluate(()=>window.__t.st()))==='blocked');await ctx.close()}
// D details submitted but proof refused -> falls back to email link with details
{const {p,ctx,calls}=await open(null,{gate:'register',proof:false});await p.evaluate(()=>{delete window.__t.mem.settings.profile;window.CD_DEMO=false;window.__t.run()});await p.waitForSelector('#vdForm',{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 await p.fill('#vdPhone','07700 900123');await p.selectOption('#vdTrade','builder');await p.click('#vdGo');await p.waitForTimeout(1200);
 const st=calls.filter(c=>c.action==='start');
 ok('D: if proof fails after the form, a confirmation email is sent with their details',st.length===1&&st[0].trade==='builder'&&/Confirm your email/.test(await overlay(p)),JSON.stringify(st));await ctx.close()}
// E already allowed
{const {p,ctx,calls}=await open(null,{gate:'allow',proof:true});await p.evaluate(()=>{window.CD_DEMO=false;window.__t.run()});await p.waitForTimeout(700);
 ok('E: an existing confirmed person goes straight in, nothing extra is asked or sent',(await p.evaluate(()=>window.__t.st()))==='ok'&&!calls.some(c=>c.action==='proof'||c.action==='start'));await ctx.close()}
// F the Register page
for(const [dn,o] of [['pc',{viewport:{width:1100,height:900}}],['phone',devices['iPhone 13']]]){
 const ctx=await b.newContext(Object.assign({serviceWorkers:'block'},o));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));let nav='';
 await p.route(/login\.microsoftonline|accounts\.google/,r=>{nav=r.request().url();r.fulfill({body:'ok'})});
 await p.goto('http://localhost:8766/?p=register',{waitUntil:'load'});await p.waitForTimeout(1500);
 const g=await p.evaluate(()=>({fields:document.querySelectorAll('#view input,#mdSign input,.mdl input').length,ms:!!document.getElementById('rgEm'),text:document.body.innerText.replace(/\s+/g,' ').slice(0,2000),over:document.documentElement.scrollWidth>innerWidth+1}));
 ok('F '+dn+': Register asks only for the email address (one field), then Register',g.fields===1&&g.ms&&/Register/.test(g.text),JSON.stringify(g));ok('F '+dn+': fits the screen',!g.over);
 await p.screenshot({path:'full/register-'+dn+'.png'});
 await p.fill('#rgEm','someone@outlook.com');await p.click('#rgNext');await p.waitForTimeout(1500);
 ok('F '+dn+': an Outlook address goes straight to Microsoft sign-in',/login\.microsoftonline/.test(nav),nav.slice(0,60));
 ok('F '+dn+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
