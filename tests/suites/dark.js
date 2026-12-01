const {chromium}=require('playwright');
const IDS=process.env.IDS?process.env.IDS.split(','):['landlord','gas','accountant','plumber','beauty','driving','architect','solicitor','mortgage','general'];
const SCHEME=process.env.SCHEME||'dark';
(async()=>{const b=await chromium.launch();const off={};let screens=0;
for(const id of IDS){const ctx=await b.newContext({viewport:{width:1366,height:900},colorScheme:SCHEME,serviceWorkers:'block'});ctx.setDefaultTimeout(6000);const p=await ctx.newPage();p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2200);
const views=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#nav button[data-v], #nav2 button[data-v], #sideTools button[data-v]')].map(x=>x.dataset.v))].filter(v=>!['more','logout','acctset','bookappt','gendocs'].includes(v)));
const scan=async(tag)=>{screens++;const r=await p.evaluate(()=>{const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(',').map(x=>parseFloat(x));return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
const bgOf=e=>{let x=e;while(x){const cs=getComputedStyle(x);if(cs.backgroundImage!=='none')return null;const c=parse(cs.backgroundColor);if(c&&c.a>=.99)return c;x=x.parentElement}return null};
const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;const seen=new Set();
while(n=w.nextNode()){const t=n.textContent.trim();if(t.length<2)continue;const e=n.parentElement;if(!e||seen.has(e))continue;seen.add(e);const r=e.getBoundingClientRect();if(r.width<2||r.height<2||e.offsetParent===null&&getComputedStyle(e).position!=='fixed')continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.opacity==='0'||e.closest('#mdTest,.ex,[hidden]'))continue;if(r.bottom<0||r.top>innerHeight*3)continue;
 const fg=parse(cs.color);const bg=bgOf(e);if(!fg||!bg)continue;const a=L(fg),b2=L(bg);const ratio=(Math.max(a,b2)+.05)/(Math.min(a,b2)+.05);if(ratio<3)out.push({k:(e.tagName+'.'+(e.className||'').toString().split(' ')[0]).slice(0,40),r:Math.round(ratio*100)/100,t:t.slice(0,24)})}
return out});r.forEach(o=>{const key=o.k;off[key]=off[key]||{n:0,min:99,where:new Set(),ex:o.t};off[key].n++;off[key].min=Math.min(off[key].min,o.r);off[key].where.add(id+'/'+tag)})};
await scan('home');
for(const v of views){await p.evaluate(v=>{const el=[...document.querySelectorAll('button[data-v="'+v+'"]')].find(x=>x.offsetParent!==null);if(el)el.click()},v);await p.waitForTimeout(250);await scan(v)}
await p.evaluate(()=>{const el=[...document.querySelectorAll('button:is([data-v="cases"],[data-v="assets"])')].find(x=>x.offsetParent!==null);if(el)el.click()});await p.waitForTimeout(250);
const o=p.locator('[data-open]').first();if(await o.count()){await o.click().catch(()=>{});await p.waitForTimeout(600);await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(200);await scan('record')}
await ctx.close()}
console.log(SCHEME+' mode: '+screens+' screens scanned');const keys=Object.keys(off).sort((a,b)=>off[b].n-off[a].n);console.log(keys.length?keys.slice(0,25).map(k=>k.padEnd(34)+' x'+off[k].n+'  worst '+off[k].min+'  e.g. "'+off[k].ex+'"  in '+[...off[k].where].slice(0,3).join(', ')).join('\n'):'no low-contrast text found');await b.close()})()
