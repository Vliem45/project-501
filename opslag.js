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
function read501(){
  return new Promise((resolve,reject)=>{
    const tx=store501.transaction(['info','matches'],'readonly')
    const h=tx.objectStore('info').get('archive'),m=tx.objectStore('matches').getAll()
    tx.onabort=()=>reject(tx.error)
    tx.oncomplete=()=>{
      const meta=h.result
      if(!meta&&!m.result.length)return resolve(null)
      if(!meta||m.result.length!==meta.count)return reject(Error('Onvolledige database.'))
      resolve({...meta,data:{...meta.header,m:m.result}})
    }
  })
}
// One transaction keeps the revision, metadata and affected matches together.
function write501(data,index,backupTime=exported){
  const {m,...header}=data
  const expected=revision
  return new Promise((resolve,reject)=>{
    const tx=store501.transaction(['info','matches'],'readwrite')
    const info=tx.objectStore('info'),matches=tx.objectStore('matches')
    let issue
    const get=info.get('archive')
    tx.onabort=()=>reject(issue||tx.error||Error('Opslaan afgebroken.'))
    tx.oncomplete=()=>{revision=expected+1;exported=backupTime;resolve()}
    get.onsuccess=()=>{
      try{
        if((get.result?.revision??0)!==expected)throw Error('Een ander venster heeft de gegevens veranderd.')
        if(index==null){
          matches.clear()
          m.forEach((match,j)=>matches.put(match,j))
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
  if(!store501||failure)return
  const snapshot=JSON.parse(JSON.stringify(index==null?db:{...db,m:[]}))
  if(index!=null){
    snapshot.m.length=db.m.length
    if(index>=0)snapshot.m[index]=JSON.parse(JSON.stringify(db.m[index]))
  }
  writing++
  pending=pending.then(()=>failure?undefined:write501(snapshot,index)).catch(e=>{
    failure=e.message||'Schrijffout'
    stopBot()
    view('<h2>Wijzigingen niet opgeslagen</h2><p>'+esc(failure)+'</p><p>Bewaar deze sessie eerst als apart bestand. Sluit andere vensters en open de app opnieuw.</p>'+btn('Sessie downloaden','download()','gold wide')+btn('Opnieuw laden','location.reload()','plain wide'),'')
  }).finally(()=>writing--)
}
async function flushArchive(){await pending;return !failure}
async function init501(){
  root.innerHTML='<p>Lokale gegevens controleren…</p>'
  let legacy=null
  try{
    store501=await open501()
    store501.onversionchange=()=>store501.close()
    let current=await read501()
    if(!current){
      legacy=localStorage.getItem(key)
      if(setting('migrated')==='yes'){
        started=Date.now()
        root.innerHTML='<h2>Archief ontbreekt</h2><p>Herstel je laatste JSON-back-up. Een eventuele oude lokale kopie kan verouderd zijn.</p><input type="file" accept=".json,application/json" onchange="restore(this.files[0]);this.value=null">'+(legacy?btn('Oude lokale kopie downloaden','rescueLegacy()','wide'):'')
        return
      }
      const source=legacy===null?db:validate501(JSON.parse(legacy))
      started=Date.now()
      await write501(source,null,0)
      current=await read501()
      if(!current||!same501(source,current.data))throw Error('Migratiecontrole mislukt.')
      preference('migrated','yes')
      // Retain the original LocalStorage snapshot for recovery.
    }
    revision=current.revision;started=current.started;exported=current.exported
    db=current.data
    home()
  }catch(e){
    root.innerHTML='<h2>Archief niet geopend</h2><p>'+esc(e.message)+'</p><p>Sluit andere tabbladen en probeer opnieuw in de oorspronkelijke browser. Er worden geen nieuwe scores opgeslagen.</p>'+btn('Opnieuw proberen','location.reload()','gold wide')+(legacy?btn('Oude lokale kopie downloaden','rescueLegacy()','wide'):'')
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
