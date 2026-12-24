'use strict'
function validate501(b,local=false){
  let where='Archief'
  function check(ok,why='Ongeldige of ontbrekende gegevens.'){
    if(!ok)throw new Error(where+' · '+why)
  }
  const id=i=>Number.isInteger(i)&&i>=0&&i<b.p.length
  const format=m=>m&&[m.s,m.l].every(v=>Number.isInteger(v)&&v>0&&v<=21&&v%2===1)
  check(b?.v===1&&Array.isArray(b.p)&&b.p.length&&Array.isArray(b.m)&&Array.isArray(b.t))
  check(b.p.every(x=>typeof x==='string'&&x.trim()&&(local||x.length<=32)),'Controleer de spelersnamen.')
  check(local||new Set(b.p.map(x=>x.trim().toLowerCase())).size===b.p.length,'Dubbele spelersnaam.')
  check(b.hidden===undefined||Array.isArray(b.hidden)&&b.hidden.every(id)&&new Set(b.hidden).size===b.hidden.length)
  const pools=b.t.map((t,i)=>{
    where='Poule '+(i+1)
    check(format(t)&&typeof t.n==='string'&&t.n.trim()&&[undefined,1,2].includes(t.meetings))
    check(Array.isArray(t.p)&&t.p.length>=2&&t.p.every(id)&&new Set(t.p).size===t.p.length)
    return {pairs:new Set(),slots:new Set(),rounds:(t.p.length-1+t.p.length%2)*poolFactor(t)}
  })
  b.m.forEach((m,j)=>{
    where='Wedstrijd '+(j+1)
    check(format(m)&&Array.isArray(m.p)&&m.p.length===2&&id(m.p[0])&&Array.isArray(m.a))
    const [x,y]=m.p
    if(solo(m))check(Number.isInteger(y)&&y>=-20&&m.t===undefined&&[0,1,2,3].includes(m.delay))
    else check(id(y)&&x!==y)
    check([0,1].includes(m.first)||(m.first===undefined&&!m.a.length&&!solo(m)),'Ongeldige startspeler.')
    if(m.t!==undefined){
      check(Number.isInteger(m.t)&&m.t>=0&&m.t<b.t.length)
      const t=b.t[m.t],pool=pools[m.t]
      check(m.p.every(i=>t.p.includes(i))&&m.l===t.l&&m.s===t.s)
      const pair=(poolFactor(t)===2?m.p:[...m.p].sort((a,b)=>a-b)).join('/')
      check(!pool.pairs.has(pair),'Dubbele wedstrijd.')
      pool.pairs.add(pair)
      check(Number.isInteger(m.round)&&m.round>0&&m.round<=pool.rounds,'Ongeldige pouleronde.')
      for(const player of m.p){
        const slot=m.round+'/'+player
        check(!pool.slots.has(slot),'Speler dubbel ingedeeld in dezelfde ronde.')
        pool.slots.add(slot)
      }
    }
    for(const a of m.a){
      check(Array.isArray(a)&&[4,5].includes(a.length)&&a.every((x,i)=>Number.isSafeInteger(x)||(i===2&&x===null)))
      check(valid.has(a[0])&&[1,2,3].includes(a[1])&&(a[2]===null||a[2]>=0&&a[2]<=3),'Ongeldige beurt.')
      check(a[3]>0&&a[3]<=8640000000000000&&(a.length===4||[0,1].includes(a[4])))
    }
    let r
    try{r=state(m,true)}catch(e){check(false,e.message)}
    check(r.rows.every(row=>row.win||row.d===3),'Onjuist aantal pijlen.')
    if(local)summaries.set(m,{done:r.done,end:r.end,total:r.total,sets:r.sets})
  })
  b.t.forEach((t,i)=>{
    where='Poule '+(i+1)
    check(pools[i].pairs.size===poolTotal(t),'Onvolledig speelschema.')
  })
  return b
}
function legacyPanel(){
  const raw=legacy501()
  if(raw===null)return ''
  let info='Onleesbaar bestand'
  try{
    const old=JSON.parse(raw)
    info=old.p.length+' spelers · '+old.m.length+' wedstrijden · '+old.t.length+' poules'
  }catch{}
  return '<details><summary>Oude lokale kopie</summary><p>'+esc(info)+'</p><small>Van vóór de overstap naar IndexedDB. Deze kopie wordt niet bijgewerkt en blijft ook bij het wissen van resultaten bestaan.</small>'+
    btn('Kopie downloaden','rescueLegacy()','wide')+btn('Alleen oude kopie verwijderen','removeLegacy()','danger wide')+'</details>'
}
async function removeLegacy(){
  if(!confirm('Alleen de oude herstelkopie definitief verwijderen? Het huidige archief blijft bewaard.'))return
  try{
    if(!(await flushArchive()))return
    const saved=await read501()
    if(!saved||saved.revision!==revision||!same501(db,saved.data))throw Error()
    localStorage.removeItem(key)
    backup()
  }catch{alert('De oude kopie is niet verwijderd. Controleer het archief en probeer opnieuw.')}
}
function rules501(){return `<details><summary>Spelregels en bediening</summary><p>Kies 1 set voor alleen legs. Wie meer dan de helft wint, wint de set of wedstrijd. De beginnende speler wisselt iedere leg.</p><p>Tik op een scorekaart voor extra cijfers. Gebruik de cijfertoetsen en Enter of het toetsenblok. ↶ Terug herstelt de laatste beurt.</p><p>Voer 0 in bij een bust of een beurt zonder punten. Bij een geldige finish kies je het aantal gebruikte pijlen als er meerdere mogelijkheden zijn. Met ••• kun je een partij afbreken. De pijl linksboven bewaart je voortgang. Ook bij minder dan drie gegooide pijlen telt een bust als drie darts.</p></details><details><summary>Testgegevens wissen</summary><p>Dit verwijdert alle wedstrijden, poules en records. Je spelers blijven bewaard. Maak eerst een back-up.</p>${btn('Alle resultaten wissen','clearScores()','danger')}</details>`}
function summary501(data){
  let oldest=Infinity,latest=0,done=0,live=0
  for(const m of data.m){
    if(!m.a.length)continue
    if(state(m).done)done++;else live++
    for(const a of m.a){oldest=Math.min(oldest,a[3]);latest=Math.max(latest,a[3])}
  }
  const lines=[['Spelers incl. archief',data.p.length],['Uitgespeeld',done],['Lopend',live],['Toernooien',data.t.length],['Oudste partij',latest?date(oldest):'–'],['Laatste beurt',latest?date(latest):'–']]
  return join(lines,([a,b])=>`<div class="storageLine"><small>${a}</small><strong>${b}</strong></div>`)
}
function backupNotice(){
  if(!db.m.some(m=>m.a.length)||Date.now()-(exported||started||Date.now())<30*86400000)return ''
  return line('Tijd voor een back-up<small>Bewaar je dartgeschiedenis ook buiten dit apparaat.</small>','›','backup()')
}
function size501(bytes){
  const u=bytes>=1048576?2:bytes>=1024?1:0
  return (bytes/1024**u).toLocaleString('nl-NL',{maximumFractionDigits:2})+' '+['B','KiB','MiB'][u]
}
function backup(){
  const bytes=new Blob([JSON.stringify(db)]).size
  view(`<h1>Back-up & opslag</h1>
    <section class="panel"><div class="tag">IndexedDB · op dit apparaat</div>
    ${summary501(db)}
    <div class="storageLine"><small>Archief als JSON</small><strong>${size501(bytes)}</strong></div>
    <div class="storageLine"><small>Laatste export gestart</small><strong id="lastExport">${exported?date(exported):'Nog niet'}</strong></div>
    <p id="protection"></p><div id="storageEstimate"></div></section>
    ${btn('JSON-back-up downloaden','download()','gold wide')}
    <div id="shareAction"></div><p id="exportStatus" role="status"></p>
    <details><summary>Overstappen naar een nieuwe telefoon</summary><p>Download het JSON-bestand of deel het met jezelf via e-mail. Bewaar het privé. Installeer Project 501 op je nieuwe telefoon en open de app via het icoon. Kies het bestand op het welkomstscherm of hieronder. Controleer de aantallen en je oudste wedstrijd voordat je de oude telefoon wist.</p></details>
    <h3>Back-up importeren</h3><small>Je krijgt eerst een overzicht. Na bevestiging vervangt het bestand alle huidige spelers en partijen.</small>
    <input type="file" accept=".json,application/json" onchange="restore(this.files[0]);this.value=''">
    ${legacyPanel()}${appSettings()}${rules501()}<small>Project 501 · v2.0.2</small>`)
  if(browser){
    offlineInfo();showRelease();storageInfo()
    if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
      try{if(navigator.canShare({files:[new File(['{}'],'Project501.json',{type:'application/json'})]}))
        $('#shareAction').innerHTML=btn('JSON-back-up delen','share501()','wide')}catch{}
    }
  }
}
async function storageInfo(request=false){
  const status=$('#protection'),meter=$('#storageEstimate')
  const s=navigator.storage
  if(!status||!meter)return
  try{
    const protectedNow=request?await s.persist():await s.persisted()
    status.innerHTML=protectedNow?'Opslagbescherming actief. Blijf ook back-ups maken.':
      (request?'Opslagbescherming niet toegekend.':'Geen permanente opslag toegekend.')+
      (s.persist&&!request?btn('Opslagbescherming aanvragen','storageInfo(true)','wide'):'')
  }catch{status.textContent='Opslagbescherming is hier niet beschikbaar.'}
  try{
    const {usage,quota}=await s.estimate()
    if(Number.isFinite(usage)&&quota>0)meter.innerHTML=`<small>Browseropslag voor dit webadres, inclusief cache en eventuele andere apps</small><progress max="${quota}" value="${Math.min(usage,quota)}"></progress><small>Circa ${size501(usage)} van ${size501(quota)}</small>`
  }catch{}
}
function exportStatus(text){const el=$('#exportStatus');if(el)el.textContent=text}
function saveFile(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function recordExport(){
  if(failure||!store501)return
  exported=Date.now()
  const el=$('#lastExport');if(el)el.textContent=date(exported)
  save(-1)
  exportStatus('Controleer of je het bestand hebt ontvangen en bewaar het ook buiten dit apparaat.')
}
function package501(){
  return {json:JSON.stringify(db),name:'Project501-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'}
}
function download(){
  try{
    const {json,name}=package501()
    saveFile(new Blob([json],{type:'application/json'}),name);recordExport()
  }catch{alert('De download kon niet starten. Probeer een andere manier om het bestand te bewaren.')}
}
async function share501(){
  try{
    const {json,name}=package501()
    await navigator.share({files:[new File([json],name,{type:'application/json'})],title:'Project 501'})
    recordExport()
  }catch(e){if(e.name!=='AbortError')exportStatus('Delen lukt hier niet. Download het bestand en voeg het toe aan je mail.')}
}
let preview501=null
async function restore(f){
  if(!f)return
  preview501=null
  const screen=root.querySelector('input[type=file]')
  try{
    const data=JSON.parse(await f.text())
    let incoming
    try{incoming=validate501(data)}catch(error){
      alert(error.message+' Je gegevens zijn ongewijzigd.')
      return
    }
    if(game>=0||screen!==root.querySelector('input[type=file]'))return
    preview501=incoming
    modal(`<h2>Back-up controleren</h2>
    ${db.p.length&&!recovery?'<h3>Op dit apparaat</h3>'+summary501(db):''}
    <h3>In de back-up</h3><small>${esc(f.name||'JSON-bestand')}</small>${summary501(incoming)}
    <p>${recovery?'Dit vervangt het beschadigde archief. Bewaar eerst de ruwe gegevens.':db.p.length?'Dit vervangt alle huidige gegevens op dit apparaat. Er wordt niets samengevoegd.':'Deze gegevens worden op dit apparaat opgeslagen.'}</p>
    ${recovery?btn('Ruwe gegevens downloaden','rescueRaw()','wide'):db.p.length?btn('Eerst huidige gegevens downloaden','download()','wide'):''}
    ${btn((recovery||db.p.length)?'Gegevens vervangen':'Back-up importeren','confirmRestore()','gold wide')}`)
  }catch{alert('Dit bestand is geen geldige Project 501-back-up. Je huidige gegevens zijn ongewijzigd.')}
}
async function confirmRestore(){
  const incoming=preview501
  if(!incoming||!store501)return
  preview501=null
  dlg.innerHTML='<p>Back-up terugzetten…</p>'
  dlg.oncancel=e=>e.preventDefault()
  try{
    if(!(await flushArchive()))throw Error()
    writing++
    try{await write501(incoming,null,0)}finally{writing--}
    db=incoming;recovery=null;invalidate501();preference('migrated','yes')
    home()
  }catch{dlg.close();alert('Import niet gelukt. De oude gegevens zijn behouden. Open de app opnieuw en controleer de vrije ruimte.')}
  finally{dlg.oncancel=null}
}
init501()
