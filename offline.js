'use strict'
const release='2.0.2'
const prefix='project501-'+self.registration.scope+'-'
const cacheName=prefix+release
const files=['./index.html','./manifest.webmanifest','./icon180.png','./icon192.png','./icon512.png','./stijl.css?v=202',...['app','opslag','interface','spelregels','statistieken','dartbot','scorebord','poules','spelers','ranglijsten','mobiel','backup'].map(name=>'./'+name+'.js?v=202')]
const requestFor=path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})
async function missingFiles(cache){
  const checks=await Promise.all(files.map(async path=>{
    const response=await cache.match(path)
    if(!response?.ok)return path
    if(path==='./index.html'&&!(await response.text()).includes('mobiel.js?v=202'))return path
    return null
  }))
  return checks.filter(Boolean)
}
async function checkOffline(){
  const cache=await caches.open(cacheName)
  const missing=await missingFiles(cache)
  if(!missing.length)return true
  // Never mix files from a later deployment into an old offline release.
  const info=await fetch(requestFor('./version.json'))
  if(!info.ok||(await info.json()).version!==release)return false
  await cache.addAll(missing.map(requestFor))
  return !(await missingFiles(cache)).length
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(files.map(requestFor))
  if((await missingFiles(cache)).length)throw Error('Release nog niet compleet')
})()))
self.addEventListener('message',e=>{
  if(e.data==='activate')e.waitUntil(self.skipWaiting())
  if(e.data==='offline')e.waitUntil(checkOffline().catch(()=>false).then(ready=>e.ports[0]?.postMessage({release,ready})))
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
