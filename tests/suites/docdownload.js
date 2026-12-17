const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1200,height:850},acceptDownloads:true}],['phone',{...devices['iPhone 13'],acceptDownloads:true}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 await p.evaluate(()=>{window.__got=[];window.__fail=0;window.CD_files={where:()=>'OneDrive',max:5e7,can:()=>true,trash:async()=>true,upload:async()=>({}),download:async(fid)=>{window.__got.push(fid);if(window.__fail){const e=new Error('x');e.status=window.__fail;throw e}return new Blob(['%PDF-1.4 hello world'],{type:'application/pdf'})}};
  mrItems=[{id:'a',name:'Boiler repair receipt',kind:'receipt',file:'Boiler repair receipt.pdf',fid:'F1',url:'#',size:100,at:Date.now(),date:iso(TODAY)}];view='myrecords';render()});await p.waitForTimeout(300);
 ok(mode+': a Download button sits right beside Share, next to the name',await p.evaluate(()=>{const t=document.querySelector('.mrtitle');return !!t&&!!t.querySelector('[data-mrshare]')&&!!t.querySelector('[data-mrdl]')}));
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-mrdl]')]);
 const path=await dl.path();const body=require('fs').readFileSync(path,'utf8');
 ok(mode+': Download saves the file under its own name, taken from the person\'s storage',dl.suggestedFilename()==='Boiler repair receipt.pdf'&&/%PDF-1\.4 hello world/.test(body)&&await p.evaluate(()=>window.__got[0]==='F1'),dl.suggestedFilename());
 await p.waitForTimeout(200);
 ok(mode+': it says it has downloaded',await p.evaluate(()=>/Downloaded Boiler repair receipt\.pdf/.test(document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.__fail=404});await p.click('[data-mrdl]');await p.waitForTimeout(400);
 ok(mode+': a file that is gone from storage says so',await p.evaluate(()=>/no longer in your storage/.test(document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.__fail=0;window.CD_files.can=()=>false});await p.click('[data-mrdl]');await p.waitForTimeout(300);
 ok(mode+': with no connection it says so',await p.evaluate(()=>/Could not reach your file storage/.test(document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.CD_files.can=()=>true});
 // the other lists
 const lists=await p.evaluate(()=>{const c={id:'zz',files:[{id:'f1',k:'other',name:'Gas cert.pdf',url:'#',fid:'X1'}]};const a=dzInner(c,'other','document');const b2=dzInner({id:'zz',files:[{id:'f2',k:'gsrDate',name:'g.pdf',url:'#',fid:'X2'}]},'gsrDate','gas safety certificate');const l=lgDocInner({id:'zz',files:[{id:'f3',k:'gsrDate',name:'g.pdf',url:'#',fid:'X3'}]},'gsrDate');HOME=Object.assign({},HOME,{addr1:'9 Home Close',files:[{id:'h1',k:'other',name:'Deed.pdf',url:'#',fid:'X4',at:Date.now()}]});const d=dsBody('__home');return {a:/data-dzdl="f1"/.test(a),b:/data-dzdl="f2"/.test(b2),l:/data-dzdl="f3"/.test(l),d:/data-dsdl="h1"/.test(d)}});
 ok(mode+': Download is also on property and job documents, certificates, and car and home documents',lists.a&&lists.b&&lists.l&&lists.d,JSON.stringify(lists));
 // a property document, through the real button
 await p.evaluate(()=>{const c=cases[0];c.files=[{id:'f1',k:'other',name:'Tenancy agreement.pdf',url:'#',fid:'X1'}];openDrawer(c.id)});await p.waitForTimeout(800);
 await p.evaluate(()=>document.querySelectorAll('fieldset button').forEach(x=>/^show$/i.test(x.innerText.trim())&&x.click()));await p.waitForTimeout(400);
 const [d2]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('[data-dzdl="f1"]').click())]);
 ok(mode+': Download on a property document saves it',d2.suggestedFilename()==='Tenancy agreement.pdf'&&await p.evaluate(()=>window.__got.includes('X1')),d2.suggestedFilename());
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
