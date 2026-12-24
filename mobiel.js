'use strict'
const currentVersion='2.0.2',browser=typeof window!=='undefined'
let lock=null,pendingLock=false,keepAwake=true,installEvent=null,deferredVersion='',available=null,registration=null,updating=false
function setting(k,fallback=''){try{return localStorage.getItem('project501.'+k)||fallback}catch{return fallback}}
function preference(k,v){try{localStorage.setItem('project501.'+k,v)}catch{}}
function wantsLock(){return game>=0&&keepAwake&&!document.hidden}
async function syncScreen(){
  if(!browser||!navigator.wakeLock)return
  if(!wantsLock()){
    const old=lock;lock=null
    if(old)await old.release().catch(()=>{})
    return
  }
  if(lock||pendingLock)return
  pendingLock=true
  try{
    const token=await navigator.wakeLock.request('screen')
    if(!wantsLock()){await token.release();return}
    lock=token
    token.addEventListener('release',()=>{if(lock===token)lock=null})
  }catch{}finally{pendingLock=false}
}
function screenInfo(){return '<small>'+(!keepAwake?'Scherm aanhouden uit':lock?'Scherm blijft aan':'Automatische schermvergrendeling mogelijk')+'</small>'}
function appSettings(){
  return `<section class="panel"><div class="tag">Project 501 · v${currentVersion}</div>
    <p><label><input type="checkbox" ${keepAwake?'checked':''} onchange="keepAwake=this.checked;preference('awake',this.checked?'on':'off');syncScreen()">Scherm aanhouden tijdens de partij</label></p>
    <small>Werkt waar het apparaat dit toestaat. Bij het verlaten van het scorebord mag het scherm weer uit.</small>
    <p id="offlineState"></p><div id="updateBox"></div>
    ${btn('Controleer op updates','checkRelease(true)','wide')}
    <small id="manualStatus" role="status"></small>
    <details><summary>Op het beginscherm installeren</summary>
    <div id="installAction">${installEvent?btn('App installeren','install501()','gold wide'):''}</div>
    <p>Op iPhone of iPad kies je in Safari via Delen voor ‘Zet op beginscherm’. Op Android open je het browsermenu en kies je ‘App installeren’ of ‘Toevoegen aan startscherm’.</p>
    <small>Maak vooraf een back-up. Open de app daarna via het icoon en controleer of je spelers er staan. Importeer zo nodig je back-up.</small></details>
    <details><summary>Versiegeschiedenis</summary>
    <p>2.0.2 · Archiefherstel, strengere importcontrole, offline controle en 25 partijen per pagina.</p><p>2.0.1 · Lokale database, opslagoverzicht en gecontroleerde JSON-import.</p><p>2.0.0 · Solo tegen twintig dartbots. Filter je prestaties per type tegenstander.</p><p>0.5.2 · Snellere finishregistratie zonder vragen over gemiste dubbels.</p><p>0.5.1 · Enkele competitie of thuis en uit met één gezamenlijke stand.</p><p>0.5.0 · Mobiel scorebord, beginschermicoon, scherm aanhouden en updatecontrole.</p>
    <p>0.4.0 · Toernooicijfers en grafieken.</p><p>0.2.0 · Wedstrijdbeheer en persoonlijke records.</p><p>0.1 · Lokale profielen en 501 met poules.</p></details></section>`
}
async function install501(){
  const e=installEvent;if(!e)return
  installEvent=null
  if($('#installAction'))$('#installAction').innerHTML=''
  await e.prompt()
}
function newer(v){
  if(typeof v!=='string'||!/^\d+\.\d+\.\d+$/.test(v))return false
  const parts=v.split('.').map(Number),old=currentVersion.split('.').map(Number)
  for(let i=0;i<3;i++)if(parts[i]!==old[i])return parts[i]>old[i]
  return false
}
function message501(text){const el=$('#manualStatus');if(el)el.textContent=text}
function showRelease(force=false){
  const el=$('#updateBox')
  if(!el||game>=0||!available||(!force&&deferredVersion===available.version))return
  el.innerHTML=`<section class="panel"><b>Update beschikbaar · v${esc(available.version)}</b>
    <ul>${join(available.changes,x=>'<li>'+esc(x)+'</li>')}</ul>
    ${btn('Nu bijwerken','applyRelease()','gold')} ${btn('Later','postpone()','plain')}
    <small id="updateStatus" role="status"></small></section>`
}
function postpone(){
  deferredVersion=available.version;preference('later',deferredVersion)
  $('#updateBox').innerHTML=''
}
function askWorker(worker,question,timeout){
  return new Promise(resolve=>{
    if(!worker)return resolve(null)
    const channel=new MessageChannel()
    function done(value){clearTimeout(timer);channel.port1.close();resolve(value)}
    const timer=setTimeout(()=>done(null),timeout)
    channel.port1.onmessage=e=>done(e.data)
    try{worker.postMessage(question,[channel.port2])}catch{done(null)}
  })
}
function workerVersion(worker){return askWorker(worker,'version',1500)}
let offlineRequest=0
async function offlineInfo(){
  const el=$('#offlineState');if(!el)return
  const serial=++offlineRequest,worker=registration?.active
  el.textContent=' · Offline controleren…'
  const result=await askWorker(worker,'offline',8000)
  if(serial!==offlineRequest)return
  el.textContent=result?.release===currentVersion?
    (result.ready?' · Offline gereed':' · Offline onvolledig. Controleer online opnieuw.'):
    registration?.waiting?' · Update klaar':' · Offline nog niet bevestigd'
}
async function checkRelease(force=false){
  if(!browser||game>=0)return
  offlineInfo()
  if(force)message501('Controleren…')
  else showRelease()
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000)
  try{
    const res=await fetch('./version.json?check='+Date.now(),{cache:'no-store',signal:controller.signal})
    if(!res.ok)throw Error()
    const info=await res.json()
    if(game>=0)return
    if(newer(info.version)){
      available={version:info.version,changes:Array.isArray(info.changes)?info.changes.slice(0,8):[]}
      showRelease(force)
      if(force)message501('')
      registration?.update().catch(()=>{})
    }else if(force)message501('Je gebruikt de nieuwste versie.')
  }catch{if(force)message501('Geen verbinding met de updatebron. Je kunt verder spelen.')}
  finally{clearTimeout(timer)}
}
async function applyRelease(){
  if(game>=0||updating||!available)return
  if(typeof flushArchive==='function'&&!(await flushArchive()))return
  if(game>=0||updating||!available)return
  const el=$('#updateStatus'),box=$('#updateBox')
  updating=true;el.textContent='Update ophalen…'
  try{
    if(!registration){location.reload();return}
    await registration.update()
    for(let i=0;i<40;i++){
      if(game>=0||!box.isConnected||!el.isConnected)return
      const worker=registration.waiting||registration.active
      if(await workerVersion(worker)===available.version){
        if(game>=0||!el.isConnected)return
        if(worker.state==='activated'){location.reload();return}
        if(worker.state==='installed')worker.postMessage('activate')
      }
      await new Promise(resolve=>setTimeout(resolve,300))
    }
    throw Error()
  }catch{el.textContent='De update is nog niet klaar. Probeer het straks opnieuw.'}
  finally{updating=false}
}
if(browser){
  keepAwake=setting('awake')!=='off';deferredVersion=setting('later')
  document.addEventListener('visibilitychange',syncScreen)
  window.addEventListener('pageshow',syncScreen)
  window.addEventListener('online',()=>{if(game<0)offlineInfo()})
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();installEvent=e
    if($('#installAction'))$('#installAction').innerHTML=btn('App installeren','install501()','gold wide')
  })
  if('serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'){
    navigator.serviceWorker.register('./offline.js',{updateViaCache:'none'}).then(reg=>{
      registration=reg
      const align=async()=>{const w=reg.waiting;if(w&&await workerVersion(w)===currentVersion)w.postMessage("activate")}
      const watch=()=>reg.installing?.addEventListener("statechange",align)
      watch();align();reg.addEventListener("updatefound",watch)
      navigator.serviceWorker.ready.then(offlineInfo)
      navigator.serviceWorker.addEventListener('controllerchange',offlineInfo)
    }).catch(()=>{})
  }
}
