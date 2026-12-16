const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{window.CD_idt=async()=>'x'.repeat(40)});
 const calls=[];let pullItems=[];
 await p.route('**/api/diary-share',async r=>{const j=JSON.parse(r.request().postData());calls.push(j);if(j.action==='pull'){const items=pullItems;pullItems=[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({items})})}r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})});
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
 await p.evaluate(()=>{view='appointments';render()});await p.waitForTimeout(400);
 ok(mode+': the Appointments page has a Share your diary button',await p.evaluate(()=>!!document.querySelector('[data-shdopen]')));
 await p.click('[data-shdopen]');await p.waitForTimeout(300);
 ok(mode+': the window opens with opening hours and no one yet',await p.evaluate(()=>!!document.querySelector('#shdOv')&&/No one has access yet/.test(document.querySelector('#shdOv').innerText)&&document.querySelectorAll('[data-shdday]').length===7));
 await p.click('[data-shdadd]');await p.waitForTimeout(150);
 ok(mode+': giving access without a name asks for the name',calls.filter(c=>c.action==='add').length===0);
 await p.fill('#shdName','Sam');await p.click('[data-shdadd]');await p.waitForTimeout(400);
 ok(mode+': in the demo, sharing is switched off and nothing is sent',calls.length===0&&/switched off in the demo/.test(await p.evaluate(()=>document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.CD_DEMO=false;window.CD_idt=async()=>'x'.repeat(40)});await p.check('#shdNeedCode');await p.click('[data-shdadd]');await p.waitForTimeout(700);
 const add=calls.filter(c=>c.action==='add')[0];
 ok(mode+': giving access sends a private code, the name and a 6-digit code to our server',!!add&&/^[a-z0-9]{12}$/.test(add.t)&&add.label==='Sam'&&/^\d{6}$/.test(add.pin),JSON.stringify(add));
 const shown=await p.evaluate(()=>({code:(document.querySelector('.shdcode')||{}).textContent,msg:(document.querySelector('#shdMsg')||{}).value,list:document.querySelector('#shdMem').innerText}));
 ok(mode+': the link and the code are shown once, ready to send',!!add&&shown.code===add.pin&&shown.msg.indexOf('/diary#t='+add.t+'&k=')>0&&/Sam/.test(shown.list),JSON.stringify(shown).slice(0,200));
 const key=await p.evaluate(()=>dsGet().key);
 ok(mode+': the key is 22 characters and is in the link only after the #',/^[A-Za-z0-9_-]{22}$/.test(key)&&shown.msg.indexOf('#t='+add.t+'&k='+key)>0&&!/[?]k=/.test(shown.msg));
 const pub=calls.filter(c=>c.action==='publish')[0];
 ok(mode+': the busy times are published with hours, and only dates and times',!!pub&&pub.snap.hours['1'][0]===540&&pub.snap.slot===30&&pub.snap.busy.every(x=>Object.keys(x).sort().join()==='d,e,s'),JSON.stringify(pub).slice(0,200));
 // a booking made by the member arrives
 const blob=await p.evaluate(async()=>{const u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};const k=await crypto.subtle.importKey('raw',u(dsKey()),'AES-GCM',false,['encrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({w:'Alice Smith',p:'07000 000123',n:'Review',by:'Sam'}))));const o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);let s='';o.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')});
 const day=await p.evaluate(()=>addDays(iso(TODAY),2));
 pullItems=[{id:'bk1',label:'Sam',d:day,s:600,e:660,blob:blob,created:Date.now()}];
 await p.evaluate(()=>dsPull());await p.waitForTimeout(800);
 const ap=await p.evaluate(()=>apAll.filter(a=>a.id==='bk1')[0]||null);
 ok(mode+': a booking from the member becomes an appointment, marked who booked it',!!ap&&ap.who==='Alice Smith'&&ap.date===day&&ap.time==='10:00'&&ap.dur===60&&ap.bookedBy==='Sam'&&/Booked by Sam/.test(ap.notes)&&/07000 000123/.test(ap.notes),JSON.stringify(ap));
 ok(mode+': the appointment shows the name of who booked it, as well as who it is with',await p.evaluate(a=>{const x=apAll.filter(y=>y.id==='bk1')[0];const h=apWhoHtml(x);return /Alice Smith/.test(h)&&/Booked online by Sam/.test(h)&&x.via==='shared-diary'},0));
 ok(mode+': the button to take access away is called Revoke access',await p.evaluate(()=>/Revoke access/.test(document.querySelector('[data-shdoff]').textContent)));
 ok(mode+': then the app tells our server to delete it',calls.some(c=>c.action==='ack'&&c.ids.join()==='bk1'));
 // a booking that cannot be opened is left for later
 pullItems=[{id:'bk2',label:'Sam',d:day,s:700,e:730,blob:'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo',created:Date.now()}];
 const before=calls.filter(c=>c.action==='ack').length;await p.evaluate(()=>dsPull());await p.waitForTimeout(500);
 ok(mode+': a booking that cannot be opened is not lost or invented',!(await p.evaluate(()=>apAll.some(a=>a.id==='bk2')))&&calls.filter(c=>c.action==='ack').length===before);
 // opening hours
 await p.uncheck('[data-shdday="5"]');await p.waitForTimeout(300);
 ok(mode+': switching a day off is saved',await p.evaluate(()=>!dsGet().hours[5]&&!!dsGet().hours[1]));
 await p.selectOption('#shdSlot','45');await p.waitForTimeout(200);
 ok(mode+': the appointment length is saved',await p.evaluate(()=>dsGet().slot===45));
 // switching off needs a second press
 await p.click('[data-shdoff]');await p.waitForTimeout(150);
 ok(mode+': switching someone off asks for a confirming press',!calls.some(c=>c.action==='revoke')&&/Confirm/.test(await p.evaluate(()=>document.querySelector('[data-shdoff]').textContent)));
 await p.click('[data-shdoff]');await p.waitForTimeout(500);
 ok(mode+': then their link is revoked on our server and removed from the list',calls.some(c=>c.action==='revoke'&&c.t===add.t)&&/No one has access yet/.test(await p.evaluate(()=>document.querySelector('#shdMem').innerText)));
 // a person given access with no code: the private link alone is enough
 ok(mode+': the extra code box is off by default',await p.evaluate(()=>document.querySelector('#shdNeedCode')&&!document.querySelector('#shdNeedCode').checked));
 await p.fill('#shdName','Pat');await p.click('[data-shdadd]');await p.waitForTimeout(700);
 const add2=calls.filter(c=>c.action==='add'&&c.label==='Pat')[0];
 const sh2=await p.evaluate(()=>({code:!!document.querySelector('.shdcode'),msg:(document.querySelector('#shdMsg')||{}).value||'',list:document.querySelector('#shdMem').innerText}));
 ok(mode+': with no code ticked, no code is made or sent, and the message has only the link',!!add2&&add2.pin===''&&!sh2.code&&/\/diary#t=/.test(sh2.msg)&&!/code/i.test(sh2.msg)&&/Pat/.test(sh2.list)&&/Show link/.test(sh2.list),JSON.stringify([add2,sh2]).slice(0,300));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
 await p.screenshot({path:process.env.DSHOT?process.env.DSHOT+'-'+mode+'.png':'/dev/null'}).catch(()=>{});
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
