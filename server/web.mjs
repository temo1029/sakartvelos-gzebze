// The web version for phones without the app: the released page, plus what a Home Screen app needs.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
mkdirSync(at('./public/'), { recursive: true });
const { version } = JSON.parse(readFileSync(at('../update/latest.json'), 'utf8'));
const head = `<meta name="theme-color" content="#0d0f12">
<meta name="description" content="3D სამანქანო თამაში საქართველოს გზებზე და ქუთაისის ქუჩებში.">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="გზებზე">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/icon-180.png">
<script>if('serviceWorker'in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})</script>
`;
const page = readFileSync(at('../update/index.html'), 'utf8');
if (!page.includes('<title>')) throw new Error('unexpected page');
writeFileSync(at('./public/index.html'), page.replace('<title>', () => head + '<title>'));
writeFileSync(at('./public/manifest.webmanifest'), JSON.stringify({
  name: 'საქართველოს გზებზე', short_name: 'გზებზე', lang: 'ka', start_url: '/', scope: '/', display: 'fullscreen',
  background_color: '#0d0f12', theme_color: '#0d0f12',
  icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
}));
// The newest page when there is internet, the last one seen when there is none.
writeFileSync(at('./public/sw.js'), `const C='game';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
const key=e.request.mode=='navigate'?'/':u.pathname;
e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(key);
const net=fetch(e.request).then(r=>{if(r.ok)c.put(key,r.clone());return r});
if(!old)return net;net.catch(()=>{});return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),6000))])})())});
// version ${version}
`);
for (const n of [180, 192, 512]) copyFileSync(at(`./icons/icon-${n}.png`), at(`./public/icon-${n}.png`));
console.log('web version', version);
