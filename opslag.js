'use strict'
let writing=0
let store501=null,revision=0,pending=Promise.resolve(),failure='',started=0,exported=0
function open501(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('Project501.archive',1)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('info')
      req.result.createObjectStore('matches')
    }
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(Error('Sluit andere vensters van Project 501 en probeer opnieuw.'))
    req.onsuccess=()=>resolve(req.result)
  })
}
let recovery=null
function read501(forRecovery=false){
  return new Promise((resolve,reject)=>{
    const tx=store501.transaction(['info','matches'],'readonly')
    const h=tx.objectStore('info').get('archive'),m=tx.objectStore('matches').getAll()
    const keys=tx.objectStore("matches").getAllKeys()
    tx.onabort=()=>reject(tx.error)
    tx.oncomplete=()=>{
      const meta=h.result
      if(!meta&&!m.result.length)return resolve(null)
      if(!meta||!Number.isSafeInteger(meta.revision)||meta.revision<0||
         m.result.length!==meta.count||keys.result.some((key,i)=>key!==i)){
        if(forRecovery)recovery={meta,keys:keys.result,rows:m.result}
        return reject(Error('De gegevens van het archief en de opgeslagen partijen komen niet overeen.'))
      }
      resolve({...meta,data:{...meta.header,m:m.result}})
    }
  })
}
// One transaction keeps the revision, metadata and affected matches together.
function write501(data,index,backupTime=exported){
  const {m,...header}=data
  const expected=revision,guard=recovery?.meta?.revision??expected
  return new Promise((resolve,reject)=>{
    const tx=store501.transaction(['info','matches'],'readwrite')
    const info=tx.objectStore('info'),matches=tx.objectStore('matches')
    let issue
    const get=info.get('archive')
    tx.onabort=()=>reject(issue||tx.error||Error('Opslaan afgebroken.'))
    tx.oncomplete=()=>{revision=expected+1;exported=backupTime;resolve()}
    get.onsuccess=()=>{
      try{
        if(!Object.is(get.result?.revision??0,guard))throw Error('Een ander venster heeft de gegevens veranderd.')
        if(index==null){
          matches.clear()
          m.forEach((match,j)=>matches.put(match,j))
        }else if(typeof index==='object'){
          for(let j=index.from;j<m.length;j++)matches.put(m[j],j)
        }else if(index>=0)matches.put(m[index],index)
        const meta={revision:expected+1,header,count:m.length,started,exported:backupTime}
        info.put(meta,'archive')
        if(index==null){
          const check=info.get('archive'),all=matches.getAll()
          all.onsuccess=()=>{
            if(JSON.stringify(check.result)!==JSON.stringify(meta)||JSON.stringify(all.result)!==JSON.stringify(m)){
              issue=Error('Controle van opgeslagen gegevens mislukt.');tx.abort()
            }
          }
        }
      }catch(e){issue=e;tx.abort()}
    }
  })
}
function save(index){
  invalidate501(index)
  if(!store501||failure)return
  const snapshot=JSON.parse(JSON.stringify(index==null?db:{...db,m:[]}))
  if(index!=null){
    snapshot.m.length=db.m.length
    if(typeof index==='object'){
      const added=JSON.parse(JSON.stringify(db.m.slice(index.from)))
      added.forEach((v,k)=>snapshot.m[index.from+k]=v)
    }else if(index>=0)snapshot.m[index]=JSON.parse(JSON.stringify(db.m[index]))
  }
  writing++
  pending=pending.then(()=>failure?undefined:write501(snapshot,index)).catch(e=>{
    failure=e.message||'Schrijffout'
    stopBot()
    view('<h2>Wijzigingen niet opgeslagen</h2><p>'+esc(failure)+'</p><p>Bewaar deze sessie eerst als apart bestand. Sluit andere vensters en open de app opnieuw.</p>'+btn('Sessie downloaden','download()','gold wide')+btn('Opnieuw laden','location.reload()','plain wide'),'')
  }).finally(()=>writing--)
}
async function flushArchive(){await pending;return !failure}
function legacy501(){
  try{return localStorage.getItem(key)}catch{return null}
}
function recoveryScreen(reason,canRestore){
  const legacy=legacy501()
  root.innerHTML='<h2>Archief niet geopend</h2><p>'+esc(reason)+'</p>'+
    '<p>Sluit andere vensters en probeer opnieuw. Er zijn geen resultaten gewist.</p>'+
    btn('Opnieuw proberen','location.reload()','gold wide')+
    (recovery?'<p>'+recovery.rows.length+' leesbare partijen. Bewaar eerst de ruwe gegevens. Deze kopie is voor reparatie en kan onvolledig zijn.</p>'+btn('Ruwe gegevens downloaden','rescueRaw()','wide'):'')+
    (legacy!==null?'<p>De kopie van vóór de overstap kan verouderd zijn.</p>'+btn('Oude lokale kopie downloaden','rescueLegacy()','wide'):'')+
    (canRestore?'<h3>Herstellen met JSON-back-up</h3><small>Controleer het voorbeeld vóór vervanging.</small><input type="file" accept=".json,application/json" onchange="restore(this.files[0]);this.value=\'\'">':'<p>Herstel is pas mogelijk zodra de lokale opslag weer toegankelijk is.</p>')
}
function rescueRaw(){
  if(recovery)saveFile(new Blob([JSON.stringify(recovery)],{type:'application/json'}),'Project501-ruwe-gegevens.json')
}
async function init501(){
  root.innerHTML='<p>Lokale gegevens controleren…</p>'
  recovery=null
  let readable=false
  try{
    store501=await open501()
    store501.onversionchange=()=>store501.close()
    let current=await read501(true)
    readable=true
    if(!current){
      revision=0
      started=Date.now()
      const legacy=localStorage.getItem(key)
      if(setting('migrated')==='yes')return recoveryScreen('Archief ontbreekt.',true)
      const source=legacy===null?db:validate501(JSON.parse(legacy),true)
      await write501(source,null,0)
      current=await read501(true)
      if(!current||!same501(source,current.data))throw Error('Migratiecontrole mislukt.')
    }
    revision=current.revision;started=current.started;exported=current.exported
    const data=current.data
    try{
      if(!(data.v===1&&Array.isArray(data.p)&&!data.p.length&&!data.m.length&&Array.isArray(data.t)&&!data.t.length))validate501(data,true)
    }catch(error){
      recovery={meta:{revision},header:{...data,m:undefined},rows:data.m}
      throw error
    }
    db=data
    preference('migrated','yes')
    home()
  }catch(e){
    if(recovery){
      revision=Number.isSafeInteger(recovery.meta?.revision)?recovery.meta.revision:0
      started=recovery.meta?.started||Date.now()
    }
    recoveryScreen(e.message,readable||!!recovery)
  }
}
function same501(a,b){
  const {m,...header}=a,{m:other,...rest}=b
  return JSON.stringify(header)===JSON.stringify(rest)&&JSON.stringify(m)===JSON.stringify(other)
}
function rescueLegacy(){saveFile(new Blob([localStorage.getItem(key)],{type:'application/json'}),'Project501-oude-kopie.json')}

if(typeof window!=='undefined')window.addEventListener('beforeunload',event=>{
  if(writing){event.preventDefault();event.returnValue=true}
})
