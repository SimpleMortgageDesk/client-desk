const {chromium}=require('playwright');
const IDS=['landlord','gas','accountant','mortgage','solicitor','architect','plumber','electrician','builder','garage','beauty','driving','general','both'];
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);if(!c)console.log('FAIL '+n+' '+(d||''))};
for(const id of IDS){const p=await (await b.newContext({serviceWorkers:'block',viewport:{width:1300,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('http://localhost:8766/?test='+id);await p.waitForTimeout(2300);
 await p.evaluate(()=>{view='notebook';render()});await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('nbNew').click());await p.waitForTimeout(500);
 const nb=await p.evaluate(()=>{const e=document.getElementById('nbBody'),t=document.getElementById('nbTitle');return {b:e.spellcheck,bl:e.lang,t:t.spellcheck,tl:t.lang}});
 ok(id+': Notebook body and title have spelling check on, British English',nb.b&&nb.t&&nb.bl==='en-GB'&&nb.tl==='en-GB',JSON.stringify(nb));
 await p.evaluate(()=>{closeDrawer&&closeDrawer();view=T.tenancyMode?'assets':'cases';render();openDrawer(cases[0].id)});await p.waitForTimeout(700);
 await p.evaluate(()=>{[...document.querySelectorAll('#caseForm legend')].forEach(l=>{if(/^NOTES/i.test(l.innerText.trim())){const b=l.querySelector('button');if(b&&/Show/.test(b.textContent))b.click()}})});await p.waitForTimeout(300);
 const nt=await p.evaluate(()=>{const e=document.getElementById('ntText');return e&&{s:e.spellcheck,l:e.lang}});
 ok(id+': the case note box has spelling check on',nt&&nt.s&&nt.l==='en-GB',JSON.stringify(nt));
 // any other writing box picks it up when you click into it
 const any=await p.evaluate(()=>{const f=document.createElement('textarea');f.id='zz';document.body.appendChild(f);f.focus();const r={s:f.spellcheck,l:f.lang};f.remove();return r});
 ok(id+': any other text area gets it when focused',any.s&&any.l==='en-GB',JSON.stringify(any));
 ok(id+': no script errors',er.length===0,er.join('|'));await p.close()}
console.log(R.filter(x=>!x).length+' failed of '+R.length);await b.close()})();
