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
  ${trendPanel(games,i)}
  <h2>Scores per beurt</h2><div class="panel">${metrics(['60+','100+','140+','180'].map((l,k)=>[l,counts[k]]))}<small>Een 180 telt ook mee bij 60+, 100+ en 140+.</small></div>
  <h2>Wedstrijden</h2>${join(games,({m,j})=>matchRow(m,j))||empty('Nog geen afgeronde partijen.')}
  <details><summary>Profiel beheren</summary>${btn('Naam wijzigen','renamePlayer('+i+')','plain') }${btn(hidden?'Opnieuw activeren':'Archiveren','hidePlayer('+i+')','plain')}</details>`,'people()')
}

let trendPlayer,trendGames=[],chartPoints=[]
function trendPanel(games,i){
  trendPlayer=i;trendGames=games
  return `<section class="panel trends"><h2>Ontwikkeling</h2>
  <div class="grid"><select aria-label="Statistiek" id="metric" onchange="redrawTrend()"><option value="avg">Gemiddelde</option><option value="co">Checkout %</option></select>
  <select id="period" aria-label="Periode" onchange="redrawTrend()"><option value="0">Alle tijden</option><option value="30">30 dagen</option><option value="365">365 dagen</option></select></div>
  <div id="trend">${trendHTML(games,'avg',0)}</div></section>`
}
function redrawTrend(){
  $('#trend').innerHTML=trendHTML(trendGames,$('#metric').value,+$('#period').value)
}
function trendSeries(games,metric,days,now=Date.now()){
  const start=days?now-days*86400000:-Infinity
  return games.filter(g=>g.r.end>=start).slice().reverse().map(({m,r,j})=>{
    const a=stats(mine(r,m.p.indexOf(trendPlayer)))
    return {j,time:r.end,a,value:metric==='avg'?a.avg:a.attempts?100*a.hit/a.attempts:null}
  })
}
function pointDetail(k){
  const p=chartPoints[k]
  return line(pair(db.m[p.j])+'<small>'+date(p.time)+' · '+tag(db.m[p.j])+'</small>',p.label+' ›','result('+p.j+')')
}
function highlightPoint(k){
  const p=chartPoints[k]
  $('#focusDot').setAttribute('cx',p.x)
  $('#focusDot').setAttribute('cy',p.y)
  $('#selectedGame').innerHTML=pointDetail(k)
}
function trendHTML(games,metric,days){
  const co=metric==='co',series=trendSeries(games,metric,days)
  chartPoints=series.filter(p=>p.value!==null)
  const n=chartPoints.length
  if(!n)return empty(series.length?'Geen pogingen op dubbel in deze periode.':'Geen afgeronde wedstrijden in deze periode.')
  const sum=f=>series.reduce((s,p)=>s+f(p.a),0)
  const overall=co?100*sum(a=>a.hit)/sum(a=>a.attempts):sum(a=>a.avg*a.darts)/sum(a=>a.darts)
  const max=co?100:Math.max(20,Math.ceil(chartPoints.reduce((v,p)=>Math.max(v,p.value),0)/20)*20)
  const format=v=>fmt(v)+(co?'%':'')
  const y=v=>145-130*v/max
  chartPoints.forEach((p,k)=>{p.x=n===1?184:42+284*k/(n-1);p.y=y(p.value);p.label=format(p.value)})
  const last=chartPoints[n-1]
  const labels=join([0,1,2,3,4],k=>{
    const val=k*max/4
    return `<path d="M38 ${y(val)}H331" stroke="#375249"/><text x="32" y="${y(val)+4}" text-anchor="end">${val}${co?'%':''}</text>`
  })
  const stamp=p=>new Date(p.time).toLocaleDateString('nl-NL')
  return `<small>${co?'Checkoutpercentage':'3-dartgemiddelde'} over de periode</small><div class="big">${format(overall)}</div>
  <svg class="trendPlot" viewBox="0 0 340 162" role="img" aria-label="${n} wedstrijden, laatste waarde ${last.label}" onclick="selectPoint(event)">
  ${labels}<polyline fill="none" stroke="#edc77a" stroke-width="2" stroke-linejoin="round" points="${chartPoints.map(p=>p.x+','+p.y).join(' ')}"/>
  ${n<=50?join(chartPoints,p=>`<circle cx="${p.x}" cy="${p.y}" r="3" fill="#edc77a"/>`):''}
  <circle id="focusDot" cx="${last.x}" cy="${last.y}" r="5" fill="#15392e" stroke="#fff" stroke-width="2"/></svg>
  <div class="bar"><small>${stamp(chartPoints[0])}</small><small>${n>1?stamp(last):''}</small></div>
  ${n>1?`<input type="range" min="0" max="${n-1}" value="${n-1}" id="pointerGame" aria-label="Wedstrijd selecteren" oninput="highlightPoint(+this.value)">`:''}
  <div id="selectedGame">${pointDetail(n-1)}</div>
  <small>${n===1?'Eén meetpunt. Vanaf twee partijen verschijnt een lijn.':'Elke stap is één wedstrijd, van oud naar nieuw. Tik op de lijn of verschuif de regelaar.'}${co?' Partijen zonder dubbelpoging zijn overgeslagen.':''}</small>`
}
function selectPoint(e){
  if(chartPoints.length<2)return
  const box=e.currentTarget.getBoundingClientRect()
  const fraction=((e.clientX-box.left)*340/box.width-42)/284
  const k=Math.round(Math.max(0,Math.min(1,fraction))*(chartPoints.length-1))
  $('#pointerGame').value=k
  highlightPoint(k)
}
