const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();const i=t.lastIndexOf('})();');t=t.slice(0,i)+"\nwindow.__cb=calBody;window.__ch=calHash;\n"+t.slice(i);r.fulfill({response:resp,body:t})});
await p.goto('http://localhost:8766/?test=both');await p.waitForTimeout(2500);
const base={who:'A. Sample',type:'Fact-find',date:'2026-12-01',time:'10:00',dur:30,mode:'Phone',where:'',notes:''};
const r=await p.evaluate((base)=>{TRADES=['mortgage','landlord'];MAIN_TRADE='mortgage';const out={act:T.id};
 out.untagged=__cb(base).subject;out.mort=__cb(Object.assign({tr:'mortgage'},base));out.land=__cb(Object.assign({tr:'landlord'},base)).subject;
 const h1=__ch(base),h2=__ch(Object.assign({tr:'landlord'},base));out.hashDiffers=h1!==h2;return out},base);
ok('landlord tab on screen, but an untagged appointment still goes to Outlook as a mortgage appointment (main trade)',r.act==='landlord'&&r.untagged==='Mortgage appointment: A. Sample',JSON.stringify(r));
ok('a mortgage appointment keeps its mortgage title and notes block while the landlord tab is open',r.mort.subject==='Mortgage appointment: A. Sample'&&/Auto Booked Appointment/.test(r.mort.body.content),JSON.stringify(r.mort));
ok('an appointment booked on the landlord side is a property appointment',r.land==='Property appointment: A. Sample');
ok('old events get corrected (their saved fingerprint changes)',r.hashDiffers);
// booking stamps the trade
const st=await p.evaluate(async()=>{apOpen(null,addDays(iso(TODAY),3));await new Promise(r=>setTimeout(r,300));document.getElementById('apWho').value='Stamp Test';document.getElementById('apSave').click();await new Promise(r=>setTimeout(r,800));const a=appts.filter(x=>x.who==='Stamp Test')[0];return a&&a.tr});
ok('a new booking records which trade it was made under',st==='landlord',String(st));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
