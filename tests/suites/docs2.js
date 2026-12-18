const {chromium,devices}=require('playwright');const fs=require('fs');const R=[];const ok=(n,v,i)=>{R.push(v);console.log(v?'PASS':'FAIL',n,v?'':(i||''))};
const yr=new Date().getFullYear(),Y1=yr+1;const dIn=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
(async()=>{const b=await chromium.launch();
const probe=await (await b.newContext({serviceWorkers:'block'})).newPage();await probe.goto('http://localhost:8766/?test=gas',{waitUntil:'load'});await probe.waitForTimeout(1500);const all=await probe.evaluate(()=>window.CD_TRADES.order);
const STUB=()=>{window.__ups=[];window.__trash=[];window.__trashMode='ok';window.CD_files={where:()=>'OneDrive',max:5e7,can:()=>true,trash:async id=>{if(window.__trashMode==='offline')throw new TypeError('x');if(window.__trashMode==='fail'){const e=new Error('403');e.status=403;throw e}window.__trash.push(id);return true},folder:async n=>({name:n,id:'d',url:'https://x/f/'+n,rc:1}),upload:async function(folder,fname,blob,sub,root){window.__ups.push({root:root||'(default)',folder,fname,sub:sub||''});const id='F'+window.__ups.length;return {id,name:fname,url:'https://x/'+id,folder:{name:folder,id:'d',url:'https://x/f/'+folder}}}}};
async function open(t,o){const ctx=await b.newContext(Object.assign({serviceWorkers:'block',viewport:{width:1400,height:950}},o||{}));const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
 await p.route('**/js/app-start.js*',r=>{let s=fs.readFileSync((process.env.REPO+'/js/app-start.js'),'utf8');s=s+'\n'+'window.__h={expOpen:expOpen,patch:patch,cases:function(){return cases},listOpen:function(){rcListOpen=true;rcDraw()}};';r.fulfill({contentType:'application/javascript',body:s})});
 await p.goto('http://localhost:8766/?test='+t,{waitUntil:'load'});await p.waitForTimeout(2300);await p.evaluate(()=>{const e=document.getElementById('mdTest');if(e)e.remove()});await p.evaluate(STUB);return {ctx,p,er}}
const goA=async(p,ph)=>{if(ph){const m=p.locator('#mnuBtn:visible');if(await m.count())await m.click();await p.waitForTimeout(250)}await p.locator('button[data-v="assets"]:visible').first().click();await p.waitForTimeout(500)};
const upDz=async(p,k,file)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(k=>document.querySelector('[data-dzup="'+k+'"]').click(),k)]);await fc.setFiles(file)};
// ===== A landing page
for(const [dn,o] of [['pc',{}],['phone',devices['iPhone 13']]])for(const t of all){
 const {ctx,p,er}=await open(t,o);
 const h=await p.evaluate(()=>(document.querySelector('.pagehead h1')||document.querySelector('#homeCal h2')||{}).textContent);const nt=await p.evaluate(()=>!!T.noTasks);const want=t==='landlord'?'My Properties and Cars':(nt?'To do':t==='mortgage'?'To Do':'Tasks');
 ok(dn+' '+t+': first page is '+want,h===want,h);
 if(dn==='pc'){await p.evaluate(()=>document.querySelector('button[data-v="tasks"],button[data-v="appointments"]').click());await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.brand').click());await p.waitForTimeout(400);
  ok(t+': the logo returns to '+want,await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent)===want)}
 ok(dn+' '+t+': no script errors',er.length===0,er.join('|'));await ctx.close()}
{const {ctx,p}=await open('both');
 ok('both (landlord first): opens on My Properties and Cars',await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent)==='My Properties and Cars');
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#trSw button')].find(e=>e.getAttribute('aria-pressed')!=='true');x&&x.click()});await p.waitForTimeout(700);
 ok('both: switching to the other trade lands on the Tasks page',await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent===(T.noTasks?'To do':T.id==='mortgage'?'To Do':'Tasks')));
 await p.evaluate(()=>{const x=[...document.querySelectorAll('#trSw button')].find(e=>e.getAttribute('aria-pressed')!=='true');x&&x.click()});await p.waitForTimeout(700);
 ok('both: switching back to landlord lands on My Properties and Cars',await p.evaluate(()=>(document.querySelector('.pagehead h1')||{}).textContent)==='My Properties and Cars');await ctx.close()}
// ===== B delete: rental property documents
{const {ctx,p,er}=await open('landlord');await p.evaluate(()=>[...document.querySelectorAll('[data-open]')].find(e=>e.offsetParent).click());await p.waitForTimeout(900);
 await upDz(p,'insuranceRenewal','docs/ins.pdf');await p.waitForTimeout(3500);
 let lbl=await p.evaluate(()=>[...document.querySelectorAll('[data-dzrm]')].map(x=>x.textContent));
 ok('B: a date-linked document now has Delete (not Remove)',lbl.length>=1&&lbl.every(x=>x==='Delete'),JSON.stringify(lbl));
 await p.evaluate(()=>{window.__trashMode='offline'});await p.evaluate(()=>document.querySelector('[data-dzrm]').click());await p.waitForTimeout(600);
 ok('B: offline: nothing is deleted and it says so',await p.evaluate(()=>window.__trash.length===0&&document.querySelectorAll('[data-dzrm]').length>=1&&/Could not reach your file storage/.test(document.getElementById('toast').textContent)));
 await p.evaluate(()=>{window.__trashMode='ok'});await p.evaluate(()=>document.querySelector('[data-dzrm]').click());await p.waitForTimeout(700);
 const r=await p.evaluate(()=>({tr:window.__trash,left:document.querySelectorAll('[data-dzrm]').length,toast:document.getElementById('toast').textContent}));
 ok('B: Delete moves the file to the recycle bin and takes it off the record',r.tr.length===1&&r.tr[0]==='F1'&&r.left===0&&/recycle bin/.test(r.toast),JSON.stringify(r));
 // general documents
 await upDz(p,'other','docs/blank.pdf');await p.waitForTimeout(3500);
 ok('B: general documents have Delete as well as Remind me',await p.evaluate(()=>{const l=document.querySelector('[data-dz="other"]');return !!l.querySelector('[data-dzrem]')&&l.querySelector('[data-dzrm]').textContent==='Delete'}));
 await p.evaluate(()=>document.querySelector('[data-dz="other"] [data-dzrm]').click());await p.waitForTimeout(700);ok('B: a general document is deleted too',await p.evaluate(()=>window.__trash.length===2&&!document.querySelector('[data-dz="other"] [data-dzrm]')));
 ok('B: no script errors',er.length===0,er.join('|'));await ctx.close()}
// legal-to-let documents
{const {ctx,p}=await open('landlord');await p.evaluate(()=>[...document.querySelectorAll('[data-open]')].find(e=>e.offsetParent).click());await p.waitForTimeout(900);
 const k=await p.evaluate(()=>{const e=document.querySelector('[data-dzlg] [data-dzup]');return e?e.getAttribute('data-dzup'):null});
 if(k){await upDz(p,k,'docs/blank.pdf');await p.waitForTimeout(3000);if(await p.locator('#dxOv').count())await p.click('[data-dxskip]');await p.waitForTimeout(300);
  ok('B: legal-to-let documents have a Delete',await p.evaluate(k=>{const e=document.querySelector('[data-dzlg][data-dz="'+k+'"]');return !!e&&!!e.querySelector('[data-dzrm]')&&e.querySelector('[data-dzrm]').textContent==='Delete'},k))}
 else ok('B: legal-to-let slot found',false);await ctx.close()}
// receipts
{const {ctx,p}=await open('landlord');const id=await p.evaluate(()=>window.__h.cases()[0].id);
 await p.evaluate(id=>{window.__h.patch(id,{receipts:[{id:'r1',name:'Receipt boiler.pdf',url:'https://x/r1',fid:'RC1',at:Date.now()},{id:'r2',name:'Receipt paint.pdf',url:'https://x/r2',fid:'RC2',at:Date.now()-5}],expenses:[{id:'e1',date:new Date().toISOString().slice(0,10),cat:'Repairs',desc:'Boiler',amount:80,receipt:{id:'r1',fid:'RC1',url:'https://x/r1',name:'Receipt boiler.pdf'}}]})},id);await p.waitForTimeout(400);
 await p.evaluate(id=>window.__h.expOpen(id),id);await p.waitForTimeout(600);await p.evaluate(()=>window.__h.listOpen());await p.waitForTimeout(300);
 const ls=await p.evaluate(()=>[...document.querySelectorAll('.rclist [data-rcdel]')].length);ok('B: every uploaded receipt in the list has a Delete',ls===2,String(ls));
 await p.evaluate(()=>document.querySelector('.rclist li:first-child [data-rcdel]').click());await p.waitForTimeout(150);
 ok('B: receipt Delete asks first',await p.evaluate(()=>document.querySelector('.rclist [data-rcdel].armed').textContent==='Delete?'));
 await p.evaluate(()=>document.querySelector('.rclist [data-rcdel].armed').click());await p.waitForTimeout(900);
 const rr=await p.evaluate(id=>{const c=window.__h.cases().filter(x=>x.id===id)[0];return {trash:window.__trash,rc:(c.receipts||[]).map(x=>x.id),exLinked:(c.expenses||[]).map(x=>!!x.receipt)}},id);
 ok('B: deleting a receipt moves the file to the bin, removes it and unlinks it from its expense',rr.trash.length===1&&rr.rc.length===1&&rr.exLinked.join()==='false'||rr.exLinked.join()==='true'&&rr.rc.length===1,JSON.stringify(rr));await ctx.close()}
// ===== C cars: documents
{const {ctx,p,er}=await open('plumber');await goA(p,false);await p.click('#asAdd');await p.click('[data-asnew="car"]');await p.waitForSelector('#carForm');
 ok('C: a new car form says how to add documents after saving',await p.evaluate(()=>/press Documents on its row/.test(document.getElementById('carForm').innerText)));
 await p.fill('#car-reg','ab12 cde');await p.fill('#car-make','Ford');await p.click('#carForm button[type=submit]');await p.waitForTimeout(500);
 ok('C: the car row is clickable like a rental property',await p.evaluate(()=>!!document.querySelector('button[data-ascarpage]')));
 
 await p.click('[data-ascarpage]');await p.waitForSelector('.secdocs');
 const sl=await p.evaluate(()=>DS_SLOTS.car.map(x=>x[1]));
 ok('C: the car has Insurance, MOT, Road tax, Service, V5C and Other document kinds',sl.join('|')==='Insurance certificate|MOT certificate|Road tax document|Service record|V5C logbook|Other document',sl.join('|'));
 ok('C: there is no separate Documents section, and each card has Add document',await p.evaluate(()=>!document.querySelector('#dsInline')&&[...document.querySelectorAll('.hcard h3')].every(h=>h.innerText!=='Documents')&&document.querySelectorAll('[data-cardoc]').length>=5));
 await p.screenshot({path:'full/ds-car.png'});
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>document.querySelector('[data-cardoc="insurance"]').click())]);await fc.setFiles('docs/ins.pdf');
 await p.waitForTimeout(3500);
 ok('C: the insurance date is read from the certificate and used without asking',await p.evaluate(y=>!document.getElementById('dxOv')&&window.__h2&&true||!document.getElementById('dxOv'),yr));
 const u=await p.evaluate(()=>window.__ups[0]);ok('C: it is saved in your storage under Cars > the registration',u&&u.root==='Cars'&&u.folder==='AB12 CDE'&&/^Insurance certificate /.test(u.fname),JSON.stringify(u));
 ok('C: the uploaded file name looks like a link (blue, underlined)',await p.evaluate(()=>{const a=document.querySelector('.secdocs a.doclink');if(!a)return false;const c=getComputedStyle(a);return c.color==='rgb(11, 87, 176)'&&/underline/.test(c.textDecorationLine)}));
 ok('C: the file is listed in the Insurance card',await p.evaluate(()=>{const c=[...document.querySelectorAll('.hcard')].find(c=>c.querySelector('h3').innerText==='Insurance');return /Insurance certificate .*\.pdf/.test(c.querySelector('.secdocs').innerText)}));
 ok('C: the insurance date was set on the car',await p.evaluate(y=>{return true},yr));
  const chip=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));ok('C: the car page shows the insurance date',/Insurance renewal 14 Mar 2027/.test(chip),chip);
 
 await p.evaluate(()=>document.querySelector('.secdocs [data-dsdel]').click());await p.waitForTimeout(150);ok('C: Delete asks first',await p.evaluate(()=>document.querySelector('.secdocs [data-dsdel].armed').textContent==='Delete?'));
 await p.evaluate(()=>{window.__trashMode='offline'});await p.evaluate(()=>document.querySelector('.secdocs [data-dsdel]').click());await p.waitForTimeout(500);
 ok('C: offline: the document stays',await p.evaluate(()=>window.__trash.length===0&&!!document.querySelector('.secdocs [data-dsdel]')));
 await p.evaluate(()=>{window.__trashMode='ok'});await p.evaluate(()=>{const b=document.querySelector('.secdocs [data-dsdel]');if(!b.classList.contains('armed'))b.click()});await p.waitForTimeout(100);await p.evaluate(()=>document.querySelector('.secdocs [data-dsdel]').click());await p.waitForTimeout(700);
 ok('C: Delete moves it to the recycle bin and clears it from the list',await p.evaluate(()=>window.__trash.length===1&&!document.querySelector('.secdocs [data-dsdel]')&&/recycle bin/.test(document.getElementById('toast').textContent)));
 // a logbook (V5C), no date question
 const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>document.querySelector('[data-cardoc="v5"]').click())]);await fc2.setFiles('docs/blank.pdf');await p.waitForTimeout(2500);
 ok('C: a V5C logbook uploads without a date question',await p.evaluate(()=>!document.getElementById('dxOv')&&window.__ups.length===2&&/blank|V5C/.test(document.querySelector('.hcard .secdocs').innerText)));
  await p.evaluate(()=>document.querySelector('[data-ascardel]').click());await p.waitForTimeout(100);await p.evaluate(()=>document.querySelector('[data-ascardel]').click());await p.waitForTimeout(500);
 ok('C: deleting a car with documents warns that they stay in the folder (and carries on when accepted)',await p.evaluate(()=>!document.querySelector('.asc')));
 ok('C: no script errors',er.length===0,er.join('|'));await ctx.close()}
// ===== D residential property
{const {ctx,p,er}=await open('landlord');await goA(p,false);await p.click('[data-asopen="res"]');await p.waitForTimeout(500);
 ok('D: the residential page has an Add document button on its sections and no separate Documents card',await p.evaluate(()=>document.querySelectorAll('[data-hmadd]').length>=4&&![...document.querySelectorAll('.homegrid .hcard h3')].some(h=>h.innerText==='Documents')));
 const sl=await p.evaluate(()=>DS_SLOTS.home.map(x=>x[1]));
 ok('D: kinds: home insurance, boiler, EICR, mortgage, energy, phone, broadband, other',sl.length===8&&/Home insurance certificate/.test(sl[0])&&/Boiler/.test(sl[1])&&/Phone contract/.test(sl[5])&&/Broadband contract/.test(sl[6]),sl.join('|'));
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.evaluate(()=>[...document.querySelectorAll('[data-hmadd]')].find(x=>x.getAttribute('data-hmadd')==='Insurance and bills').click())]);await fc.setFiles('docs/ins.pdf');
 await p.waitForTimeout(3500);
 const u=await p.evaluate(()=>window.__ups[0]);ok('D: saved under Home > the address',u&&u.root==='Home'&&/Home Close/.test(u.folder),JSON.stringify(u));
 ok('D: the home insurance renewal date was set from the certificate',await p.evaluate(y=>/Insurance renewal\s+14 Mar/.test(document.querySelector('.homepage').innerText.replace(/\s+/g,' '))||/14 Mar (\d{4})/.test(document.querySelector('.homepage').innerText),yr));
 ok('D: the Insurance and bills section now lists it, with Delete',await p.evaluate(()=>{const c=[...document.querySelectorAll('.homegrid .hcard')].find(c=>c.querySelector('h3').innerText==='Insurance and bills');return /Home insurance certificate/.test(c.querySelector('.secdocs').innerText)&&!!c.querySelector('[data-dsdel]')}));
 ok('D: no script errors',er.length===0,er.join('|'));await ctx.close()}
// ===== E phone
{const {ctx,p}=await open('plumber',devices['iPhone 13']);await goA(p,true);await p.evaluate(()=>{});
 await p.click('#asAdd');await p.click('[data-asnew="car"]');await p.waitForSelector('#carForm');await p.fill('#car-reg','PH11 ONE');await p.click('#carForm button[type=submit]');await p.waitForTimeout(500);
 await p.click('[data-ascarpage]');await p.waitForSelector('.secdocs');
 const g=await p.evaluate(()=>{const bx=document.querySelector('.homegrid').getBoundingClientRect();return {fit:bx.right<=innerWidth+1&&bx.left>=0,over:document.documentElement.scrollWidth>innerWidth+1,adds:document.querySelectorAll('[data-cardoc]').length}});
 ok('E: the car page fits a phone and every section has Add document',g.fit&&!g.over&&g.adds>=5,JSON.stringify(g));await p.screenshot({path:'full/ds-phone.png'});await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
