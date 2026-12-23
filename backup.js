'use strict';
function backup(){view(`<h1>Back-up & info</h1><p>Je gegevens blijven in deze browser op dit apparaat. Download na iedere dartavond een back-up. Bewaar die privé.</p>${btn('Back-up downloaden','download()','gold wide')}<h3>Back-up terugzetten</h3><input type="file" accept=".json" onchange="restore(this.files[0])"><details><summary>Spelregels en bediening</summary><p>Kies 1 set voor alleen legs. Wie meer dan de helft wint, wint de set of wedstrijd. De beginnende speler wisselt iedere leg.</p><p>Tik op een scorekaart voor extra cijfers. Gebruik de cijfertoetsen en Enter of het toetsenblok. ↶ Terug herstelt de laatste beurt.</p><p>Voer 0 in bij een bust of een beurt zonder punten. Als uitgooien mogelijk was, kies je hoeveel dubbels je miste. Met ••• kun je een partij afbreken. De pijl linksboven bewaart je voortgang. Ook bij minder dan drie gegooide pijlen telt een bust als drie darts. Geef gemiste pogingen op een winnende dubbel op, ook bij bust. Checkout = geraakte dubbels gedeeld door alle finishpogingen.</p></details><details><summary>Testgegevens wissen</summary><p>Dit verwijdert alle wedstrijden, poules en records. Je spelers blijven bewaard. Maak eerst een back-up.</p>${btn('Alle resultaten wissen','clearScores()','danger')}</details><small>Project 501 · v0.2.0 · Finishinvoer, wedstrijdbeheer en persoonlijke records.</small>`)}
function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='Project501-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
async function restore(f){if(!f)return;try{let b=JSON.parse(await f.text()),check=x=>{if(!x)throw Error()},players=p=>Array.isArray(p)&&p.length>=2&&new Set(p).size===p.length&&p.every(i=>Number.isInteger(i)&&b.p[i]),format=m=>players(m.p)&&[m.s,m.l].every(v=>Number.isInteger(v)&&v>0&&v<=21&&v%2)
check(b.v===1&&Array.isArray(b.p)&&b.p.length>=2&&b.p.every(x=>typeof x==='string'&&x.trim())&&Array.isArray(b.m)&&Array.isArray(b.t))
check(b.hidden===undefined||Array.isArray(b.hidden)&&b.hidden.every(i=>Number.isInteger(i)&&i>=0&&i<b.p.length))
for(let t of b.t)check(format(t)&&typeof t.n==='string')
for(let m of b.m){check(format(m)&&m.p.length===2&&Array.isArray(m.a)&&(!m.a.length||[0,1].includes(m.first))&&(m.t===undefined||Number.isInteger(m.t)&&b.t[m.t]&&m.p.every(x=>b.t[m.t].p.includes(x))&&Number.isInteger(m.round)))
for(let a of m.a)check(Array.isArray(a)&&[4,5].includes(a.length)&&a.every(Number.isSafeInteger)&&valid.has(a[0])&&[1,2,3].includes(a[1])&&a[2]>=0&&a[2]<=3)
state(m)}
if(confirm('Huidige gegevens vervangen door '+b.p.length+' spelers en '+b.t.length+' poules uit de back-up?')){db=b;save();home()}}catch{alert('Ongeldige Project 501-back-up.')}}
home()

if(typeof navigator!=='undefined' && 'serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('./offline.js').catch(console.warn)
}
