import {DatabaseSync} from 'node:sqlite';
const sent=[];globalThis.fetch=async(u,o)=>{if(String(u).includes('resend'))sent.push(JSON.parse(o.body));return new Response('{}',{status:200})};
const d=new DatabaseSync(':memory:');
const DB={prepare:q=>{const st=d.prepare(q);return {run:async()=>st.run(),first:async()=>st.get()??null,all:async()=>({results:st.all()}),bind:(...a)=>({run:async()=>st.run(...a),first:async()=>st.get(...a)??null,all:async()=>({results:st.all(...a)})})}}};
const v=await import(new URL('../../functions/api/verify.js', import.meta.url).href);const s=await import(new URL('../../functions/api/signup.js', import.meta.url).href);const au=await import(new URL('../../functions/api/admin/users.js', import.meta.url).href);
const R=[];const t=(n,c,i)=>{R.push(c);console.log(c?'PASS':'FAIL',n,c?'':(i||''))};
const H={Origin:'https://mysimpledesk.co.uk','Sec-Fetch-Site':'same-origin','CF-Connecting-IP':'9.9.9.9','Content-Type':'text/plain'};
const post=(fn,body,ip)=>fn({request:new Request('https://mysimpledesk.co.uk/api/x',{method:'POST',headers:Object.assign({},H,{'CF-Connecting-IP':ip||'9.9.9.9'}),body:JSON.stringify(body)}),env:{DB,RESEND_API_KEY:'k'}});
// 1 register form -> confirmation email -> shows as pending with details
let r=await post(v.onRequestPost,{action:'start',email:'tester@x.com',name:'Tina Tester',mobile:'07700900123',trade:'plumber'});
t('confirmation email request accepted',r.status===200&&sent.length===1);
const list=async()=>{const r=await au.onRequest({request:new Request('https://mysimpledesk.co.uk/api/admin/users',{method:'GET',headers:{'Cf-Access-Jwt-Assertion':'x'}}),env:{DB}});return r};
// the admin handler needs Access JWT; call GET logic via internal import if exposed
const mod=au;console.log('admin exports',Object.keys(mod).join(','));
const row=d.prepare("SELECT name,mobile,trade,first_at FROM verify WHERE email='tester@x.com'").get();
t('registrant details stored with the pending confirmation',row&&row.name==='Tina Tester'&&row.mobile==='07700900123'&&row.trade==='plumber'&&!!row.first_at,JSON.stringify(row));
// pending query the admin page uses
const q="SELECT v.email, v.name, v.mobile, v.trade, v.first_at, v.sent_at, v.sent_n, v.confirmed_at FROM verify v WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.deleted_at IS NULL AND (u.email = v.email OR lower(u.account_email) = v.email)) ORDER BY COALESCE(v.first_at, v.sent_at) DESC LIMIT 200";
let pend=d.prepare(q).all();t('unconfirmed registrant appears in the waiting list',pend.length===1&&pend[0].email==='tester@x.com');
// 2 resend keeps first registered time
const first=row.first_at;d.prepare("UPDATE verify SET sent_at='2020-01-01T00:00:00.000Z' WHERE email='tester@x.com'").run();
await post(v.onRequestPost,{action:'start',email:'tester@x.com',name:'Tina Tester',mobile:'07700900123',trade:'plumber'},'8.8.8.8');
t('pressing send again keeps the original registered time',d.prepare("SELECT first_at FROM verify WHERE email='tester@x.com'").get().first_at===first);
// 3 a returning person (profile already in their drive) is recorded on first visit
r=await post(s.onRequestPost,{event:'seen',name:'Ron Returning',email:'ron@x.com',accountEmail:'ron@x.com',mobile:'07700900456',trade:'Gas engineer',account:'Microsoft'});
const ron=d.prepare("SELECT name,trade,signed_up,first_seen FROM users WHERE email='ron@x.com'").get();
t('returning person with complete details is added by their first visit',!!ron&&ron.name==='Ron Returning',JSON.stringify(ron));
// 4 strays are ignored
r=await post(s.onRequestPost,{event:'seen',email:'stray@x.com',name:'',mobile:'',trade:''});
t('a call without details creates nothing',!d.prepare("SELECT 1 FROM users WHERE email='stray@x.com'").get()&&r.status===200);
r=await post(s.onRequestPost,{event:'seen',email:'half@x.com',name:'Half Done',mobile:'12',trade:'Plumber'});
t('a call with a bad mobile creates nothing',!d.prepare("SELECT 1 FROM users WHERE email='half@x.com'").get());
r=await post(s.onRequestPost,{event:'signup',email:'half2@x.com',name:'Half Done',mobile:'12',trade:'Plumber'});
t('a sign-up with missing details is still refused',r.status===400);
// 5 a normal sign-up removes them from the waiting list
r=await post(s.onRequestPost,{event:'signup',name:'Tina Tester',email:'tester@x.com',accountEmail:'tester@x.com',mobile:'07700900123',trade:'Plumber',account:'Microsoft'},'7.7.7.7');
pend=d.prepare(q).all();t('once they have signed in they leave the waiting list',pend.length===0&&!!d.prepare("SELECT 1 FROM users WHERE email='tester@x.com'").get());
// 6 confirmed leaves list even if never signed in
await post(v.onRequestPost,{action:'start',email:'late@x.com',name:'Larry Late',mobile:'07700900789',trade:'builder'},'6.6.6.6');
d.prepare("UPDATE verify SET confirmed_at='2026-11-20' WHERE email='late@x.com'").run();
console.log(JSON.stringify(d.prepare(q).all()));t('confirmed-but-not-signed-in people stay on the list, marked confirmed',d.prepare(q).all().length===1&&!!d.prepare(q).all()[0].confirmed_at);
// an older registration saved before names were kept
d.prepare("INSERT INTO verify (email, sent_at, confirmed_at) VALUES ('old@x.com','2026-11-18T10:00:00.000Z','2026-11-18T10:05:00.000Z')").run();
t('an older confirmed registration with no name is listed too',d.prepare(q).all().some(r=>r.email==='old@x.com'));
d.prepare("INSERT INTO users (email,name,first_seen) VALUES ('old@x.com','Olly Old','2026-11-18')").run();
t('and leaves the list once they have an entry in Users',!d.prepare(q).all().some(r=>r.email==='old@x.com'));
console.log(R.filter(x=>!x).length?'SOME FAILED':'ALL PASSED',R.length,'checks');
