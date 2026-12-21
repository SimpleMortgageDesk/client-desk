const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=general');await p.waitForTimeout(2800);const L=mode+': ';
 await p.evaluate(()=>{view='assets';render();carOpen('')});await p.waitForSelector('#carForm');await p.waitForTimeout(500);
 ok(L+'the Add a car window has a Check with DVLA button',await p.evaluate(()=>!!document.getElementById('carVeh')&&!document.getElementById('carVehRow').hidden));
 // typing the registration checks it by itself
 await p.fill('#car-reg','ab12 cde');await p.click('#carVeh');await p.waitForTimeout(500);
 const t=await p.evaluate(()=>document.getElementById('carVehRes').innerText);
 ok(L+'pressing it shows what the DVLA says',/The DVLA says/.test(t)&&/Road tax: Taxed/.test(t)&&/MOT: Valid/.test(t),t);
 ok(L+'the DVLA answer has a link to the GOV.UK MOT history page, opening in a new tab',await p.evaluate(()=>{const a=document.querySelector('#carVehRes a.vehlink');return !!a&&a.href==='https://www.gov.uk/check-mot-history'&&a.target==='_blank'&&/noopener/.test(a.rel)}));
 const f=await p.evaluate(()=>({make:document.getElementById('car-make').value,mot:document.getElementById('car-mot').value,tax:document.getElementById('car-tax').value}));
 ok(L+'the make, MOT date and road tax date are filled in',f.make==='Ford'&&/^\d{4}-\d{2}-\d{2}$/.test(f.mot)&&/^\d{4}-\d{2}-\d{2}$/.test(f.tax),JSON.stringify(f));
 await p.evaluate(()=>document.querySelector('#carForm button[type=submit]').click());await p.waitForTimeout(700);
 const car=await p.evaluate(()=>carItems.slice(-1)[0]);
 ok(L+'the car is saved with what the DVLA said',car&&car.reg==='AB12 CDE'&&car.dvla&&car.dvla.taxStatus==='Taxed'&&car.dvla.motStatus==='Valid',JSON.stringify(car));
 await p.evaluate(()=>{view='assets';render()});await p.waitForTimeout(400);
 ok(L+'the list shows the tax and MOT status beside the car',await p.evaluate(()=>/Tax: Taxed · MOT: Valid/.test(document.getElementById('view').innerText)));
 await p.evaluate(()=>{carPageId=carItems.slice(-1)[0].id;view='mycar';render()});await p.waitForTimeout(500);
 const pg=await p.evaluate(()=>document.getElementById('view').innerText);
 ok(L+'the car page shows tax, MOT and when it was checked',/Tax: Taxed/.test(pg)&&/MOT: Valid/.test(pg)&&/Checked with the DVLA/.test(pg),pg.slice(0,300));
 ok(L+'the car page has Check with DVLA again',await p.evaluate(()=>{const b=document.querySelector('[data-ascarveh]');return !!b&&!document.getElementById('carVehBox').hidden}));
 await p.evaluate(()=>{const c=carItems.slice(-1)[0];c.mot='2020-01-01';c.dvla.motStatus='Not valid'});
 await p.evaluate(()=>document.querySelector('[data-ascarveh]').click());await p.waitForTimeout(700);
 const upd=await p.evaluate(()=>{const c=carItems.slice(-1)[0];return [c.mot,c.dvla.motStatus]});
 ok(L+'Check again brings the MOT date and status up to date',upd[0]!=='2020-01-01'&&upd[1]==='Valid',JSON.stringify(upd));
 // not found, and SORN
 await p.evaluate(()=>carOpen(''));await p.waitForSelector('#carForm');await p.waitForTimeout(300);
 await p.fill('#car-reg','NOTFOUND');await p.click('#carVeh');await p.waitForTimeout(500);
 ok(L+'an unknown registration says so and fills nothing',await p.evaluate(()=>/no car with that registration/.test(document.getElementById('carVehRes').innerText)&&!document.getElementById('car-mot').value&&!document.getElementById('car-make').value));
 await p.fill('#car-reg','SORN1');await p.click('#carVeh');await p.waitForTimeout(500);
 ok(L+'a SORN car shows SORN and no road tax date',await p.evaluate(()=>/SORN/.test(document.getElementById('carVehRes').innerText)&&!document.getElementById('car-tax').value));
 await p.evaluate(()=>document.getElementById('carX').click());
 // an expired date is solid red with a warning sign
 await p.evaluate(()=>{const t=iso(TODAY);carItems=[{id:'cx',reg:'EX11 PRD',mot:addDays(t,-20),tax:addDays(t,90),remDone:{}}];carPageId='cx';view='mycar';render()});await p.waitForTimeout(500);
 const ex=await p.evaluate(()=>{const chip=h=>{const c=[...document.querySelectorAll('.hcard')].find(x=>x.querySelector('h3').innerText===h);return c&&c.querySelector('.chip')};const m=chip('MOT'),t=chip('Road tax');return {mot:m&&m.innerText,bg:m&&getComputedStyle(m).backgroundColor,fg:m&&getComputedStyle(m).color,tax:t&&getComputedStyle(t).backgroundColor}});
 ok(L+'an expired MOT says expired, in white on solid red',/expired/.test(ex.mot||'')&&ex.bg==='rgb(198, 40, 40)'&&ex.fg==='rgb(255, 255, 255)',JSON.stringify(ex));
 ok(L+'a date still in the future is not red',ex.tax!=='rgb(198, 40, 40)');
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
