const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'invdocx'));
for(const [trade,kind] of [['mortgage','invoice'],['gas','invoice'],['gas','quote'],['landlord','invoice']]){
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',acceptDownloads:true});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+trade);await p.waitForTimeout(2800);
 await p.evaluate(k=>{const c=cases[0];dcOpen(c.id,null,k)},kind);await p.waitForSelector('#dcOv',{timeout:5000});await p.waitForTimeout(500);
 await p.evaluate(()=>{const d=document.querySelector('[data-dlf="d"]');if(d&&!d.value){d.value='Boiler service & safety check <test>';d.dispatchEvent(new Event('input',{bubbles:true}))}const pr=document.querySelector('[data-dlf="p"]');if(pr&&!pr.value){pr.value='95';pr.dispatchEvent(new Event('input',{bubbles:true}))}});
 ok(trade+' '+kind+': the editor has a Download Word button beside Download PDF',await p.evaluate(()=>!!document.querySelector('[data-dcdocx]')&&!!document.querySelector('[data-dcpdf="dl"]')));
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.evaluate(()=>document.querySelector('[data-dcdocx]').click())]);
 const f=path.join(tmp,trade+'-'+kind+'-'+dl.suggestedFilename());await dl.saveAs(f);
 ok(trade+' '+kind+': the file is a .docx named like the PDF',/^(Invoice|Quote)-[A-Za-z0-9-]+\.docx$/.test(dl.suggestedFilename()),dl.suggestedFilename());
 const z=cp.spawnSync('unzip',['-t',f]);ok(trade+' '+kind+': it is a valid zip package',z.status===0,String(z.stdout));
 const xml=cp.spawnSync('unzip',['-p',f,'word/document.xml']).stdout.toString();
 const py=cp.spawnSync('python3',['-c','import sys,xml.dom.minidom;xml.dom.minidom.parseString(sys.stdin.read());print("ok")'],{input:xml});
 ok(trade+' '+kind+': the document XML is well formed',/ok/.test(String(py.stdout)),String(py.stderr).slice(0,200));
 ok(trade+' '+kind+': it holds the title, the number and a total',/(INVOICE|QUOTE)/.test(xml)&&/Total/.test(xml)&&/£/.test(xml)&&/Number/.test(xml));
 ok(trade+' '+kind+': characters like & and < are escaped',!/Boiler service & /.test(xml)&&(!/test>/.test(xml)||/&lt;test&gt;/.test(xml)));
 const lo=cp.spawnSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp,f],{timeout:90000});
 const pdf=f.replace(/\.docx$/,'.pdf');
 ok(trade+' '+kind+': Word (LibreOffice) opens it and makes a PDF',fs.existsSync(pdf)&&fs.statSync(pdf).size>1500,String(lo.stderr).slice(0,200));
 if(trade==='gas'&&kind==='invoice'&&process.env.KEEP){fs.copyFileSync(pdf,process.env.KEEP)}
 ok(trade+' '+kind+': no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
