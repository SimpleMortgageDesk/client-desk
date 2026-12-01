const {chromium,devices}=require('playwright');
const S=process.cwd()+'/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [tag,o] of [['desk',{viewport:{width:1300,height:1000}}],['phone',devices['iPhone 13']]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
 const D=await p.evaluate(()=>{const dd=n=>String(n).padStart(2,'0');const f=(y,days)=>{const x=new Date(TODAY);x.setDate(x.getDate()+days);return (TODAY.getFullYear()-y)+'-'+dd(x.getMonth()+1)+'-'+dd(x.getDate())};return {today40:f(40,0),tomorrow40:f(40,1),yesterday40:f(40,-1),future:(TODAY.getFullYear()+1)+'-01-01'}});
 await p.evaluate(async(D)=>{await patch(cases[0].id,{applicants:[{name:'Age Test',dob:D.today40},{name:'Second Person',dob:D.tomorrow40}]});view='cases';render();openDrawer(cases[0].id)},D);await p.waitForTimeout(900);
 await p.evaluate(()=>{const b=document.querySelector('#peopleFs>legend .colbtn');if(b&&/Show/.test(b.textContent))b.click()});await p.waitForTimeout(250);
 const ages=()=>p.$$eval('#apps .app .dobage',e=>e.map(x=>x.textContent));
 let a=await ages();ok(tag+': age shows next to each date of birth (today 40 years ago = 40, tomorrow = 39)',a[0]==='Age 40'&&a[1]==='Age 39',JSON.stringify(a));
 await p.evaluate(D=>{const i=document.querySelector('#apps .app [data-a="dob"]');i.value=D.yesterday40;i.dispatchEvent(new Event('input',{bubbles:true}))},D);a=await ages();ok(tag+': it follows the date as it changes (yesterday 40 years ago = 40)',a[0]==='Age 40');
 await p.evaluate(()=>{const i=document.querySelector('#apps .app [data-a="dob"]');i.value='1990-06-15';i.dispatchEvent(new Event('input',{bubbles:true}))});a=await ages();const exp=await p.evaluate(()=>{let n=TODAY.getFullYear()-1990;if(TODAY.getMonth()<5||(TODAY.getMonth()===5&&TODAY.getDate()<15))n--;return 'Age '+n});ok(tag+': 15 June 1990 ('+a[0]+')',a[0]===exp,a[0]+' vs '+exp);
 await p.evaluate(D=>{const i=document.querySelector('#apps .app [data-a="dob"]');i.value=D.future;i.dispatchEvent(new Event('input',{bubbles:true}))},D);a=await ages();ok(tag+': a date in the future shows no age',a[0]==='');
 await p.evaluate(()=>{const i=document.querySelector('#apps .app [data-a="dob"]');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))});a=await ages();ok(tag+': clearing the date clears the age',a[0]==='');
 await p.evaluate(D=>{const i=document.querySelector('#apps .app [data-a="dob"]');i.value=D.today40;i.dispatchEvent(new Event('input',{bubbles:true}))},D);
 await p.evaluate(()=>document.querySelector('#apps .app').scrollIntoView());await p.screenshot({path:S+'age_'+tag+'.png'});
 ok(tag+': no sideways scrolling and no errors',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)&&er.length===0,er.join('|'));await p.close()}
for(const id of ['gas','accountant','landlord']){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);ok(id+': other trades are unchanged (no age tag)',await p.evaluate(()=>!document.querySelector('.dobage')));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
