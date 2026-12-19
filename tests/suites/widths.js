const {chromium,devices}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','general'];
(async()=>{const b=await chromium.launch();const out=[];
for(const id of IDS){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1500,height:900}})).newPage();
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2300);
const views=await p.$$eval('#nav button[data-v], #nav2 button[data-v], #sideTools button[data-v]',e=>[...new Set(e.map(x=>x.dataset.v))].filter(v=>!['more','logout','acctset','rcptnew'].includes(v)));
for(const v of views){const el=p.locator('button[data-v="'+v+'"]:visible').first();if(!(await el.count()))continue;await el.click();await p.waitForTimeout(350);await p.evaluate(()=>document.querySelectorAll('.mkov,#drOv,#docAsk').forEach(x=>x.remove()));
const r=await p.evaluate(()=>{const m=document.querySelector('#view').getBoundingClientRect();const cs=getComputedStyle(document.querySelector('#view'));const inner=m.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);const kids=[...document.querySelector('#view').children].filter(k=>k.offsetHeight>0).map(k=>({c:(k.className||k.id||k.tagName).toString().slice(0,24),w:Math.round(k.getBoundingClientRect().width)}));return {inner:Math.round(inner),kids}});
const narrow=r.kids.filter(k=>k.w<r.inner*0.97&&!/pagehead|filters/.test(k.c));
if(narrow.length)out.push(id+' / '+v+' inner '+r.inner+' -> '+narrow.map(k=>k.c+':'+k.w).join(', '))}
await p.close()}
console.log(out.join('\n')||'all full width');await b.close()})()
