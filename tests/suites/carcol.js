const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2600);const L=mode+': ';
 await p.evaluate(()=>{const t=iso(TODAY);carItems=[{id:'c1',reg:'AB12 CDE',make:'Ford',model:'Focus',mot:addDays(t,-4),tax:addDays(t,9),ins:addDays(t,40),service:addDays(t,150),remDone:{},dvla:{at:Date.now(),colour:'BLUE',year:2018,fuel:'PETROL',taxStatus:'Taxed',motStatus:'Valid'}}];carPageId='c1';view='mycar';render()});await p.waitForTimeout(600);
 const lay=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard')].map(e=>{const r=e.getBoundingClientRect();return [e.querySelector('h3').innerText,Math.round(r.left),Math.round(r.top)]}));
 ok(L+'the car page is one column: About your car, MOT, Road tax, Insurance, Service (no separate Documents section)',JSON.stringify(lay.map(x=>x[0]))==='["About your car","MOT","Road tax","Insurance","Service"]'&&lay.every(x=>x[1]===lay[0][1])&&lay.every((x,i)=>i===0||x[2]>lay[i-1][2]),JSON.stringify(lay));
 const btn=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard')].map(e=>[e.querySelector('h3').innerText,[...e.querySelectorAll('button')].map(x=>x.innerText.trim()).join('|')]));
 ok(L+'MOT, Insurance and Service each have Add document',['MOT','Insurance','Service'].every(h=>/Add document/.test((btn.find(x=>x[0]===h)||[])[1]||'')),JSON.stringify(btn));
 const sug=await p.evaluate(()=>[...document.querySelectorAll('.hsug')].map(e=>({c:e.className,t:e.innerText})));
 ok(L+'an expired MOT gets a solid red suggestion',sug.some(x=>/\bbad\b/.test(x.c)&&/MOT ran out 4 days ago/.test(x.t)),JSON.stringify(sug));
 ok(L+'road tax within 14 days gets a red suggestion',sug.some(x=>/soon/.test(x.c)&&/Road tax is due in 9 days/.test(x.t)),JSON.stringify(sug));
 ok(L+'insurance within 60 days gets an orange suggestion',sug.some(x=>/warn/.test(x.c)&&/Car insurance renews in 40 days/.test(x.t)),JSON.stringify(sug));
 ok(L+'a service more than 60 days away has no suggestion',!sug.some(x=>/Service/.test(x.t)));
 const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:5000}).catch(()=>null),p.evaluate(()=>document.querySelector('[data-cardoc="mot"]').click())]);
 ok(L+'Add document on MOT opens the file chooser',!!fc);
 ok(L+'the colours on the dates match the rules',await p.evaluate(()=>{const col=h=>{const c=[...document.querySelectorAll('.hcard')].find(x=>x.querySelector('h3').innerText===h);const e=c.querySelector('.chip');return e.className.replace('chip ','')};return [col('MOT'),col('Road tax'),col('Insurance'),col('Service')].join(',')==='bad,soon,warn,'}));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
