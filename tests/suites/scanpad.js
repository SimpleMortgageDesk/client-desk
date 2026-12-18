const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,c,d)=>{R.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+(d||'')))};
const ctx=await b.newContext({viewport:{width:1100,height:800},serviceWorkers:'block'});const p=await ctx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8766/?test=landlord');await p.waitForTimeout(2500);
const res=await p.evaluate(()=>{
 const mk=(W,H,poly)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#2b2b2b';x.fillRect(0,0,W,H);x.fillStyle='#f4f1e6';x.beginPath();poly.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();
  x.fillStyle='#222';for(let i=0;i<40;i++)x.fillRect(poly[0][0]+30,poly[0][1]+20+i*9,200+((i*37)%120),3);return c};
 const inside=(q,pt)=>{let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];const cr=(b[0]-a[0])*(pt[1]-a[1])-(b[1]-a[1])*(pt[0]-a[0]);s+=cr>=-1.5?1:0}return s===4||false};
 const out=[];
 const cases={flat:[[150,100],[650,100],[650,500],[150,500]],tilt:[[170,120],[640,90],[670,490],[130,520]],near:[[12,12],[788,12],[788,588],[12,588]]};
 for(const [k,poly] of Object.entries(cases)){const c=mk(800,600,poly);const q=scDetect(c);
  const ox=poly.map(pt=>[Math.round(pt[0]),Math.round(pt[1])]);
  const allIn=q&&poly.every(pt=>inside(q,pt));
  const shorter=Math.min(Math.hypot(poly[1][0]-poly[0][0],poly[1][1]-poly[0][1]),Math.hypot(poly[3][0]-poly[0][0],poly[3][1]-poly[0][1]));
  let maxOut=0;if(q)q.forEach((qp,i)=>{maxOut=Math.max(maxOut,Math.hypot(qp[0]-poly[i][0],qp[1]-poly[i][1]))});
  out.push({k,found:!!q,allIn,maxOut:Math.round(maxOut),shorter:Math.round(shorter),clamped:!q||q.every(pt=>pt[0]>=0&&pt[0]<=800&&pt[1]>=0&&pt[1]<=600)})}
 return out});
for(const r of res){
 ok(r.k+': the document is found',r.found,JSON.stringify(r));
 ok(r.k+': every corner of the sheet is inside the border (nothing cut off)',r.allIn,JSON.stringify(r));
 ok(r.k+': the border is only a little outside (under 7% of the shorter side)',r.maxOut<=0.07*r.shorter,JSON.stringify(r));
 ok(r.k+': the border stays inside the picture',r.clamped,JSON.stringify(r))}
ok('no script errors',er.length===0,er.join('|'));
await b.close();console.log(R.filter(x=>!x).length+' failed of '+R.length)})()
