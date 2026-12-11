const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1360,height:900}});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
ok('mortgage trade loads',await p.evaluate(()=>window.T&&T.id==='mortgage'));
await p.evaluate(()=>document.querySelector('[data-v="cases"]').click());await p.waitForTimeout(600);
const g=await p.evaluate(()=>({rows:document.querySelectorAll('tbody tr.stc').length,groups:[...document.querySelectorAll('tr.cg')].map(x=>x.innerText.replace(/\s+/g,' ').trim()),nos:[...document.querySelectorAll('td.cnocol')].map(x=>x.textContent),legend:document.querySelectorAll('.stlegend .stl').length,red:document.querySelectorAll('tr.rend-red').length,amb:document.querySelectorAll('tr.rend-amb').length,ing:document.querySelectorAll('tr.ing').length,spv:document.querySelectorAll('.ptag.spv').length,tags:[...document.querySelectorAll('tbody .ptag:not(.spv)')].map(x=>x.textContent)}));
console.log(JSON.stringify(g));
ok('six cases shown with a client number column first',g.rows===6,JSON.stringify(g.nos));
ok('a client with two properties and a company with two properties are grouped',g.groups.length===2&&/A\. Sample.*2 properties/.test(g.groups.join('|'))&&/Sample Holdings Ltd.*Company no\. 01234567.*2 properties/.test(g.groups.join('|')),JSON.stringify(g.groups));
ok('colour key shows all stages',g.legend===7);
ok('review within 30 days is red, within 90 amber',g.red>=1&&g.amb>=1,JSON.stringify([g.red,g.amb]));
ok('company cases are tagged SPV and property types tagged',g.spv===2&&g.tags.length>=3,JSON.stringify(g.tags));
await p.screenshot({path:'mort-table.png'});
// open the SPV case: Applying as
await p.evaluate(()=>[...document.querySelectorAll('tbody tr.stc')].find(r=>/Example Court/.test(r.innerText)).click());await p.waitForTimeout(700);
const d=await p.evaluate(()=>({spvSel:document.querySelector('[data-btab="spv"]').getAttribute('aria-selected'),co:document.getElementById('f-companyName').value,no:document.getElementById('f-companyNumber').value,legend:document.getElementById('dirLegend').textContent,app:document.querySelector('#apps .app .top2 span').textContent,add:document.getElementById('addApp').textContent,prop:document.getElementById('f-propUse').value}));
ok('SPV case shows company fields, Directors wording and property type',d.spvSel==='true'&&d.co==='Sample Holdings Ltd'&&d.no==='01234567'&&/Directors/.test(d.legend)&&/Director 1/.test(d.app)&&/director/.test(d.add)&&d.prop==='btl',JSON.stringify(d));
await p.screenshot({path:'mort-drawer.png'});
await p.click('[data-btab="personal"]');await p.waitForTimeout(300);
ok('switching to Personal hides company fields and restores wording',await p.evaluate(()=>document.querySelector('.spvf').hidden&&/Applicant 1/.test(document.querySelector('#apps .app .top2 span').textContent)&&/Applicants/.test(document.getElementById('dirLegend').textContent)));
await p.click('#backBtn');await p.waitForTimeout(500);
// search by company number
await p.fill('#q','01234567');await p.press('#q','Enter');await p.waitForTimeout(500);
ok('search finds a company by its number',await p.evaluate(()=>document.querySelectorAll('tbody tr.stc').length>=1));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
