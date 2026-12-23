'use strict';
function save(){try{if(localStorage.getItem(key)!==raw)throw Error();let s=JSON.stringify(db);localStorage.setItem(key,s);raw=s}catch{alert('Opslaan mislukt. Opslag is vol, geblokkeerd of elders gewijzigd. Exporteer je gegevens via Back-up.')}}
