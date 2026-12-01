const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();const i=t.lastIndexOf('})();');t=t.slice(0,i)+'window.__cal={text:calText,mg:calMg,hash:calHash,mem:function(){return mem}};\n'+t.slice(i);r.fulfill({response:resp,body:t})});
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
const o=await p.evaluate(()=>{const m=__cal.mem();m.cases.m3.data.notes=[{ts:Date.UTC(2026,10,3),text:'Spoke to client about the remortgage.'},{ts:Date.UTC(2026,10,10),text:'Documents received.'}];const a={caseId:'m3',who:'B. Test',type:'Fact-find',mode:'Phone',date:'2026-12-01',time:'10:00',dur:60,notes:'Bring the last offer letter.',where:''};return {mg:__cal.mg(),text:__cal.text(a),h1:__cal.hash(a)}});
console.log(o.text);
ok('a mortgage adviser\'s Outlook event starts "Auto Booked Appointment"',o.mg&&/^Auto Booked Appointment\n\nFact-find · Phone/.test(o.text),o.text);
ok('it lists the appointment notes and then the client\'s dated notes, oldest first',/Appointment notes:\nBring the last offer letter\./.test(o.text)&&/Client notes from MySimpleDesk:\n03\/11\/2026: Spoke to client[^\n]*\n10\/11\/2026: Documents received\./.test(o.text),o.text);
ok('editing a client note changes the event (so Outlook is updated)',await p.evaluate(()=>{const m=__cal.mem();const a={caseId:'m3',who:'B. Test',type:'Fact-find',mode:'Phone',date:'2026-12-01',time:'10:00',dur:60,notes:''};const h1=__cal.hash(a);m.cases.m3.data.notes.push({ts:Date.now(),text:'New note'});return h1!==__cal.hash(a)}));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
