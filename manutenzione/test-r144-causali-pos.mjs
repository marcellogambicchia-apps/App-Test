import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url),'utf8');
const box={};runInNewContext(read('lanna-world-place-index.js')+'\n'+read('lanna-spending-map.js'),box);
const map=box.LannaSpendingMap;
const prefix='Pag. del 03/10/26 ora 13:58 presso: NEGOZIO VIA REGGIA DI PORTICI 46 ';
const label=' — Pagamento Bancomat';
const get=desc=>map.movementPlace({desc,category:'Trasporti'});
for(const trans of ['R if.','Rif.','R I F.']){
 const p=await get(prefix+'NAPOLI 8 0100 NA ITA Carta N *****123 Num. '+trans+' Transazione 123456789'+label);
 assert.equal(p?.city,'Napoli','reference may be split by PDF extraction');
}
assert.equal((await get(prefix+'NAPOLI NA ITA Carta N *****123'+label))?.city,'Napoli');
assert.equal((await get(prefix+'NAPOLI 80100 NA ITA Num. Rif. Transazione 123456789'+label))?.city,'Napoli');
assert.equal((await get(prefix+'NAPOLI 8 0100 NA ITA Carta N *****123 Dati terminale: ROMA 00100 RM ITA'+label))?.city,'Napoli','carta and trailing reference cannot override merchant location');
assert.equal((await get(prefix+'NAPOLI 80100 RM ITA Carta N *****123'+label))?.source,'label','wrong province does not infer a city');
assert.equal(await get('ACQUISTO PAYPAL NAPOLI 80100 NA ITA'+label),null);
assert.equal(await get('RIF BANCA ROMA 00100 RM ITA'+label),null);
assert.equal(await get(prefix+'NEGOZIO Carta N *****123 Num. Rif. Transazione 123456789 ROMA 00100 RM ITA'+label),null);
console.log('PASS: causali Bancomat, riferimenti spezzati, CAP e provincia, esclusi dettagli carta e acquisti online.');
