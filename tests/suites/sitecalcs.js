const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const BASE='http://localhost:8766';
/* 1. the website calculators give exactly the same answers as the ones inside the app */
const app=await (await b.newContext({serviceWorkers:'block'})).newPage();
await app.goto(BASE+'/?test=mortgage');await app.waitForTimeout(2300);
const site=await (await b.newContext({serviceWorkers:'block'})).newPage();
await site.goto(BASE+'/calculators/stamp-duty.html');await site.waitForTimeout(500);
const prices=[0.5,1,39999,40000,125000,125001,250000,300000,300001,499999,500000,500001,925000,925001,1500000,1500001,2500000,12345678];
const types=['std','ftb','extra','company'];
const A=await app.evaluate(([prices,types])=>{const o=[];for(const p of prices)for(const t of types)for(const n of [false,true])o.push([p,t,n,sdTotal(sdBands(p,t,n))]);return o},[prices,types]);
const B=await site.evaluate(([prices,types])=>{const o=[];for(const p of prices)for(const t of types)for(const n of [false,true])o.push([p,t,n,SITECALC.sdTotal(SITECALC.sdBands(p,t,n))]);return o},[prices,types]);
ok('sitecalcs: stamp duty on the website matches the app for '+A.length+' cases',JSON.stringify(A)===JSON.stringify(B),A.filter((x,i)=>x[3]!==B[i][3]).slice(0,3).join(' / '));
const pays=[[250000,4.5,300],[100000,0,120],[1,10,1],[1e6,7.25,420],[85000,3.99,214]];
const PA=await app.evaluate(ps=>ps.map(p=>calcPay(p[0],p[1],p[2]).toFixed(6)),pays);
const PB=await site.evaluate(ps=>ps.map(p=>SITECALC.mPay(p[0],p[1],p[2]).toFixed(6)),pays);
ok('sitecalcs: mortgage payment on the website matches the app',JSON.stringify(PA)===JSON.stringify(PB),JSON.stringify([PA,PB]));
const incomes=[0,5000,12570,12571,30000,45000,50270,50271,80000,99999,100000,110000,125140,125141,200000,1e6];
const TA=await app.evaluate(inc=>{const y=TAXY['2026-27'];return inc.map(g=>{const pen=g*0.05;return {t:tcIncomeTax(g,0,0,y).tax.toFixed(4),e:tcEeNI(g).toFixed(4),s:tcClass4(g).toFixed(4),tp:tcIncomeTax(g-pen,0,0,y).tax.toFixed(4)}})},incomes);
const TB=await site.evaluate(inc=>inc.map(g=>{const pen=g*0.05;return {t:SITECALC.takeHome(g,'emp',0,false).tax.toFixed(4),e:SITECALC.takeHome(g,'emp',0,false).ni.toFixed(4),s:SITECALC.takeHome(g,'self',0,false).ni.toFixed(4),tp:SITECALC.takeHome(g,'emp',5,false).tax.toFixed(4)}}),incomes);
ok('sitecalcs: income tax and National Insurance on the website match the app for '+incomes.length+' incomes',JSON.stringify(TA)===JSON.stringify(TB),JSON.stringify(TA.map((x,i)=>x.t===TB[i].t&&x.e===TB[i].e&&x.s===TB[i].s&&x.tp===TB[i].tp)));
ok('sitecalcs: known figures (350,000 home mover 7,500; 45,000 pay keeps 34,119.60 with 5% pension)',await site.evaluate(()=>SITECALC.sdTotal(SITECALC.sdBands(350000,'std',false))===7500&&Math.abs(SITECALC.takeHome(45000,'emp',5,false).net-34119.6)<0.01));
/* 2. each page works on a computer and a phone */
const pages={'stamp-duty':{fill:async p=>{await p.selectOption('#type','std');await p.fill('#price','350000')},expect:/£7,500\.00/,edge:async p=>{for(const v of ['0','-5','1e12','99999999999999999999']){await p.fill('#price',v)}}},
 'mortgage-payment':{fill:async p=>{await p.fill('#amt','250000');await p.fill('#rate','4.5');await p.fill('#years','25')},expect:/£1,389\.58/,edge:async p=>{for(const [a,r,y] of [['0','4','25'],['250000','0','25'],['250000','4.5','0'],['1e12','4.5','25'],['250000','1000','25'],['250000','4.5','1000']]){await p.fill('#amt',a);await p.fill('#rate',r);await p.fill('#years',y)}}},
 'mortgage-affordability':{fill:async p=>{await p.fill('#inc1','50000')},expect:/£225,000/,edge:async p=>{for(const v of ['0','-5','1e12','99999999999999999999']){await p.fill('#inc1',v)}await p.fill('#inc1','50000');for(const [d,r,y] of [['-1','4','25'],['1e9','4','25'],['300','-1','25'],['300','101','25'],['300','4','51'],['300','4','0'],['','','']]){await p.fill('#debts',d);await p.fill('#rate',r);await p.fill('#years',y)}}},
 'pension-calculator':{fill:async p=>{await p.fill('#age','40');await p.fill('#ret','67');await p.fill('#want','20000');await p.fill('#pot','30000')},expect:/£[\d,]+ a month/,edge:async p=>{for(const v of ['0','-5','1e12','99999999999999999999','']){await p.fill('#want',v)}await p.fill('#want','20000');for(const [a,r] of [['0','0'],['100','105'],['40','40'],['-5','67'],['1e9','1e9'],['','']]){await p.fill('#age',a);await p.fill('#ret',r)}await p.fill('#age','40');await p.fill('#ret','67');for(const v of ['-1','1e12','']){await p.fill('#pot',v)}await p.click('#modeAdv');for(const [id,vals] of [['grow',['-50','99','']],['chg',['-1','50']],['infl',['-9','99']],['end',['0','67','200']],['sp',['-1','99999']],['spa',['0','999']],['emp',['-1','1e9']],['pay',['-1','1e12']]]){for(const v of vals){await p.fill('#'+id,v)}}}},
 'income-tax':{fill:async p=>{await p.fill('#gross','45000');await p.fill('#pen','5')},expect:/£2,843\.30/,edge:async p=>{for(const v of ['0','-1','1e12','100000','125140','200000']){await p.fill('#gross',v)}await p.fill('#gross','50000');await p.fill('#pen','500');await p.selectOption('#kind','self')}}};
for(const [slug,pg] of Object.entries(pages))for(const [mode,o] of [['desk',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone SE']}]]){
 const c=await b.newContext({serviceWorkers:'block',...o});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/cloudflare|Failed to load resource/.test(m.text()))er.push(m.text())});
 await p.goto(BASE+'/calculators/'+slug+'.html');await p.waitForTimeout(600);
 const empty=await p.evaluate(()=>document.querySelector('#out').innerText);
 ok(slug+' '+mode+': starts with a gentle prompt, not an error',/Enter/.test(empty)&&!/NaN|undefined/.test(empty),empty.slice(0,80));
 await pg.fill(p);await p.waitForTimeout(250);
 const txt=await p.evaluate(()=>document.querySelector('#out').innerText);
 ok(slug+' '+mode+': gives the right answer',pg.expect.test(txt),txt.slice(0,120));
 await p.press('input:focus','Enter').catch(()=>{});await p.waitForTimeout(200);
 ok(slug+' '+mode+': pressing Enter does not reload or clear the page',await p.evaluate(()=>document.querySelector('#out').innerText.length>40&&!location.search));
 await pg.edge(p);await p.waitForTimeout(250);
 const t2=await p.evaluate(()=>document.body.innerText);
 ok(slug+' '+mode+': odd figures never show NaN, Infinity or undefined',!/NaN|Infinity|undefined|\[object/.test(t2),(t2.match(/.{20}(NaN|Infinity|undefined).{10}/)||[''])[0]);
 const m=await p.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,contact:!!document.querySelector('#contact a'),canon:(document.querySelector('link[rel=canonical]')||{}).href,ld:(()=>{try{const j=JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);return j['@graph'].length}catch(e){return 0}})(),h1:document.querySelectorAll('h1').length,labels:[...document.querySelectorAll('.cbox input,.cbox select')].filter(i=>!i.id||!document.querySelector('label[for="'+i.id+'"]')).length}));
 ok(slug+' '+mode+': no sideways scrolling',m.over<=0,m.over);
 ok(slug+' '+mode+': the footer script runs (contact link), one heading, valid page data, every box has a label',m.contact&&m.h1===1&&m.ld===3&&m.canon.includes('/calculators/'+slug)&&m.labels===0,JSON.stringify(m));
 ok(slug+' '+mode+': no script errors',er.length===0,er.join('|'));
 await c.close()}
/* 3b. the Free tools page and the menu link to it */
for(const [mode,o] of [['desk',{viewport:{width:1280,height:900}}],['phone',{...devices['iPhone SE']}]]){
 const c=await b.newContext({serviceWorkers:'block',...o});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto(BASE+'/calculators/');await p.waitForTimeout(500);
 const m=await p.evaluate(()=>({cards:[...document.querySelectorAll('.toolcard')].map(a=>a.getAttribute('href')),over:document.documentElement.scrollWidth-innerWidth,h1:document.querySelector('h1').textContent,title:document.title,menu:[...document.querySelectorAll('header nav a')].map(a=>a.textContent)}));
 ok('sitecalcs: Free tools page '+mode+': lists the calculators and the budget planner with no sideways scrolling',m.cards.length===7&&m.over<=0&&m.h1==='Free tools and calculators'&&/Free tools and calculators/.test(m.title),JSON.stringify(m));
 const codes=[];for(const h of m.cards){const r=await p.request.get(BASE+h+'.html');codes.push(r.status())}
 ok('sitecalcs: Free tools page '+mode+': every calculator link opens',codes.every(x=>x===200),codes.join());
 ok('sitecalcs: Free tools page '+mode+': no script errors',er.length===0,er.join('|'));
 await c.close()}
for(const pg of ['/home.html','/for/landlords.html','/for/accountants.html']){
 const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1280,height:800}})).newPage();await p.goto(BASE+pg);await p.waitForTimeout(400);
 const l=await p.evaluate(()=>[...document.querySelectorAll('header nav a')].filter(a=>a.textContent==='Free tools and calculators').map(a=>a.getAttribute('href')));
 ok('sitecalcs: the menu on '+pg+' has a Free tools and calculators link',l.length===1&&l[0]==='/calculators/',JSON.stringify(l))}
/* 3c. Scotland (LBTT) and Wales (LTT) */
const sw=await site.evaluate(()=>{const t=(p,ty,c)=>SITECALC.sdTotal(SITECALC.sdBands(p,ty,false,c));return{s:t(350000,'std','sco'),sf:t(350000,'ftb','sco'),se:t(350000,'extra','sco'),sc:t(350000,'company','sco'),sx:t(30000,'extra','sco'),w:t(350000,'std','wal'),wf:t(350000,'ftb','wal'),we:t(350000,'extra','wal'),wx:t(30000,'extra','wal'),e:t(350000,'std','eng')}});
ok('sitecalcs: Scotland LBTT figures (350,000: 8,350; first-time 7,750; extra home 36,350; under 40,000 no ADS)',sw.s===8350&&sw.sf===7750&&sw.se===36350&&sw.sc===36350&&sw.sx===0,JSON.stringify(sw));
ok('sitecalcs: Wales LTT figures (350,000: 7,500; no first-time relief; higher rates 24,950; under 40,000 no higher rate)',sw.w===7500&&sw.wf===7500&&sw.we===24950&&sw.wx===0&&sw.e===7500,JSON.stringify(sw));
for(const [mode,vp] of [['computer',{width:1280,height:800}],['phone',{width:375,height:667}]]){
 const c=await b.newContext({serviceWorkers:'block',viewport:vp});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto(BASE+'/calculators/stamp-duty.html');await p.waitForTimeout(400);
 await p.selectOption('#type','std');await p.fill('#price','350000');
 await p.selectOption('#country','sco');await p.waitForTimeout(150);
 const a=await p.evaluate(()=>({out:document.querySelector('#out').innerText,nr:document.querySelector('#nonresrow').offsetParent!==null}));
 await p.selectOption('#type','extra');await p.waitForTimeout(150);
 const a2=await p.evaluate(()=>document.querySelector('#out').innerText);
 await p.selectOption('#country','wal');await p.selectOption('#type','ftb');await p.waitForTimeout(150);
 const a3=await p.evaluate(()=>({out:document.querySelector('#out').innerText,nr:document.querySelector('#nonresrow').offsetParent!==null,sw:document.documentElement.scrollWidth<=document.documentElement.clientWidth}));
 await p.selectOption('#country','eng');await p.selectOption('#type','std');await p.waitForTimeout(150);
 const a4=await p.evaluate(()=>({out:document.querySelector('#out').innerText,nr:document.querySelector('#nonresrow').offsetParent!==null}));
 ok('sitecalcs: stamp duty page '+mode+': Scotland shows LBTT £8,350.00 and hides the non-UK box',/LBTT to pay/i.test(a.out)&&/£8,350\.00/.test(a.out)&&!a.nr,a.out.slice(0,80));
 ok('sitecalcs: stamp duty page '+mode+': Scotland extra home shows the 8% supplement row and £36,350.00',/Additional Dwelling Supplement/.test(a2)&&/£36,350\.00/.test(a2));
 ok('sitecalcs: stamp duty page '+mode+': Wales first-time buyer is told there is no relief, no sideways scroll',/LTT to pay/i.test(a3.out)&&/no first-time buyer relief/.test(a3.out)&&!a3.nr&&a3.sw);
 ok('sitecalcs: stamp duty page '+mode+': back to England shows £7,500.00 and the non-UK box',/Stamp duty to pay/i.test(a4.out)&&/£7,500\.00/.test(a4.out)&&a4.nr);
 ok('sitecalcs: stamp duty page '+mode+': Scotland/Wales no script errors',er.length===0,er.join('|'));
 await c.close()}
/* 3. the trade pages' own footer script now runs too */
const tp=await (await b.newContext({serviceWorkers:'block'})).newPage();await tp.goto(BASE+'/for/landlords.html');await tp.waitForTimeout(500);
ok('sitecalcs: a trade page footer script runs (contact link shows)',await tp.evaluate(()=>!!document.querySelector('#contact a')));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
