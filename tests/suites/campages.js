const {chromium,devices}=require('playwright');
(async()=>{const FIX=require('path').resolve(__dirname,'../fixtures/doc-on-table.mjpeg');
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+FIX]});
const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const TOK='0123456789abcdef0123456789abcdef';
// ---- the page clients use to send documents: the same live camera and crop
let ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block',permissions:['camera']});let p=await ctx.newPage();let er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/receipts.html#t='+TOK+'&b='+encodeURIComponent('Example Accountants')+'&c=Sam');await p.evaluate(()=>localStorage.setItem('cdCamAuto','0'));await p.waitForTimeout(800);
await p.click('#camBtn');await p.waitForTimeout(2200);
ok('client page: Scan opens the live camera',await p.evaluate(()=>!!document.querySelector('#camOv')&&document.querySelector('#camVid').videoWidth>0));
ok('client page: it draws the border round the document',await p.evaluate(()=>!!window.__camQuad&&/Document found/.test(document.querySelector('#camTop').innerText)));
await p.click('#camShot');await p.waitForSelector('.th',{timeout:8000});await p.waitForTimeout(500);
const th=await p.evaluate(()=>{const i=document.querySelector('.th img');return {w:i.naturalWidth,h:i.naturalHeight}});
ok('client page: the photo is cropped to the document (a tall page, not the wide table photo)',th.h>th.w*1.3,JSON.stringify(th));
ok('client page: the camera is closed and Send is ready',await p.evaluate(()=>!document.querySelector('#camOv')&&!document.getElementById('send').disabled));
ok('client page: no script errors',er.length===0,er.join('|'));
await ctx.close();
// ---- a computer has no camera button change: the normal file box still works
ctx=await b.newContext({viewport:{width:1200,height:900},serviceWorkers:'block'});p=await ctx.newPage();er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/receipts.html#t='+TOK+'&b=X&c=Y');await p.evaluate(()=>localStorage.setItem('cdCamAuto','0'));await p.waitForTimeout(600);
await p.setInputFiles('#cam',require('path').resolve(__dirname,'../fixtures/docs/gas.png'));await p.waitForSelector('.th',{timeout:8000});
ok('client page on a computer: a chosen photo still works',await p.evaluate(()=>document.querySelectorAll('.th').length===1));
ok('client page on a computer: no script errors',er.length===0,er.join('|'));
await ctx.close();
// ---- the app: car and home documents are scanned too (cropped, one PDF, named)
ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block',permissions:['camera']});p=await ctx.newPage();er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=landlord');await p.evaluate(()=>localStorage.setItem('cdCamAuto','0'));await p.waitForTimeout(2500);
await p.evaluate(()=>{window.CD_files={where:()=>'OneDrive',max:50*1048576,can:()=>true,upload:async(f,n,file,sub,root)=>{window.__f=file;window.__n=n;window.__root=root;return {id:'x',name:n,url:'#',folder:{name:f}}},trash:async()=>true};HOME=Object.assign({},HOME,{addr1:'9 Home Close'})});
await p.evaluate(()=>dsPick('__home','other',true));await p.waitForTimeout(2200);
ok('home documents: Scan opens the live camera',await p.evaluate(()=>!!document.querySelector('#camOv')));
await p.click('#camShot');await p.waitForTimeout(3500);
ok('home documents: then the scan page opens, cropped to the document, asking for a name',await p.evaluate(()=>!!document.querySelector('#scOv')&&/Cropped to the document/.test(document.querySelector('#scOv').innerText)&&!!document.querySelector('#scName')));
await p.fill('#scName','Buildings insurance');await p.evaluate(()=>document.querySelector('[data-scsave]').click());await p.waitForTimeout(3500);
const sv=await p.evaluate(()=>({n:window.__n,t:window.__f&&window.__f.type,root:window.__root}));
ok('home documents: it is saved as a PDF with that name, in the Home folder',sv.n==='Buildings insurance.pdf'&&sv.t==='application/pdf'&&sv.root==='Home',JSON.stringify(sv));
ok('app: no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
