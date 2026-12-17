const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:900,height:1000},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('**/sync.js*',async r=>{const resp=await r.fetch();let t=await resp.text();const i=t.lastIndexOf('})();');t=t.slice(0,i)+'window.__b={putDir:bkPutDir};\n'+t.slice(i);r.fulfill({response:resp,body:t})});
await p.goto('http://localhost:8766/?test=mortgage');await p.waitForTimeout(2500);
await p.evaluate(async()=>{
 window.__perm={dir:'prompt',dir2:'granted'};window.__files={};
 const mk=(slot,name)=>({kind:'directory',name,async queryPermission(){return __perm[slot]},async requestPermission(){__perm[slot]='granted';return 'granted'},
  async getFileHandle(n,o){const k=slot+'/'+n;if(!(k in __files)&&!(o&&o.create))throw new Error('nf');if(!(k in __files))__files[k]=new Uint8Array(0);return {async getFile(){const d=__files[k];return {size:d.length,lastModified:Date.now(),async arrayBuffer(){return d.buffer.slice(0)}}},async createWritable(){return {async write(d){__files[k]=new Uint8Array(await new Blob([d]).arrayBuffer())},async close(){}}}}}});
 await __b.putDir('dir',mk('dir','Mortgage Desk Backup Never Delete'));await __b.putDir('dir2',mk('dir2','Second folder'));
 localStorage.setItem('cd.bkpw','password123');
 window.__steps=[];new MutationObserver(()=>{const e=document.getElementById('bkStep');if(e&&e.textContent&&window.__steps[window.__steps.length-1]!==e.textContent)window.__steps.push(e.textContent)}).observe(document.body,{subtree:true,childList:true,characterData:true});
});
await p.click('[data-sideacct="1"]');await p.waitForTimeout(700);
await p.evaluate(()=>{[...document.querySelectorAll('.cds-ov [data-a="sec"]')].find(x=>x.getAttribute('data-s')==='Your records and backup').click()});await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('[data-a="safety"]').click());await p.waitForTimeout(900);
await p.evaluate(()=>document.querySelector('[data-sf="backup"]').click());await p.waitForTimeout(1200);
ok('a folder the browser no longer trusts shows an Allow access button beside it',await p.evaluate(()=>!!document.querySelector('[data-b="allow"][data-slot="dir"]')&&!document.querySelector('[data-b="allow"][data-slot="dir2"]')));
await p.click('[data-b="allow"][data-slot="dir"]');await p.waitForTimeout(700);
ok('pressing it allows the folder and the button goes away',await p.evaluate(()=>!document.querySelector('[data-b="allow"]')&&/Allowed/.test(document.getElementById('bkMsg').textContent)),await p.evaluate(()=>document.getElementById('bkMsg').textContent));
await p.screenshot({path:'bk-before.png'});
await p.click('[data-b="run"]');
await p.waitForFunction(()=>/Done|problem/.test(document.getElementById('bkMsg').textContent),null,{timeout:60000});
const steps=await p.evaluate(()=>window.__steps);console.log(JSON.stringify(steps));
ok('while it runs, the window names each step in plain words',steps.some(s=>/Reading your records/.test(s))&&steps.some(s=>/Making the PDF of \d+ record/.test(s))&&steps.some(s=>/Making the CSV/.test(s))&&steps.some(s=>/Locking the ZIP/.test(s))&&steps.some(s=>/Saving to Location 1/.test(s))&&steps.some(s=>/Saving to Location 2/.test(s)),JSON.stringify(steps));
const fin=await p.evaluate(()=>({msg:document.getElementById('bkMsg').textContent,status:document.getElementById('bkStatus').innerText.replace(/\s+/g,' '),prog:document.getElementById('bkProg').hidden,dis:[...document.querySelectorAll('[data-b]')].some(x=>x.disabled)}));
console.log(JSON.stringify(fin));
ok('it ends with "Done. Backed up N records to both locations."',/^Done\. Backed up \d+ records to both locations\.$/.test(fin.msg),fin.msg);
ok('the status lists both locations with a tick and the file size',/Last attempt .*\(\d+ records, \d+ KB\)/.test(fin.status)&&/✓ Location 1: Saved in Mortgage Desk Backup Never Delete/.test(fin.status)&&/✓ Location 2: Saved in Second folder/.test(fin.status),fin.status);
ok('the progress panel is hidden again and the buttons work again',fin.prog&&!fin.dis);
ok('both folders really received the ZIP',await p.evaluate(()=>Object.keys(__files).filter(k=>/Backup\.zip$/.test(k)).length===2));
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
