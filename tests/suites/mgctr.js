const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const geo=p=>p.evaluate(()=>{const r=document.querySelector('#drawer .panel').getBoundingClientRect();const a=[...document.querySelectorAll('#apps .app')].map(x=>{const q=x.getBoundingClientRect();return {l:Math.round(q.left),r:Math.round(q.right),t:Math.round(q.top)}});return {l:Math.round(r.left),r:Math.round(innerWidth-r.right),t:Math.round(r.top),b:Math.round(innerHeight-r.bottom),w:Math.round(r.width),a,over:document.documentElement.scrollWidth>innerWidth+1}});
async function open(vw,id,two){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:vw,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 if(id==='mortgage')await p.evaluate(async(two)=>{await patch(cases[0].id,{applicants:two?[{name:'A One'},{name:'B Two'}]:[{name:'A One'}]});view='cases';render();openDrawer(cases[0].id)},two);
 else await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});
 await p.waitForTimeout(900);await p.evaluate(()=>{const b=document.querySelector('#peopleFs>legend .colbtn');if(b&&/Show/.test(b.textContent))b.click()});await p.waitForTimeout(250);return {p,er}}
for(const vw of [1400,1000]){const {p,er}=await open(vw,'mortgage',true);const g=await geo(p);
 ok('mortgage '+vw+': the client window is in the middle of the page ('+g.l+' left, '+g.r+' right, '+g.t+' top, '+g.b+' bottom)',Math.abs(g.l-g.r)<=2&&g.t>=10&&g.b>=10&&!g.over);
 ok('mortgage '+vw+': two applicants side by side',g.a.length===2&&g.a[0].t===g.a[1].t&&g.a[0].r<=g.a[1].l+14,JSON.stringify(g.a));
 ok('mortgage '+vw+': no errors',er.length===0,er.join('|'));await p.close()}
{const {p}=await open(1400,'mortgage',false);const g=await geo(p);ok('mortgage: one applicant fills the width',g.a.length===1&&g.a[0].r-g.a[0].l>700,JSON.stringify(g.a));await p.close()}
{const {p}=await open(800,'mortgage',true);const g=await geo(p);ok('mortgage on a narrow window: unchanged (right-hand panel, applicants stacked)',g.r===0&&(g.a.length<2||g.a[0].t!==g.a[1].t),JSON.stringify(g));await p.close()}
{const {p}=await open(1400,'gas',false);const g=await geo(p);ok('gas: the client panel is unchanged (against the right edge)',g.r===0,JSON.stringify(g));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
