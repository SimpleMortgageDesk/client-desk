const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 for(const tr of ['gas','landlord','general']){
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2600);const L=mode+' '+tr+': ';
  if(tr!=='landlord'){ok(L+'the Budget planner is only for home owners: it is not offered to this trade',await p.evaluate(()=>![...document.querySelectorAll('#sideTools .sbtn, #mnuPanel button, #nav button, #nav2 button')].some(b=>/Budget planner/.test(b.innerText))&&!menuEntries().some(i=>i[0]==='budget')));ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close();continue}
  await p.evaluate(()=>{HOME=Object.assign({},HOME,{addr1:'9 Home Close',postcode:'AB1 2CD',ownership:'Owned with a mortgage',payment:820,files:[]});delete HOME.budget;budData=null;view='myhome';render()});await p.waitForTimeout(500);
  ok(L+'the Budget planner is in the left menu (and no longer a card on the home page)',await p.evaluate(()=>!![...document.querySelectorAll('#sideTools .sbtn, #mnuPanel button, #nav button')].some(b=>/Budget planner/.test(b.innerText))&&![...document.querySelectorAll('.homegrid .hcard h3')].some(h=>h.innerText==='Budget planner')));
  await p.evaluate(()=>document.querySelector('#sideTools [data-v="budget"],#mnuPanel [data-v="budget"],#nav [data-v="budget"]').click());await p.waitForSelector('#budOv');await p.waitForTimeout(300);
  const g=await p.evaluate(()=>[...document.querySelectorAll('#budOv .budgh h3')].map(h=>h.innerText));
  ok(L+'it has four groups',JSON.stringify(g)==='["Money coming in","Your home","Living costs","Debts and savings"]',JSON.stringify(g));
  const mort=await p.evaluate(()=>{const r=[...document.querySelectorAll('#budOv .budrow')].find(r=>r.querySelector('.budl').value==='Mortgage or rent');return r&&r.querySelector('.buda').value});
  ok(L+'the mortgage payment is filled in from the home',mort==='820',mort);
  const set=(label,val,freq)=>p.evaluate(([label,val,freq])=>{const r=[...document.querySelectorAll('#budOv .budrow')].find(r=>r.querySelector('.budl').value===label);const a=r.querySelector('.buda');a.value=val;a.dispatchEvent(new Event('input',{bubbles:true}));if(freq){const f=r.querySelector('.budf');f.value=freq;f.dispatchEvent(new Event('change',{bubbles:true}))}},[label,val,freq]);
  await set('Take-home pay','2400','m');await set('Council tax','1800','y');await set('Gas and electricity','30','w');await set('Food and household','100','w');await set('Water','120','q');
  const sum=await p.evaluate(()=>document.getElementById('budSum').innerText.replace(/\s+/g,' '));
  // out = 820 + 150 + 130 + 433.33 + 40 = 1573.33 ; left = 826.67
  ok(L+'weekly, quarterly and yearly amounts are turned into monthly figures',/£2,400\.00/.test(sum)&&/£1,573\.33/.test(sum)&&/£826\.67/.test(sum)&&/Left over/.test(sum),sum);
  ok(L+'the left over per year is shown',/£9,920\.00 a year/.test(sum),sum);
  await set('Take-home pay','1000','m');
  const neg=await p.evaluate(()=>{const e=document.querySelector('#budSum .budleft');return [e.className,e.innerText.replace(/\s+/g,' '),getComputedStyle(e).backgroundColor]});
  ok(L+'when more goes out than comes in it says Short, in solid red',/neg/.test(neg[0])&&/Short/.test(neg[1])&&neg[2]==='rgb(198, 40, 40)',JSON.stringify(neg));
  await set('Take-home pay','2400','m');
  await p.evaluate(()=>document.querySelector('[data-badd="living"]').click());await p.waitForTimeout(200);
  await p.evaluate(()=>{const rows=[...document.querySelectorAll('#budOv [data-bg="living"] .budrow')];const r=rows[rows.length-1];const l=r.querySelector('.budl');l.value='Pet insurance';l.dispatchEvent(new Event('input',{bubbles:true}));const a=r.querySelector('.buda');a.value='24';a.dispatchEvent(new Event('input',{bubbles:true}))});
  await p.waitForTimeout(900);
  const saved=await p.evaluate(()=>budData&&budData.lines.map(l=>l.l+':'+l.a+l.f).filter(x=>/Pet|Take|Council|Gas/.test(x)));
  ok(L+'a new line can be added and everything is saved with the home',saved&&saved.includes('Pet insurance:24m')&&saved.includes('Take-home pay:2400m')&&saved.includes('Council tax:1800y'),JSON.stringify(saved));
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#budOv [data-bg="living"] [data-bdel]')];b[b.length-1].click()});await p.waitForTimeout(800);
  ok(L+'a line can be removed',await p.evaluate(()=>budData.lines.length===BUD_DEFAULT.length));
  ok(L+'no sideways scroll in the planner',await p.evaluate(()=>{const o=document.querySelector('#budOv .mkpanel');return o.scrollWidth<=o.clientWidth+1}));
  await p.evaluate(()=>document.querySelector('[data-budx]').click());await p.waitForTimeout(300);
  // figures from the residential home are filled in by default, and stop following the home once changed
  await p.evaluate(()=>{HOME=Object.assign({},HOME,{payment:900,insCost:480,councilTax:1800,energyCost:130,phoneCost:25,bbandCost:35});budData=null;budOpen()});await p.waitForTimeout(300);
  const imp=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#budOv .budrow')].filter(r=>r.querySelector('.budsrc')).map(r=>[r.querySelector('.budl').value,r.querySelector('.buda').value+r.querySelector('.budf').value])));
  ok(L+'the planner starts with the mortgage, insurance, council tax, energy, phone and broadband figures from the home',imp['Mortgage or rent']==='900m'&&imp['Home insurance']==='480y'&&imp['Council tax']==='1800y'&&imp['Gas and electricity']==='130m'&&imp['Broadband and phone']==='60m',JSON.stringify(imp));
  ok(L+'those lines say they come from My home',await p.evaluate(()=>[...document.querySelectorAll('#budOv .budsrc')].length===5));
  await p.evaluate(()=>{const r=[...document.querySelectorAll('#budOv .budrow')].find(r=>r.querySelector('.budl').value==='Gas and electricity');const a=r.querySelector('.buda');a.value='99';a.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(800);
  await p.evaluate(()=>{HOME=Object.assign({},HOME,{energyCost:150,payment:950})});
  const after=await p.evaluate(()=>{const l=budLines();return Object.fromEntries(l.filter(x=>/Gas|Mortgage/.test(x.l)).map(x=>[x.l,x.a+x.f]))});
  ok(L+'a line the person changed keeps their figure, while an untouched one follows the home',after['Gas and electricity']==='99m'&&after['Mortgage or rent']==='950m',JSON.stringify(after));
  ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
