const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 for(const tr of ['gas','landlord','general']){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2600);const L=mode+' '+tr+': ';
  await p.evaluate(()=>{const t=iso(TODAY);HOME=Object.assign({},HOME,{addr1:'9 Home Close',postcode:'AB1 2CD',dealEnd:addDays(t,25),insRenewal:addDays(t,-5),energyEnd:addDays(t,70),phoneEnd:addDays(t,30),bbandEnd:addDays(t,-2),boilerDue:addDays(t,10),files:[{id:'f1',k:'mortgage',name:'Mortgage offer.pdf',url:'#',fid:'x1',at:Date.now()},{id:'f2',k:'broadband',name:'Broadband contract.pdf',url:'#',fid:'x2',at:Date.now()}]});view='myhome';render()});await p.waitForTimeout(600);
  const lay=await p.evaluate(()=>{const c=[...document.querySelectorAll('.homegrid .hcard')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]});return c});
  ok(L+'the sections are stacked in one column',lay.length>=6&&lay.every(x=>x[0]===lay[0][0])&&lay.every((x,i)=>i===0||x[1]>lay[i-1][1]),JSON.stringify(lay));
  const btns=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard')].map(e=>({t:e.querySelector('h3').innerText,b:[...e.querySelectorAll('button')].map(x=>x.innerText.trim())})));
  ok(L+'every section has an add button',btns.every(x=>x.b.some(y=>/Add/.test(y))),JSON.stringify(btns));
  ok(L+'there is no separate Documents section, and the Budget planner is not a card here',!btns.some(x=>x.t==='Documents'||x.t==='Budget planner'),JSON.stringify(btns.map(x=>x.t)));
  ok(L+'there is a section for Gas / Electricity and Phone, Broadband',btns.some(x=>x.t==='Gas / Electricity and Phone, Broadband'));
  const sd=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard')].filter(c=>c.querySelector('.secdocs')).map(c=>c.querySelector('h3').innerText));
  ok(L+'each section lists its own documents',sd.length>=5,JSON.stringify(sd));
  const mort=await p.evaluate(()=>{const c=[...document.querySelectorAll('.homegrid .hcard')].find(c=>c.querySelector('h3').innerText==='Mortgage');return [...c.querySelectorAll('.secdocs button')].map(b=>b.innerText.trim())+'|'+c.querySelector('.secdocs').innerText});
  ok(L+'a saved document has Share, Download and Delete',/Share,Download,Delete/.test(mort)&&/Mortgage offer\.pdf/.test(mort),mort);
  const cols=await p.evaluate(()=>[...document.querySelectorAll('.homegrid .hcard.hc')].map(c=>getComputedStyle(c).backgroundColor));
  ok(L+'every section has its own light colour',cols.length>=6&&new Set(cols).size===cols.length,JSON.stringify(cols));
  const sg=await p.evaluate(()=>[...document.querySelectorAll('.hsug')].map(e=>e.innerText));
  ok(L+'the phone and broadband contracts get suggestions too',sg.some(x=>/Phone contract ends in 30 days/.test(x))&&sg.some(x=>/Broadband contract ended 2 days ago/.test(x)),JSON.stringify(sg));
  ok(L+'the colours follow the rules: orange within 60 days, red within 14, solid red once expired, nothing beyond 60',await p.evaluate(()=>[etone(addDays(iso(TODAY),61)),etone(addDays(iso(TODAY),60)),etone(addDays(iso(TODAY),15)),etone(addDays(iso(TODAY),14)),etone(addDays(iso(TODAY),0)),etone(addDays(iso(TODAY),-1))].join(',')===',warn,warn,soon,soon,bad'));
  const sug=await p.evaluate(()=>[...document.querySelectorAll('.hsug')].map(e=>({c:e.className,t:e.innerText})));
  ok(L+'a date within 60 days gets an orange suggestion, an expired one a solid red suggestion, and one beyond 60 days none',sug.some(x=>/warn/.test(x.c)&&/Mortgage deal ends in 25 days/.test(x.t))&&sug.some(x=>/\bbad\b/.test(x.c)&&/renewal date passed 5 days ago/.test(x.t))&&sug.some(x=>/soon|warn/.test(x.c)&&/Boiler service is due in 10 days/.test(x.t))&&!sug.some(x=>/Energy deal/.test(x.t)),JSON.stringify(sug));
  const bg=await p.evaluate(()=>{const e=document.querySelector('.hsug.bad');return e&&getComputedStyle(e).backgroundColor});
  ok(L+'an expired suggestion has a red fill',bg==='rgb(198, 40, 40)',bg);
  const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:5000}).catch(()=>null),p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Mortgage').click()})]);
  ok(L+'Add document on Mortgage opens the file chooser straight away',!!fc);
  await p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Gas / Electricity and Phone, Broadband').click()});await p.waitForTimeout(400);
  const ask=await p.evaluate(()=>{const a=document.getElementById('docAsk');return a?a.innerText:''});
  ok(L+'Add document on the gas, phone and broadband section asks which kind first',/Energy contract/.test(ask)&&/Phone contract/.test(ask)&&/Broadband contract/.test(ask),ask);
  await p.evaluate(()=>{const a=document.getElementById('docAsk');a&&a.remove()});
  await p.evaluate(()=>{[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Safety and upkeep').click()});await p.waitForTimeout(400);
  ok(L+'Add document on Safety and upkeep asks boiler or electrical',await p.evaluate(()=>/Boiler service record/.test(document.getElementById('docAsk').innerText)&&/Electrical \(EICR\) report/.test(document.getElementById('docAsk').innerText)));
  // the edit form has the new boxes and keeps what is typed
  await p.evaluate(()=>{const find=t=>[...document.querySelectorAll('.mkov button,.dxov button')].find(b=>b.innerText.trim()===t);const d=document.getElementById('docAsk');d&&d.remove();homeOpen()});await p.waitForTimeout(400);
  const ids=await p.evaluate(()=>['insCost','councilTax','energyCost','phone','phoneCost','phoneEnd','bband','bbandCost','bbandEnd'].filter(k=>!document.getElementById('hm-'+k)));
  ok(L+'View and edit has boxes for insurance and council tax cost, and for phone and broadband',!ids.length,ids.join(','));
  await p.evaluate(()=>{const set=(k,v)=>{const e=document.getElementById('hm-'+k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};set('energyCost','130');set('phoneCost','25');set('bbandCost','35');set('phone','Sample Mobile');set('bband','Sample Fibre');[...document.querySelectorAll('.mkov button,.dxov button')].find(b=>b.innerText.trim()==='Save').click()});await p.waitForTimeout(600);
  ok(L+'the figures are saved with the home',await p.evaluate(()=>HOME.energyCost==130&&HOME.phoneCost==25&&HOME.bbandCost==35&&HOME.phone==='Sample Mobile'));
  ok(L+'the new section shows them',await p.evaluate(()=>{const c=[...document.querySelectorAll('.homegrid .hcard')].find(c=>c.querySelector('h3').innerText==='Gas / Electricity and Phone, Broadband');return /Sample Mobile/.test(c.innerText)&&/£130/.test(c.innerText)}));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
