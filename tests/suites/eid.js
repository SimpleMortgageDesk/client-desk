const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:375,height:700}]]){
const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const opened=[];await p.addInitScript(()=>{window.__wa=[];window.open=(u)=>{window.__wa.push(u);return null}});
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>{cases.forEach(c=>(c.applicants||[]).forEach(a=>a.phone=''));cases[0].applicants=[{name:'MR ALI KHAN',phone:'07000000011'},{name:'MS TEST TWO',phone:''}];mkItems=[{id:'e1',name:'Invented Yes',phone:'07000000012',consent:'yes'},{id:'e2',name:'Invented Unknown',phone:'07000000013',consent:'unknown'},{id:'e3',name:'Invented No',phone:'07000000014',consent:'no'},{id:'e4',name:'No phone',phone:'',consent:'yes'},{id:'e5',name:'Dup of client',phone:'07000000011',consent:'yes'}];view='marketing';mkTab='eid';render()});
await p.waitForTimeout(500);
const t1=await p.evaluate(()=>({tab:!!document.querySelector('[data-mktab="eid"].on'),rows:[...document.querySelectorAll('#eidList .bdc')].map(x=>x.querySelector('b').textContent),msg:document.querySelector('#eidMsg').value,count:document.querySelector('#eidCount').textContent,txt:document.querySelector('#eidList').innerText}));
const cl=t1.rows.filter(x=>/ALI KHAN|Invented Yes|Dup/.test(x));
ok(mode+': Eid greetings tab shows, message has no name placeholder',t1.tab&&/Eid Mubarak!/.test(t1.msg)&&!/\{name\}/.test(t1.msg),t1.msg);
ok(mode+': lists only people with a phone number, no duplicates, only the opted-out contact left out',t1.rows.length===3&&t1.rows.includes('MR ALI KHAN')&&t1.rows.includes('Invented Yes')&&t1.rows.includes('Invented Unknown')&&!t1.rows.includes('Invented No')&&/left out/.test(t1.txt),JSON.stringify(t1.rows));
await p.fill('#eidQ','ali');await p.waitForTimeout(200);
ok(mode+': search narrows the list',await p.evaluate(()=>document.querySelectorAll('#eidList .bdc').length)===1);
await p.click('[data-eidsend]');await p.waitForTimeout(3000);
const w=await p.evaluate(()=>({u:window.__wa.slice(),sent:document.querySelector('#eidList .bdc.sent')!==null}));
const dec=decodeURIComponent((w.u[0]||'').split('text=')[1]||'');
ok(mode+': WhatsApp opens to the right number with the greeting and no name; marked sent',/wa\.me\/447000000011/.test(w.u[0]||'')&&/^Eid Mubarak! /.test(dec)&&!/Ali|Khan|ALI/i.test(dec)&&w.sent,(w.u[0]||'')+' '+dec);
await p.click('[data-eidocc="adha"]');await p.waitForTimeout(300);
ok(mode+': switching to Eid al-Adha changes the message and the sent mark is separate',await p.evaluate(()=>/Eid al-Adha Mubarak!/.test(document.querySelector('#eidMsg').value)&&!document.querySelector('#eidList .bdc.sent')));
ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
ok(mode+': no script errors',er.length===0,er.join('|'));
await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
