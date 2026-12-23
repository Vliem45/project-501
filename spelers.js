'use strict'
function activeIds(){return db.p.map((_,i)=>i).filter(i=>!db.hidden?.includes(i))}
function people(){
  const show=i=>line(nameOf(i),'›','profile('+i+')')
  view('<h1>Spelers</h1>'+btn('+ Speler toevoegen','renamePlayer(-1)','gold wide')+join(activeIds(),show)+
    (db.hidden?.length?'<details><summary>Archief ('+db.hidden.length+')</summary>'+join(db.hidden,show)+'</details>':''))
}
function hidePlayer(i){
  const hidden=new Set(db.hidden||[])
  if(hidden.has(i))hidden.delete(i)
  else{
    if(!confirm(db.p[i]+' archiveren? Eerdere resultaten en bestaande wedstrijden blijven beschikbaar.'))return
    hidden.add(i)
  }
  db.hidden=[...hidden];save();people()
}
function renamePlayer(i){let n=prompt('Naam van de speler',db.p[i]||'')?.trim();if(!n)return;if(n.length>32||db.p.some((x,j)=>j!==i&&x.toLowerCase()===n.toLowerCase()))return alert('Kies een unieke naam van maximaal 32 tekens.');db.p[i<0?db.p.length:i]=n;save();people()}
function playerData(i,opp=-1){
  const games=archive().filter(({m})=>m.p.includes(i)&&(opp<0||m.p.includes(opp)))
  let won=0,legs=0
  const best=[null,null,null,null],rows=[]
  function consider(index,value,time,j,leg=0){
    const old=best[index],better=index===3?value<old?.value:value>old?.value
    if(!old||better||(old.value===value&&time<old.time))best[index]={value,time,j,leg}
  }
  games.forEach(({m,r,j})=>{
    const side=m.p.indexOf(i),visits=mine(r,side)
    if(r.w===side)won++
    legs+=r.log.length
    rows.push(...visits)
    consider(0,stats(visits).avg,r.end,j)
    r.log.forEach((round,k)=>{
      const end=round.at(-1)
      if(end.i!==side)return
      const a=stats(round.filter(x=>x.i===side))
      consider(1,a.avg,end.time,j,k+1)
      consider(2,end.pts,end.time,j,k+1)
      consider(3,a.darts,end.time,j,k+1)
    })
  })
  const recent=stats(games.slice(0,10).flatMap(({m,r})=>mine(r,m.p.indexOf(i))))
  const cups=opp<0?db.t.reduce((sum,t,k)=>sum+Number(t.p.includes(i)&&standings(k).winners.includes(i)),0):0
  return {games,won,legs,best,recent,cups,all:stats(rows),counts:[60,100,140,180].map(n=>rows.filter(x=>x.pts>=n).length)}
}
function profile(i,opp=-1){
  const {games,won,legs,best,recent,cups,all:a,counts}=playerData(i,opp)
  const n=games.length,hidden=db.hidden?.includes(i)
  const overview=[['Partijen gewonnen',won+' / '+n],['Winstpercentage',n?fmt(100*won/n)+'%':'–'],
    ['3-dartgemiddelde',n?fmt(a.avg):'–'],['Laatste '+Math.min(10,n)+' partijen',n?fmt(recent.avg):'–'],
    ['Eerste 9',a.f9],['Checkout',a.co],['Legs gewonnen',a.hit+' / '+legs],['Darts gegooid',a.darts]]
  if(opp<0)overview.push(['Toernooien gewonnen¹',cups])
  const recordsHtml=join(['Wedstrijdgemiddelde','Leggemiddelde','Hoogste finish','Kortste leg'],(label,k)=>{
    const rec=best[k]
    if(!rec)return `<div class="line"><small>${label}</small>–</div>`
    const {value,time,j,leg}=rec,m=db.m[j]
    return btn(`<span>${label}<small>${date(time)} · tegen ${nameOf(m.p.find(id=>id!==i))}</small><small>${tag(m)}${leg?' · Leg '+leg:''}</small></span><b class="recordValue">${k<=1?fmt(value):value+(k===3?' darts':'')}</b>`,'result('+j+')','line')
  })
  view(`<div class="profileHead"><span class="tag">${hidden?'Archief':'Spelersprofiel'}</span><h1>${nameOf(i)}</h1></div>
  <select aria-label="Tegenstander" onchange="profile(${i},+this.value)"><option value="-1">Alle tegenstanders</option>${join(db.p,(_,j)=>i===j?'':`<option value="${j}" ${j===opp?'selected':''}>Tegen ${nameOf(j)}</option>`)}</select>
  <div class="panel">${metrics(overview)}<small>Gemiddelden per drie darts, gewogen naar het aantal darts.${opp<0?'<br>¹ Inclusief gedeelde eerste plaatsen.':''}</small></div>
  <h2>${opp<0?'Persoonlijke records':'Beste prestaties tegen '+nameOf(opp)}</h2>${recordsHtml}
  <h2>Scores per beurt</h2><div class="panel">${metrics(['60+','100+','140+','180'].map((l,k)=>[l,counts[k]]))}<small>Een 180 telt ook mee bij 60+, 100+ en 140+.</small></div>
  <h2>Wedstrijden</h2>${join(games,({m,j})=>matchRow(m,j))||empty('Nog geen afgeronde partijen.')}
  <details><summary>Profiel beheren</summary>${btn('Naam wijzigen','renamePlayer('+i+')','plain') }${btn(hidden?'Opnieuw activeren':'Archiveren','hidePlayer('+i+')','plain')}</details>`,'people()')
}
