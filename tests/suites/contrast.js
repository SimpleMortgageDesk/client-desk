const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','mortgage','general'];
(async()=>{const b=await chromium.launch();const bad=[];let n=0;
for(const scheme of ['light','dark']){for(const id of IDS){const p=await (await b.newContext({viewport:{width:1366,height:900},colorScheme:scheme,serviceWorkers:'block'})).newPage();await p.goto('http://localhost:8766/?test='+id,{waitUntil:'load'});await p.waitForTimeout(2200);
await p.evaluate(()=>{const el=[...document.querySelectorAll('button:is([data-v="cases"],[data-v="assets"])')].find(x=>x.offsetParent);if(el)el.click()});await p.waitForTimeout(300);
const r=await p.evaluate(()=>{
 const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(',').map(x=>parseFloat(x));return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const bgOf=e=>{let x=e;let acc=null;while(x){const c=parse(getComputedStyle(x).backgroundColor);if(c&&c.a>0){if(c.a>=.99)return c;}x=x.parentElement}return {r:255,g:255,b:255,a:1}};
 const ratio=(fg,bg)=>{const a=L(fg),b2=L(bg);const hi=Math.max(a,b2),lo=Math.min(a,b2);return (hi+.05)/(lo+.05)};
 const probe=(sel,label)=>{const e=document.querySelector(sel);if(!e||!e.offsetParent)return null;const cs=getComputedStyle(e);const fg=parse(cs.color),bg=bgOf(e);if(!fg||!bg)return null;return {label,ratio:Math.round(ratio(fg,bg)*100)/100,size:parseFloat(cs.fontSize),weight:cs.fontWeight}};
 return [probe('#newBtn','Add button'),probe('#sideTools .sbtn:not([aria-current])','Side button'),probe('#sideTools .sbtn[aria-current]','Side button (current)'),probe('#nav button[aria-current]','Menu (current)'),probe('#nav button:not([aria-current])','Menu item'),probe('#trSw button[aria-pressed="true"]','Logged in as (selected)'),probe('#trSw button[aria-pressed="false"]','Logged in as (other)'),probe('#trSw .trl','Logged in as label'),probe('.pagehead h1','Page heading'),probe('thead th','Table heading'),probe('.muted','Muted text')].filter(Boolean)});
r.forEach(x=>{n++;const need=(x.size>=18||(x.size>=14&&+x.weight>=700))?3:4.5;if(x.ratio<need)bad.push(scheme+' '+id+' | '+x.label+' '+x.ratio+' (needs '+need+')')});await p.close()}}
console.log(n+' colour pairs checked across 12 trades x light and dark');console.log(bad.join('\n')||'all pass WCAG AA');await b.close()})()
