const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
for(const [mode,o] of [['phone',{...devices['iPhone 13']}],['small phone',{viewport:{width:320,height:640},isMobile:true,hasTouch:true}],['computer',{viewport:{width:1280,height:900}}]]){
 const ctx=await b.newContext({serviceWorkers:'block',...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const L=mode+': ';
 await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2800);
 await p.evaluate(()=>{col.doc('p9').set({clientNo:'P9',type:'House',stage:'let',applicants:[{name:'X. Test'}],address1:'9 Example Road',postcode:'',updatedAt:Date.now()})});await p.waitForTimeout(300);
 await p.evaluate(()=>{view='cases';render()});await p.waitForTimeout(500);
 await p.evaluate(()=>{const r=document.querySelector('[data-open="p9"]')||document.querySelector('[data-open]');r&&r.click()});await p.waitForTimeout(1200);
 await p.evaluate(()=>document.querySelectorAll('#drawer fieldset > legend button').forEach(b=>{if(/^Show$/.test(b.textContent.trim()))b.click()}));await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{const ls=[...document.querySelectorAll('.lglist')].find(x=>x.querySelectorAll('.reglink').length>=4);if(!ls)return null;
  const links=[...ls.querySelectorAll('.reglink')];const rect=e=>e.getBoundingClientRect();
  const gaps=links.map((a,i)=>{const prev=a.previousElementSibling,top=rect(a).top,pb=prev?rect(prev).bottom:0;return Math.round(top-pb)});
  const cs=links.map(a=>getComputedStyle(a));
  return {n:links.length,gaps,minGap:Math.min(...gaps),maxH:Math.round(Math.max(...links.map(a=>rect(a).height))),mt:cs[0].marginTop,ml:cs[0].marginLeft,disp:cs[0].display,over:links.some(a=>rect(a).right>innerWidth+1||rect(a).left<-1),pl:(()=>{const d=ls.querySelector('.reglink').closest('li').querySelector('.pl');return null})()}});
 ok(L+'the four register links (and the EPC link) are shown, no country chosen yet',!!r&&r.n>=5,JSON.stringify(r));
 if(r){ok(L+'no link overlaps the text above it (a clear gap)',r.minGap>=4,JSON.stringify(r.gaps));
  ok(L+'each link sits on its own line with a small positive margin, not pulled up',r.disp==='block'&&r.mt==='6px'&&r.ml==='0px',JSON.stringify([r.disp,r.mt,r.ml]));
  ok(L+'the boxes are slim (no taller than 70px, even when the words wrap onto three lines) and stay on the screen',r.maxH<=70&&!r.over,JSON.stringify([r.maxH,r.over]));}
 ok(L+'the Scan and Upload links below do not collide with the last link',await p.evaluate(()=>{const ls=[...document.querySelectorAll('.lglist')].find(x=>x.querySelectorAll('.reglink').length>=4);if(!ls)return false;const li=ls.querySelector('.reglink').closest('li'),as=[...li.querySelectorAll('.reglink')],last=as[as.length-1].getBoundingClientRect().bottom,pl=li.querySelector('.pl');return !pl||pl.getBoundingClientRect().top>=last-1}));
 ok(L+'no script errors',er.length===0,er.join('|'));await ctx.close()}
await b.close();process.exit(R.every(Boolean)?0:1)})();
