const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1200,height:850},acceptDownloads:true}],['phone',{...devices['iPhone 13'],acceptDownloads:true}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 const setup=(native)=>p.evaluate(native=>{window.__got=[];window.__go=[];window.__shared=null;window.__fail=0;
  window.CD_files={where:()=>'OneDrive',max:5e7,can:()=>true,trash:async()=>true,upload:async()=>({}),download:async(fid,url)=>{window.__got.push(fid);if(window.__fail){const e=new Error('x');e.status=window.__fail;throw e}await new Promise(r=>setTimeout(r,150));return new Blob(['%PDF-1.4 hello'],{type:'application/pdf'})}};
  shrGo=function(u){window.__go.push(u)};
  Object.defineProperty(navigator,'canShare',{value:native?(d=>!!(d&&d.files&&d.files.length)):undefined,configurable:true});
  Object.defineProperty(navigator,'share',{value:native?(async d=>{window.__shared={n:d.files[0].name,t:d.files[0].type,s:d.files[0].size,title:d.title,text:d.text}}):undefined,configurable:true});
  mrItems=[{id:'a',name:'Boiler repair receipt',kind:'receipt',file:'Boiler repair receipt.pdf',fid:'F1',url:'#',size:100,at:Date.now(),date:iso(TODAY)}];view='myrecords';render()},native);
 await setup(false);await p.waitForTimeout(300);
 ok(mode+': every saved record has a Share button',await p.evaluate(()=>!!document.querySelector('.mrlist [data-mrshare]')));
 await p.click('[data-mrshare]');await p.waitForTimeout(40);
 ok(mode+': the Share window opens at once, says the file is being fetched, and the buttons wait',await p.evaluate(()=>!!document.querySelector('#shrOv')&&/Share Boiler repair receipt/.test(document.querySelector('#shrOv').innerText)&&/Getting the file/.test(document.querySelector('#shrOv').innerText)&&document.querySelector('[data-shrwa]').disabled));
 await p.waitForTimeout(500);
 ok(mode+': the file is taken from the person\'s own storage and the buttons then work',await p.evaluate(()=>window.__got[0]==='F1'&&!document.querySelector('[data-shrwa]').disabled&&!document.querySelector('[data-shrmail]').disabled&&!document.querySelector('[data-shrnative]')));
 ok(mode+': it says the file is sent from this device and never seen by us',await p.evaluate(()=>/We never see it/.test(document.querySelector('#shrOv').innerText)));
 // WhatsApp with a number
 await p.fill('#shrTo','07123 456789');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-shrwa]')]);
 const w=await p.evaluate(()=>window.__go[0]);
 ok(mode+': WhatsApp with a mobile number opens that person\'s chat with a message, after saving the file to attach',/^https:\/\/wa\.me\/447123456789\?text=/.test(w)&&decodeURIComponent(w).includes('Boiler repair receipt')&&dl.suggestedFilename()==='Boiler repair receipt.pdf',w+' '+dl.suggestedFilename());
 await p.evaluate(()=>{window.__go=[]});await p.fill('#shrTo','');
 await Promise.all([p.waitForEvent('download'),p.click('[data-shrwa]')]);
 ok(mode+': WhatsApp with no number lets the person choose who',await p.evaluate(()=>/^https:\/\/wa\.me\/\?text=/.test(window.__go[0])));
 // email
 await p.evaluate(()=>{window.__go=[]});await p.fill('#shrTo','sam@example.com');
 await Promise.all([p.waitForEvent('download'),p.click('[data-shrmail]')]);await p.waitForTimeout(600);
 const m=await p.evaluate(()=>window.__go[0]);
 ok(mode+': Email opens a message to that address with the document name as the subject',/^mailto:sam@example\.com\?subject=Boiler%20repair%20receipt&body=/.test(m),m);
 await p.click('[data-shrx]');await p.waitForTimeout(150);
 ok(mode+': Close closes it',await p.evaluate(()=>!document.querySelector('#shrOv')));
 // a phone share sheet
 await setup(true);await p.waitForTimeout(200);await p.click('[data-mrshare]');await p.waitForTimeout(600);
 ok(mode+': where the device can share files, there is a Share button for the phone\'s share sheet',await p.evaluate(()=>!!document.querySelector('[data-shrnative]')));
 await p.click('[data-shrnative]');await p.waitForTimeout(300);
 const sh=await p.evaluate(()=>window.__shared);
 ok(mode+': it hands the PDF itself (with its name) to the share sheet',!!sh&&sh.n==='Boiler repair receipt.pdf'&&sh.t==='application/pdf'&&sh.s>5&&/Boiler repair receipt/.test(sh.text),JSON.stringify(sh));
 ok(mode+': and the window closes afterwards',await p.evaluate(()=>!document.querySelector('#shrOv')));
 // failures
 await setup(false);await p.evaluate(()=>{window.__fail=404});await p.click('[data-mrshare]');await p.waitForTimeout(500);
 ok(mode+': a file that is gone from storage says so and nothing can be sent',await p.evaluate(()=>/no longer in your storage/.test(document.querySelector('#shrOv').innerText)&&document.querySelector('[data-shrwa]').disabled));
 await p.click('[data-shrx]');
 await p.evaluate(()=>{window.CD_files.can=()=>false});await p.click('[data-mrshare]');await p.waitForTimeout(300);
 ok(mode+': with no connection it says so',await p.evaluate(()=>/Could not reach your file storage/.test(document.querySelector('#shrOv').innerText)));
 await p.click('[data-shrx]');
 // the other document lists
 const lists=await p.evaluate(()=>{const f=[{id:'f1',k:'other',name:'Gas cert.pdf',url:'#',fid:'X1'}];const c={id:'zz',files:f};const a=dzInner(c,'other','document');const b=dzInner({id:'zz',files:[{id:'f2',k:'gsrDate',name:'g.pdf',url:'#',fid:'X2'}]},'gsrDate','gas safety certificate');const l=lgDocInner({id:'zz',files:[{id:'f3',k:'gsrDate',name:'g.pdf',url:'#',fid:'X3'}]},'gsrDate');HOME=Object.assign({},HOME,{addr1:'9 Home Close',files:[{id:'h1',k:'other',name:'Deed.pdf',url:'#',fid:'X4',at:Date.now()}]});const d=dsBody('__home');return {a:/data-dzshare="f1"/.test(a),b:/data-dzshare="f2"/.test(b),l:/data-dzshare="f3"/.test(l),d:/data-dsshare="h1"/.test(d)}});
 ok(mode+': Share is on the documents of properties and jobs, on certificates, and on car and home documents',lists.a&&lists.b&&lists.l&&lists.d,JSON.stringify(lists));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
