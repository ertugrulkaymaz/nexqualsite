/* ============================================================
   NEXQUAL FORUM — forum-sw.js
   Service Worker for PWA support.
   Place this file at your site ROOT: /forum-sw.js
============================================================ */
const CACHE='nqf-v1';
const STATIC=['/','forum.js','forum_extensions.js','forum_signal.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC).catch(()=>{})));
  self.skipWaiting();
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch',e=>{
  // Network first, cache fallback for navigation
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).catch(()=>caches.match('/')));
    return;
  }
  // Cache first for static assets
  if(e.request.url.includes('.js')||e.request.url.includes('.css')){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
    return;
  }
});

self.addEventListener('push',e=>{
  if(!e.data)return;
  let payload;
  try{payload=e.data.json();}catch{payload={title:'Nexqual Forum',body:e.data.text()};}
  e.waitUntil(self.registration.showNotification(payload.title||'Nexqual Forum',{
    body:payload.body||'You have a new notification',
    icon:payload.icon||'/icon.png',
    badge:payload.badge||'/badge.png',
    data:payload.data||{},
    vibrate:[200,100,200],
    actions:[{action:'open',title:'View'}],
  }));
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=e.notification.data?.url||'/';
  e.waitUntil(clients.matchAll({type:'window'}).then(cls=>{
    const c=cls.find(c=>c.url===url&&'focus' in c);
    if(c)return c.focus();
    if(clients.openWindow)return clients.openWindow(url);
  }));
});
