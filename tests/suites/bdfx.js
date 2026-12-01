const {chromium,devices}=require('playwright');
const S=process.cwd()+'/';
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [tag,id,o] of [['desk/mortgage','mortgage',{viewport:{width:1300,height:900}}],['phone/mortgage','mortgage',devices['iPhone 13']],['desk/beauty','beauty',{viewport:{width:1300,height:900}}],['desk/reduced','mortgage',{viewport:{width:1300,height:900},reducedMotion:'reduce'}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 await p.evaluate(()=>{const t=new Date(TODAY),dd=n=>String(n).padStart(2,'0');const mk=(y,days)=>{const x=new Date(TODAY);x.setDate(x.getDate()+days);return (TODAY.getFullYear()-y)+'-'+dd(x.getMonth()+1)+'-'+dd(x.getDate())};
  patch(cases[0].id,{applicants:[{name:'Ayesha Test',dob:mk(40,0),phone:'+447700900111'}]});cases[1]&&patch(cases[1].id,{applicants:[{name:'Ben Sample',dob:mk(30,20),phone:'+447700900222'}]});view='birthdays';bdFilter='all';render()});await p.waitForTimeout(500);await p.evaluate(()=>{render()});
 await p.waitForTimeout(900);
 const fx=()=>p.evaluate(()=>document.querySelectorAll('.bdfx').length);
 ok(tag+': a birthday today gets confetti and balloons the first time you see it',tag.includes('reduced')?(await fx())===0:(await fx())===1,String(await fx()));
 if(!tag.includes('reduced')){const pc=await p.evaluate(()=>({conf:document.querySelectorAll('.bdfx i').length,ball:document.querySelectorAll('.bdfx b').length,inCard:!!document.querySelector('.bdc .bdfx'),pe:getComputedStyle(document.querySelector('.bdfx')).pointerEvents}));ok(tag+': confetti pieces and balloons are there, and do not block clicks',pc.conf>=30&&pc.ball>=4&&pc.inCard&&pc.pe==='none',JSON.stringify(pc));
  if(tag==='desk/mortgage')await p.screenshot({path:S+'bdfx.png'});
  await p.waitForTimeout(4000);ok(tag+': it clears itself after a few seconds',(await fx())===0);
  await p.evaluate(()=>{document.querySelector('[data-bdshuf]').click()});await p.waitForTimeout(500);
  ok(tag+': Another message brings the celebration again',(await fx())===1);await p.waitForTimeout(4000);
  const opn=await p.evaluate(()=>{const b=document.querySelector('[data-bdopen]');if(b){b.click();return true}return false});await p.waitForTimeout(500);
  if(opn)ok(tag+': opening another person\'s message celebrates too',(await fx())===1);
  await p.waitForTimeout(4000);
  await p.evaluate(()=>{window.waGo=function(){};document.querySelector('[data-bdsend]').click()});await p.waitForTimeout(500);ok(tag+': sending on WhatsApp celebrates',(await fx())===1);
  // the message box stays usable while confetti falls
  const edit=await p.evaluate(()=>{const t=document.querySelector('[data-bdmsg]');return !!t&&!t.disabled});ok(tag+': the message box is still editable',edit);
 }
 ok(tag+': no sideways scrolling and no errors',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)&&er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
