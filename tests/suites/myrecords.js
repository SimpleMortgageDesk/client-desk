const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC','base64');
const mock=()=>{window.CD_files={where:()=>'OneDrive',max:50*1048576,can:()=>true,upload:async(folder,fname,file,sub,root)=>({id:'f'+Math.random().toString(36).slice(2,6),name:fname,url:'https://example.com/'+encodeURIComponent(fname),folder:{name:folder},_root:root}),trash:async()=>true};window.__up=[];const o=window.CD_files.upload;window.CD_files.upload=async function(){window.__up.push([].slice.call(arguments).filter(x=>typeof x==='string'));return o.apply(this,arguments)}};
const top=p=>p.evaluate(()=>[...document.querySelectorAll('#nav button')].filter(x=>x.offsetParent).map(x=>x.innerText.replace(/\n.*/s,'').replace(/\s*\d+ overdue$/,'').trim()));
const side=p=>p.evaluate(()=>[...document.querySelectorAll('#sideTools .sbtn')].filter(x=>x.offsetParent).map(x=>x.innerText.trim()));
// order of the tabs
let ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});let p=await ctx.newPage();let er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
let t=await top(p);
ok('landlord: the tabs run To do, Reminders, Calendar, My Properties and Cars, My Records and Receipts',JSON.stringify(t.slice(0,5))==='["To do","Reminders","Calendar","My Properties and Cars","My Records and Receipts"]',JSON.stringify(t));
for(const tr of ['plumber','accountant','beauty','mortgage']){await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2300);const sd=await side(p);const tp=await top(p);const i=sd.indexOf('My Properties and Cars');
 ok(tr+': My Records and Receipts is in the left menu'+(tr==='mortgage'?'':' right after My Properties and Cars'),tr==='mortgage'?sd.includes('My Records and Receipts'):(i>-1&&sd[i+1]==='My Records and Receipts'),JSON.stringify(sd));}
// the page, an upload with a name, and delete
await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
await p.evaluate(mock);
await p.click('#nav button[data-v="myrecords"]');await p.waitForTimeout(600);
ok('the page opens with a Records and Receipts heading, an Upload button and the Receipt/Record choice',await p.evaluate(()=>/My Records and Receipts/.test(document.querySelector('#view').innerText)&&!!document.querySelector('[data-mrup]')&&!!document.querySelector('#mrKind')&&/Nothing saved yet/.test(document.querySelector('#view').innerText)));
ok('on a computer there is no Take photo button',await p.evaluate(()=>!document.querySelector('[data-mrcam]')));
let [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-mrup]')]);
await fc.setFiles({name:'scan_0042.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 test file')});await p.waitForTimeout(500);
ok('a PDF asks for a name first, suggesting its file name',await p.evaluate(()=>!!document.querySelector('#mrNameOv')&&document.querySelector('#mrName').value==='scan 0042'));
await p.fill('#mrName','Boiler repair receipt');await p.click('[data-mrnsave]');await p.waitForTimeout(900);
let li=await p.evaluate(()=>({txt:document.querySelector('#view').innerText,n:mrItems.length,it:mrItems[0],up:window.__up[0]}));
ok('after saving, it is on the list under the name given, as a Receipt',li.n===1&&/Boiler repair receipt/.test(li.txt)&&/Receipt ·/.test(li.txt)&&li.it.kind==='receipt'&&li.it.name==='Boiler repair receipt',JSON.stringify(li).slice(0,300));
ok('it went to Records and Receipts › Receipts in the person\'s own storage, named with what they typed',li.up&&li.up.includes('Receipts')&&li.up.includes('Records and Receipts')&&li.up.some(x=>/^Boiler repair receipt\.pdf$/.test(x)),JSON.stringify(li.up));
await p.selectOption('#mrKind','record');
[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-mrup]')]);
await fc.setFiles({name:'lease.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 lease')});await p.waitForTimeout(400);
await p.fill('#mrName','Tenancy agreement 12 Oak Road');await p.press('#mrName','Enter');await p.waitForTimeout(900);
li=await p.evaluate(()=>({n:mrItems.length,rec:mrItems.filter(x=>x.kind==='record').length,up:window.__up[1]}));
ok('a Record is saved in the Records folder',li.n===2&&li.rec===1&&li.up.includes('Records'),JSON.stringify(li));
await p.click('[data-mrf="record"]');await p.waitForTimeout(300);
ok('the Records filter shows only records',await p.evaluate(()=>/Tenancy agreement/.test(document.querySelector('.mrlist').innerText)&&!/Boiler/.test(document.querySelector('.mrlist').innerText)));
await p.click('[data-mrf="all"]');await p.waitForTimeout(200);
ok('each item has an Open link that opens in a new tab safely',await p.evaluate(()=>{const a=document.querySelector('.mrlist a');return !!a&&a.target==='_blank'&&/noopener/.test(a.rel)&&/example\.com/.test(a.href)}));
await p.click('[data-mrrm]');await p.waitForTimeout(150);
ok('Delete asks for a second press',await p.evaluate(()=>mrItems.length===2&&/Delete\?/.test(document.querySelector('[data-mrrm]').textContent)));
await p.click('[data-mrrm]');await p.waitForTimeout(600);
ok('then it is removed from the list',await p.evaluate(()=>mrItems.length===1));
// a photo: named, made into a PDF, saved
await p.selectOption('#mrKind','receipt');
[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-mrup]')]);
await fc.setFiles({name:'photo.png',mimeType:'image/png',buffer:PNG});await p.waitForTimeout(1500);
ok('a photo opens the PDF window with a Name box',await p.evaluate(()=>!!document.querySelector('#scOv')&&!!document.querySelector('#scName')));
await p.fill('#scName','Plumber invoice');await p.waitForTimeout(200);
await p.evaluate(()=>{const s=document.querySelector('[data-scsave]');s&&!s.disabled&&s.click()});await p.waitForTimeout(2500);
li=await p.evaluate(()=>({n:mrItems.length,names:mrItems.map(x=>x.name),f:mrItems.map(x=>x.file)}));
ok('and is saved as a PDF under that name',li.n===2&&li.names.includes('Plumber invoice')&&li.f.includes('Plumber invoice.pdf'),JSON.stringify(li));
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
ok('no script errors',er.length===0,er.join('|'));
await ctx.close();
// a phone: Take photo is there, and the Menu has the tab
ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});p=await ctx.newPage();er=[];p.on('pageerror',e=>er.push(e.message));
for(const tr of ['landlord','plumber']){
 await p.goto('http://localhost:8766/?test='+tr);await p.waitForTimeout(2500);await p.evaluate(mock);
 await p.evaluate(()=>{const m=document.querySelector('#mnuBtn');m&&m.click()});
 ok('phone '+tr+': the Menu has My Records and Receipts',await p.evaluate(()=>[...document.querySelectorAll('#mnuPanel button[role=menuitem]')].some(x=>x.innerText.trim()==='My Records and Receipts')));
 await p.evaluate(()=>{view='myrecords';render()});await p.waitForTimeout(500);
 ok('phone '+tr+': Take photo and Upload are both there',await p.evaluate(()=>!!document.querySelector('[data-mrcam]')&&!!document.querySelector('[data-mrup]')));
 ok('phone '+tr+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
}
ok('phone: no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
