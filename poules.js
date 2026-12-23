'use strict';
function pools(){view('<h1>Toernooien</h1>'+btn('+ Nieuwe poule','setup(true)','gold wide')+db.t.map((t,i)=>line(esc(t.n)+'<small>'+title(t)+'</small>',db.m.filter(m=>m.t===i&&state(m).done).length+' / '+t.p.length*(t.p.length-1)/2,'poolView('+i+')')).reverse().join(''))}
function standings(t,render=false){let p=db.t[t],a=p.p.map(x=>({x,g:0,w:0,l:0,b:0,h:0})),list='',k=0,wins=[]
db.m.forEach((m,j)=>{if(m.t!==t)return;if(render&&m.round!==k){k=m.round;list+='<h3>Ronde '+k+'</h3>'}if(render)list+=matchRow(m,j);let r=state(m);if(!r.done)return
m.p.forEach((x,i)=>{let z=a.find(y=>y.x===x);z.g++;z.l+=r.total[i];z.b+=r.total[1-i];if(r.w===i){z.w++;wins.push([x,m.p[1-i]])}})})
let diff=z=>z.l-z.b,tied=(z,y)=>z.w===y.w&&diff(z)===diff(y)
a.forEach(z=>z.h=wins.filter(([x,b])=>x===z.x&&tied(z,a.find(y=>y.x===b))).length)
let cmp=(z,y)=>y.w-z.w||diff(y)-diff(z)||y.h-z.h;a.sort(cmp)
let winners=a.every(z=>z.g===a.length-1)?a.filter(z=>!cmp(z,a[0])).map(z=>z.x):[]
return {p,a,winners,list,diff}}
function poolView(t){
const {p,a,winners,list,diff}=standings(t,true)
view(`<span class="tag">${title(p)}</span><h1>${esc(p.n)}</h1>${winners.length?'<h3>Winnaar(s) · '+winners.map(nameOf).join(' & ')+'</h3>':''}<table><thead><tr><th>Speler<th>G<th>W<th>Legs<th>Saldo<th>Ptn</thead><tbody>${join(a,z=>`<tr><td>${nameOf(z.x)}<td>${z.g}<td>${z.w}<td>${z.l}–${z.b}<td>${diff(z)}<td>${2*z.w}</tr>`)}</tbody></table><p>2 punten per winst. Daarna legsaldo en onderlinge zeges. Bij volledige gelijkstand delen spelers de plek.</p>${list}${btn('Toernooi verwijderen','removePool('+t+')','danger wide')}`,'pools()')}

