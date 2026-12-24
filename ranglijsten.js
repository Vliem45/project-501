'use strict';
function records(k){let out=[]
for(let {m,r,j} of archive())m.p.forEach((x,i)=>{
if(x<0)return
function push(v,time,l=''){out.push({x,v,time,l,j,opp:m.p[1-i]})}
if(!k)push(stats(mine(r,i)).avg,r.end)
else r.log.forEach((leg,h)=>{let end=leg.at(-1);if(end.i===i)push(k===1?stats(leg.filter(z=>z.i===i)).avg:end.pts,end.time,' · Leg '+(h+1))})})
return out.sort((a,b)=>b.v-a.v||a.time-b.time).slice(0,20)}
function hall(k=0){view(`<span class="tag">All-time top 20</span><h1>Hall of Fame</h1><select onchange="hall(+this.value)">${options(['Hoogste wedstrijdgemiddelde','Hoogste leggemiddelde','Hoogste finish'],k)}</select><small>${k===0?'Alle spelers uit afgeronde wedstrijden, inclusief solo.':'Alleen gewonnen legs uit afgeronde wedstrijden.'}</small>${join(records(k),({x,v,time,l,j,opp},i)=>line(`<em>#${i+1}</em> &nbsp; ${nameOf(x)}<small>tegen ${nameOf(opp)} · ${tag(db.m[j])}${l}<br>${date(time)}</small>`,k===2?v:fmt(v),'result('+j+')'))||empty('Speel je eerste partij om de ranglijst te openen.')}`)}
