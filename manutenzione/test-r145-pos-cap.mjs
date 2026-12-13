import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url),'utf8');
const box={};runInNewContext(read('lanna-world-place-index.js')+'\n'+read('lanna-spending-map.js'),box);
const map=box.LannaSpendingMap;
const prefix="Pag. del 30/08/26 ora 13:15 presso: NEGOZIO LOCALITA' AURNO SNC ";
const label=' — Pagamento Bancomat';
const get=desc=>map.movementPlace({desc,category:'Ristorazione'});
for(const postcode of ['81025','810 25','8 10 2 5','810\n25']){
 for(const meta of ['Carta N *****123 Num. Rif . Transazione 123456789','Num. R if . Transazione 123456789']){
  const p=await get(prefix+'MARCIANISE '+postcode+' ITA '+meta+label);
  assert.equal(p?.city,'Marcianise','city before a full or split CAP, with or without a masked card');
  assert.equal(p?.country,'IT');
 }
}
assert.equal(await get(prefix+'MARCIANISE 810 2 ITA Carta N *****123'+label),null,'reject a malformed CAP when no province corroborates location');
assert.equal((await get(prefix+'MARCIANISE 810 25 XX ITA Carta N *****123'+label))?.source,'label','do not ignore an explicit contradictory province');
assert.equal(await get(prefix+'SEDE IGNOTA 810 25 ITA Carta N *****123 ROMA 00100 RM ITA'+label).then(p=>p?.city),undefined,'trailing banking metadata is not the merchant city');
assert.equal(await get(prefix.replace('NEGOZIO','PAYPAL')+'MARCIANISE 810 25 ITA Carta N *****123'+label),null);
console.log('PASS: CAP Bancomat senza provincia con città in causale, metadati esclusi.');
