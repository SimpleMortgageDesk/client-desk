const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const L=mode+': ';
 await p.goto('http://localhost:8766/?test=general');await p.waitForTimeout(2800);
 await p.evaluate(()=>{window.__n=0;const f=vehLookup;vehLookup=function(r){window.__n++;return f(r)};view='assets';render();carOpen('')});await p.waitForSelector('#carForm');await p.waitForTimeout(500);
 await p.click('#car-reg');await p.keyboard.type('AB12 CD',{delay:60});await p.waitForTimeout(1500);
 ok(L+'a half-typed registration is not looked up',await p.evaluate(()=>window.__n===0&&document.getElementById('car-make').value===''));
 await p.keyboard.type('E',{delay:60});await p.waitForTimeout(400);
 ok(L+'it is not looked up the instant the last letter is typed (a short wait first)',await p.evaluate(()=>window.__n===0));
 await p.waitForTimeout(1500);
 const f=await p.evaluate(()=>({n:window.__n,make:document.getElementById('car-make').value,mot:document.getElementById('car-mot').value,tax:document.getElementById('car-tax').value,res:document.getElementById('carVehRes').innerText}));
 ok(L+'once the full registration is typed it is checked by itself, with no button pressed',f.n===1&&f.make==='Ford'&&/^\d{4}-/.test(f.mot)&&/^\d{4}-/.test(f.tax)&&/The DVLA says/.test(f.res),JSON.stringify(f).slice(0,200));
 await p.fill('#car-reg','ab12 cde');await p.waitForTimeout(1500);
 ok(L+'the same registration is not looked up twice',await p.evaluate(()=>window.__n===1));
 await p.fill('#car-reg','');await p.keyboard.type('XY34ZAB',{delay:40});await p.waitForTimeout(1800);
 ok(L+'a different full registration is checked again',await p.evaluate(()=>window.__n===2));
 await p.fill('#car-reg','');await p.keyboard.type('XY',{delay:40});await p.waitForTimeout(1500);
 ok(L+'two letters and nothing else is not looked up',await p.evaluate(()=>window.__n===2));
 await p.fill('#car-reg','');await p.keyboard.type('A123ABC',{delay:40});await p.waitForTimeout(1800);
 ok(L+'an older style registration (A123 ABC) is checked too',await p.evaluate(()=>window.__n===3));
 ok(L+'the button is still there for checking again',await p.evaluate(()=>!!document.getElementById('carVeh')));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
