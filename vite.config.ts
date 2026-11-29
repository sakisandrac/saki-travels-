import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react(),{name:'offline-shell',apply:'build',generateBundle(_options,bundle){
 const assets=Object.keys(bundle).filter(x=>/^assets\/[a-zA-Z0-9_.-]+\.(js|css|png|svg|woff2?)$/.test(x)).sort().map(x=>'/'+x);
 const cache='saki-shell-journal-v1-'+assets.join('|');
 this.emitFile({type:'asset',fileName:'sw.js',source:`
const CACHE=${JSON.stringify(cache)}, ASSETS=${JSON.stringify(['/','/manifest.webmanifest','/icons/journal-180.png','/icons/journal-192.png','/icons/journal-512.png',...assets])};
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const path of ASSETS){const response=await fetch(path,{cache:'reload',redirect:'error'});if(!response.ok)throw Error('Shell unavailable');await cache.put(path,response);}})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('saki-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname==='/api'||url.pathname.startsWith('/api/')||url.pathname.startsWith('/cdn-cgi/'))return;if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(c=>c.match('/'))));}else if(ASSETS.includes(url.pathname)){event.respondWith(caches.open(CACHE).then(async c=>await c.match(url.pathname)||fetch(event.request)));}});
`});
}}] });
