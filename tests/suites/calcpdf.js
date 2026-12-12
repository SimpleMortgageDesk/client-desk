const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const BASE='http://localhost:8766';
async function dl(p,sel){const [d]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click(sel)]);const f=await d.path();return {name:d.suggestedFilename(),buf:fs.readFileSync(f)}}
const has=(buf,s)=>buf.toString('latin1').indexOf(s)>-1;
for(const [mode,vp] of [['computer',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto(BASE+'/?test=mortgage');await p.waitForTimeout(2500);
 await p.evaluate(()=>{view='calculator';calcTab='sdlt';render()});await p.waitForTimeout(500);
 await p.fill('#sdPrice','350000');await p.waitForTimeout(200);
 let f=await dl(p,'[data-calcdom="sdlt"]:not([data-how])');
 ok(mode+': stamp duty PDF downloads with the answer and the slices',f.buf.slice(0,4).toString()==='%PDF'&&/Stamp-duty/.test(f.name)&&has(f.buf,'STAMP DUTY')&&has(f.buf,'350,000.00')&&has(f.buf,'7,500.00')&&has(f.buf,'The figures entered'),f.name+' '+f.buf.length);
 await p.evaluate(()=>{calcTab='aff';calcBodyShow()});await p.waitForTimeout(400);
 await p.fill('#afI1','50000');await p.waitForTimeout(300);
 f=await dl(p,'[data-calcdom="aff"]:not([data-how])');
 ok(mode+': affordability PDF downloads with the income and the answer',f.buf.slice(0,4).toString()==='%PDF'&&has(f.buf,'AFFORDABILITY')&&has(f.buf,'50,000')&&has(f.buf,'COULD BORROW'),f.name);
 await p.fill('#sdPrice','').catch(()=>{});
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
{const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto(BASE+'/?test=accountant');await p.waitForTimeout(2500);
 await p.evaluate(()=>{view='calculator';render()});await p.waitForTimeout(500);
 await p.click('[data-tctab="vat"]');await p.fill('#tcVat','1000');await p.waitForTimeout(300);
 let f=await dl(p,'[data-calcdom="tax"]:not([data-how])');
 ok('tax calculator VAT PDF has the figures',f.buf.slice(0,4).toString()==='%PDF'&&has(f.buf,'VAT CALCULATION')&&has(f.buf,'With VAT'),f.name);
 await p.click('[data-tctab="sole"]');await p.fill('#tcGross','60000');await p.waitForTimeout(400);
 f=await dl(p,'[data-calcdom="tax"]:not([data-how])');
 ok('tax calculator sole trader PDF has the tax and NI lines',has(f.buf,'SOLE TRADER')&&has(f.buf,'Class 4 National Insurance')&&has(f.buf,'Total tax and NI'));
 await p.click('[data-tctab="dir"]');await p.waitForTimeout(300);await p.fill('#tcDirGross','100000').catch(()=>{});
 ok('tax calculator: no script errors',er.length===0,er.join('|'));await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
