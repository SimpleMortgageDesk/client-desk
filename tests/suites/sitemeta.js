const fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..','..');
const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const pages=[];for(const d of ['.','for','calculators'])for(const f of fs.readdirSync(path.join(ROOT,d)))if(f.endsWith('.html'))pages.push(path.join(d,f));
const priv=['diary.html','receipts.html','404.html'];
const titles={};
for(const p of pages){const h=fs.readFileSync(path.join(ROOT,p),'utf8');const t=(h.match(/<title>([^<]*)/)||[])[1];
 ok(p+': has a title',!!t);(titles[t]=titles[t]||[]).push(p);
 ok(p+': has an html lang',/<html[^>]*lang=/.test(h));
 if(p!=='404.html')ok(p+': has a description',/<meta name="description" content="[^"]+/.test(h));
 if(!priv.includes(p)&&p!=='index.html')ok(p+': has a canonical link',/rel="canonical"/.test(h));
 if(p!=='404.html')ok(p+': has share preview tags (title, description, image)',/og:title/.test(h)&&/og:description/.test(h)&&/og:image/.test(h));
 if(priv.includes(p))ok(p+': is kept out of search results',/noindex/.test(h)||p==='404.html');
 for(const m of h.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g))ok(p+': every picture has a description',false,m[0].slice(0,80));
 for(const m of h.matchAll(/href="(\/[^"#?]*)/g)){const u=m[1];if(u==='/')continue;ok(p+': link '+u+' goes somewhere',[u,u+'.html',u+'/index.html'].some(x=>fs.existsSync(path.join(ROOT,x.slice(1)))))}}
const home=fs.readFileSync(path.join(ROOT,'home.html'),'utf8');
ok('home page has the screenshots section with four pictures that have sizes and descriptions',(home.match(/<img src="\/media\/shot-[^"]+" width="1280" height="760" loading="lazy" alt="[^"]{20,}"/g)||[]).length===4);
for(const f of ['shot-properties','shot-calendar','shot-cases','shot-safety'])ok('screenshot '+f+' exists and is under 150 KB',fs.existsSync(path.join(ROOT,'media',f+'.jpg'))&&fs.statSync(path.join(ROOT,'media',f+'.jpg')).size<150000);
ok('home page has the three steps',/id="start3"/.test(home)&&(home.match(/class="step"/g)||[]).length===3);
ok('home page has the pricing and who we are block, with the company name filled in',/id="price"/.test(home)&&/Who we are/.test(home)&&/data-owner/.test(home));
ok('no made-up customer quotes on the home page',!/testimonial|"[^"]{20,}"\s*[-–—]\s*[A-Z][a-z]+ [A-Z]\./i.test(home));
for(const p of pages.filter(x=>x.startsWith('for'))){const h=fs.readFileSync(path.join(ROOT,p),'utf8');ok(p+': has an invented example day with four times',/id="day-h"/.test(h)&&(h.match(/<time>/g)||[]).length===4)}
for(const [t,v] of Object.entries(titles))if(v.length>1)ok('page title "'+t+'" is used once',false,v.join(', '));
console.log(R.filter(x=>!x).length+' failed of '+R.length);process.exit(R.some(x=>!x)?1:0);
