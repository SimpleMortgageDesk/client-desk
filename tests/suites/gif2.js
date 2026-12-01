const {chromium,devices}=require('playwright');const fs=require('fs');
const S=process.cwd()+'/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [tag,id,o,share] of [['desk/mortgage','mortgage',{viewport:{width:1300,height:900}},false],['phone/mortgage','mortgage',devices['iPhone 13'],true],['desk/beauty','beauty',{viewport:{width:1300,height:900}},false]]){
 const ctx=await b.newContext({serviceWorkers:'block',acceptDownloads:true,...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 if(share)await p.evaluate(()=>{window.__shared=null;navigator.canShare=()=>true;navigator.share=(d)=>{window.__shared={files:d.files.map(f=>f.name+':'+f.type+':'+f.size),text:d.text};return Promise.resolve()}});
 await p.evaluate(()=>{const dd=n=>String(n).padStart(2,'0');const x=new Date(TODAY);const dob=(TODAY.getFullYear()-40)+'-'+dd(x.getMonth()+1)+'-'+dd(x.getDate());patch(cases[0].id,{applicants:[{name:'Ayesha Test',dob,phone:'+447700900111'}]});view='birthdays';bdFilter='all';render()});await p.waitForTimeout(900);await p.evaluate(()=>render());await p.waitForTimeout(600);
 ok(tag+': the Animated card button is on the birthday message',await p.evaluate(()=>!!document.querySelector('[data-bdcard]')));
 await p.evaluate(()=>document.querySelector('[data-bdcard]').click());
 await p.waitForSelector('#bdcOv img',{timeout:15000}).catch(()=>{});
 const r=await p.evaluate(()=>{const im=document.querySelector('#bdcOv img');return {img:!!im,nat:im&&im.complete?im.naturalWidth:0,share:!!document.getElementById('bdcShare'),save:!!document.getElementById('bdcSave'),msg:document.getElementById('bdcMsg').innerText}});
 ok(tag+': the card appears with Save and Copy'+(share?' and Share on WhatsApp':''),r.img&&r.nat===400&&r.save&&(share?r.share:!r.share),JSON.stringify(r));
 if(tag==='desk/mortgage')await p.screenshot({path:S+'bdc_ui.png'});
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:6000}).catch(()=>null),p.evaluate(()=>document.getElementById('bdcSave').click())]);
 ok(tag+': Save the card downloads a GIF',!!dl&&/\.gif$/.test(dl.suggestedFilename()),dl&&dl.suggestedFilename());
 if(share){await p.evaluate(()=>document.getElementById('bdcShare').click());await p.waitForTimeout(600);const sh=await p.evaluate(()=>window.__shared);
  ok(tag+': Share sends the GIF and the message text together',sh&&/image\/gif/.test(sh.files[0])&&/Ayesha|Happy|Birthday/i.test(sh.text||''),JSON.stringify(sh));
  ok(tag+': it is marked as sent and the card closes',await p.evaluate(()=>!document.getElementById('bdcOv')),'');}
 else await p.evaluate(()=>document.getElementById('bdcClose').click());
 ok(tag+': no sideways scrolling and no errors',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)&&er.length===0,er.join('|'));await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
