const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const BASE='http://localhost:8766';
for(const [mode,vp] of [['computer',{width:1100,height:800}],['phone',{width:390,height:844}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 const nav=[];await p.route(/login\.microsoftonline|accounts\.google/,r=>{nav.push(r.request().url());r.fulfill({body:'ok'})});
 // registering
 await p.goto(BASE+'/?p=register',{waitUntil:'load'});await p.waitForSelector('#rgEm',{timeout:15000});
 const bad=()=>p.evaluate(()=>{const e=document.getElementById('rgBadMail');return e&&e.style.display!=='none'?e.innerText.replace(/\s+/g,' '):''});
 await p.fill('#rgEm','');await p.type('#rgEm','sam@outlook.com',{delay:10});await p.waitForTimeout(150);
 ok(mode+': register: an Outlook address shows no warning',(await bad())==='');
 await p.fill('#rgEm','');await p.type('#rgEm','sam@gmail.com',{delay:10});await p.waitForTimeout(150);
 ok(mode+': register: a Gmail address shows no warning',(await bad())==='');
 await p.fill('#rgEm','');await p.type('#rgEm','sam@yahoo.co.uk',{delay:10});await p.waitForTimeout(200);
 const w=await bad();
 ok(mode+': register: a Yahoo address shows the warning as soon as it is typed, with the reason',/cannot be used/.test(w)&&/OneDrive or Google Drive/.test(w)&&/Yahoo or iCloud/.test(w)&&/work or school/.test(w)&&/Create a free Outlook account/.test(w),w.slice(0,200));
 ok(mode+': register: the warning has a warning sign',await p.evaluate(()=>/⚠/.test(document.getElementById('rgBadMail').innerText)));
 await p.fill('#rgEm','');await p.type('#rgEm','sam@yahoo',{delay:10});await p.waitForTimeout(150);
 ok(mode+': register: no warning while the address is still being typed',(await bad())==='');
 await p.fill('#rgEm','sam@company.com');await p.click('#rgNext');await p.waitForTimeout(400);
 ok(mode+': register: pressing Register with such an address is refused and sends them nowhere',/cannot be used/.test(await bad())&&nav.length===0);
 await p.fill('#rgEm','sam@hotmail.com');await p.waitForTimeout(150);
 ok(mode+': register: changing to a Hotmail address clears the warning',(await bad())==='');
 ok(mode+': register: no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
 // logging in
 await p.goto(BASE+'/?p=login',{waitUntil:'load'});await p.waitForSelector('#lgMail',{timeout:15000});
 const lb=()=>p.evaluate(()=>{const e=document.getElementById('lgBadMail');return e?e.innerText.replace(/\s+/g,' '):''});
 await p.type('#lgMail','sam@gmail.com',{delay:10});await p.waitForTimeout(150);
 ok(mode+': log in: a Gmail address shows no warning',(await lb())==='');
 await p.fill('#lgMail','');await p.type('#lgMail','sam@aol.com',{delay:10});await p.waitForTimeout(200);
 const lw=await lb();
 ok(mode+': log in: another address gets the warning, and a hint to use the address they registered with',/not an Outlook, Hotmail, Live or Gmail/.test(lw)&&/registered with a different address/.test(lw),lw.slice(0,160));
 ok(mode+': log in: no script errors',er.length===0,er.join('|'));
 await p.screenshot({path:process.env.BMSHOT?process.env.BMSHOT+'-log-'+mode+'.png':'/dev/null'}).catch(()=>{});
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
