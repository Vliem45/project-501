'use strict';
function pools(){view('<h1>Toernooien</h1>'+btn('+ Nieuwe poule','setup(true)','gold wide')+db.t.map((t,i)=>line(esc(t.n)+'<small>'+title(t)+' · '+poolType(t)+'</small>',db.m.filter(m=>m.t===i&&state(m).done).length+' / '+poolTotal(t),'poolView('+i+')')).reverse().join(''))}
function standings(t,render=false){let p=db.t[t],a=p.p.map(x=>({x,g:0,w:0,l:0,b:0,h:0})),list='',k=0,wins=[]
db.m.forEach((m,j)=>{if(m.t!==t)return;if(render&&m.round!==k){k=m.round;list+=roundHeading(p,k)}if(render)list+=matchRow(m,j);let r=state(m);if(!r.done)return
m.p.forEach((x,i)=>{let z=a.find(y=>y.x===x);z.g++;z.l+=r.total[i];z.b+=r.total[1-i];if(r.w===i){z.w++;wins.push([x,m.p[1-i]])}})})
let diff=z=>z.l-z.b,tied=(z,y)=>z.w===y.w&&diff(z)===diff(y)
a.forEach(z=>z.h=wins.filter(([x,b])=>x===z.x&&tied(z,a.find(y=>y.x===b))).length)
let cmp=(z,y)=>y.w-z.w||diff(y)-diff(z)||y.h-z.h;a.sort(cmp)
let winners=a.every(z=>z.g===(a.length-1)*poolFactor(p))?a.filter(z=>!cmp(z,a[0])).map(z=>z.x):[]
return {p,a,winners,list,diff}}
function poolView(t){
const {p,a,winners,list,diff}=standings(t,true)
view(`<span class="tag">${title(p)} · ${poolType(p)}</span><h1>${esc(p.n)}</h1>${winners.length?`<section class="champ"><span class="tag">${winners.length===1?'Toernooiwinnaar':'Gedeelde eerste plaats'}</span><h2>${winners.map(nameOf).join(' & ')}</h2></section>`:''}<h3>${winners.length?'Eindstand':'Tussenstand'}</h3><table><thead><tr><th>Speler<th>G<th>W<th>Legs<th>Saldo<th>Ptn</thead><tbody>${join(a,z=>`<tr><td>${nameOf(z.x)}<td>${z.g}<td>${z.w}<td>${z.l}–${z.b}<td>${diff(z)}<td>${2*z.w}</tr>`)}</tbody></table><p>2 punten per winst. Daarna legsaldo en onderlinge zeges. Bij volledige gelijkstand delen spelers de plek.</p>${poolReport(t,!!winners.length)}<h2>Wedstrijden</h2>${list}${btn('Toernooi verwijderen','removePool('+t+')','danger wide')}`,'pools()')}

function tournamentData(t){
  const players=db.t[t].p.map(id=>({id,rows:[],peak:0,played:0}))
  let count=0
  for(const m of db.m){
    if(m.t!==t)continue
    const r=state(m)
    if(!r.done)continue
    count++
    m.p.forEach((id,i)=>{
      const player=players.find(p=>p.id===id),rows=mine(r,i)
      player.played++
      player.rows.push(...rows)
      player.peak=Math.max(player.peak,stats(rows).avg)
    })
  }
  const scores=players.filter(p=>p.played).map(p=>{
    const a=stats(p.rows)
    return {...a,id:p.id,played:p.played,peak:p.peak,rate:a.attempts?a.hit/a.attempts:null}
  })
  function top(key){
    const eligible=scores.filter(s=>Number.isFinite(s[key])&&(['peak','avg','rate'].includes(key)||s[key]>0))
    if(!eligible.length)return null
    const value=(key==='best'?Math.min:Math.max)(...eligible.map(s=>s[key]))
    return {value,ids:eligible.filter(s=>s[key]===value).map(s=>s.id)}
  }
  return {count,scores,top}
}
function poolReport(t,complete){
  const {count,scores,top}=tournamentData(t)
  if(!count)return '<small>De toernooicijfers verschijnen na de eerste afgeronde partij.</small>'
  const labels=[['peak','Beste wedstrijdgemiddelde',fmt],['avg','Beste toernooigemiddelde',fmt],
    ['high','Hoogste finish',String],['best','Kortste leg',v=>v+' darts'],
    ['max','Meeste 180’s',String],['rate','Beste checkout',v=>fmt(100*v)+'%']]
  const tiles=join(labels,([key,label,format])=>{
    const lead=top(key)
    return `<div class="tile"><small>${label}</small><div class="recordValue">${lead?format(lead.value):'–'}</div>${lead?lead.ids.map(nameOf).join(' · '):''}</div>`
  })
  return `<details ${complete?'open':''}><summary>Toernooicijfers · ${count} van ${poolTotal(db.t[t])} gespeeld</summary>
  <div class="grid awards">${tiles}</div>
  <h3>Per speler</h3><div style="overflow:auto"><table><thead><tr><th>Speler</th><th>Gem.</th><th>Uit</th><th>180’s</th><th>Dubbel</th></tr></thead>
  <tbody>${join(scores.sort((a,b)=>b.avg-a.avg),s=>`<tr><td>${nameOf(s.id)}</td><td>${fmt(s.avg)}</td><td>${s.high||'–'}</td><td>${s.max}</td><td>${s.co}<small>${s.hit}/${s.attempts}</small></td></tr>`)}</tbody></table></div>
  <p>Alleen afgeronde partijen in deze poule tellen mee. Het gemiddelde is per drie darts. Uit is de hoogste finish. Bij dubbel zie je ook het aantal rake pijlen en pogingen.</p></details>`
}

function poolFactor(pool){return pool.meetings===2?2:1}
function poolTotal(pool){return pool.p.length*(pool.p.length-1)*poolFactor(pool)/2}
function poolType(pool){return poolFactor(pool)===2?'Thuis &amp; uit':'Enkel'}
function poolSize(n,meetings){
  if(n<2)return 'Selecteer minstens twee spelers.'
  const per=(n-1)*meetings,total=n*per/2
  return total+(total===1?' wedstrijd':' wedstrijden')+' in totaal · '+per+' per speler'
}
function previewPool(){
  $('#poolSize').textContent=poolSize(document.querySelectorAll('input:checked').length,+$('#meetings').value)
}
function schedule(players,meetings){
  const ring=players.slice(),first=[]
  if(ring.length%2)ring.push(null)
  const rounds=ring.length-1
  for(let round=1;round<=rounds;round++){
    for(let i=0;i<ring.length/2;i++){
      const p=[ring[i],ring[ring.length-1-i]]
      if(!p.includes(null))first.push({p,round})
    }
    ring.splice(1,0,ring.pop())
  }
  if(meetings!==2)return first
  return first.concat(first.map(({p,round})=>({p:[p[1],p[0]],round:round+rounds})))
}
function roundHeading(pool,k){
  const rounds=pool.p.length-1+pool.p.length%2
  const label=poolFactor(pool)===1?'Ronde '+k:(k>rounds?'Terug':'Heen')+' · Ronde '+((k-1)%rounds+1)
  return '<h3>'+label+'</h3>'
}
