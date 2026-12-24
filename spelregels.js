'use strict';
const shots=[0,25,50,...Array.from({length:20},(_,i)=>i+1).flatMap(n=>[n,n*2,n*3])],valid=new Set(),routes={}
for(let a of shots)for(let b of shots)for(let c of shots)valid.add(a+b+c)
let targets=[...Array.from({length:20},(_,i)=>20-i)],ends=[16,20,18,12,10,8,...targets,25],starts=[...targets.map(n=>[3*n,'T'+n]),...targets.map(n=>[n,''+n]),[25,'25'],[50,'Bull'],...targets.map(n=>[2*n,'D'+n])]
for(let pre of [ [[]], starts.map(x=>[x]), starts.flatMap(x=>starts.map(y=>[x,y])) ])for(let seq of pre)for(let n of ends){let v=seq.reduce((s,x)=>s+x[0],2*n);routes[v]??={min:seq.length+1,h:[...seq.map(x=>x[1]),n===25?'Bull':'D'+n].join(' · ')}}
routes[141].h='T20 · T19 · D12'
function state(m,strict=false){
let r={turn:m.first,left:[501,501],legs:[0,0],sets:[0,0],total:[0,0],log:[],round:[],done:false}
for(let [n,d,miss,time,failed] of m.a){
if(strict&&r.done)throw Error("Beurt na de beslissende finish.")
let i=r.turn,v=r.left[i],win=!failed&&n===v&&!!routes[v]&&d>=routes[v].min,bust=!win&&n>=v-1,pts=bust?0:n
let row={i,n,d,miss,time,pts,bust,win,leg:r.log.length+1}
r.round.push(row);r.left[i]-=pts;r.turn=1-i
if(win){
r.log.push(r.round);r.round=[];r.total[i]++;r.legs[i]++
if(r.legs[i]>m.l/2){r.sets[i]++;if(r.sets[i]>m.s/2){r.done=true;r.w=i;r.end=time}else r.legs=[0,0]}
r.left=[501,501];r.turn=(m.first+r.log.length)%2
}}
r.rows=r.log.flat().concat(r.round);return r}
