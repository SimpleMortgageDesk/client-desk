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

const env={DB};
const S=await import(new URL('../../functions/api/diary-share.js', import.meta.url).href);
const V=await import(new URL('../../functions/api/diary-view.js', import.meta.url).href);
const B=await import(new URL('../../functions/api/diary-book.js', import.meta.url).href);
const H={Origin:'https://mysimpledesk.co.uk','Sec-Fetch-Site':'same-origin'};let ipn=10;
const ip=()=>({'CF-Connecting-IP':'7.7.7.'+(ipn++)});
const post=(M,path,body,idt,hd)=>M.onRequestPost({env,request:new Request('https://mysimpledesk.co.uk/api/'+path,{method:'POST',headers:Object.assign({},H,ip(),idt?{Authorization:'Bearer '+idt}:{},hd||{}),body:JSON.stringify(body)})});
const share=(b,idt,hd)=>post(S,'diary-share',b,idt,hd),view=(b,hd)=>post(V,'diary-view',b,null,hd),book=(b,hd)=>post(B,'diary-book',b,null,hd);
const R=[];const t=(n,c,i)=>{R.push(c);console.log(c?'PASS':'FAIL',n,c?'':(i||''))};
const today=S.localNow('Europe/London',Date.now()).d,tmr=S.addDays(today,1),day3=S.addDays(today,3),far=S.addDays(today,40);
const hours={};for(let w=0;w<7;w++)hours[w]=[540,1020];
const snap={biz:'Test Mortgages',tz:'Europe/London',slot:30,notice:2,horizon:28,hours,busy:[{d:tmr,s:600,e:660}]};
const TOK='abcdefghjk23',TOK2='mnpqrstuvw45',PIN='123456',BLOB='QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo';
// ---- the owner sets things up
let r=await share({action:'add',t:TOK,label:'Sam',pin:PIN});t('adding a member needs proof of sign-in',r.status===401);
r=await share({action:'add',t:TOK,label:'Sam',pin:PIN},jwt({}),{Origin:'https://evil.example'});t('another website cannot add a member',r.status===403);
r=await share({action:'add',t:'x',label:'Sam',pin:PIN},jwt({}));t('a short link code is refused',r.status===400);
r=await share({action:'add',t:TOK,label:'Sam',pin:'12'},jwt({}));t('a code that is not 6 digits is refused',r.status===400);
r=await share({action:'add',t:TOK,label:'Sam',pin:PIN},jwt({}));t('the owner adds a member',r.status===200&&!!d.prepare('SELECT 1 FROM dsh_members WHERE token=?').get(TOK));
t('the 6-digit code is stored only as a hash',!JSON.stringify(d.prepare('SELECT * FROM dsh_members').all()).includes(PIN));
r=await share({action:'add',t:TOK,label:'Sam',pin:PIN},jwt({sub:'someone-else',preferred_username:'o@outlook.com'}));t('another owner cannot take over the same link',r.status===409);
r=await view({t:TOK,pin:PIN});t('before the diary is published the member is told it is not ready',r.status===404);
r=await share({action:'publish',snap},jwt({}));t('the owner publishes the busy times',r.status===200);
r=await share({action:'publish',snap:{...snap,horizon:183}},jwt({}));t('a diary can be shared 6 months ahead',r.status===200&&JSON.parse(d.prepare('SELECT body FROM dsh_snap').get().body).horizon===183);
r=await share({action:'publish',snap:{...snap,horizon:400}},jwt({}));t('more than 6 months is not accepted as asked',r.status===200&&JSON.parse(d.prepare('SELECT body FROM dsh_snap').get().body).horizon===92);
r=await share({action:'publish',snap},jwt({}));
r=await share({action:'publish',snap:{hours:'x'}},jwt({}));t('rubbish is cleaned, not stored raw',r.status===200);
r=await share({action:'publish',snap},jwt({}));
// ---- the member looks
r=await view({t:TOK,pin:'000000'});t('a wrong code is refused',r.status===403);
r=await view({t:TOK2,pin:PIN});t('an unknown link is refused the same way',r.status===403);
r=await view({t:TOK,pin:PIN},{Origin:'https://evil.example'});t('another website cannot look',r.status===403);
r=await view({t:TOK,pin:PIN});let j=await r.json();t('the right code shows the hours and busy times',r.status===200&&j.biz==='Test Mortgages'&&j.busy.some(b=>b.d===tmr&&b.s===600)&&j.label==='Sam'&&j.hours['1'][0]===540);
t('only times are sent (no names or titles)',!JSON.stringify(j).match(/title|name|client|note/i));
// ---- a link made without a 6-digit code opens with the private link alone
const TOK3='qrstuvwxyz67';
r=await share({action:'add',t:TOK3,label:'Pat',pin:''},jwt({}));t('the owner can give access with no code',r.status===200&&d.prepare('SELECT pin_hash FROM dsh_members WHERE token=?').get(TOK3).pin_hash==='');
r=await share({action:'add',t:'qrstuvwxy678',label:'Bad',pin:'12'},jwt({}));t('a code that is not 6 digits is still refused',r.status===400);
r=await view({t:TOK3});t('a link with no code opens without one',r.status===200);
r=await view({t:TOK3,pin:'123456'});t('and still opens if a code is sent',r.status===200);
r=await view({t:TOK});t('a link that needs a code is still refused without it',r.status===403);
r=await view({t:'unknownlink12'});t('an unknown link is refused',r.status===403);
r=await share({action:'revoke',t:TOK3},jwt({}));r=await view({t:TOK3});t('a revoked link with no code stops working',r.status===403);
d.prepare('DELETE FROM dsh_members WHERE token=?').run(TOK3);
// ---- days that differ from the usual week
r=await share({action:'publish',snap:{...snap,days:{[day3]:[],[tmr]:[660,720],'junk':[],[far]:[700,600]}}},jwt({}));t('the owner publishes a closed day and a day with its own hours',r.status===200);
r=await view({t:TOK,pin:PIN});j=await r.json();t('the member is sent the different days, and rubbish is dropped',r.status===200&&Array.isArray(j.days[day3])&&j.days[day3].length===0&&j.days[tmr][0]===660&&!('junk' in j.days)&&!(far in j.days),JSON.stringify(j.days));
const bk0=(o)=>book(Object.assign({t:TOK,pin:PIN,d:tmr,s:540,e:570,blob:BLOB},o));
r=await bk0({d:day3,s:600,e:630});t('a closed day cannot be booked',r.status===409);
r=await bk0({d:tmr,s:540,e:570});t('a time outside the day’s own hours cannot be booked',r.status===409);
r=await bk0({d:tmr,s:660,e:690});j=await r.json();t('a time inside the day’s own hours can be booked',r.status===200&&j.ok);
d.prepare('DELETE FROM dsh_book').run();
r=await share({action:'publish',snap},jwt({}));t('the usual week is restored',r.status===200);
// ---- the member books
const bk=(o)=>book(Object.assign({t:TOK,pin:PIN,d:tmr,s:540,e:570,blob:BLOB},o));
r=await bk({});j=await r.json();t('a free slot is booked',r.status===200&&j.ok&&d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n===1);
r=await bk({s:540,e:570});t('the same slot cannot be booked twice',r.status===409);
r=await bk({s:555,e:585});t('an overlapping slot is refused',r.status===409);
r=await bk({s:600,e:630});t('a slot the owner already has is refused',r.status===409);
// two people at the same moment: the second one's checks saw an empty list (as if the first booking had not landed yet), but the booking itself must still be refused
{const orig=DB.prepare;DB.prepare=q=>/SELECT d, s, e FROM dsh_book/.test(q)?{bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})})}:orig(q);
const n0=d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n;r=await bk({s:540,e:570});DB.prepare=orig;
t('a booking that slipped past the checks at the same moment is still refused',r.status===409&&d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n===n0);}
const badDay=S.addDays(today,1).slice(0,5)+'02-31';r=await bk({d:badDay,s:600,e:630});t('a date that is not on the calendar (31 February) is refused',r.status===400);
r=await bk({s:480,e:510});t('a time before opening hours is refused',r.status===409);
r=await bk({s:990,e:1050});t('a time that ends after closing is refused',r.status===409);
r=await bk({d:far,s:600,e:630});t('a date too far ahead is refused',r.status===409);
r=await bk({d:S.addDays(today,-1),s:600,e:630});t('a date in the past is refused',r.status===409);
r=await bk({s:601,e:630});t('odd minutes are refused',r.status===400);
r=await bk({s:700,e:705});t('a booking under 15 minutes is refused',r.status===400);
r=await bk({s:700,e:1000});t('a booking over 4 hours is refused',r.status===400);
r=await bk({s:700,e:730,blob:'<script>'});t('a blob that is not locked text is refused',r.status===400);
r=await bk({s:700,e:730,pin:'999999'});t('booking with a wrong code is refused',r.status===403);
r=await bk({d:day3,s:660,e:720});t('a longer booking is accepted',r.status===200);
t('nothing readable is stored about the booking',!JSON.stringify(d.prepare('SELECT * FROM dsh_book').all()).match(/sam@|phone|Smith/i));
r=await view({t:TOK,pin:PIN});j=await r.json();t('waiting bookings block their times for the next member',j.busy.some(b=>b.d===day3&&b.s===660&&b.e===720));
// ---- lock after wrong tries
for(let i=0;i<6;i++)await view({t:TOK,pin:'111111'});
r=await view({t:TOK,pin:PIN});t('after 6 wrong tries even the right code is locked for a while (429)',r.status===429);
d.prepare('UPDATE dsh_members SET locked_until=0 WHERE token=?').run(TOK);
r=await view({t:TOK,pin:PIN});t('the lock ends',r.status===200);
// ---- the owner collects
r=await share({action:'pull'});t('collecting needs proof of sign-in',r.status===401);
r=await share({action:'pull'},jwt({sub:'sub-2',preferred_username:'b@outlook.com'}));j=await r.json();t('another owner collects nothing',j.items.length===0);
r=await share({action:'pull'},jwt({}));j=await r.json();t('the owner collects the two bookings, with who booked them',j.items.length===2&&j.items[0].label==='Sam'&&j.items.some(x=>x.d===day3&&x.s===660)&&j.items[0].blob===BLOB);
const ids=j.items.map(x=>x.id);
r=await share({action:'ack',ids:[ids[0]]},jwt({sub:'sub-2',preferred_username:'b@outlook.com'}));t('another owner cannot delete them',d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n===2);
r=await share({action:'ack',ids},jwt({}));t('once saved in the owner app they are deleted here',d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n===0);
// ---- today's notice, revoke
const nowM=S.localNow('Europe/London',Date.now()).m,soonS=Math.min(1410,Math.ceil((nowM+30)/5)*5);
r=await bk({d:today,s:soonS,e:soonS+30});t('a time inside the notice period today is refused or closed',r.status===409);
r=await share({action:'revoke',t:TOK},jwt({sub:'sub-2',preferred_username:'b@outlook.com'}));r=await view({t:TOK,pin:PIN});t('another owner cannot revoke it',r.status===200);
r=await share({action:'revoke',t:TOK},jwt({}));r=await view({t:TOK,pin:PIN});t('a revoked link no longer works',r.status===403);
r=await bk({s:700,e:730});t('a revoked link cannot book',r.status===403);
// ---- old bookings go
await share({action:'add',t:TOK2,label:'Bea',pin:PIN},jwt({}));await book({t:TOK2,pin:PIN,d:day3,s:780,e:810,blob:BLOB});
d.prepare('UPDATE dsh_book SET created=?').run(Date.now()-40*864e5);await S.sweep(env,Date.now());t('bookings never collected are deleted after 30 days',d.prepare('SELECT COUNT(*) n FROM dsh_book').get().n===0);
console.log(R.filter(x=>!x).length?'SOME FAILED':'ALL PASSED',R.length,'checks');
