import {DatabaseSync} from 'node:sqlite';import crypto from 'node:crypto';
const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});const jwk=publicKey.export({format:'jwk'});jwk.kid='k1';
const sent=[];
globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('discovery/v2.0/keys'))return new Response(JSON.stringify({keys:[jwk]}),{status:200});if(u.includes('resend')){sent.push(JSON.parse(o.body));return new Response('{}',{status:200})}return new Response('{}',{status:200})};
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
const MS_CLIENT='e47f8292-11f2-469c-ad6b-0af918c885e1',MS_ISS='https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad/v2.0';
const jwt=(claims,key=privateKey)=>{const h=b64({alg:'RS256',kid:'k1',typ:'JWT'}),p=b64(Object.assign({iss:MS_ISS,aud:MS_CLIENT,sub:'sub-1',exp:Math.floor(Date.now()/1000)+3600,preferred_username:'new.person@outlook.com'},claims));const sig=crypto.sign('RSA-SHA256',Buffer.from(h+'.'+p),key).toString('base64url');return h+'.'+p+'.'+sig};
const d=new DatabaseSync(':memory:');
const DB={prepare:q=>{const st=d.prepare(q);return {run:async()=>st.run(),first:async()=>st.get()??null,all:async()=>({results:st.all()}),bind:(...a)=>({run:async()=>st.run(...a),first:async()=>st.get(...a)??null,all:async()=>({results:st.all(...a)})})}}};
const v=await import(new URL('../../functions/api/verify.js', import.meta.url).href);
const H={Origin:'https://mysimpledesk.co.uk','Sec-Fetch-Site':'same-origin','Content-Type':'text/plain'};let ipn=10;
const post=(body)=>v.onRequestPost({request:new Request('https://mysimpledesk.co.uk/api/verify',{method:'POST',headers:Object.assign({},H,{'CF-Connecting-IP':'5.5.5.'+(ipn++)}),body:JSON.stringify(body)}),env:{DB,RESEND_API_KEY:'k'}});
const R=[];const t=(n,c,i)=>{R.push(c);console.log(c?'PASS':'FAIL',n,c?'':(i||''))};
const E='new.person@outlook.com';
let r=await post({action:'proof',email:E,idt:jwt({}),name:'Nina New',mobile:'07700900123',trade:'plumber'});let j=await r.json();
t('a genuine Microsoft proof for that address confirms it at once',r.status===200&&j.status==='confirmed',JSON.stringify(j));
const row=d.prepare('SELECT * FROM verify WHERE email=?').get(E);
t('it is recorded as confirmed with their details, and no email link is pending',!!row.confirmed_at&&row.name==='Nina New'&&row.mobile==='07700900123'&&row.trade==='plumber'&&row.token_hash==null,JSON.stringify(row));
t('the welcome email went out once, addressed by first name',sent.length===1&&sent[0].to[0]===E&&/Hello Nina,/.test(sent[0].html));
r=await post({action:'proof',email:E,idt:jwt({}),name:'Nina New',mobile:'07700900123',trade:'plumber'});
t('asking again does not send a second welcome',sent.length===1&&(await r.json()).status==='confirmed');
// status now allows them
r=await post({action:'status',email:E});j=await r.json();t('the gate now lets them in',j.gate==='allow'&&j.status==='confirmed',JSON.stringify(j));
// attacks
r=await post({action:'proof',email:'victim@outlook.com',idt:jwt({})});t('a proof for a different address is refused',r.status===403);
r=await post({action:'proof',email:E});t('no proof is refused',r.status===403);
r=await post({action:'proof',email:'other@outlook.com',idt:jwt({preferred_username:'other@outlook.com'},crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey)});t('a proof signed with the wrong key is refused',r.status===403);
r=await post({action:'proof',email:'other@outlook.com',idt:jwt({preferred_username:'other@outlook.com',exp:Math.floor(Date.now()/1000)-60})});t('an expired proof is refused',r.status===403);
r=await post({action:'proof',email:'other@outlook.com',idt:jwt({preferred_username:'other@outlook.com',aud:'someone-elses-app'})});t('a proof made for another app is refused',r.status===403);
r=await post({action:'proof',email:'other@outlook.com',idt:jwt({preferred_username:'other@outlook.com',iss:'https://evil.example/v2.0'})});t('a proof from the wrong issuer is refused',r.status===403);
t('none of those refused attempts confirmed anything',!d.prepare("SELECT 1 FROM verify WHERE email IN ('victim@outlook.com','other@outlook.com')").get());
// an address waiting on the old email link is confirmed by proof
await post({action:'start',email:'wait@outlook.com',name:'Wally Wait',mobile:'07700900456',trade:'builder'});
t('an address waiting on an email link is not yet confirmed',!d.prepare("SELECT confirmed_at FROM verify WHERE email='wait@outlook.com'").get().confirmed_at);
r=await post({action:'proof',email:'wait@outlook.com',idt:jwt({preferred_username:'wait@outlook.com'}),name:'Wally Wait'});
t('signing in with that address confirms it without the link',(await r.json()).status==='confirmed'&&!!d.prepare("SELECT confirmed_at FROM verify WHERE email='wait@outlook.com'").get().confirmed_at);
console.log(R.filter(x=>!x).length?'SOME FAILED':'ALL PASSED',R.length,'checks');
