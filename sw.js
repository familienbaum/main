// Offline-Skript der Stammbaum-App. Netz zuerst, sonst gespeicherte Fassung.
// Version bei jeder Code-Änderung hochzählen.
const PREFIX='stammbaum-';
const CACHE=PREFIX+'v9-9';
const BASE=new URL('./',self.location).pathname;
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png',
 './app/style.css','./assets/nunito.woff2','./beispiel/beispiel.json',
 './app/1_grundlagen.js','./app/2_ansichten.js','./app/3_baum_zeitleiste.js','./app/4_formulare_aktionen.js','./app/5_chronik_karte_fragen.js','./app/6_daten_start.js','./app/7_online.js','./app/7b_freigaben.js','./app/8_ansicht.js','./app/9_start.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(BASE))return;
 if(u.pathname.includes('/data/')||u.pathname.endsWith('.enc'))return; // Familiendaten: immer frisch, eigener Speicher in der App
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))))});
