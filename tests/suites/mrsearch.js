const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['computer',{viewport:{width:1200,height:850}}],['phone',{...devices['iPhone 13']}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
 await p.evaluate(()=>{window.CD_files={where:()=>'OneDrive',max:5e7,can:()=>true,trash:async()=>true,upload:async()=>({})};view='myrecords';mrItems=[];render()});await p.waitForTimeout(300);
 ok(mode+': with nothing saved there is no search box',await p.evaluate(()=>!document.querySelector('#mrQ')));
 await p.evaluate(()=>{const d=Date.now();mrItems=[{id:'a',name:'Boiler repair receipt',kind:'receipt',url:'#',size:1e5,at:d,date:iso(TODAY),note:'Paid by card'},{id:'b',name:'Tenancy agreement, 12 Oak Road',kind:'record',url:'#',size:1e5,at:d-1,date:iso(TODAY)},{id:'c',name:'Garden centre receipt',kind:'receipt',url:'#',size:1e5,at:d-2,date:iso(TODAY),note:'Compost and pots'},{id:'d',name:'Eye test',kind:'receipt',url:'#',size:1e5,at:d-3,date:iso(TODAY)}];render()});await p.waitForTimeout(300);
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.mrlist li b')].map(x=>x.innerText));
 ok(mode+': with records saved there is a search box above the lists',await p.evaluate(()=>!!document.querySelector('#mrQ')&&document.querySelector('#mrQ').placeholder.length>0));
 ok(mode+': all four show to start with',(await rows()).length===4);
 await p.click('#mrQ');const kept=[];
 for(const ch of 'boil'){await p.keyboard.press(ch);await p.waitForTimeout(60);kept.push(await p.evaluate(()=>document.activeElement.id==='mrQ'))}
 ok(mode+': the list narrows as you type and the cursor stays in the box',JSON.stringify(await rows())==='["Boiler repair receipt"]'&&kept.every(Boolean),JSON.stringify([await rows(),kept]));
 await p.fill('#mrQ','BOILER');
 ok(mode+': capital letters make no difference',(await rows()).length===1);
 await p.fill('#mrQ','compost');
 ok(mode+': it also finds words in the note',JSON.stringify(await rows())==='["Garden centre receipt"]');
 await p.fill('#mrQ','pots garden');
 ok(mode+': several words match in any order',JSON.stringify(await rows())==='["Garden centre receipt"]');
 await p.fill('#mrQ','oak');
 ok(mode+': a record is found by part of its name',JSON.stringify(await rows())==='["Tenancy agreement, 12 Oak Road"]');
 await p.fill('#mrQ','receipt');await p.click('[data-mrf="record"]');await p.waitForTimeout(200);
 ok(mode+': the search works together with the Receipts and Records buttons, and the text stays',await p.evaluate(()=>document.querySelector('#mrQ').value==='receipt')&&(await rows()).length===0);
 ok(mode+': when nothing matches it says so and offers to clear the search',await p.evaluate(()=>/No match for “receipt”/.test(document.querySelector('#mrListBox').innerText)&&!!document.querySelector('[data-mrclear]')));
 await p.click('[data-mrclear]');await p.waitForTimeout(200);
 ok(mode+': Clear the search shows the list again and puts the cursor in the box',(await rows()).length===1&&await p.evaluate(()=>document.querySelector('#mrQ').value===''&&document.activeElement.id==='mrQ'));
 await p.click('[data-mrf="all"]');await p.fill('#mrQ','<b>');
 ok(mode+': odd characters in the search are shown as plain text',await p.evaluate(()=>!document.querySelector('#mrListBox b b')&&/No match for “&lt;b&gt;”|No match for “<b>”/.test(document.querySelector('#mrListBox').innerText+document.querySelector('#mrListBox').innerHTML)));
 await p.fill('#mrQ','');
 ok(mode+': an emptied box shows everything again',(await rows()).length===4);
 ok(mode+': no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 if(process.env.BSHOT&&mode==='computer'){await p.fill('#mrQ','receipt');await p.waitForTimeout(150);await p.evaluate(()=>document.querySelector('#mrQ').scrollIntoView({block:'start'}));await p.screenshot({path:process.env.BSHOT,clip:{x:200,y:0,width:1000,height:520}})}
 ok(mode+': no script errors',er.length===0,er.join('|'));
 await ctx.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
