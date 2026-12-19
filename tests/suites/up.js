const {chromium,devices}=require('playwright');const R=[];const ok=(n,v,i)=>R.push([v?'PASS':'FAIL',n,i||'']);
const IDS=['landlord','both','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','mortgage','general'];
(async()=>{const b=await chromium.launch();
for(const [label,opts] of [['COMPUTER',{viewport:{width:1280,height:900}}],['PHONE',devices['iPhone 13']]]){
for(const id of IDS){const tag=id+'/'+label;const p=await (await b.newContext(Object.assign({serviceWorkers:'block'},opts))).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2300);
// the calendar page: Appointments tab if the trade has one, otherwise the Calendar page
const v=await p.evaluate(()=>{const has=s=>[...document.querySelectorAll('button[data-v="'+s+'"]')].length>0;return has('appointments')?'appointments':'tasks'});
await p.evaluate(v=>{const el=[...document.querySelectorAll('button[data-v="'+v+'"]')].find(x=>x.offsetParent!==null||x.closest('#mnuPanel'));el.click()},v);await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const up=document.querySelector('.apup'),g=document.querySelector('.apgrid');if(!up||!g)return null;const a=up.getBoundingClientRect(),b2=g.getBoundingClientRect();return {above:a.bottom<=b2.top+2,n:up.querySelectorAll('.apc').length,w:Math.round(a.width),vw:document.querySelector('#view').getBoundingClientRect().width,count:up.innerText.replace(/\s+/g,' ').slice(0,60),rightCol:[...document.querySelectorAll('.apwrap > div')].slice(-1)[0].innerText.includes('Coming up')}});
ok(tag+' Coming up is above the calendar grid',!!r&&r.above&&!r.rightCol,JSON.stringify(r));
ok(tag+' shows upcoming appointments',!!r&&r.n>=1,r&&r.count);
ok(tag+' no script errors / no sideways scroll',er.length===0&&!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),er.join('|'));
if(id==='gas'&&label==='COMPUTER')await p.screenshot({path:'up-gas.png'});if(id==='landlord'&&label==='PHONE')await p.screenshot({path:'up-landlord-phone.png'});
await p.close()}}
await b.close();const f=R.filter(r=>r[0]==='FAIL');console.log(R.length+' checks, '+f.length+' failed');R.forEach(r=>{if(r[0]==='FAIL')console.log(r[0],r[1],r[2])})})()
