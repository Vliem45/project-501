'use strict';
const options=(a,k)=>join(a,(x,i)=>`<option value="${i}" ${i===k?'selected':''}>${esc(x)}</option>`)
function setup(pool=false,botMode=null){
const ids=activeIds()
if(!pool&&botMode===null)botMode=ids.length===1
 const tabs=pool?'':`<div class="modeSwitch">${btn('Tegen speler','setup(false,false)',!botMode?'gold':'')}${btn('Tegen dartbot','setup(false,true)',botMode?'gold':'')}</div>`
 if(ids.length<(botMode?1:2))return view(tabs+empty(botMode?'Activeer een speler om solo te spelen.':'Kies twee actieve spelers om tegen elkaar te spelen.')+btn('Spelers beheren','people()','gold'))
 
view(`<h1>${pool?'Nieuwe poule':'Nieuwe wedstrijd'}</h1>${tabs}<div class="panel">${botMode?botForm(ids):pool?`Naam<input id="pn" maxlength="48" value="Dartavond ${new Date().toLocaleDateString('nl-NL')}"><div class="grid">${join(db.p,(x,i)=>!ids.includes(i)?'':`<label><input type="checkbox" onchange="previewPool()" checked value="${i}">${esc(x)}</label>`)}</div><label style="display:block;margin-top:16px">Competitievorm<select id="meetings" onchange="previewPool()"><option value="1">Enkel · 1× tegen elkaar</option><option value="2">Thuis &amp; uit · 2× tegen elkaar</option></select></label><p id="poolSize" aria-live="polite">${poolSize(ids.length,1)}</p>`:`<div class="grid">${join([0,1],i=>`<label>Speler ${i+1}<select id="p${i}">${join(ids,(id,k)=>`<option value="${id}" ${k===i?'selected':''}>${nameOf(id)}</option>`)}</select></label>`)}</div>`}<div class="grid">${join(['Sets','Legs per set'],(x,i)=>`<label>${x}<select id="f${i}">${join([1,3,5,7,9,11,13,15,17,19,21],n=>`<option value="${n}" ${n===(i?5:1)?'selected':''}>${!i&&n===1?'Alleen legs':'Best of '+n}</option>`)}</select></label>`)}</div>${btn(pool?'Schema maken':'Kies wie begint →','create('+pool+','+!!botMode+')','gold wide')}</div>${btn('Speler toevoegen','people()','plain')}`)}
let draft
function create(pool,botMode=false){let s=+$('#f0').value,l=+$('#f1').value
if(!pool&&botMode){
  const human=+$('#human').value,level=+$('#botLevel').value,delay=+$('#botDelay').value
  if(!activeIds().includes(human)||!Number.isInteger(level)||level<1||level>20||![0,1,2,3].includes(delay))return
  draft={s,l,p:[human,-level],delay,a:[]}
  return choose(-1)
}
if(!pool){let p=[+$('#p0').value,+$('#p1').value];if(p[0]===p[1])return alert('Kies twee verschillende spelers.');draft={s,l,p,a:[]};return choose(-1)}
let p=[...document.querySelectorAll('input:checked')].map(e=>+e.value),n=$('#pn').value.trim()
if(!n||p.length<2)return alert('Vul de naam in en kies minstens twee spelers.')
const meetings=$('#meetings').value==='2'?2:1
const start=db.m.length,t=db.t.push({p,n,l,s,meetings})-1
for(const fixture of schedule(p,meetings))db.m.push({...fixture,t,l,s,a:[]})
save({from:start});poolView(t)}
function choose(j){let m=j<0?draft:db.m[j];modal('<h2>Wie begint?</h2>'+join(m.p,(x,i)=>btn(nameOf(x),'begin('+j+','+i+')','gold wide'))+'<p>Daarna om en om, ook over de setgrens.</p>')}
function begin(j,i){if(j<0){j=db.m.findIndex(m=>m.t==null&&!m.a.length&&!solo(m));if(j<0)j=db.m.push(draft)-1;else db.m[j]=draft}db.m[j].first=i;save(j);page=0;play(j)}
function play(j){let m=db.m[j],r=state(m);if(r.done)return result(j)
digits='';let i=r.turn,v=r.left[i],last=r.rows.at(-1)
view(`<header class="bar">${btn('←',m.t==null?'home()':'poolView('+m.t+')','plain')}<b>${title(m)}<small>501 · Double-out · Leg ${r.log.length+1}</small></b>${btn('•••','matchMenu()','plain')}</header><div class="cards">${join(m.p,(x,k)=>{
let rows=mine(r,k),a=stats(rows),cur=r.round.filter(z=>z.i===k)
return `<button class="card ${x<0?'botCard':''} ${i===k?'active':''}" onclick="page=1-page;playKeep()" title="Statistieken wisselen"><div class="bar" style="margin:0"><span class="avatar">${x<0?'B':esc(db.p[x].slice(0,1))}</span><span class="who">${nameOf(x)}</span></div><div class="bar"><span class="score">${r.left[k]}</span><span class="counter">${m.s>1?'S '+r.sets[k]+'<br>':''}L ${r.legs[k]}</span></div>${join(page?[['Eerste 9',a.f9],['Hoogste finish',a.high||'–'],['Beste leg',a.best]]:[['3-dart gem.',fmt(a.avg)],['Laatste score',rows.at(-1)?.pts??'–'],['Darts in leg',cur.length*3]],([l,b])=>`<div class="bar stat" style="margin:0">${l}<b>${b}</b></div>`)}<div class="dots">${page?'○ ●':'● ○'}</div></button>`})}</div><div class="line"><span class="turn">${nameOf(m.p[i])} aan de beurt</span><b>${routes[v]?.h|| (last?.win?'Leg voor '+nameOf(m.p[last.i]):last?.bust?'Bust!':'')}</b></div><div class="entry bar"><span id="digits" aria-live="polite"></span>${btn('Verzenden','send()')}</div><div class="keys">${join([1,2,3,4,5,6,7,8,9,-1,0,-2],n=>btn(n===-1?'↶ Terug':n===-2?'⌫':n,'press('+n+')'))}</div>`,'',true);game=j;display();syncScreen();scheduleBot(j,m,r)}
function playKeep(){let s=digits;play(game);if(!botBusy){digits=s;display()}}
function display(){$('#digits').innerHTML=digits||'<small>Voer een score in</small>'}
function press(n){if(n===-1)return undo(game);if(botBusy)return;if(n===-2)digits=digits.slice(0,-1);else if(digits.length<3)digits=String(+(digits+n));display()}
document.addEventListener('keydown',e=>{if(game<0||dlg.open||e.altKey||e.ctrlKey||e.metaKey)return
if(/^[0-9]$/.test(e.key))press(+e.key);else if(e.key==='Backspace')press(-2);else if(e.key==='Enter'){if(!e.repeat)send()}else return;e.preventDefault()})
function undo(j){let m=db.m[j];if(solo(m))return undoSolo(j,m);if(m.a.length&&confirm('Laatste beurt van '+m.a.at(-1)[0]+' terugnemen?')){m.a.pop();save(j);play(j)}}
function send(){
  if(botBusy||!digits)return
  const n=+digits,r=state(db.m[game]),v=r.left[r.turn],route=routes[v]
  if(!valid.has(n)){digits='';display();return alert('Onmogelijke score met drie darts.')}
  if(n===v&&route){
    if(route.min===3)return commit(3)
    const choices=join([1,2,3].filter(d=>d>=route.min),d=>btn(d,'commit('+d+')','gold'))
    return modal('<h2>'+n+' uitgegooid!</h2><p>Met welke pijl heb je uitgegooid?</p>'+choices)
  }
  commit(3)
}
// null means that double attempts were not recorded. Historical numbers are kept.
function commit(d){db.m[game].a.push([+digits,d,null,Date.now(),0]);save(game);play(game)}
function matchRow(m,j,r=state(m),back=''){return line(pair(m)+'<small>'+tag(m)+' · '+(r.done?date(r.end):title(m))+'</small>',r.done?(m.s>1?r.sets:r.total).join('–'):(m.a.length||solo(m))?'Hervat':'Start',r.done?'result('+j+back+')':(m.a.length||solo(m))?'play('+j+')':'choose('+j+')')}
function archive(){return db.m.map((m,j)=>({m,j,r:state(m)})).filter(a=>a.r.done).sort((a,b)=>b.r.end-a.r.end)}
// Keep just the final score per match. Invalidate on every change.
const summaries=new WeakMap()
let historyIndex=null
function invalidate501(index){
  if(index===-1)return
  historyIndex=null
  if(Number.isInteger(index))summaries.delete(db.m[index])
}
function brief501(m){
  if(!summaries.has(m)){
    const {done,end,total,sets}=state(m)
    summaries.set(m,{done,end,total,sets})
  }
  return summaries.get(m)
}
function historyList(number=1){
  if(historyIndex?.source!==db.m){
    const rows=db.m.map((m,j)=>({m,j,r:brief501(m)})).filter(a=>a.r.done).sort((a,b)=>b.r.end-a.r.end)
    historyIndex={source:db.m,rows}
  }
  view('<h1>Historie</h1>'+matchPage(historyIndex.rows,number))
}
function matchPage(rows,number,profileMode=false){
  const go=profileMode?'profilePage':'historyList'
  const pages=Math.ceil(rows.length/25)
  const current=Math.max(1,Math.min(number,pages)),start=(current-1)*25
  const nav=pages>1?'<div class="bar">'+(current>1?btn('← Vorige',go+'('+(current-1)+')','plain'):'<span></span>')+'<small>'+current+' / '+pages+'</small>'+(current<pages?btn('Volgende →',go+'('+(current+1)+')','plain'):'<span></span>')+'</div>':''
  return nav+(join(rows.slice(start,start+25),({m,j,r})=>matchRow(m,j,r,profileMode?'':','+current))||empty('Nog geen afgeronde partijen.'))+nav
}
function metrics(a){return `<div class="grid">${join(a,([l,v])=>`<div><small>${l}</small><b class="big">${v}</b></div>`)}</div>`}
function result(j,origin){let m=db.m[j],r=state(m)
view(`<span class="tag">${tag(m)} · ${date(r.end)}</span><h1>${nameOf(m.p[r.w])} wint!</h1><h2>${pair(m)} · ${(m.s>1?r.sets:r.total).join('–')}</h2><p>${title(m)} · ${r.total.join('–')} legs</p>${m.t==null?btn('Opnieuw spelen','rematch('+j+')','gold wide')+'<div class="grid actions">'+btn('Nieuwe wedstrijd','setup()')+btn('Hoofdmenu','home()')+'</div>':btn('Terug naar poule','poolView('+m.t+')','gold wide')}<div class="${solo(m)?'soloResult':'grid'}">${join(m.p,(x,i)=>{if(x<0)return "";let a=stats(mine(r,i));return `<div class="panel"><b>${nameOf(x)}</b><div class="big">${fmt(a.avg)}</div><small>3-dartgemiddelde</small><p>Eerste 9 · ${a.f9}<br>Finish · ${a.high||'–'}<br>180’s · ${a.max}<br>Darts · ${a.darts}</p></div>`})}</div>${join(r.log,(a,k)=>`<details><summary>Leg ${k+1} · ${nameOf(m.p[a.at(-1).i])} · ${a.at(-1).pts} uit</summary>${join(a,x=>`<div class="line">${nameOf(m.p[x.i])}<b>${x.bust?'Bust':x.pts} · ${x.d}d</b></div>`)}</details>`)}<div class="actions">${btn('Laatste beurt corrigeren','undo('+j+')','plain')}${btn(m.t==null?'Wedstrijd verwijderen':'Uitslag wissen','removeMatch('+j+')','danger')}</div>`,origin?'historyList('+origin+')':m.t==null?'historyList()':'poolView('+m.t+')')}
function matchMenu(){
  modal('<h2>Wedstrijd</h2>'+screenInfo()+btn('Volledig scherm','dlg.close();full()','wide')+
    btn('Pauzeren','home()','wide')+btn('Wedstrijd afbreken','removeMatch(game)','danger wide'))
}
function rematch(j){
  const {p,s,l}=db.m[j]
  if(p.some(i=>i>=0&&!activeIds().includes(i)))return alert('Activeer eerst beide spelers via Spelers.')
  draft={p:[...p],s,l,a:[],delay:db.m[j].delay}
  choose(-1)
}
function removeMatch(j){
  const m=db.m[j],pool=m.t!=null
  const label=m.p.map(i=>i<0?botName(i):db.p[i]).join(' – ')
  if(!confirm(label+'\n'+(pool?'Alle beurten wissen en de partij opnieuw openzetten in de poule?':'Deze wedstrijd met alle beurten definitief verwijderen?')))return
  if(pool){m.a=[];delete m.first}else db.m.splice(j,1)
  save(pool?j:undefined)
  pool?poolView(m.t):home()
}
function removePool(t){
  if(!confirm('Toernooi “'+db.t[t].n+'” en alle bijbehorende wedstrijden definitief verwijderen?'))return
  db.m=db.m.filter(m=>m.t!==t)
  db.m.forEach(m=>{if(m.t>t)m.t--})
  db.t.splice(t,1)
  save();pools()
}
function clearScores(){
  if(prompt('Ook echte resultaten verdwijnen. Typ WISSEN om alle uitslagen, lopende partijen en toernooien te verwijderen.')!=='WISSEN')return
  db.t=[];db.m=[];save();home()
}
