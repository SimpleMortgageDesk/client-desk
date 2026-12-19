const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
const IDS=['mortgage','landlord','gas','accountant','plumber','electrician','builder','garage','beauty','driving','architect','solicitor','general','both'];
for(const [mode,o] of [['desk',{viewport:{width:1300,height:900}}],['phone',devices['iPhone 13']]])for(const id of IDS){
 const p=await (await b.newContext({serviceWorkers:'block',...o})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2200);
 if(mode==='phone')await p.evaluate(()=>document.getElementById('mnuBtn').click());
 const t=await p.evaluate(()=>[...document.querySelectorAll('#nav button,#nav2 button,#sideTools button,#mnuPanel button')].map(x=>x.innerText.trim()));
 ok(mode+'/'+id+': no Pipeline in any menu',!t.some(x=>/^Pipeline/.test(x)),t.join('|'));
 // someone who had Pipeline as their last page is sent to a normal page
 const v=await p.evaluate(()=>{view='pipeline';render();return {view,html:document.getElementById('view').innerText.slice(0,60)}});
 ok(mode+'/'+id+': an old saved "pipeline" page falls back to a normal page',v.view!=='pipeline'&&!/Pipeline/.test(v.html),JSON.stringify(v));
 ok(mode+'/'+id+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
