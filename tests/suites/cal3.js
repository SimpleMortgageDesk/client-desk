const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
async function open(id){const ctx=await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();const i=t.lastIndexOf('})();');t=t.slice(0,i)+"\nwindow.__lset=lset;\n"+t.slice(i);r.fulfill({response:resp,body:t})});
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2500);return {p,er,ctx}}
{const {p,er,ctx}=await open('mortgage');
 ok('mortgage: with Calendar reminders off, a bar offers to turn the Outlook calendar on',await p.evaluate(()=>{const c=document.getElementById('calBar');return !c.hidden&&/not<\/b> going to your Outlook calendar/.test(c.innerHTML)&&!!c.querySelector('[data-calon]')}));
 await p.evaluate(()=>{window.__en=0;CD_cal.enable=()=>{window.__en++}});await p.evaluate(()=>document.querySelector('[data-calon]').click());
 ok('Turn on asks for the calendar permission',await p.evaluate(()=>window.__en===1));
 await p.evaluate(()=>document.querySelector('[data-callater]').click());
 ok('Not now hides it',await p.evaluate(()=>document.getElementById('calBar').hidden));
 await p.evaluate(()=>{localStorage.removeItem('cd.calLater');rmCalBar()});await p.waitForTimeout(200);
 await p.evaluate(()=>{apOpen(null,addDays(iso(TODAY),2))});await p.waitForSelector('#apCalSt');
 ok('the booking form says the appointment is not going to Outlook yet',await p.evaluate(()=>/Not going to your Outlook calendar yet/.test(document.getElementById('apCalSt').innerText)));
 await p.evaluate(()=>{document.querySelector('[data-apclose]').click()});
 await p.evaluate(()=>{__lset('cd.cal','1');render()});await p.waitForTimeout(300);
 ok('once Calendar reminders are on, the bar goes away',await p.evaluate(()=>document.getElementById('calBar').hidden));
 await p.evaluate(()=>{apOpen(null,addDays(iso(TODAY),2))});await p.waitForSelector('#apCalSt');
 ok('a new booking says it will be added to Outlook when saved',await p.evaluate(()=>/Will be added to your Outlook calendar when you save/.test(document.getElementById('apCalSt').innerText)));
 await p.evaluate(()=>{document.querySelector('[data-apclose]').click()});
 await p.evaluate(()=>{const a=appts[0];a.calId='evt-9';apOpen(a.id)});await p.waitForSelector('#apCalSt');
 ok('an appointment already in Outlook says so',await p.evaluate(()=>/In your Outlook calendar\./.test(document.getElementById('apCalSt').innerText)));
 await p.evaluate(()=>{__lset('cd.cal',null);localStorage.setItem('cd.calNever','1');document.querySelector('[data-apclose]')&&document.querySelector('[data-apclose]').click();render()});await p.waitForTimeout(300);
 ok('Do not ask again keeps the bar away',await p.evaluate(()=>document.getElementById('calBar').hidden));
 ok('mortgage: no script errors',er.length===0,er.join('|'));await ctx.close()}
{const {p,er,ctx}=await open('gas');
 ok('other trades: no Outlook bar and no Outlook line on the booking form',await p.evaluate(()=>{apOpen(null,addDays(iso(TODAY),2));return document.getElementById('calBar').hidden&&!document.getElementById('apCalSt')}));
 ok('gas: no script errors',er.length===0,er.join('|'));await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
