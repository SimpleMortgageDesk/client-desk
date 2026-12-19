const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general'];
(async()=>{const b=await chromium.launch();const bad=[];
for(const id of IDS){for(const [lab,vp] of [['desk',{width:1280,height:900}],['phone',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const er=[];
 p.on('pageerror',e=>er.push('ERR '+e.message.slice(0,80)));p.on('dialog',d=>{er.push('DIALOG '+d.message());d.dismiss().catch(()=>{})});
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(1800);
 await p.evaluate(async()=>{
  const P='"><img src=x onerror=window.__x=1><svg/onload=window.__x=1>\'"`${1}';
  const SKIP={id:1,stage:1,type:1,status:1,kind:1,k:1,tr:1,borrowerType:1,propUse:1,repayment:1,time:1,date:1,due:1,dob:1,fid:1};
  const mut=(o,key)=>{if(typeof o==='string'){return (SKIP[key]||/^\d{4}-\d{2}-\d{2}/.test(o)||/^[a-z]{1,12}$/.test(o)&&key!=='name')?o:o+P}
   if(Array.isArray(o))return o.map(x=>mut(x,key));if(o&&typeof o==='object'){const r={};Object.keys(o).forEach(k=>r[k]=mut(o[k],k));return r}return o};
  for(const c of cases.slice()){const d=JSON.parse(JSON.stringify(c));const i=d.id;delete d.id;const m=mut(d,'');m.notes=(m.notes||[]).concat([{ts:Date.now(),text:P}]);m.tasks=(m.tasks||[]).concat([{id:'xt',text:P,due:'2030-01-01',done:false}]);
   m.docs=[{id:'dx',kind:'invoice',number:P,date:'2026-11-01',due:'2026-11-15',status:'draft',toName:P,toAddr:P,job:P,lines:[{d:P,q:1,p:10,v:0}],notes:P}];
   m.files=[{id:'fx',k:'other',name:P+'.pdf',url:'javascript:window.__x=1',date:'2026-11-01'}];
   await col.doc(i).set(m)}
  try{await nbCol.doc('xs').set({title:P,body:P,text:P,updatedAt:Date.now()})}catch(e){}
  try{await mkCol.doc('xs').set({name:P,phone:'07000000009',email:P,items:[{name:P,phone:'07000000009',note:P}],updatedAt:Date.now()})}catch(e){}
  try{await apCol.doc('xs').set({id:'xs',title:P,name:P,notes:P,date:new Date().toISOString().slice(0,10),time:'10:00',dur:30,status:'booked',caseId:cases[0]&&cases[0].id,updatedAt:Date.now()})}catch(e){}
 });
 await p.waitForTimeout(700);
 const views=await p.$$eval('#nav button[data-v], #nav2 button[data-v], #sideTools button[data-v]',e=>[...new Set(e.map(x=>x.dataset.v))].filter(v=>v!=='logout'&&v!=='acctset'));
 for(const v of views){await p.evaluate(v=>{const e=[...document.querySelectorAll(`button[data-v="${v}"]`)].find(x=>x.offsetParent);e&&e.click()},v);await p.waitForTimeout(250)}
 for(let i=0;i<4;i++){const ok=await p.evaluate(i=>{const c=cases[i];if(!c)return false;try{openDrawer(c.id)}catch(e){return false}return true},i);if(!ok)break;await p.waitForTimeout(350);
  await p.evaluate(()=>{document.querySelectorAll('#caseForm button,[data-sec] legend').forEach((b,j)=>{if(j<30&&!/delete|log ?out|remove/i.test(b.textContent))try{b.click()}catch(e){}})});await p.waitForTimeout(200);
  await p.evaluate(()=>{const c=currentCase&&currentCase();if(c&&c.docs&&c.docs[0]&&typeof dcOpen==='function'){try{dcOpen(c.id,'dx','invoice')}catch(e){}}});await p.waitForTimeout(250);
  await p.evaluate(()=>{['dcOv'].forEach(i=>{const o=document.getElementById(i);o&&o.remove()});try{closeDrawer()}catch(e){}})}
 await p.evaluate(()=>{const q=document.querySelector('#q,input[type=search],input[placeholder*="earch"]');if(q){q.value='img';q.dispatchEvent(new Event('input',{bubbles:true}))}});await p.waitForTimeout(300);
 const res=await p.evaluate(()=>({x:window.__x||0,inj:document.querySelectorAll('img[src="x"],[onerror],svg[onload],[onfocus]').length}));
 if(res.x||res.inj||er.length)bad.push(id+'/'+lab+': x='+res.x+' injected-elements='+res.inj+' '+er.slice(0,3).join('|'));
 console.log(id+'/'+lab+' '+(res.x||res.inj||er.length?'FAIL':'ok'));await ctx.close()}}
console.log('BAD:\n'+bad.join('\n'));await b.close()})();
