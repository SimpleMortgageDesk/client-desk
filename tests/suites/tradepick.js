const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const pretty=async c=>{await c.route(/\/for\/[a-z-]+$/,r=>r.continue({url:r.request().url()+'.html'}))};
const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});await pretty(ctx);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const L=mode+': ';
 await p.goto('http://localhost:8766/home.html');await p.waitForTimeout(1200);
 const opts=await p.evaluate(()=>[...document.querySelectorAll('#tradePick option')].map(o=>[o.textContent.trim(),o.value]));
 ok(L+'one "Choose your trade" dropdown, labelled "I am a"',opts[0][0].startsWith('Choose')&&await p.evaluate(()=>!!document.querySelector('label[for=tradePick]')&&document.querySelectorAll('.pick a').length===0));
 ok(L+'every trade page has a choice in it, including garages',['landlords','accountants','mortgage-advisers','gas-engineers','builders','garages','hairdressers-and-beauticians','driving-instructors','solicitors','architects-and-designers','travel-agents','self-employed'].every(sl=>opts.some(x=>x[1]==='/for/'+sl)),JSON.stringify(opts.map(x=>x[1])));
 ok(L+'the dropdown is easy to see and use (at least 48px tall, text 16px or more)',await p.evaluate(()=>{const s=document.getElementById('tradePick'),r=s.getBoundingClientRect(),f=parseFloat(getComputedStyle(s).fontSize);return r.height>=48&&f>=16}));
 ok(L+'it does not push the page sideways',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(mode==='phone')ok(L+'the Start free button is fully on the first screen, straight after the dropdown',await p.evaluate(()=>{const h=[...document.querySelectorAll('a')].find(a=>/^Start free/i.test(a.innerText.trim())&&a.offsetParent),sel=document.getElementById('tradePick');if(!h)return false;const r=h.getBoundingClientRect(),q=sel.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=q.bottom-1&&r.top-q.bottom<40}));
 await p.selectOption('#tradePick','/for/garages');await p.waitForURL(/\/for\/garages/,{timeout:8000}).catch(()=>{});
 ok(L+'choosing Garage opens the garages page',/\/for\/garages/.test(p.url()),p.url());
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}

// every trade page carries the same dropdown with its own trade already chosen, and stays that way until Start free
for(const [slug,own] of [['landlords','landlords'],['accountants','accountants'],['mortgage-advisers','mortgage-advisers'],['gas-engineers','gas-engineers'],['plumbers','builders'],['electricians','builders'],['builders','builders'],['garages','garages'],['hairdressers-and-beauticians','hairdressers-and-beauticians'],['driving-instructors','driving-instructors'],['solicitors','solicitors'],['architects-and-designers','architects-and-designers'],['travel-agents','travel-agents'],['self-employed','self-employed']]){
 const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1100,height:800}});await pretty(ctx);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/for/'+slug+'.html');await p.waitForTimeout(500);
 const v=await p.evaluate(()=>{const s=document.getElementById('tradePick');return s?s.value:null});
 ok('/for/'+slug+': the dropdown is there with its own trade chosen',v==='/for/'+own,String(v));
 ok('/for/'+slug+': it opens at the top of the page and there are no errors',await p.evaluate(()=>scrollY===0)&&er.length===0,er.join('|'));
 await ctx.close()}
{const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:1100,height:800}});await pretty(ctx);const p=await ctx.newPage();
 await p.goto('http://localhost:8766/for/garages.html');await p.waitForTimeout(400);
 await p.selectOption('#tradePick','/for/landlords');await p.waitForURL(/\/for\/landlords/,{timeout:8000}).catch(()=>{});await p.waitForSelector('#tradePick',{timeout:8000}).catch(()=>{});await p.waitForTimeout(400);
 ok('choosing Home owner or landlord from another page opens the landlords page at the top, with it chosen',/\/for\/landlords/.test(p.url())&&await p.evaluate(()=>scrollY===0&&document.getElementById('tradePick').value==='/for/landlords'),p.url());
 await p.goto('http://localhost:8766/home.html');await p.waitForTimeout(500);await p.selectOption('#tradePick','/for/landlords');await p.waitForURL(/\/for\/landlords/,{timeout:5000}).catch(()=>{});
 ok('on the home page, Home owner or landlord opens the landlords page, not a scroll down the home page',/\/for\/landlords/.test(p.url()),p.url());
 await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
