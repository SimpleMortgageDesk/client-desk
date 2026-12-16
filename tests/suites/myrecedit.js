const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1200,height:850}}],['phone',{...devices['iPhone 13']}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 await p.evaluate(()=>{window.__r=[];window.__fail=0;window.CD_files={where:()=>'OneDrive',max:50*1048576,can:()=>true,trash:async()=>true,upload:async()=>({}),rename:async(id,name)=>{window.__r.push([id,name]);if(window.__fail){const e=new Error('x');e.status=window.__fail;throw e}return {name,url:'https://example.com/'+encodeURIComponent(name)}}};
  mrItems=[{id:'a',name:'Eye test',kind:'receipt',file:'Eye test.pdf',fid:'F1',url:'https://example.com/old',size:480000,at:Date.now(),date:iso(TODAY)},{id:'b',name:'Lease',kind:'record',file:'Lease.pdf',fid:'F2',url:'#',size:900000,at:Date.now()-1000,date:iso(TODAY),note:'Signed copy, 12 months'}];view='myrecords';render()});await p.waitForTimeout(400);
 ok(mode+': each row has Open, Edit and Delete, and the saved note shows on its row',await p.evaluate(()=>document.querySelectorAll('.mrlist li').length===2&&[...document.querySelectorAll('.mrlist li')].every(l=>l.querySelector('[data-mredit]')&&l.querySelector('[data-mrrm]'))&&/Signed copy, 12 months/.test(document.querySelector('.mrlist').innerText)));
 ok(mode+': a row with no note offers "+ Add a note"',await p.evaluate(()=>/\+ Add a note/.test(document.querySelector('.mrlist li').innerText)));
 // + Add a note opens the edit box with the cursor in Notes
 await p.click('.mraddnote');await p.waitForTimeout(200);
 ok(mode+': "+ Add a note" opens the edit form with the cursor in the Notes box',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='mrNote'&&!!document.querySelector('#mrEdit')));
 await p.fill('#mrNote','Paid by card');await p.click('[data-mrsave]');await p.waitForTimeout(300);
 const r1=await p.evaluate(()=>({n:mrItems[0].name,note:mrItems[0].note,calls:window.__r.length,txt:document.querySelector('.mrlist').innerText}));
 ok(mode+': a note alone is saved without renaming the file',r1.note==='Paid by card'&&r1.calls===0&&/Paid by card/.test(r1.txt)&&r1.n==='Eye test',JSON.stringify(r1));
 // rename
 await p.click('[data-mredit]');await p.waitForTimeout(150);
 ok(mode+': Edit opens the name and notes boxes with what is saved',await p.evaluate(()=>document.querySelector('#mrEdit').value==='Eye test'&&document.querySelector('#mrNote').value==='Paid by card'));
 await p.fill('#mrEdit','Eye test Dec 2026');await p.click('[data-mrsave]');await p.waitForTimeout(500);
 const r2=await p.evaluate(()=>({calls:window.__r,item:mrItems[0],txt:document.querySelector('.mrlist').innerText}));
 ok(mode+': a new name renames the file in the person\'s storage, keeping .pdf',r2.calls.length===1&&r2.calls[0][0]==='F1'&&r2.calls[0][1]==='Eye test Dec 2026.pdf',JSON.stringify(r2.calls));
 ok(mode+': and the list shows the new name, the kept note and the new link',r2.item.name==='Eye test Dec 2026'&&r2.item.file==='Eye test Dec 2026.pdf'&&/example\.com\/Eye/.test(r2.item.url)&&/Eye test Dec 2026/.test(r2.txt)&&r2.item.note==='Paid by card',JSON.stringify(r2.item));
 // failure keeps the old name
 await p.evaluate(()=>{window.__fail=409});await p.click('[data-mredit]');await p.fill('#mrEdit','Clash');await p.click('[data-mrsave]');await p.waitForTimeout(500);
 ok(mode+': if the storage refuses the name, the old name is kept and it says why',await p.evaluate(()=>mrItems[0].name==='Eye test Dec 2026'&&/already has that name/.test(document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.__fail=0});
 // offline
 await p.evaluate(()=>{window.CD_files.can=()=>false});await p.click('[data-mredit]');await p.fill('#mrEdit','Offline name');await p.click('[data-mrsave]');await p.waitForTimeout(300);
 ok(mode+': with no connection the name is not changed and it says so',await p.evaluate(()=>mrItems[0].name==='Eye test Dec 2026'&&/Could not reach your file storage/.test(document.querySelector('#toast').textContent)));
 await p.evaluate(()=>{window.CD_files.can=()=>true});
 // Escape cancels, Enter saves
 await p.click('[data-mredit]');await p.fill('#mrEdit','Not saved');await p.press('#mrEdit','Escape');await p.waitForTimeout(150);
 ok(mode+': Escape cancels the edit',await p.evaluate(()=>!document.querySelector('#mrEdit')&&mrItems[0].name==='Eye test Dec 2026'));
 await p.click('[data-mredit]');await p.fill('#mrEdit','Eye test final');await p.press('#mrEdit','Enter');await p.waitForTimeout(400);
 ok(mode+': Enter in the name box saves',await p.evaluate(()=>mrItems[0].name==='Eye test final'));
 ok(mode+': a long note and odd characters are shown as plain text',await (async()=>{await p.evaluate(()=>{mrItems[1].note='<b>x</b> & "q"';render()});await p.waitForTimeout(150);return p.evaluate(()=>!document.querySelector('.mrnote b')&&/<b>x<\/b>/.test(document.querySelector('.mrlist').innerText))})());
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 if(process.env.BSHOT&&mode==='computer'){await p.evaluate(()=>{mrEdit=mrItems[1].id;render()});await p.waitForTimeout(200);await p.screenshot({path:process.env.BSHOT,clip:{x:200,y:120,width:1000,height:520}})}
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
