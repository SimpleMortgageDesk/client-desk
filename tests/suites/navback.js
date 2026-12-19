const {chromium,devices}=require('playwright');
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',{...devices['iPhone 13']}]]){
for(const id of IDS){
 if(mode==='phone'&&!['gas','mortgage','landlord'].includes(id))continue;
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('about:blank');await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(4200);const tag=mode+'/'+id;
 const st=()=>p.evaluate(()=>({v:view,drawer:!document.getElementById('drawer').hidden,tray:!document.getElementById('tray').hidden,ov:!!navOverlay(),stk:navStk.length,btn:!document.getElementById('navBack').hidden,url:location.href.slice(0,40)}));
 const go=async sel=>{await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.getClientRects().length);e&&e.click()},sel);await p.waitForTimeout(500)};
 const menu=async()=>{if(mode==='phone'){await p.evaluate(()=>document.getElementById('mnuBtn').click());await p.waitForTimeout(250)}};
 let s0=await st();
 ok(tag+': no Back button on the first page',!s0.btn,JSON.stringify(s0));
 // pick two other pages from the menu
 const views=await p.evaluate(()=>{const seen={};return [...document.querySelectorAll('[data-v]')].filter(x=>x.getClientRects().length||document.getElementById('mnuPanel')).map(x=>x.dataset.v).filter(v=>v&&!seen[v]&&(seen[v]=1))});
 const target=views.filter(v=>v!==s0.v&&!['readdoc','assets','myhome','mycar'].includes(v))[0];
 if(!target){ok(tag+': has another page to go to',false,JSON.stringify(views));await p.close();continue}
 await menu();await go('[data-v="'+target+'"]');
 let s1=await st();
 ok(tag+': moving to another page is a step ('+s0.v+' > '+s1.v+')',s1.v===target&&s1.stk===2&&s1.btn,JSON.stringify(s1));
 await p.goBack();await p.waitForTimeout(700);
 let s2=await st();
 ok(tag+': browser Back returns to the earlier page',s2.v===s0.v&&s2.url.startsWith('http://localhost'),JSON.stringify(s2));
 ok(tag+': the landing page has no Back button even with steps behind it',await p.evaluate(()=>document.getElementById('navBack').hidden&&navStk.length>=1&&view===landView()),JSON.stringify(await st()));
 // Back button at the top
 await menu();await go('[data-v="'+target+'"]');
 await p.evaluate(()=>document.getElementById('navBack').click());await p.waitForTimeout(700);
 ok(tag+': the Back button at the top does the same',(await st()).v===s0.v);
 // a record
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render()});await p.waitForTimeout(500);
 await p.evaluate(()=>openDrawer(cases[0].id));await p.waitForTimeout(700);
 ok(tag+': opening a record is a step',(await st()).drawer);
 await p.goBack();await p.waitForTimeout(900);
 let s3=await st();
 ok(tag+': browser Back closes the record and stays in the app',!s3.drawer&&s3.url.startsWith('http://localhost'),JSON.stringify(s3));
 // record closed with its own button, then Back goes to the earlier page not a stale record
 await p.evaluate(()=>openDrawer(cases[0].id));await p.waitForTimeout(600);
 const before=await st();
 await p.evaluate(()=>{const bb=document.getElementById('backBtn');bb&&bb.click()});await p.waitForTimeout(900);
 const after=await st();
 ok(tag+': closing a record with its own Back button also takes its step out',!after.drawer&&after.stk===before.stk-1,JSON.stringify([before,after]));
 // settings window
 await p.evaluate(()=>{const b=document.querySelector('[data-sideacct="1"],#settingsBtn');b&&b.click()});await p.waitForTimeout(700);
 const so=await st();
 if(so.ov){await p.goBack();await p.waitForTimeout(800);ok(tag+': browser Back closes the Settings window',!(await st()).ov)}
 // the red Back button inside windows
 await p.evaluate(()=>{try{drStart()}catch(e){}});await p.waitForTimeout(600);
 const rb=await p.evaluate(()=>{const x=document.querySelector('#drOv .navback-in');return !!x&&getComputedStyle(x).backgroundColor==='rgb(253, 227, 224)'});
 ok(tag+': the document reader window has the red Back button',rb);
 if(rb){await p.evaluate(()=>document.querySelector('#drOv .navback-in').click());await p.waitForTimeout(800);ok(tag+': its Back button closes the window and stays in the app',!(await p.evaluate(()=>!!document.getElementById('drOv')))&&(await st()).url.startsWith('http://localhost'))}
 // task tray
 await p.evaluate(()=>{try{openTray()}catch(e){}});await p.waitForTimeout(500);
 if((await st()).tray){ok(tag+': the task list has the red Back button',await p.evaluate(()=>!!document.querySelector('#tray .navback-in')));await p.goBack();await p.waitForTimeout(700);ok(tag+': browser Back closes the task list',!(await st()).tray)}
 ok(tag+': no script errors',er.length===0,er.slice(0,2).join('|'));await p.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
