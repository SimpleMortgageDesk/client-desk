const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:844}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2800);
 await p.evaluate(()=>{const t=iso(TODAY).slice(4);cases.forEach(c=>(c.applicants||[]).forEach(a=>a.dob=''));cases[0].applicants=[{name:'Ms Tabadina Hasan',phone:'07000000071',dob:(TODAY.getFullYear()-31)+t},{name:'Mr Imran Khan',phone:'07000000072',dob:(TODAY.getFullYear()-40)+t}];view='birthdays';render()});await p.waitForTimeout(600);
 const msg=async name=>p.evaluate(n=>{const c=[...document.querySelectorAll('.bdc')].find(x=>x.innerText.indexOf(n)>-1);return c?c.querySelector('textarea').value:''},name);
 const click=async(name,k)=>{await p.evaluate(([n,k])=>{const c=[...document.querySelectorAll('.bdc')].find(x=>x.innerText.indexOf(n)>-1);[...c.querySelectorAll('[data-bdsty]')].find(b=>b.getAttribute('data-bdsty').endsWith('|'+k)).click()},[name,k]);await p.waitForTimeout(250)};
 let m=await msg('Tabadina');
 ok(mode+': by default the greeting says sister, as before',/sister/.test(m)&&!/Tabadina/.test(m),m.slice(0,120));
 const labels=await p.evaluate(()=>[...document.querySelectorAll('.bdc')].find(x=>x.innerText.indexOf('Tabadina')>-1).querySelectorAll('[data-bdsty]').length&&[...[...document.querySelectorAll('.bdc')].find(x=>x.innerText.indexOf('Tabadina')>-1).querySelectorAll('[data-bdsty]')].map(x=>x.textContent));
 ok(mode+': three choices show how they will read',JSON.stringify(labels)==='["Sister","Tabadina","Sister Tabadina"]',JSON.stringify(labels));
 await click('Tabadina','name');m=await msg('Tabadina');
 ok(mode+': choosing the name puts the first name in the greeting',/Tabadina/.test(m)&&!/\bsister\b/.test(m)&&!/Ms Tabadina|Hasan/.test(m),m.slice(0,140));
 await click('Tabadina','bsname');m=await msg('Tabadina');
 ok(mode+': choosing sister and name gives "Sister Tabadina"',/Sister Tabadina/.test(m),m.slice(0,140));
 await click('Imran','bsname');m=await msg('Imran');
 ok(mode+': a man gets "Brother Imran"',/Brother Imran/.test(m),m.slice(0,140));
 m=await msg('Tabadina');
 ok(mode+': one person\'s choice does not change another\'s message',/Sister Tabadina/.test(m));
 await p.evaluate(()=>{const c=[...document.querySelectorAll('.bdc')].find(x=>x.innerText.indexOf('Tabadina')>-1);[...c.querySelectorAll('button')].find(b=>/Use standard greeting/.test(b.textContent)).click()});await p.waitForTimeout(300);
 m=await msg('Tabadina');
 ok(mode+': the standard greeting still uses the plain first name',!/Assalamu/.test(m)&&/Tabadina/.test(m),m.slice(0,100));
 const saved=await p.evaluate(()=>JSON.stringify(bdSty));
 ok(mode+': the choice is remembered for next time',/bsname/.test(saved),saved);
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
