import {DatabaseSync} from 'node:sqlite';import crypto from 'node:crypto';
const {publicKey,privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});const jwk=publicKey.export({format:'jwk'});jwk.kid='k1';
const sent=[];
globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('discovery/v2.0/keys'))return new Response(JSON.stringify({keys:[jwk]}),{status:200});if(u.includes('resend')){sent.push(JSON.parse(o.body));return new Response('{}',{status:200})}return new Response('{}',{status:404})};
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
const MS_CLIENT='e47f8292-11f2-469c-ad6b-0af918c885e1',MS_ISS='https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad/v2.0';
const jwt=(claims,key=privateKey)=>{const h=b64({alg:'RS256',kid:'k1',typ:'JWT'}),p=b64(Object.assign({iss:MS_ISS,aud:MS_CLIENT,sub:'sub-1',exp:Math.floor(Date.now()/1000)+3600,preferred_username:'acct@outlook.com'},claims));const sg=crypto.sign('RSA-SHA256',Buffer.from(h+'.'+p),key).toString('base64url');return h+'.'+p+'.'+sg};
const d=new DatabaseSync(':memory:');
const DB={prepare:q=>{const st=d.prepare(q);return {run:async()=>st.run(),first:async()=>st.get()??null,all:async()=>({results:st.all()}),bind:(...a)=>({run:async()=>st.run(...a),first:async()=>st.get(...a)??null,all:async()=>({results:st.all(...a)})})}}};
const store=new Map();
const RECEIPTS={put:async(k,b)=>{store.set(k,b)},get:async k=>store.has(k)?{body:new Blob([store.get(k)]).stream()}:null,delete:async k=>{store.delete(k)}};
const env={DB,RECEIPTS,RESEND_API_KEY:'x'};
const L=await import(new URL('../../functions/api/receipt-link.js', import.meta.url).href);
const U=await import(new URL('../../functions/api/receipt.js', import.meta.url).href);
const LS=await import(new URL('../../functions/api/receipts/index.js', import.meta.url).href);
const INFO=await import(new URL('../../functions/api/receipt-info.js', import.meta.url).href);
const ID=await import(new URL('../../functions/api/receipts/[id].js', import.meta.url).href);
const H={Origin:'https://mysimpledesk.co.uk','Sec-Fetch-Site':'same-origin'};let ipn=10;
const ip=()=>({'CF-Connecting-IP':'6.6.6.'+(ipn++)});
const link=(body,idt,hd)=>L.onRequestPost({env,request:new Request('https://mysimpledesk.co.uk/api/receipt-link',{method:'POST',headers:Object.assign({},H,ip(),idt?{Authorization:'Bearer '+idt}:{},hd||{}),body:JSON.stringify(body)})});
const pdf=(n=1,extra='')=>new Blob([Buffer.from('%PDF-1.4\n'+'x'.repeat(300)+extra+'\n%%EOF\n')],{type:'application/pdf'});
const up=(fields,hd,ipaddr)=>{const fd=new FormData();for(const [k,v] of Object.entries(fields)){if(v instanceof Blob)fd.append(k,v,'receipts.pdf');else fd.append(k,v)}return U.onRequestPost({env,request:new Request('https://mysimpledesk.co.uk/api/receipt',{method:'POST',headers:Object.assign({},H,ipaddr||ip(),hd||{}),body:fd})})};
const list=idt=>LS.onRequestGet({env,request:new Request('https://mysimpledesk.co.uk/api/receipts',{headers:idt?{Authorization:'Bearer '+idt}:{}})});
const one=(id,idt,method)=>ID.onRequest({env,params:{id},request:new Request('https://mysimpledesk.co.uk/api/receipts/'+id,{method:method||'GET',headers:idt?{Authorization:'Bearer '+idt}:{}})});
const R=[];const t=(n,c,i)=>{R.push(c);console.log(c?'PASS':'FAIL',n,c?'':(i||''))};
const TOK='0123456789abcdef0123456789abcdef',TOK2='fedcba9876543210fedcba9876543210';
// ---- links
let r=await link({t:TOK,label:'Asim',action:'add'});t('a link cannot be registered without proof of sign-in',r.status===401);
r=await link({t:TOK,label:'Asim',action:'add'},jwt({},crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey));t('a proof signed with the wrong key is refused',r.status===401);
r=await link({t:'short',label:'x',action:'add'},jwt({}));t('a code that is too short is refused',r.status===400);
r=await link({t:TOK,label:'Asim',action:'add'},jwt({}),{Origin:'https://evil.example'});t('another website cannot register a link',r.status===403);
r=await link({t:TOK,label:'Asim',action:'add'},jwt({}));t('a signed-in accountant registers a link',r.status===200&&!!d.prepare('SELECT 1 FROM rcpt_links WHERE token=?').get(TOK));
r=await link({t:TOK,label:'Asim',action:'add'},jwt({sub:'someone-else',preferred_username:'o@outlook.com'}));t('another accountant cannot take over the same code',r.status===409);
// ---- uploads
r=await up({t:TOK,pages:'2',note:'Fuel for March',file:pdf()});let j=await r.json();t('a client sends a PDF with the private code',r.status===200&&j.ok);
t('the PDF is held and a row says who it is for',store.size===1&&d.prepare('SELECT COUNT(*) n FROM rcpt_files WHERE owner=?').get('sub-1').n===1);
t('the accountant got one email naming the client',sent.length===1&&sent[0].to[0]==='acct@outlook.com'&&/Asim sent you documents/.test(sent[0].subject));
r=await up({t:TOK,pages:'1',file:pdf()});t('a second upload is accepted',r.status===200);
t('but not a second email within the hour',sent.length===1);
r=await up({t:TOK2,pages:'1',file:pdf()});t('a made-up code is refused (404)',r.status===404);
r=await up({t:TOK,pages:'1',file:new Blob([Buffer.from('MZ'+'x'.repeat(400))])});t('a file that is not a PDF is refused',r.status===400);
r=await up({t:TOK,pages:'1',file:new Blob([Buffer.from('%PDF-1.4\n'+'x'.repeat(5*1024*1024))])},{ 'Content-Length':String(1024)});t('a file over 4 MB is refused',r.status===413);
r=await up({t:TOK,pages:'99',file:pdf()});t('too many pages is refused',r.status===400);
r=await up({t:TOK,pages:'1'});t('no file is refused',r.status===400);
r=await up({t:TOK,pages:'1',file:pdf()},{Origin:'https://evil.example'});t('another website cannot upload',r.status===403);
t('none of those refusals stored anything',d.prepare('SELECT COUNT(*) n FROM rcpt_files').get().n===2&&store.size===2);
// ---- the accountant collects
r=await list();t('listing needs proof of sign-in',r.status===401);
r=await list(jwt({sub:'sub-2',preferred_username:'b@outlook.com'}));j=await r.json();t('another accountant sees none of these',r.status===200&&j.items.length===0);
r=await list(jwt({}));j=await r.json();t('the accountant sees their two, with the client name and note',j.items.length===2&&j.items[0].label==='Asim'&&j.items.some(x=>x.note==='Fuel for March'&&x.pages===2),JSON.stringify(j));
const id=j.items[0].id;
r=await one(id,jwt({sub:'sub-2',preferred_username:'b@outlook.com'}));t('another accountant cannot download it',r.status===404);
r=await one(id);t('downloading needs proof of sign-in',r.status===401);
r=await one(id,jwt({}));const body=Buffer.from(await r.arrayBuffer());t('the accountant downloads the PDF',r.status===200&&r.headers.get('Content-Type')==='application/pdf'&&body.slice(0,5).toString()==='%PDF-');
r=await one(id,jwt({}),'DELETE');t('once saved, it is deleted from our server',r.status===200&&store.size===1&&!d.prepare('SELECT 1 FROM rcpt_files WHERE id=?').get(id));
{const real=RECEIPTS.delete;RECEIPTS.delete=async()=>{throw new Error('r2 down')};const left=store.size;
const id2=d.prepare('SELECT id FROM rcpt_files').get().id;r=await one(id2,jwt({}),'DELETE');
t('if the file cannot be deleted, the record is kept and the owner is told to try again',r.status===502&&store.size===left&&!!d.prepare('SELECT 1 FROM rcpt_files WHERE id=?').get(id2));RECEIPTS.delete=real;}
r=await one('../../x',jwt({}));t('a made-up file name is refused',r.status===404);
// ---- revoke and expiry
r=await link({t:TOK,action:'revoke'},jwt({}));t('revoking a link works',r.status===200);
r=await up({t:TOK,pages:'1',file:pdf()});t('a revoked link is refused (410)',r.status===410);
await link({t:TOK2,label:'Bea',action:'add'},jwt({}));d.prepare('UPDATE rcpt_links SET expires=? WHERE token=?').run(Date.now()-1000,TOK2);
r=await up({t:TOK2,pages:'1',file:pdf()});t('an expired link is refused (410)',r.status===410);
// ---- limits
const T3='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';await link({t:T3,label:'Cy',action:'add'},jwt({}));let last=200;
for(let i=0;i<32&&last===200;i++){const rr=await up({t:T3,pages:'1',file:pdf()});last=rr.status}
t('one link cannot send more than 30 files a day',last===429);
// ---- short links: the page asks who a code is for
const info=(c,hd)=>INFO.onRequestGet({env,request:new Request('https://mysimpledesk.co.uk/api/receipt-info?t='+c,{headers:Object.assign({},ip(),hd||{})})});
const SH='k3pqx9abcd4h';
r=await link({t:SH,label:'Asim',b:'Raza Accountants',action:'add'},jwt({}));t('a short 12-character code can be registered',r.status===200);
r=await info(SH);let jj=await r.json();t('the page gets only the business name and first name for a short code',r.status===200&&jj.b==='Raza Accountants'&&jj.c==='Asim'&&Object.keys(jj).sort().join()==='b,c,ok',JSON.stringify(jj));
r=await info('zzzzzzzzzzzz');t('an unknown code is 404',r.status===404);
r=await info('x');t('a code that is too short is 404',r.status===404);
r=await up({t:SH,pages:'1',file:pdf()});t('a short code can send a file',r.status===200);
await link({t:SH,label:'Asim',action:'revoke'},jwt({}));r=await info(SH);t('a switched-off short code is 410',r.status===410);
// ---- old files go
{const real=RECEIPTS.delete;RECEIPTS.delete=async()=>{throw new Error('r2 down')};d.prepare('UPDATE rcpt_files SET created=? WHERE owner=?').run(Date.now()-40*864e5,'sub-1');
await U.sweep(env,Date.now());t('an expired file that could not be deleted keeps its record, so the next sweep tries again',d.prepare('SELECT COUNT(*) n FROM rcpt_files').get().n>=1);RECEIPTS.delete=real;}
d.prepare('UPDATE rcpt_files SET created=? WHERE owner=?').run(Date.now()-40*864e5,'sub-1');
await U.sweep(env,Date.now());t('files older than 30 days are deleted',d.prepare('SELECT COUNT(*) n FROM rcpt_files').get().n===0&&store.size===0,String(store.size));
console.log(R.filter(x=>!x).length?'SOME FAILED':'ALL PASSED',R.length,'checks');
