const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1360,height:900},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2800);
// the window
await p.evaluate(()=>window.CD_safetyOpen());await p.waitForTimeout(600);
const t=await p.evaluate(()=>document.querySelector('#sfOv').innerText);
ok('the Safety copies window shows the three layers',/1\. Your online drive/.test(t)&&/2\. A folder on this computer/.test(t)&&/3\. Locked backups/.test(t),t.slice(0,200));
ok('it says no backup has been made yet',/No backup made yet/.test(t));
await p.evaluate(()=>document.querySelector('#sfOv [data-sf="x"]').click());
// make a real backup into a test folder
const r=await p.evaluate(async()=>{
 localStorage.setItem('cd.bkpw','TestPass123');
 const root=await navigator.storage.getDirectory();const d=await root.getDirectoryHandle('bk'+Date.now(),{create:true});
 await CD_safety.testDir('dir',d);
 // pretend 12 older daily backups already sit in the Archive folder
 const a=await d.getDirectoryHandle('Archive',{create:true});
 for(let i=1;i<=40;i++){const dt=new Date(Date.now()-i*864e5).toISOString().slice(0,10);const f=await a.getFileHandle('X-Backup-'+dt+'.zip',{create:true});const w=await f.createWritable();await w.write('x');await w.close()}
 const res=await CD_safety.run(true);
 const names=[];for await(const [n,e] of d.entries())names.push(n);
 const arch=[];for await(const [n] of a.entries())arch.push(n);
 const chk=await CD_safety.check();
 const f=await (await d.getFileHandle(names.find(n=>/Backup\.zip$/.test(n)))).getFile();
 window.__zip=new Uint8Array(await f.arrayBuffer());
 return {res:!!res&&!res.nopw&&!res.nofolder,names,archN:arch.length,chk}});
ok('Back up now saves the locked ZIP and an Archive folder',r.res&&r.names.some(n=>/Backup\.zip$/.test(n))&&r.names.includes('Archive'),JSON.stringify(r.names));
ok('the Archive keeps 7 daily copies plus up to 4 weekly ones, not all 41',r.archN>=8&&r.archN<=12,String(r.archN));
ok('the latest backup opens with the password and holds records, appointments, notebook pages and settings',r.chk.ok&&r.chk.counts&&r.chk.counts.cases>0,JSON.stringify(r.chk));
// restore: wrong password, right password
const w=await p.evaluate(async()=>{const f=new File([window.__zip],'b.zip');const bad=await CD_safety.restore(f,()=>{},'wrong');return bad});
ok('a wrong password is refused',w&&w.bad==='pw',JSON.stringify(w));
const g=await p.evaluate(async()=>{const f=new File([window.__zip],'b.zip');return CD_safety.restore(f,()=>{},'TestPass123')});
await p.waitForTimeout(600);
ok('the right password opens the restore preview',g&&g.ok&&await p.evaluate(()=>/Restore from this file\?/.test(document.getElementById('mdImpOv').innerText)),JSON.stringify(g));
ok('the preview lists what is in the backup',await p.evaluate(()=>/case/.test(document.getElementById('mdImpOv').innerText)));
await p.evaluate(()=>document.querySelector('#mdImpOv [data-i="x"]').click());
const nz=await p.evaluate(async()=>CD_safety.restore(new File([new Uint8Array([1,2,3,4])],'x.zip'),()=>{},'a'));
ok('a file that is not a backup is refused',nz&&nz.bad==='zip',JSON.stringify(nz));
// after a backup the window says so
await p.evaluate(()=>window.CD_safetyOpen());await p.waitForTimeout(800);
const t2=await p.evaluate(()=>document.querySelector('#sfOv').innerText);
ok('the window now shows the last backup and the password reminder',/Last backup/.test(t2)&&/Keep it safe/.test(t2),t2.slice(0,500));
await p.evaluate(()=>document.querySelector('#sfOv [data-sf="check"]').click());await p.waitForTimeout(1500);
ok('Check my latest backup says it opens',await p.evaluate(()=>/opens with your saved password/.test(document.getElementById('sfMsg').innerText)),await p.evaluate(()=>document.getElementById('sfMsg').innerText));
await p.evaluate(()=>document.querySelector('#sfOv [data-sf="x"]').click());
// the reminder bar
const nu=async(born,last,snooze)=>p.evaluate(([born,last,snooze])=>{localStorage.setItem('cd.born',String(born));localStorage.removeItem('cd.mirnudge');snooze?localStorage.setItem('cd.bknudge',String(snooze)):localStorage.removeItem('cd.bknudge');const c=JSON.parse(localStorage.getItem('cd.bk')||'{}');c.last=last;localStorage.setItem('cd.bk',JSON.stringify(c));document.getElementById('bkNudge')&&document.getElementById('bkNudge').remove();return window.CD_bkNudge()},[born,last,snooze]);
ok('no reminder in the first week',!(await nu(Date.now()-3*864e5,0,0)));
await p.evaluate(()=>CD_safety.testDir('dir',null));
ok('a week in with no backup: a reminder appears',await nu(Date.now()-9*864e5,0,0));
await p.evaluate(()=>document.getElementById('bkNudge').remove());
ok('a recent backup: no reminder',!(await nu(Date.now()-30*864e5,Date.now()-864e5,0)));
ok('a backup 10 days old: a reminder with the number of days',await nu(Date.now()-30*864e5,Date.now()-10*864e5,0)&&await p.evaluate(()=>/10 days ago/.test(document.getElementById('bkNudge').innerText)));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
