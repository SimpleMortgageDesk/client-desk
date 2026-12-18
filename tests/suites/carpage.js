const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [name,opt] of [['pc',{viewport:{width:1280,height:800}}],['phone',devices['iPhone 13']]]){
 const ctx=await b.newContext(opt);const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 ok(name+': landing is My Properties and Cars',await p.evaluate(()=>window.view==='assets'));
 await p.click('#asAdd');await p.click('[data-asnew="car"]');await p.fill('#car-reg','ab12 cde');await p.fill('#car-make','Ford');await p.fill('#car-model','Focus');await p.click('#carForm button[type=submit]');await p.waitForTimeout(500);
 const tag=await p.evaluate(()=>[document.querySelector('[data-ascarpage]').tagName,document.querySelector('[data-asopen="res"]').tagName]);
 ok(name+': car row and residential row are both whole-row buttons',tag.join()==='BUTTON,BUTTON',tag);
 ok(name+': car row has no loose buttons inside',await p.evaluate(()=>!document.querySelector('[data-ascarpage] button')));
 await p.click('[data-ascarpage]');await p.waitForTimeout(400);
 const pg=await p.evaluate(()=>({v:window.view,h:document.querySelector('#view h1').textContent,hh:document.querySelector('#view h1').outerHTML,docs:document.querySelectorAll('.secdocs').length>=5&&!document.querySelector('#dsInline'),edit:!!document.querySelector('[data-ascar]'),del:!!document.querySelector('[data-ascardel]'),over:document.documentElement.scrollWidth>innerWidth+1,nav:/My Properties and Cars/.test((document.querySelector('[aria-current=page]')||{}).textContent||'')}));
 ok(name+': row opens the car page with documents, Edit and Delete',pg.v==='mycar'&&pg.h==='AB12 CDE'&&pg.docs&&pg.edit&&pg.del,JSON.stringify(pg));
 ok(name+': no sideways scroll, nav still highlights My Properties and Cars',!pg.over&&pg.nav,JSON.stringify(pg));
 await p.screenshot({path:'carpage-'+name+'.png'});
 await p.click('[data-ascar]');await p.waitForSelector('#carForm');await p.fill('#car-model','Fiesta');await p.click('#carForm button[type=submit]');await p.waitForTimeout(500);
 ok(name+': editing from the car page keeps you on it and shows the change',await p.evaluate(()=>window.view==='mycar'&&/Ford Fiesta/.test(document.body.innerText)));
 await p.click('[data-asback]');await p.waitForTimeout(300);
 ok(name+': Back returns to the list',await p.evaluate(()=>window.view==='assets'&&!!document.querySelector('[data-ascarpage]')));
 await p.click('[data-asopen="res"]');await p.waitForTimeout(300);
 ok(name+': residential row opens its page',await p.evaluate(()=>window.view==='myhome'));
 await p.click('[data-asback]');await p.waitForTimeout(300);await p.click('[data-ascarpage]');await p.waitForTimeout(300);
 await p.click('[data-ascardel]');await p.click('[data-ascardel]');await p.waitForTimeout(500);
 ok(name+': Delete on the car page removes it and returns to the list',await p.evaluate(()=>window.view==='assets'&&!document.querySelector('[data-ascarpage]')));
 ok(name+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
