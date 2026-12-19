import {readFileSync} from 'node:fs';
const R=[];const t=(n,c,i)=>{R.push(c);console.log(c?'PASS':'FAIL',n,c?'':(i||''))};
const h=readFileSync(new URL('../../_headers',import.meta.url),'utf8');
const pp=(h.match(/Permissions-Policy:\s*(.*)/)||[])[1]||'';
t('the live camera is allowed on our own pages (camera=(self)), otherwise the scanner is blocked in the real browser',/camera=\(self\)/.test(pp),pp);
t('the camera is not allowed for other websites',!/camera=\*/.test(pp)&&!/camera=\([^)]*https?:/.test(pp),pp);
t('the microphone, location, payment and USB stay switched off',/microphone=\(\)/.test(pp)&&/geolocation=\(\)/.test(pp)&&/payment=\(\)/.test(pp)&&/usb=\(\)/.test(pp),pp);
// the page that uses the camera must be able to start it: no other header or page tag overrides this
const idx=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),rc=readFileSync(new URL('../../receipts.html',import.meta.url),'utf8');
t('no page tag blocks the camera',!/Permissions-Policy|allow="camera/.test(idx+rc));
console.log(R.every(Boolean)?'ALL PASSED':'SOME FAILED',R.length,'checks');process.exit(R.every(Boolean)?0:1);
