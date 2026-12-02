const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=both');await p.waitForTimeout(2600);
 await p.addStyleTag({content:'#mdTest{display:none!important}'});
 const titles=()=>p.$$eval('#nbList .nbrow .nbi b',e=>e.map(x=>x.innerText));
 const mk=async t=>{await p.evaluate(()=>document.getElementById('nbNew').click());await p.waitForTimeout(400);await p.fill('#nbTitle',t);await p.evaluate(()=>nbFlush());await p.waitForFunction(t=>notes.some(n=>n.title===t),t);await p.waitForTimeout(300)};
 const T0=await p.evaluate(()=>T.id);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 // an older page with no trade belongs to the main trade
 await p.evaluate(()=>nbCol.doc('legacy1').set({title:'Old page',body:'',createdAt:1,updatedAt:1}));await p.waitForFunction(()=>notes.some(n=>n.title==='Old page'));await p.waitForTimeout(300);
 await mk('Landlord note');
 ok(mode+': in '+T0+' the old page and the new note show',(await titles()).sort().join()==='Landlord note,Old page',JSON.stringify(await titles()));
 ok(mode+': the new note is tagged with the trade',await p.evaluate(()=>notes.find(n=>n.title==='Landlord note').tr===T.id));
 // switch to the second trade: its own notebook, empty
 await p.evaluate(()=>{const other=TRADES.find(t=>t!==T.id);switchTrade(other)});await p.waitForTimeout(700);
 const T1=await p.evaluate(()=>T.id);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 ok(mode+': in '+T1+' the other trade\'s notes are not shown',(await titles()).length===0,JSON.stringify(await titles()));
 await mk('Second trade note');
 ok(mode+': in '+T1+' only its own note shows',(await titles()).join()==='Second trade note',JSON.stringify(await titles()));
 ok(mode+': that note is tagged with '+T1,await p.evaluate(()=>notes.find(n=>n.title==='Second trade note').tr===T.id));
 // back again
 await p.evaluate((t0)=>{switchTrade(t0)},T0);await p.waitForTimeout(700);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 ok(mode+': back in '+T0+' its own notes are there and the other trade\'s is not',(await titles()).sort().join()==='Landlord note,Old page',JSON.stringify(await titles()));
 // move pages between the trades
 await p.evaluate(()=>{const other=TRADES.find(t=>t!==T.id);switchTrade(other)});await p.waitForTimeout(700);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 const bring=await p.evaluate(()=>{const x=document.querySelector('#nbList [data-nbmvall]');return x?x.innerText:''});
 ok(mode+': the other trade offers to bring in its notes ('+bring+')',/Bring in the 2 notes from/.test(bring),bring);
 await p.evaluate(()=>document.querySelector('#nbList [data-nbmvall]').click());await p.waitForTimeout(500);
 ok(mode+': it asks first',await p.evaluate(()=>!!document.getElementById('docAsk')&&/Bring the notes into/.test(document.getElementById('docAsk').innerText)));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#docAsk button')].find(x=>/Move them here/.test(x.innerText));b.click()});
 await p.waitForFunction(()=>notes.length===3,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(500);
 ok(mode+': after confirming, the notes are in this trade ('+JSON.stringify(await titles())+')',(await titles()).length===3,JSON.stringify(await titles()));
 // one page back to the other trade, from its editor
 await p.evaluate(()=>{const id=notes.find(n=>n.title==='Landlord note').id;nbSel=id;renderNotebook()});await p.waitForTimeout(500);
 ok(mode+': the editor offers to move this one note',await p.evaluate(()=>!!document.querySelector('#nbMain [data-nbmv]')));
 await p.evaluate(()=>document.querySelector('#nbMain [data-nbmv]').click());
 await p.waitForFunction(()=>notes.length===2,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(400);
 ok(mode+': that note left this trade',!(await titles()).includes('Landlord note')&&(await titles()).length===2,JSON.stringify(await titles()));
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
// one trade only: everything shows, nothing is tagged
{const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2600);await p.addStyleTag({content:'#mdTest{display:none!important}'});
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(500);
 await p.evaluate(()=>document.getElementById('nbNew').click());await p.waitForTimeout(400);await p.fill('#nbTitle','Solo');await p.evaluate(()=>nbFlush());await p.waitForFunction(()=>notes.some(n=>n.title==='Solo'));
 ok('one trade: the note shows and is not tagged',await p.evaluate(()=>{const n=notes.find(x=>x.title==='Solo');return !!n&&n.tr===undefined}));
 ok('one trade: no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
