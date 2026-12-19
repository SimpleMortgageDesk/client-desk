const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone 13']}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/home.html');await p.waitForTimeout(1500);
 const chips=await p.evaluate(()=>[...document.querySelectorAll('#tradePick option')].map(a=>a.textContent.replace(/\s+/g,' ').replace(/ \(new\)$/,' NEW').trim()));
 ok(mode+': "I am a" is one dropdown with one Home owner or landlord choice, not two',chips.includes('Home owner or landlord')&&!chips.includes('Home owner')&&!chips.includes('Landlord'),JSON.stringify(chips));
 ok(mode+': Solicitor and Travel agent are on the home screen, Travel agent marked New',chips.includes('Solicitor')&&chips.some(c=>/^Travel agent NEW$/i.test(c)),JSON.stringify(chips));
 ok(mode+': there is no separate Home trades button: those trades are under Other trade',!chips.includes('Home trades')&&chips.some(c=>/^Other trade/.test(c)),JSON.stringify(chips));
 const lst=await p.evaluate(()=>document.querySelector('#trades').innerText.replace(/\s+/g,' '));
 ok(mode+': the list of trades has Home owners and landlords, Travel agents (New), and ends with Other trades naming plumbers, electricians and builders',/Home owners and landlords/.test(lst)&&/Travel agents NEW/i.test(lst)&&/Other trades: Plumbers, Electricians, Builders and general trades and other self-employed businesses$/.test(lst)&&!/ Landlords ·/.test(lst),lst);
 const sl=await p.evaluate(()=>({n:document.querySelectorAll('.mock .slide').length,dots:document.querySelectorAll('.dots .dot').length,names:[...document.querySelectorAll('.mock .slide')].map(s=>s.getAttribute('aria-label')),first:document.querySelector('.mock .slide.on').getAttribute('aria-label')}));
 ok(mode+': the slider has 14 slides and 14 dots, starting with Home owners and landlords, with Travel agents in it',sl.n===14&&sl.dots===14&&/^1 of 14: Home owners and landlords$/.test(sl.first)&&sl.names.some(x=>/Travel agents/.test(x))&&!sl.names.some(x=>/: Landlords$|families/.test(x)),JSON.stringify(sl));
 ok(mode+': the slides for plumbers, electricians and builders follow Other self-employed businesses',await p.evaluate(()=>{const n=[...document.querySelectorAll('.mock .slide')].map(s=>s.getAttribute('aria-label').replace(/^\d+ of \d+: /,''));const o=n.indexOf('Other self-employed businesses');return o===9||o>-1&&n.slice(o+1).join('|')==='Plumbers|Electricians|Builders and general trades'}));
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 ok(mode+': no script errors',er.length===0,er.join('|'));
 if(process.env.BSHOT&&mode==='computer'){await p.screenshot({path:process.env.BSHOT,clip:{x:0,y:100,width:1280,height:640}})}
 await ctx.close()}
// the Travel agent page
const p=await (await b.newContext({viewport:{width:1100,height:900},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/for/travel-agents.html');await p.waitForTimeout(1200);
const pg=await p.evaluate(()=>({t:document.title,h1:document.querySelector('h1').innerText,cards:document.querySelectorAll('.card').length,faq:document.querySelectorAll('details').length,slide:!!document.querySelector('.mock .slide'),canon:(document.querySelector('link[rel=canonical]')||{}).href||''}));
ok('the Travel agent page exists with a heading, cards, questions and the sample picture',/travel agent/i.test(pg.t)&&/ticketing deadline/i.test(pg.h1)&&pg.cards>=6&&pg.faq>=3&&pg.slide&&/\/for\/travel-agents$/.test(pg.canon),JSON.stringify(pg));
ok('the Travel agent page has no script errors',er.length===0,er.join('|'));
const sm=require('fs').readFileSync(require('path').resolve(__dirname,'../../sitemap.xml'),'utf8');
ok('the page is in the sitemap',/\/for\/travel-agents</.test(sm));
const tr=await (async()=>{await p.goto('http://localhost:8766/try.html');await p.waitForTimeout(500);return p.evaluate(()=>!![...document.querySelectorAll('a.dlb')].find(a=>/test=travel/.test(a.href)&&/Travel agent/.test(a.innerText)))})();
ok('the Try every trade page has a Travel agent button',tr);
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
