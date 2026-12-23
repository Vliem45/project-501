'use strict';
function stats(rows){
let darts=0,points=0,hit=0,miss=0,high=0,best=Infinity,count=0,first=0,fd=0
for(let x of rows){if(count<9){first+=x.pts;fd+=x.d}count+=x.d;darts+=x.d;points+=x.pts;miss+=x.miss;if(x.win){hit++;high=Math.max(high,x.pts);best=Math.min(best,count)}if(x.last)count=0}
return {attempts:hit+miss,avg:points*3/(darts||1),darts,hit,high,best:isFinite(best)?best:'–',co:hit+miss?fmt(100*hit/(hit+miss))+'%':'–',f9:fd?fmt(first*3/fd):'–',max:rows.filter(x=>x.pts===180).length}}
function mine(r,i){return [...r.log,r.round].flatMap(a=>{let b=a.filter(x=>x.i===i);return b.map((x,j)=>({...x,last:j===b.length-1}))})}

