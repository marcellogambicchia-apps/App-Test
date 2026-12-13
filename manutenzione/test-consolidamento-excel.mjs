import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const loader=html.match(/  var xlsxLibraryLoadR2 = null;\n  function loadXlsxLibrary\(\) \{[\s\S]*?\n  \}/)?.[0];
assert.ok(loader);
let checks=0;
function check(condition,label){assert.ok(condition,label);checks++;}
function fixture(){
 const window={},scripts=[];
 let throws=false;
 const document={createElement(tag){check(tag==='script','tipo script');return {remove(){this.removed=true;}};},head:{appendChild(s){if(throws)throw Error('append failed');scripts.push(s);}}};
 const load=new Function('window','document',loader+'\nreturn loadXlsxLibrary;')(window,document);
 return {window,scripts,load,setThrow(v){throws=v;}};
}
async function reject(p,part){try{await p;throw Error('risoluzione inattesa');}catch(e){check(e.message.includes(part),'errore atteso: '+part);}}
{
 const f=fixture(),lib={read(){}};
 f.window.XLSX=lib;check(await f.load()===lib,'libreria disponibile');check(f.scripts.length===0,'nessun nuovo script');
}
for(const size of [1,2,10,100]){
 const f=fixture(),p=Array.from({length:size},()=>f.load());
 check(f.scripts.length===1,'un solo script');
 check(p.every(x=>x===p[0]),'stessa promessa');
 check(f.scripts[0].src==='./vendor/xlsx.full.min.js','URL locale');
 const lib={read(){}};f.window.XLSX=lib;f.scripts[0].onload();
 check((await Promise.all(p)).every(x=>x===lib),'risultato condiviso');
 check(await f.load()===lib&&f.scripts.length===1,'nessun ricaricamento');
}
for(const mode of ['error','missing','append']){
 const f=fixture();if(mode==='append')f.setThrow(true);
 const p=f.load(),q=f.load();check(p===q,'richiesta fallita condivisa');
 if(mode==='error')f.scripts[0].onerror();if(mode==='missing')f.scripts[0].onload();
 await Promise.all([reject(p,mode==='error'?'locale mancante':'non disponibile'),reject(q,mode==='error'?'locale mancante':'non disponibile')]);
 if(mode!=='append')check(f.scripts[0].removed===true,'script fallito rimosso');
 f.setThrow(false);const retry=f.load();check(retry!==p,'nuovo tentativo');
 const lib={read(){}};f.window.XLSX=lib;f.scripts.at(-1).onload();check(await retry===lib,'recupero dopo errore');
}
console.log(checks+' controlli caricamento Excel superati.');
