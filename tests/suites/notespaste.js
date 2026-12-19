const {chromium,devices}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
const MODES=[['desk',{viewport:{width:1300,height:1000}}],['touch',{...devices['iPhone 13']}]];
for(const [mode,o] of MODES){for(const id of IDS){
 const ctx=await b.newContext({serviceWorkers:'block',permissions:['clipboard-read','clipboard-write'],...o});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 const tag=mode+'/'+id;const tap=async(s)=>mode==='touch'?p.tap(s):p.click(s);
 // ---- case notes box
 await p.evaluate(()=>{view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 await p.evaluate(()=>{[...document.querySelectorAll('#caseForm legend')].forEach(l=>{if(/^NOTES/i.test(l.innerText.trim())){const b=l.querySelector('button');if(b&&/Show/.test(b.textContent))b.click()}})});await p.waitForTimeout(300);
 const has=await p.evaluate(()=>!!document.getElementById('ntText'));ok(tag+': case notes box exists',has);
 if(has){
  await p.evaluate(()=>navigator.clipboard.writeText('Pasted: call back Tuesday\nSecond line'));
  await p.locator('#ntText').scrollIntoViewIfNeeded();await tap('#ntText');await p.keyboard.press('Control+V');await p.waitForTimeout(200);
  const v=await p.evaluate(()=>document.getElementById('ntText').value);
  ok(tag+': paste into the note box works',/Pasted: call back Tuesday\nSecond line/.test(v),JSON.stringify(v));
  const fs=await p.evaluate(()=>parseFloat(getComputedStyle(document.getElementById('ntText')).fontSize));
  if(mode==='touch')ok(tag+': note box text is 16px or more (no zoom on tap)',fs>=16,String(fs));
  const dis=await p.evaluate(()=>{const t=document.getElementById('ntText');return t.readOnly||t.disabled});ok(tag+': not read-only',!dis);
  // HTML table paste
  await p.evaluate(async()=>{const h='<table><tr><td>Lender</td><td>Rate</td></tr><tr><td>Bank A</td><td>4.5</td></tr></table>';await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([h],{type:'text/html'}),'text/plain':new Blob(['Lender\tRate\nBank A\t4.5'],{type:'text/plain'})})])});
  await p.evaluate(()=>{document.getElementById('ntText').value=''});await tap('#ntText');await p.keyboard.press('Control+V');await p.waitForTimeout(500);
  ok(tag+': a table pasted from a spreadsheet is picked up',await p.evaluate(()=>!!ntTable||/Bank A/.test(document.getElementById('ntTblBox').innerText)||/Bank A/.test(document.getElementById('ntText').value)));
  // add a note by tapping
  await p.evaluate(()=>{ntTable=null;showPend&&showPend('nt');document.getElementById('ntText').value=''});
  await p.evaluate(()=>navigator.clipboard.writeText('Pasted note to add'));await tap('#ntText');await p.keyboard.press('Control+V');
  const n0=await p.evaluate(()=>(currentCase().notes||[]).length);await p.locator('#ntAdd').scrollIntoViewIfNeeded();
  const hgt=await p.evaluate(()=>document.getElementById('ntAdd').getBoundingClientRect().height);
  if(mode==='touch')ok(tag+': Add note is a big enough tap target ('+Math.round(hgt)+'px)',hgt>=40,String(hgt));
  await tap('#ntAdd');await p.waitForTimeout(800);
  ok(tag+': tapping Add note saves the pasted text',await p.evaluate(n=>{const c=currentCase(),ns=c.notes||[];return ns.length===n+1&&/Pasted note to add/.test((ns[ns.length-1]||{}).text||'')},n0));
 }
 await p.evaluate(()=>{if(typeof closeDrawer==='function')closeDrawer()});await p.waitForTimeout(300);
 const nb=await p.evaluate(()=>{try{view='notebook';render();return !!document.getElementById('nbNew')||!!document.querySelector('[data-nbsel]')||!!document.getElementById('nbBody')}catch(e){return false}});
 await p.waitForTimeout(500);
 if(nb){
  if(!(await p.evaluate(()=>!!document.getElementById('nbBody')))){const b2=await p.$('#nbNew');if(b2){await b2.click();await p.waitForTimeout(400)}else{const s=await p.$('[data-nbsel]');if(s){await s.click();await p.waitForTimeout(400)}}}
  if(await p.evaluate(()=>!!document.getElementById('nbBody'))){
   await p.evaluate(()=>navigator.clipboard.writeText('Notebook paste line one\nline two'));
   await tap('#nbBody');await p.keyboard.press('Control+V');await p.waitForTimeout(300);
   ok(tag+': paste into the Notebook works',await p.evaluate(()=>/Notebook paste line one/.test(document.getElementById('nbBody').innerText)));
   await p.evaluate(async()=>{const h='<table><tr><td>A</td><td>B</td></tr><tr><td>1</td><td>2</td></tr></table>';await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([h],{type:'text/html'}),'text/plain':new Blob(['A\tB\n1\t2'],{type:'text/plain'})})])});
   await tap('#nbBody');await p.keyboard.press('Control+V');await p.waitForTimeout(700);
   ok(tag+': a spreadsheet table pasted in the Notebook is kept',await p.evaluate(()=>{const n=notes.filter(x=>x.id===nbShown)[0];return !!n&&(n.tables||[]).length>=1||document.querySelectorAll('#view table').length>=1}));
   // toolbar on touch: select the text and tap Bold
   if(mode==='touch'){await p.evaluate(()=>{const e=document.getElementById('nbBody');e.focus();const r=document.createRange();r.selectNodeContents(e.firstChild||e);const s=getSelection();s.removeAllRanges();s.addRange(r)});
    const bold=await p.$('#nbBar [data-nbcmd="bold"], #nbBar button[title*="Bold" i], #nbBar button');
    if(bold){await bold.tap();await p.waitForTimeout(300);ok(tag+': tapping a toolbar button keeps the text selected and formats it',await p.evaluate(()=>/<b>|<strong|font-weight/i.test(document.getElementById('nbBody').innerHTML)),await p.evaluate(()=>document.getElementById('nbBody').innerHTML.slice(0,200)))}
    const fs2=await p.evaluate(()=>parseFloat(getComputedStyle(document.getElementById('nbBody')).fontSize));ok(tag+': Notebook text is 16px or more',fs2>=16,String(fs2))}
  }else ok(tag+': Notebook editor opens',false,'no #nbBody')
 }
 ok(tag+': no script errors',er.length===0,er.slice(0,2).join('|'));await ctx.close()}}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
