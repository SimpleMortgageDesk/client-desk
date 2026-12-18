const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 for(const tr of ['gas','landlord','general']){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2600);const L=mode+' '+tr+': ';
  await p.evaluate(()=>{const t=iso(TODAY);HOME=Object.assign({},HOME,{addr1:'9 Home Close',postcode:'AB1 2CD',dealEnd:addDays(t,25),insRenewal:addDays(t,-5),energyEnd:addDays(t,70),boilerDue:addDays(t,10),files:[]});view='myhome';render()});await p.waitForTimeout(600);
  const lay=await p.evaluate(()=>{const c=[...document.querySelectorAll('.homegrid .hcard')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]});return c});
  ok(L+'the sections are stacked in one column',lay.length>=5&&lay.every(x=>x[0]===lay[0][0])&&lay.every((x,i)=>i===0||x[1]>lay[i-1][1]),JSON.stringify(lay));
  const btns=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard')].map(e=>({t:e.querySelector('h3').innerText,b:[...e.querySelectorAll('button')].map(x=>x.innerText.trim())})));
  ok(L+'every section has an add button (the Budget planner has its own Plan my budget button)',btns.every(x=>x.b.some(y=>/Add|Plan my budget|Open/.test(y))),JSON.stringify(btns));
  ok(L+'the colours follow the rules: orange within 60 days, red within 14, solid red once expired, nothing beyond 60',await p.evaluate(()=>[etone(addDays(iso(TODAY),61)),etone(addDays(iso(TODAY),60)),etone(addDays(iso(TODAY),15)),etone(addDays(iso(TODAY),14)),etone(addDays(iso(TODAY),0)),etone(addDays(iso(TODAY),-1))].join(',')===',warn,warn,soon,soon,bad'));
  const sug=await p.evaluate(()=>[...document.querySelectorAll('.hsug')].map(e=>({c:e.className,t:e.innerText})));
  ok(L+'a date within 60 days gets an orange suggestion, an expired one a solid red suggestion, and one beyond 60 days none',sug.some(x=>/warn/.test(x.c)&&/Mortgage deal ends in 25 days/.test(x.t))&&sug.some(x=>/\bbad\b/.test(x.c)&&/renewal date passed 5 days ago/.test(x.t))&&sug.some(x=>/soon|warn/.test(x.c)&&/Boiler service is due in 10 days/.test(x.t))&&!sug.some(x=>/Energy deal/.test(x.t)),JSON.stringify(sug));
  const bg=await p.evaluate(()=>{const e=document.querySelector('.hsug.bad');return e&&getComputedStyle(e).backgroundColor});
  ok(L+'an expired suggestion has a red fill',bg==='rgb(198, 40, 40)',bg);
  const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:5000}).catch(()=>null),p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Mortgage').click()})]);
  ok(L+'Add document on Mortgage opens the file chooser straight away',!!fc);
  await p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Insurance and bills').click()});await p.waitForTimeout(400);
  const ask=await p.evaluate(()=>{const a=document.getElementById('docAsk');return a?a.innerText:''});
  ok(L+'Add document on Insurance and bills asks which kind first',/Home insurance certificate/.test(ask)&&/Energy contract/.test(ask),ask);
  await p.evaluate(()=>{const a=document.getElementById('docAsk');a&&a.remove()});
  await p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Safety and upkeep').click()});await p.waitForTimeout(400);
  ok(L+'Add document on Safety and upkeep asks boiler or electrical',await p.evaluate(()=>/Boiler service record/.test(document.getElementById('docAsk').innerText)&&/Electrical \(EICR\) report/.test(document.getElementById('docAsk').innerText)));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
