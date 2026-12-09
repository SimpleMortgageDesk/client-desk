const {chromium,devices}=require('playwright');const fs=require('fs');const cp=require('child_process');
const TOK='0123456789abcdef0123456789abcdef';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
/* ---- the page the client opens ---- */
for(const [mode,o] of [['phone',{...devices['iPhone 13']}],['desk',{viewport:{width:1200,height:900}}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/receipts.html#t=not-a-code');await p.waitForTimeout(500);
 ok(mode+': a link with no proper code says it is not complete',await p.evaluate(()=>!document.getElementById('bad').hidden&&document.getElementById('app').hidden));
 await p.goto('http://localhost:8766/receipts.html#t='+TOK+'&b='+encodeURIComponent('Atik Raza Mortgages')+'&c=Asim');await p.waitForTimeout(500);
 ok(mode+': the page names the accountant and the client',await p.evaluate(()=>document.getElementById('bad').hidden&&/Atik Raza Mortgages/.test(document.getElementById('biz').textContent)&&/Asim/.test(document.getElementById('forwho').textContent)));
 ok(mode+': the camera button asks for the back camera',await p.evaluate(()=>{const i=document.getElementById('cam');return i.getAttribute('capture')==='environment'&&/image/.test(i.accept)}));
 ok(mode+': Send waits until there is a photo',await p.evaluate(()=>document.getElementById('send').disabled));
 // two photos
 await p.setInputFiles('#cam','docs/gas.png');await p.waitForSelector('.th');
 await p.setInputFiles('#pick',['docs/f_std_0.png','docs/f_std_10.png']);await p.waitForFunction(()=>document.querySelectorAll('.th').length===3,null,{timeout:8000});
 ok(mode+': three photos show as pictures and Send is ready',await p.evaluate(()=>document.querySelectorAll('.th').length===3&&!document.getElementById('send').disabled&&/3 documents ready/.test(document.getElementById('count').innerText)));
 await p.evaluate(()=>document.querySelector('.th .x').click());await p.waitForTimeout(200);
 ok(mode+': a picture can be removed',await p.evaluate(()=>document.querySelectorAll('.th').length===2&&/Send 2 documents/.test(document.getElementById('send').innerText)));
 await p.fill('#note','Fuel for March');
 // the send: capture what is posted
 let posted=null;
 await p.route('**/api/receipt',async r=>{posted=r.request().postDataBuffer();await r.fulfill({status:200,body:'{"ok":true}',contentType:'application/json'})});
 await p.evaluate(()=>document.getElementById('send').click());await p.waitForSelector('#done:not([hidden])',{timeout:10000});
 ok(mode+': after sending it says thank you and names the accountant',await p.evaluate(()=>/Atik Raza Mortgages/.test(document.getElementById('donemsg').innerText)));
 const body=posted?posted.toString('latin1'):'';
 ok(mode+': the private code and note were sent with it',body.includes(TOK)&&body.includes('Fuel for March')&&/name="pages"[\s\S]*?\r\n\r\n2\r\n/.test(body));
 const i=body.indexOf('%PDF-1.4'),j=body.lastIndexOf('%%EOF');
 ok(mode+': a PDF was sent',i>0&&j>i,String(i)+','+String(j));
 if(i>0&&j>i){
  const pdf=Buffer.from(body.slice(i,j+6),'latin1');
  // every offset in the table points at its object
  const txt=pdf.toString('latin1');const sx=txt.lastIndexOf('startxref');const xo=+txt.slice(sx+9).trim().split('\n')[0];
  const lines=txt.slice(xo).split('\n');const cnt=+lines[1].split(' ')[1];let good=true;
  for(let k=1;k<cnt;k++){const off=+lines[2+k].slice(0,10);if(!txt.slice(off).startsWith(k+' 0 obj'))good=false}
  ok(mode+': the PDF table of contents is correct and it has 2 pages',good&&(txt.match(/\/Type \/Page /g)||[]).length===2&&/\/Count 2/.test(txt),String(good));
  fs.writeFileSync('r.pdf',pdf);
  try{const out=cp.execFileSync('pdfinfo',['r.pdf']).toString();ok(mode+': a PDF reader opens it (2 pages)',/Pages:\s+2/.test(out)&&!/Error/.test(out),out)}catch(e){if(e.code!=='ENOENT')ok(mode+': a PDF reader opens it',false,String(e.message).slice(0,200))}
 }
 // not switched on / expired / too many
 for(const [st,txt] of [[404,/not switched on yet/],[410,/expired/],[429,/Too many/]]){
  const q=await p.context().newPage();
  await q.route('**/api/receipt',r=>r.fulfill({status:st,body:''}));
  await q.goto('http://localhost:8766/receipts.html#t='+TOK+'&c=Asim');await q.waitForTimeout(400);
  await q.setInputFiles('#pick','docs/gas.png');await q.waitForSelector('.th');await q.evaluate(()=>document.getElementById('send').click());await q.waitForTimeout(700);
  ok(mode+': a '+st+' reply gives a plain message and keeps the photos',await q.evaluate(t=>t.test(document.getElementById('status').innerText)&&document.querySelectorAll('.th').length===1&&!document.getElementById('send').disabled,txt));
  await q.close();
 }
 {const q=await p.context().newPage();await q.route('**/api/receipt',r=>r.fulfill({status:404,body:'{"error":"unknown link"}',contentType:'application/json'}));
  await q.goto('http://localhost:8766/receipts.html#t='+TOK+'&c=Asim');await q.waitForTimeout(400);await q.setInputFiles('#pick','docs/gas.png');await q.waitForSelector('.th');await q.evaluate(()=>document.getElementById('send').click());await q.waitForTimeout(700);
  ok(mode+': our server saying "unknown link" gives "not active, ask for a new one"',await q.evaluate(()=>/not active/.test(document.getElementById('status').innerText)));await q.close()}
 ok(mode+': no sideways scrolling',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
/* ---- the accountant's side ---- */
{const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=accountant');await p.waitForTimeout(2800);await p.addStyleTag({content:'#mdTest{display:none!important}'});
 await p.evaluate(()=>{view='cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(800);
 ok('accountant: a client has a "Request Client Documents" button',await p.evaluate(()=>{const b=document.getElementById('rcptBtn');return !!b&&/Request Client Documents/.test(b.textContent)}));
 await p.evaluate(()=>document.getElementById('rcptBtn').click());await p.waitForTimeout(500);
 const l1=await p.evaluate(()=>({link:document.getElementById('rcLink').value,txt:document.getElementById('rcTxt').value}));
 ok('accountant: a private link is made for the client',/\/r\/[a-z0-9]{12}$/.test(l1.link)&&l1.txt.includes(l1.link),JSON.stringify(l1));
 await p.evaluate(()=>document.getElementById('rcX').click());await p.waitForTimeout(300);
 await p.evaluate(()=>document.getElementById('rcptBtn').click());await p.waitForTimeout(400);
 const l2=await p.evaluate(()=>document.getElementById('rcLink').value);
 ok('accountant: the same client keeps the same link',l2===l1.link,l1.link+' vs '+l2);
 // another client has a different link
 await p.evaluate(()=>{document.getElementById('rcX').click();closeDrawer();openDrawer(cases[1].id)});await p.waitForTimeout(700);
 await p.evaluate(()=>document.getElementById('rcptBtn').click());await p.waitForTimeout(400);
 const l3=await p.evaluate(()=>document.getElementById('rcLink').value);
 ok('accountant: another client has a different link',l3!==l1.link&&/\/r\/[a-z0-9]{12}$/.test(l3));
 // making a new link needs a second press
 await p.evaluate(()=>document.getElementById('rcNew').click());await p.waitForTimeout(150);
 ok('accountant: a new link asks first',await p.evaluate(()=>/Confirm/.test(document.getElementById('rcNew').innerText))&&(await p.evaluate(()=>document.getElementById('rcLink').value))===l3);
 await p.evaluate(()=>document.getElementById('rcNew').click());await p.waitForTimeout(300);
 const l4=await p.evaluate(()=>document.getElementById('rcLink').value);
 ok('accountant: after confirming, the link changes',l4!==l3&&/\/r\/[a-z0-9]{12}$/.test(l4));
 // the link opens the client page for that client
 const pg=await p.context().newPage();const page=(await (await fetch('http://localhost:8766/receipts.html')).text()).replace(/<script src="\/receipts\.js/,'<script src="http://localhost:8766/receipts.js').replace('href="/icon-192.png?v=3"','href="data:,"');
 let asked='';await pg.route('**/r/*',r=>r.fulfill({status:200,contentType:'text/html',body:page}));
 await pg.route('**/api/receipt-info*',r=>{asked=r.request().url();r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"b":"Raza Accountants","c":"Asim"}'})});
 await pg.goto('http://localhost:8766'+new URL(l4).pathname);await pg.waitForTimeout(700);
 ok('accountant: the short link opens the client page for that client',await pg.evaluate(()=>!document.getElementById('app').hidden&&document.getElementById('bad').hidden&&/Raza Accountants/.test(document.getElementById('biz').textContent)&&/Asim/.test(document.getElementById('forwho').textContent)&&/Send documents/.test(document.getElementById('send').innerText))&&asked.includes('t='+new URL(l4).pathname.split('/').pop()),asked);
 await pg.close();
 const pg2=await p.context().newPage();await pg2.route('**/r/*',r=>r.fulfill({status:200,contentType:'text/html',body:page}));await pg2.route('**/api/receipt-info*',r=>r.fulfill({status:404,contentType:'application/json',body:'{"error":"unknown link"}'}));
 await pg2.goto('http://localhost:8766/r/abcdefg23456');await pg2.waitForTimeout(600);
 ok('accountant: a short link the server does not know says it is not active',await pg2.evaluate(()=>!document.getElementById('bad').hidden&&/not active/.test(document.getElementById('badmsg').innerText)&&document.getElementById('app').hidden));
 ok('accountant: no script errors',er.length===0,er.join('|'));await p.close()}
// other trades do not have it
for(const id of ['gas','landlord','plumber','solicitor','driving']){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2600);
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 ok(id+': no "Request Client Documents" button',await p.evaluate(()=>!document.getElementById('rcptBtn')));await p.close()}
{const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2600);await p.addStyleTag({content:'#mdTest{display:none!important}'});
 await p.evaluate(()=>{view='cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 ok('mortgage: has "Request Client Documents", top right beside Document reader',await p.evaluate(()=>{const b=document.getElementById('rcptBtn');return !!b&&/Request Client Documents/.test(b.textContent)&&!!b.parentElement.querySelector('#docBtn')}));
 await p.evaluate(()=>document.getElementById('rcptBtn').click());await p.waitForTimeout(500);
 const n0=await p.evaluate(()=>(cases[0].notes||[]).length);
 await p.evaluate(()=>{window.waGo=()=>{};document.getElementById('rcNum')&&(document.getElementById('rcNum').value='07700900111');document.getElementById('rcCopy').disabled=false;document.getElementById('rcCopy').click()});await p.waitForTimeout(500);
 const nn=await p.evaluate(()=>cases[0].notes||[]);
 ok('mortgage: sending a request adds a dated note to the client notes',nn.length===n0+1&&/Asked for documents/.test(nn[nn.length-1].text)&&nn[nn.length-1].ts>Date.now()-10000,JSON.stringify(nn.slice(-1)));
 await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
