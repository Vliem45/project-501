'use strict';
const $=s=>document.querySelector(s),root=$('main'),dlg=$('dialog'),key='Project501.v1',join=(a,f)=>a.map(f).join(''),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),fmt=n=>n.toFixed(2).replace('.',','),date=t=>new Date(t).toLocaleString('nl-NL',{dateStyle:'short',timeStyle:'short'}),btn=(label,action,c='')=>`<button class="${c}" onclick="${action}">${label}</button>`,line=(l,r,a)=>btn(`<span>${l}</span><b>${r}</b>`,a,'line'),empty=s=>`<p>${s}</p>`
let db={v:1,p:[],m:[],t:[]},raw=null,game=-1,digits='',page=0
try{raw=localStorage.getItem(key);if(raw)db=JSON.parse(raw)}catch{alert('Lokale opslag niet beschikbaar. Maak een back-up vóór afsluiten.')}
