const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1200,height:900}],['phone',{width:390,height:800}]]){
 for(const scn of ['notverified','nokey','ok']){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  const posts=[];
  await p.route('**/api/admin/users**',r=>{const u=new URL(r.request().url());
   if(u.searchParams.get('mailcheck')==='1')return r.fulfill({contentType:'application/json',body:JSON.stringify({owner_email_set:scn!=='nokey',owner_email:scn==='nokey'?'':'b***@gmail.com',resend_key_set:scn!=='nokey',from:'MySimpleDesk <support@mysimpledesk.co.uk>',log:[{at:new Date().toISOString(),kind:'new',ok:scn==='ok'?1:0,status:scn==='ok'?200:403,note:scn==='notverified'?'domain not verified':''}]})});
   if(u.searchParams.get('testmail')==='1'){posts.push('test');return r.fulfill({contentType:'application/json',body:JSON.stringify(scn==='ok'?{ok:true,status:200,note:''}:scn==='nokey'?{ok:false,status:0,note:'RESEND_API_KEY is not set'}:{ok:false,status:403,note:'The mysimpledesk.co.uk domain is not verified.'})})}
   r.fulfill({contentType:'application/json',body:JSON.stringify({users:[],deleted:[],pending:[],hardened:true})})});
  await p.goto('http://localhost:8766/admin/index.html');await p.waitForTimeout(700);
  await p.click('#mailbox summary');await p.click('#mcCheck');await p.waitForTimeout(700);
  const t=await p.evaluate(()=>document.getElementById('mcOut').innerText.replace(/\s+/g,' '));
  const want={notverified:/not sent.*sending domain is not verified.*Domains/,nokey:/Resend key is not set/,ok:/Test: sent/}[scn];
  ok(mode+': '+scn+': the panel says it in plain words',want.test(t)&&posts.length===1,t.slice(0,220));
  if(scn==='notverified')ok(mode+': it shows where it sends, where from, and the last results',/b\*\*\*@gmail\.com/.test(t)&&/support@mysimpledesk\.co\.uk/.test(t)&&/Last results/.test(t));
  ok(mode+': '+scn+': no sideways scroll, no script errors',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)&&er.length===0,er.join('|'));
  if(scn==='notverified'&&process.env.ADSHOT)await p.screenshot({path:process.env.ADSHOT+'-'+mode+'.png'});
  await ctx.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
