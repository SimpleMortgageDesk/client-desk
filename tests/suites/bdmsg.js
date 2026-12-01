const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const p=await (await b.newContext({viewport:{width:1300,height:1000},serviceWorkers:'block'})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2300);
await p.evaluate(()=>{localStorage.setItem('cd.profile',JSON.stringify({name:'Atik Raza',phone:''}))});
const r=await p.evaluate(()=>{
 const mk=(name,key)=>({key,slug:key,year:2026,name,cases:[],muslim:bdMuslim(name)});
 const std=BD_MSGS.map((m,i)=>{bdShuf={};const t=m.replace(/\{name\}/g,'Sam');return t});
 const sigS=bdSig(false),sigI=bdSig(true);
 // build the real message for a standard and an Islamic person, every index
 const out={sigS,sigI,std:[],isl:[]};
 BD_MSGS.forEach((m,i)=>{const t=m.replace(/\{name\}/g,'Sam')+'\n\n'+bdSig(false).trim();out.std.push(t)});
 BD_ISL.forEach((m,i)=>{const t=m.replace(/\{name\}/g,'brother')+'\n\n'+bdSig(true).trim();out.isl.push(t)});
 // the real path
 const a=bdMessage(mk('Mr Sam Jones','k1'));const isl=bdMessage(mk('Mohammed Ali','k2'));
 return Object.assign(out,{realStd:a,realIsl:isl,modeS:bdMode(mk('Mr Sam Jones','k1')),modeI:bdMode(mk('Mohammed Ali','k2'))})});
ok('standard sign-off is the greeting, the name and the job title',r.sigS==='Warmest wishes,\nAtik Raza\nMortgage and Protection Adviser',JSON.stringify(r.sigS));
ok('Islamic sign-off is Wassalamu alaikum, the name and the job title',r.sigI==='Wassalamu alaikum,\nAtik Raza\nMortgage and Protection Adviser',JSON.stringify(r.sigI));
ok('a standard message ends with the standard sign-off',r.modeS==='gen'&&r.realStd.endsWith('Warmest wishes,\nAtik Raza\nMortgage and Protection Adviser'),r.modeS+' | '+r.realStd.slice(-90));
ok('a Muslim client\'s name is recognised, and the message ends with the Islamic sign-off',r.modeI==='isl'&&r.realIsl.endsWith('Wassalamu alaikum,\nAtik Raza\nMortgage and Protection Adviser'),r.modeI+' | '+r.realIsl.slice(-90));
const all=r.std.concat(r.isl);
ok('all '+all.length+' messages: no leftover {name}, "undefined" or double spaces',all.every(t=>!/\{name\}|undefined|null|  /.test(t)),all.filter(t=>/\{name\}|undefined|null|  /.test(t)).join('|'));
ok('every message ends its sentence properly before the sign-off',all.every(t=>/[.!?🙂🌟🤍🎂🎉🎈🌹🎊🌙🤲🎁🥳🥂☀️💐🌸✨]\s*\n\n/u.test(t)||/[.!?]$/.test(t.split('\n\n')[0])),'');
ok('every standard and Islamic message names the person once at least',r.std.every(t=>/Sam/.test(t))&&r.isl.every(t=>/brother/.test(t)));
ok('the sign-off appears exactly once in each message',all.every(t=>(t.match(/Atik Raza/g)||[]).length===1));
// job title typed in My profile wins; a saved custom signature wins over both
await p.evaluate(()=>{localStorage.setItem('cd.profile',JSON.stringify({name:'Atik Raza',role:'Senior Adviser'}))});
ok('a job title typed in My profile is used instead',await p.evaluate(()=>/\nSenior Adviser$/.test(bdSig(false))&&!/Protection/.test(bdSig(false))));
await p.evaluate(()=>{bdCfg.signature='Best,\nMe'});
ok('a signature saved in Edit messages and signature overrides the automatic one for both kinds',await p.evaluate(()=>bdSig(false)==='Best,\nMe'&&bdSig(true)==='Best,\nMe'));
await p.evaluate(()=>{bdCfg.signature=null});
// other trade unchanged
const q=await (await b.newContext({serviceWorkers:'block'})).newPage();await q.goto('http://localhost:8766/?test=gas');await q.waitForTimeout(2000);await q.evaluate(()=>localStorage.setItem('cd.profile',JSON.stringify({name:'Gas Person'})));
ok('other trades keep their sign-off (no job title added)',await q.evaluate(()=>bdSig(false)==='Warmest wishes,\nGas Person'));
ok('no script errors',er.length===0,er.join('|'));
console.log('\n--- STANDARD example ---\n'+r.realStd+'\n\n--- ISLAMIC example ---\n'+r.realIsl);
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
