const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
// helpers inside the page: a photo of a paper on a table, in good or poor light
await p.evaluate(()=>{
 window.mkPhoto=(paper)=>new Promise(res=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const x=c.getContext('2d');x.fillStyle='rgb(40,30,22)';x.fillRect(0,0,1200,900);
  x.save();x.translate(600,450);x.rotate(0.06);x.fillStyle=paper;x.fillRect(-280,-380,560,760);x.fillStyle='#111';for(let i=0;i<16;i++)x.fillRect(-230,-330+i*40,380+((i*37)%120),12);x.restore();
  c.toBlob(b=>res(new File([b],'p.png',{type:'image/png'})),'image/png')});
 window.lumOf=(blob,box)=>new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const w=im.width,h=im.height;const d=x.getImageData(w*0.05,h*0.02,w*0.9,h*0.04).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114;res({lum:s/(d.length/4),w,h})};im.src=URL.createObjectURL(blob)})});
const dim=await p.evaluate(async()=>{const f=await mkPhoto('rgb(112,112,106)');const out=await scCropFile(f);return {type:out.type,...(await lumOf(out))}});
ok('a dim photo (paper about 110 out of 255) comes out with white paper',dim.lum>215,JSON.stringify(dim));
ok('and it is cropped to the page (tall, not the wide table photo)',dim.h>dim.w*1.1,JSON.stringify(dim));
const good=await p.evaluate(async()=>{const f=await mkPhoto('rgb(246,246,242)');const out=await scCropFile(f);return {...(await lumOf(out))}});
ok('a photo that is already bright is left alone',good.lum>235&&good.lum<250,JSON.stringify(good));
// the scan window: brighten is on by default and can be undone
const ui=await p.evaluate(async()=>{const f=await mkPhoto('rgb(112,112,106)');window.__done=null;scOpen({files:[f],source:'file',dest:'x',ask:'',done:(pf)=>{window.__done=pf}});await new Promise(r=>setTimeout(r,2500));
 const lum=async()=>{const r=await fetch(scPages[0].thumb);const bl=await r.blob();return (await lumOf(bl)).lum};
 const a=await lum();const b1=document.querySelector('[data-scact="bright"]');const t1=b1&&b1.textContent;b1.click();await new Promise(r=>setTimeout(r,400));const off=await lum();const t2=document.querySelector('[data-scact="bright"]').textContent;document.querySelector('[data-scact="bright"]').click();await new Promise(r=>setTimeout(r,400));const on=await lum();
 return {a,off,on,t1,t2,flag:scPages[0].bright}});
ok('in the scan window the page is brightened by default, with an Undo brighten button',ui.t1==='Undo brighten'&&ui.a>200,JSON.stringify(ui));
ok('Undo brighten shows the photo as it was, and the button then says Brighten',ui.off<150&&ui.t2==='Brighten',JSON.stringify(ui));
ok('pressing it again brightens again',ui.on>200&&ui.flag===true,JSON.stringify(ui));
await p.evaluate(()=>document.querySelector('[data-scsave]').click());await p.waitForTimeout(3000);
ok('saving still gives one PDF',await p.evaluate(()=>!!window.__done&&window.__done.type==='application/pdf'));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
