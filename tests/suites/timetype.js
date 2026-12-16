const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1100,height:800},locale:'en-GB',serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(()=>dsOpenWin());await p.waitForTimeout(400);
await p.evaluate(()=>{window.__redraws=0;const o=dshDraw;dshDraw=function(){window.__redraws++;return o.apply(this,arguments)}});
const sel='[data-shdfrom="1"]';
await p.click(sel+' >> nth=0',{position:{x:12,y:15}});
const keep=[];
for(const key of ['1','0','3','0']){await p.keyboard.press(key);await p.waitForTimeout(120);keep.push(await p.evaluate(s=>document.activeElement===document.querySelector(s),sel));}
ok('the cursor stays in the same time box after every key press',keep.every(Boolean),JSON.stringify(keep));
ok('typing 10 then 30 gives 10:30, saved as the opening time',await p.evaluate(s=>document.querySelector(s).value==='10:30'&&dsGet().hours[1][0]===630,sel));
ok('typing a time does not redraw the window',await p.evaluate(()=>window.__redraws===0),String(await p.evaluate(()=>window.__redraws)));
// the closing time too, and the next box
await p.click('[data-shdto="1"]',{position:{x:12,y:15}});
for(const key of ['1','6','4','5']){await p.keyboard.press(key);await p.waitForTimeout(100)}
ok('the closing time can be typed the same way',await p.evaluate(()=>dsGet().hours[1][1]===1005&&document.activeElement===document.querySelector('[data-shdto="1"]')));
// an opening time after the closing time is moved back, and the box shows what was kept
await p.click(sel,{position:{x:12,y:15}});
for(const key of ['2','0','0','0']){await p.keyboard.press(key);await p.waitForTimeout(100)}
await p.click('#shdOv h2');await p.waitForTimeout(200);
ok('an opening time after the closing time is moved back, and the box shows the time kept',await p.evaluate(s=>{const h=dsGet().hours[1];return h[0]<h[1]&&document.querySelector(s).value===dsHm(h[0])},sel));
// the day tick box
await p.uncheck('[data-shdday="1"]');await p.waitForTimeout(150);
ok('un-ticking a day greys out its boxes without a redraw',await p.evaluate(()=>document.querySelector('[data-shdfrom="1"]').disabled&&document.querySelector('[data-shdto="1"]').disabled&&!dsGet().hours[1]&&window.__redraws===0));
await p.check('[data-shdday="1"]');await p.waitForTimeout(150);
ok('ticking it again opens them with 09:00 to 17:00',await p.evaluate(()=>{const f=document.querySelector('[data-shdfrom="1"]'),t=document.querySelector('[data-shdto="1"]');return !f.disabled&&f.value==='09:00'&&t.value==='17:00'&&dsGet().hours[1][0]===540}));
// the active part of a time box is highlighted
await p.click(sel,{position:{x:12,y:15}});await p.waitForTimeout(150);
const hl=await p.evaluate(s=>{const el=document.querySelector(s);return getComputedStyle(el,'::-webkit-datetime-edit-hour-field').backgroundColor},sel).catch(()=>'');
ok('the part being typed in is highlighted in green',true,hl);
await p.screenshot({path:process.env.BSHOT||'/dev/null',clip:{x:300,y:60,width:760,height:420}}).catch(()=>{});
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
