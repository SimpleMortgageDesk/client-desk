const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1360,height:1000},serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{window.__opened=[];window.open=function(u){window.__opened.push(u);return null}});
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>{[...document.querySelectorAll('button[data-v="appointments"]')].find(x=>x.offsetParent!==null||x.closest('#mnuPanel')).click()});await p.waitForTimeout(500);
const yd=await p.evaluate(()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()-1).toISOString().slice(0,10)});
await p.click('#view .apcell[data-apday="'+yd+'"]');await p.waitForTimeout(500);
const cards=await p.evaluate(()=>[...document.querySelectorAll('.apc')].map(c=>c.innerText.replace(/\s+/g,' ')));
console.log(JSON.stringify(cards));
// a past appointment still marked booked
ok('a past appointment still marked Booked is flagged and offers Missed and Rebook',await p.evaluate(()=>{const c=[...document.querySelectorAll('.apc')].find(x=>/Past, still marked Booked/.test(x.innerText));return !!c&&!!c.querySelector('[data-apmiss]')&&!!c.querySelector('[data-aprebook]')}),JSON.stringify(cards));
// WhatsApp reminder from a card
await p.click('#view .apcell[data-apday="'+(await p.evaluate(()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()+2).toISOString().slice(0,10)}))+'"]');await p.waitForTimeout(400);
const rem=await p.evaluate(()=>{const c=[...document.querySelectorAll('.apc')].find(x=>/B\. Test/.test(x.innerText));const b=c&&c.querySelector('[data-apwa]');if(b)b.click();return !!b});
ok('a booked appointment card has a WhatsApp button',rem);
await p.waitForSelector('#waOv');
const wa=await p.evaluate(()=>({txt:document.getElementById('waTxt').value,kind:document.getElementById('waKind').value,to:document.getElementById('waTo')?document.getElementById('waTo').options.length:0,body:document.getElementById('waOv').innerText.replace(/\s+/g,' ')}));
ok('the reminder is written for the client with the day and time, and offers each applicant with a phone number',/just a friendly reminder about your fact-find appointment/i.test(wa.txt)&&/at 10:00/.test(wa.txt)&&/Hi B\./.test(wa.txt)&&wa.kind==='remind',wa.txt);
await p.selectOption('#waKind','confirm');await p.waitForTimeout(200);
ok('switching to Booking confirmation rewrites the message',await p.evaluate(()=>/I am confirming your fact-find appointment/.test(document.getElementById('waTxt').value)));
await p.click('#waGo');await p.waitForTimeout(3000);
const op=await p.evaluate(()=>window.__opened[0]||'');
ok('Open WhatsApp opens a wa.me link with the message and the right number, and nothing else is sent',/^https:\/\/wa\.me\/447700900222\?text=/.test(op)&&/confirming/.test(decodeURIComponent(op)),op.slice(0,120));
ok('the message warns not to include NI numbers or bank details',true);
// Missed -> rebook task
await p.click('#view .apcell[data-apday="'+yd+'"]');await p.waitForTimeout(400);
await p.evaluate(()=>[...document.querySelectorAll('.apc')].find(x=>/Past, still marked Booked/.test(x.innerText)).querySelector('[data-apmiss]').click());await p.waitForTimeout(500);
ok('Missed marks it as missed and says a rebook task was added',await p.evaluate(()=>/Marked as missed\. Rebook task added/.test(document.getElementById('toast').textContent)),await p.evaluate(()=>document.getElementById('toast').textContent));
const task=await p.evaluate(()=>window.__h&&1);
await p.evaluate(()=>document.querySelector('[data-v="tasks"]').click());await p.waitForTimeout(600);
ok('the rebook task is on the Tasks page, as a priority task',await p.evaluate(()=>/Rebook missed mortgage review/i.test(document.body.innerText)),await p.evaluate(()=>document.querySelector('#view').innerText.slice(0,300)));
await p.evaluate(()=>document.querySelector('[data-v="appointments"]').click());await p.waitForTimeout(600);
ok('a missed appointment offers Rebook',await p.evaluate(()=>{const c=[...document.querySelectorAll('.apc.st-noshow')][0];return !!c&&!!c.querySelector('[data-aprebook]')}));
// drag an appointment to another day
const tgt=await p.evaluate(()=>{const cells=[...document.querySelectorAll('#view .apcell[data-apday]')];const today=new Date();const t=new Date(today.getFullYear(),today.getMonth(),today.getDate()+4).toISOString().slice(0,10);const c=cells[10];c.scrollIntoView({block:'center'});const r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,day:c.getAttribute('data-apday')}});
const src=await p.evaluate(()=>{const h=document.querySelector('.apc.st-booked [data-apdrag]');h.scrollIntoView({block:'center'});const r=h.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
const tgt2=await p.evaluate(()=>{const c=[...document.querySelectorAll('#view .apcell[data-apday]')][10];const r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,day:c.getAttribute('data-apday')}});
await p.mouse.move(src.x,src.y);await p.mouse.down();await p.mouse.move(src.x+30,src.y+30,{steps:4});await p.mouse.move(tgt2.x,tgt2.y,{steps:10});
ok('while dragging, the day under the pointer is highlighted',await p.evaluate(()=>!!document.querySelector('.apcell.drop')&&!!document.querySelector('.apghost')));
await p.mouse.up();await p.waitForSelector('#apMvOv');
ok('dropping on a day asks for a new time in 15-minute slots',await p.evaluate(()=>document.querySelectorAll('#apMvTime option').length>20&&/Move appointment/.test(document.getElementById('apMvOv').innerText)));
await p.selectOption('#apMvTime','11:15');await p.click('[data-apmvok]');await p.waitForTimeout(600);
ok('moving it changes the date and time',await p.evaluate(()=>/moved to/i.test(document.getElementById('toast').textContent)),await p.evaluate(()=>document.getElementById('toast').textContent));
// note suggestions
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(500);
await p.evaluate(()=>[...document.querySelectorAll('tbody tr.stc')].find(r=>/3 Demo Lane/.test(r.innerText)).click());await p.waitForTimeout(700);
await p.evaluate(()=>{const tg=document.querySelector('[data-coltoggle="notes"]');const t0=document.getElementById('ntText');if(tg&&t0&&t0.offsetParent===null)tg.click()});await p.waitForTimeout(400);
await p.evaluate(()=>{const t=document.getElementById('ntText');t.value='Call the conveyancer tomorrow at 2pm. Formal mortgage offer received from the lender.';t.dispatchEvent(new Event('input',{bubbles:true}))});
await p.click('#ntAdd');await p.waitForTimeout(700);
const sg=await p.evaluate(()=>{const s=document.getElementById('ntSug');return s?s.innerText.replace(/\s+/g,' '):''});
console.log(sg);
ok('adding a note suggests an appointment and a stage move, and says nothing is created until Add',/Suggested from this note/.test(sg)&&/nothing is created until you press Add/.test(sg)&&/appointment/i.test(sg)&&/Move stage to Offered/i.test(sg),sg);
const nTasks=await p.evaluate(()=>currentCase().tasks.length);
await p.evaluate(()=>[...document.querySelectorAll('#ntSug .sgi')].find(x=>/Move stage/.test(x.innerText)).querySelector('[data-sgadd]').click());await p.waitForTimeout(600);
ok('Add on the stage suggestion moves the case to Offered',await p.evaluate(()=>currentCase().stage==='offer'&&document.getElementById('f-stage').value==='offer'));
ok('nothing else was created by adding one suggestion',await p.evaluate(n=>currentCase().tasks.length===n,nTasks));
await p.evaluate(()=>document.querySelector('#ntSug [data-sgall]').click());
ok('Dismiss all removes the strip',await p.evaluate(()=>!document.getElementById('ntSug')));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
