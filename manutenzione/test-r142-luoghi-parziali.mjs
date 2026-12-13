import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const source=name=>readFileSync(new URL('../assets/'+name,import.meta.url),'utf8');
const sandbox={};
runInNewContext(source('lanna-world-place-index.js')+'\n'+source('lanna-spending-map.js'),sandbox);
const map=sandbox.LannaSpendingMap;
const desc='NEGOZIO 123 BRUSCIANO IT — MULTIFUNZIONE CONTACTLESS CHIP Visa';
const locate=locationMapTest=>map.movementPlace({desc,category:'Alimentari',locationMapTest});
const label={source:'label',name:'Italia',precision:'country'};
const row=Object.freeze({desc,category:'Alimentari',locationMapTest:Object.freeze(label)});
assert.equal((await map.movementPlace(row)).name,'Brusciano, Italia','un Paese compatibile senza punto non nasconde il comune');
assert.deepEqual(row.locationMapTest,{source:'label',name:'Italia',precision:'country'},'il movimento non viene riscritto');
assert.equal((await locate({source:'label',name:'Brusciano'})).city,'Brusciano','completa anche un nome che coincide');
assert.equal((await locate({source:'label',name:'Brusciano, Italia'})).city,'Brusciano','nome e Paese compatibili');
for(const [name,precision] of [['Casa',undefined],['Napoli',undefined],['Francia','country'],['Brusciano, Francia',undefined]])
 assert.equal((await locate({source:'label',name,precision})).name,name,'rispetta una scelta diversa');
for(const source of ['coordinates','gps','city','archive']){
 const place=await locate({source,name:'Punto salvato',lat:40,lng:14,day:'2026-12-01',accuracy:30});
 assert.equal(place.lat,40);assert.equal(place.name,'Punto salvato');
}
assert.equal((await map.movementPlace({desc:'ACQUISTO PAYPAL BRUSCIANO IT — Visa',locationMapTest:label})).source,'label');
assert.equal((await map.movementPlace({desc:'NEGOZIO POGNANO IT — Visa',locationMapTest:label})).source,'label');
console.log('PASS: riconoscimento dalla causale, dati salvati protetti, Paesi e luoghi contrastanti invariati.');
