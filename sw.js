const C='metta-v13',P=C.split('-')[0]+'-',F=['./','index.html','manifest.webmanifest','personality.txt','avatar.png','icon-192.png','icon-512.png','push.js','config.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>c.add(f).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(P)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{const x=r.clone();caches.open(C).then(c=>c.put(e.request,x));return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 if(cs.some(c=>c.visibilityState==='visible')){cs.forEach(c=>c.postMessage({t:'inbox'}));return}
 let cfg={n:'Новое сообщение'},body='Тебе написали';
 try{const r=await caches.match('cfg',{cacheName:'cfg'});if(r)cfg=await r.json();
  if(cfg.s&&cfg.id){const j=await(await fetch(cfg.s+'/inbox?peek=1&id='+cfg.id)).json(),m=(j.msgs||[]).slice(-1)[0];if(m)body=m.text}}catch(_){}
 await self.registration.showNotification(cfg.n||'Новое сообщение',{body:body.slice(0,180),icon:cfg.icon||'icon-192.png',badge:'icon-192.png',tag:'msg',renotify:true})
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs[0]?cs[0].focus():self.clients.openWindow('./')))});
