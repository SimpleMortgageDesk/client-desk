const {chromium,devices}=require('playwright');
(async()=>{const FIX=require('path').resolve(__dirname,'../fixtures/doc-on-table.mjpeg');
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+FIX]});
const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const mock=()=>{window.CD_files={where:()=>'OneDrive',max:50*1048576,can:()=>true,upload:async(f,n,file)=>{window.__f=file;window.__n=n;return {id:'x',name:n,url:'#',folder:{name:f}}},trash:async()=>true}};
const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block',permissions:['camera']});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=landlord');await p.evaluate(()=>localStorage.setItem('cdCamAuto','0'));await p.waitForTimeout(2500);
await p.evaluate(mock);await p.evaluate(()=>{view='myrecords';render()});await p.waitForTimeout(300);
await p.click('[data-mrcam]');await p.waitForTimeout(2200);
ok('Scan opens the live camera, not the phone camera app',await p.evaluate(()=>!!document.querySelector('#camOv')&&!!document.querySelector('#camVid')));
ok('the camera is running',await p.evaluate(()=>document.querySelector('#camVid').videoWidth>0));
const q=await p.evaluate(()=>window.__camQuad);
ok('it finds the document on the screen and keeps a border round it',!!q&&q.length===4,JSON.stringify(q));
const px=await p.evaluate(()=>{const c=document.querySelector('#camLine');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let g=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>150&&d[i+1]>200&&d[i]<200&&d[i+1]>d[i]+30)g++}return g});
ok('the green border is drawn over the picture',px>100,px);
ok('the message says the document is found and only the inside will be saved',await p.evaluate(()=>/Document found[\s\S]*border/.test(document.querySelector('#camTop').innerText)));
await p.screenshot({path:process.env.BSHOT||'/dev/null'}).catch(()=>{});
await p.click('#camShot');await p.waitForTimeout(3500);
ok('the shutter closes the camera and opens the PDF page, cropped to the document',await p.evaluate(()=>!document.querySelector('#camOv')&&!!document.querySelector('#scOv')&&/Cropped to the document/.test(document.querySelector('#scOv').innerText)));
ok('the camera is switched off afterwards',await p.evaluate(()=>window.__camQuad===null&&!window.camSt||camSt===null));
await p.fill('#scName','Camera test');await p.evaluate(()=>document.querySelector('[data-scsave]').click());await p.waitForTimeout(3500);
const sv=await p.evaluate(()=>({n:window.__n,t:window.__f&&window.__f.type,items:mrItems.map(x=>x.name)}));
ok('and it is saved as a PDF with the name typed',sv.n==='Camera test.pdf'&&sv.t==='application/pdf'&&sv.items.includes('Camera test'),JSON.stringify(sv));
// Cancel closes it and leaves nothing behind
await p.click('[data-mrcam]');await p.waitForTimeout(1200);
await p.click('[data-camx]');await p.waitForTimeout(300);
ok('Cancel closes the camera',await p.evaluate(()=>!document.querySelector('#camOv')&&!document.querySelector('#mrFile')));
// the phone camera app button falls back to the normal way
await p.click('[data-mrcam]');await p.waitForTimeout(1200);
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-camnative]')]);
ok('"Phone camera" hands over to the phone\'s own camera app',!!fc&&await p.evaluate(()=>!document.querySelector('#camOv')));
await fc.setFiles([]);
// when the camera is refused, the normal way is used
await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new Error('denied'))});
const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-mrcam]')]);
ok('if the camera is refused, the phone camera app is used instead',!!fc2&&await p.evaluate(()=>!document.querySelector('#camOv')));
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
