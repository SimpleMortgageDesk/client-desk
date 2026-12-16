const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const root=path.resolve(__dirname,'../..');
const start=fs.readFileSync(path.join(root,'js/app-start.js'),'utf8'),sync=fs.readFileSync(path.join(root,'sync.js'),'utf8');
// the saved trade is only replaced after the records were really read
ok('the start-up check that may write a trade waits for the records to be READ (CD_firstPullOk), not just for the read to end (CD_firstPull)',/\(window\.CD_firstPullOk \|\| Promise\.resolve\(\)\)\.then\(tradeAfterFirstPull\)/.test(start)&&!/CD_firstPull \|\| Promise\.resolve\(\)\)\.then\(function \(\) \{\s*if \(tradeSeen\)/.test(start));
// in sync.js the "really read" signal comes only from the success path of the first pull
const m=[...sync.matchAll(/fpOk\(\)/g)].length;
const iOk=sync.indexOf('fpOk();'),iCatch=sync.indexOf("diag('records NOT loaded'"),iMissing=sync.indexOf("st.err = 'Records folder missing'");
ok('that signal is given in exactly one place, after a successful read: not when the read fails or the records folder is missing',m===1&&iOk>-1&&iOk>iMissing&&iOk<iCatch,JSON.stringify({m,iOk,iMissing,iCatch}));
const ctx=await b.newContext({viewport:{width:1100,height:800},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
ok('the second signal exists in the page',await p.evaluate(()=>!!window.CD_firstPullOk&&typeof window.CD_firstPullOk.then==='function'));
const r=await p.evaluate(async()=>{const sets=[];const od=setCol.doc.bind(setCol);setCol.doc=function(id){const d=od(id);if(id==='trade'){const os=d.set.bind(d);d.set=function(v){sets.push(v);return os(v)}}return d};
 const out={};CD_tradeCheck.seen(true);out.a=CD_tradeCheck.run();out.aSets=sets.length;
 CD_tradeCheck.seen(false);out.b=CD_tradeCheck.run();await new Promise(r=>setTimeout(r,400));out.bSets=sets.length;out.bVal=sets[0]&&sets[0].trade;out.tid=T.id;return out});
ok('a saved trade is left alone (nothing is written)',r.a==='saved'&&r.aSets===0,JSON.stringify(r));
ok('only when there really is no saved trade is this device\'s trade saved as the account\'s',r.b==='wrote'&&r.bSets===1&&r.bVal===r.tid,JSON.stringify(r));
ok('no script errors',er.length===0,er.join('|'));
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
