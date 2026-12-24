'use strict'
const release='2.0.1'
const prefix='project501-'+self.registration.scope+'-'
const cacheName=prefix+release
const files=['./index.html','./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png','./stijl.css?v=201',...['app','opslag','interface','spelregels','statistieken','dartbot','scorebord','poules','spelers','ranglijsten','mobiel','backup'].map(name=>'./'+name+'.js?v=201')]
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
  const html=await (await cache.match('./index.html')).text()
  if(!html.includes('mobiel.js?v=201'))throw Error('Release nog niet compleet')
})()))
self.addEventListener('message',e=>{
  if(e.data==='activate')e.waitUntil(self.skipWaiting())
  if(e.data==='version')e.ports[0]?.postMessage(release)
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request,base=self.registration.scope
  if(req.method!=='GET'||!req.url.startsWith(base))return
  const path=req.url.slice(base.length)
  const target=req.mode==='navigate'&&['','index.html'].includes(path.split('?')[0])?'./index.html':'./'+path
  if(files.includes(target))event.respondWith(caches.open(cacheName).then(async c=>(await c.match(target))||fetch(req)))
})
