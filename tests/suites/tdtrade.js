const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=both');await p.waitForTimeout(2800);
 await p.addStyleTag({content:'#mdTest{display:none!important}'});
 const t0=await p.evaluate(()=>T.id),t1=await p.evaluate(()=>TRADES.find(t=>t!==T.id));
 const texts=()=>p.evaluate(()=>tdItems.map(x=>x.text).sort());
 const add=async txt=>{await p.fill('#td-text',txt);await p.evaluate(()=>document.querySelector('#tdForm button[type=submit]').click());await p.waitForTimeout(400)};
 // typing a task and pressing Enter shows it in the list straight away
 await p.evaluate(()=>{tdAll=[];setTodo();view='todo';render()});await p.waitForTimeout(400);
 await p.fill('#td-text','Typed then Enter');await p.keyboard.press('Enter');await p.waitForTimeout(500);
 ok(mode+': a task added with Enter shows in the list at once',await p.evaluate(()=>/Typed then Enter/.test(document.querySelector('.tdpage').innerText)));
 // an old item with no trade belongs to the main trade
 await p.evaluate(()=>{tdAll=[{id:'old1',text:'Old item',date:iso(TODAY)}];setTodo();view='todo';render()});await p.waitForTimeout(500);
 await add('First trade item');
 ok(mode+': in '+t0+' the old item and the new one show',(await texts()).join()==='First trade item,Old item',JSON.stringify(await texts()));
 ok(mode+': the new item is tagged with the trade',await p.evaluate(()=>tdAll.find(x=>x.text==='First trade item').tr===T.id));
 await p.evaluate(t=>{switchTrade(t);view='todo';render()},t1);await p.waitForTimeout(700);
 ok(mode+': in '+t1+' the other trade\'s items are not shown',(await texts()).length===0,JSON.stringify(await texts()));
 await add('Second trade item');
 ok(mode+': in '+t1+' only its own item shows',(await texts()).join()==='Second trade item',JSON.stringify(await texts()));
 // ticking and deleting here must leave the other trade's list alone
 await p.evaluate(()=>document.querySelector('[data-tdtog]').click());await p.waitForTimeout(400);
 await p.evaluate(()=>{document.querySelector('[data-tddel]').click()});await p.waitForTimeout(150);await p.evaluate(()=>{const d=document.querySelector('[data-tddel].armed');d&&d.click()});await p.waitForTimeout(400);
 const all=await p.evaluate(()=>tdAll.map(x=>x.text).sort());
 ok(mode+': changing one trade\'s list leaves the other trade\'s items saved',all.includes('First trade item')&&all.includes('Old item')&&!all.includes('Second trade item'),JSON.stringify(all));
 await p.evaluate(t=>{switchTrade(t);view='todo';render()},t0);await p.waitForTimeout(700);
 ok(mode+': back in '+t0+' its items are all there',(await texts()).join()==='First trade item,Old item',JSON.stringify(await texts()));
 ok(mode+': no script errors',er.length===0,er.join('|'));await p.close()}
// one trade: nothing is tagged
{const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=gas');await p.waitForTimeout(2800);
 await p.evaluate(()=>{view='todo';render()});await p.waitForTimeout(400);
 await p.fill('#td-text','Solo item');await p.evaluate(()=>document.querySelector('#tdForm button[type=submit]').click());await p.waitForTimeout(400);
 ok('one trade: the item shows and is not tagged',await p.evaluate(()=>{const x=tdAll.find(i=>i.text==='Solo item');return !!x&&x.tr===undefined&&tdItems.length>=1}));
 ok('one trade: no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
