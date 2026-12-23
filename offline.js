const cacheName='project501-012'
const files=['./','./index.html','./stijl.css?v=012',...['app','opslag','interface','spelregels','statistieken','scorebord','poules','spelers','ranglijsten','backup'].map(name=>'./'+name+'.js?v=012')]
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
  event.respondWith(fetch(event.request).catch(async()=> {
    const cache=await caches.open(cacheName)
    return (await cache.match(event.request)) || (event.request.mode==='navigate' && await cache.match('./')) || Response.error()
  }))
})
