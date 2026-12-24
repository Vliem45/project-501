'use strict'
// Board dimensions in millimetres. Each dart lands independently around its aim.
const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
const spread=[33.080,28.725,25.256,22.313,19.873,18.222,16.810,15.494,14.130,13.125,12.288,11.307,10.446,9.752,9.106,8.508,7.838,7.359,6.785,6.354]
const aims={}
function aimSpot(label){
  if(aims[label])return aims[label]
  const rad=label==='Bull'?0:label==='25'?12:label[0]==='T'?103:label[0]==='D'?166:135
  const angle=sectors.indexOf(+label.replace(/^[TD]/,''))*Math.PI/10
  return aims[label]=[rad*Math.cos(angle),rad*Math.sin(angle)]
}
function botTarget(left,remaining,rng){
  const route=routes[left]
  if(route&&route.min<=remaining)return route.h.split(' · ')[0]
  if(left<=60){
    for(const d of [32,40,36,24,16,20,12,8,4,2])if(left>d&&left-d<=20)return String(left-d)
    return '1'
  }
  if(left<=80)return 'T'+Math.ceil((left-40)/3)
  if(left<=230){
    for(const n of [20,19,18,17])if(routes[left-3*n])return 'T'+n
  }
  const f=rng()
  return f<.84?'T20':f<.96?'T19':'T18'
}
function botVisit(start,level,rng=Math.random,sigma=spread[level-1]){
  let left=start
  const form=sigma*(.87+.26*rng())
  for(let d=1;d<=3;d++){
    const [x,y]=aimSpot(botTarget(left,4-d,rng))
    const a=2*Math.PI*rng(),error=form*Math.sqrt(-2*Math.log(1-rng()))
    const u=x+error*Math.cos(a),v=y+error*Math.sin(a),r=Math.sqrt(u*u+v*v)
    const n=sectors[(Math.round(Math.atan2(v,u)*10/Math.PI)+20)%20]
    const double=r<=6.35||(r>=162&&r<=170)
    const hit=r>170?0:r<=6.35?50:r<=15.9?25:double?2*n:r>=99&&r<=107?3*n:n
    left-=hit
    if(left===0&&double)return [start,d,0]
    if(left<2)return [0,3,1]
  }
  return [start-left,3,0]
}

// Negative opponent IDs label bot levels. They are never added to db.p.
function solo(m){return m.p[1]<0}
function botRange(n){const low=20+4*(n-1);return low+' – '+(low+5)}
function botName(id){return 'Dartbot '+botRange(-id)}
function botForm(ids){
  return `<label>Speler<select id="human">${join(ids,id=>`<option value="${id}">${nameOf(id)}</option>`)}</select></label>
  <div class="botPanel">
    <div class="bar"><strong>Dartbot</strong><span class="botMark">501</span></div>
    <input id="botLevel" type="range" min="1" max="20" value="8" step="1" aria-label="Beoogd gemiddelde" aria-valuetext="48 – 53" oninput="showLevel(this.value)">
    <div class="bar scale"><span>20 – 25</span><span>96 – 101</span></div>
    <small>Beoogd gemiddelde</small><output for="botLevel" id="targetAvg">48 – 53</output>
  </div>
  <label>Wachttijd voor de bot<select id="botDelay">${join(['Direct','1 seconde','2 seconden','3 seconden'],(label,i)=>`<option value="${i}" ${i===2?'selected':''}>${label}</option>`)}</select></label>`
}
function showLevel(value){
  const range=botRange(Number(value))
  $('#botLevel').setAttribute?.('aria-valuetext',range)
  $('#targetAvg').textContent=range
}
let botTimer=null,botBusy=false
function stopBot(){
  clearTimeout(botTimer)
  botBusy=false
}
function scheduleBot(j,m,r){
  if(!solo(m)||r.turn!==1||r.done)return
  botBusy=true
  $('#digits').innerHTML='<small>Bot gooit…</small>'
  for(const key of document.querySelectorAll('.keys button, .entry button')){
    if(key.textContent!=='↶ Terug')key.disabled=true
  }
  const pos=m.a.length
  function move(){
    if(!botBusy||game!==j||db.m[j]!==m||m.a.length!==pos)return
    if(dlg.open||document.hidden){botTimer=setTimeout(move,300);return}
    const [score,d,bust]=botVisit(r.left[1],-m.p[1])
    m.a.push([score,d,null,Date.now(),bust])
    save(j);play(j)
  }
  botTimer=setTimeout(move,m.delay*1000)
}
function undoSolo(j,m){
  const pos=state(m).rows.findLastIndex(row=>row.i===0)
  if(pos<0)return
  if(!confirm('Je laatste beurt ('+m.a[pos][0]+') en alle daaropvolgende botbeurten terugnemen?'))return
  stopBot();m.a.splice(pos);save(j);play(j)
}
