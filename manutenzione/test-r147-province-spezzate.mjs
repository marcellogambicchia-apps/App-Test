import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url),'utf8');
let fetched=0;
const box={fetch:async()=>{fetched++;return {ok:true,json:async()=>JSON.parse(read('lanna-italy-municipalities.json'))};},setTimeout,clearTimeout};
runInNewContext(read('lanna-world-place-index.js')+'\n'+read('lanna-spending-map.js'),box);
const map=box.LannaSpendingMap;
const desc=(p,c='64023')=>"Pag. del 05/07/26 ora 12:16 presso: NEGOZIO MOSCIANO.. STRADA PROVINCIALE 22 MOSCIANO SANT'ANGELO "+c+' '+p+' ITA Carta N *****123 Nessuna Commissi one — Pagamento Bancomat';
const variants=[['T E'],['TE'],['T\nE','64 023'],['(T E)'],['T.E.']];
const rows=variants.map(([p,c])=>Object.freeze({desc:desc(p,c),category:'Trasporti'}));
const wrong=Object.freeze({desc:desc('N A'),category:'Trasporti'});
const weak=Object.freeze({desc:desc('T E','6402'),category:'Trasporti'});
assert.equal(fetched,0);
const found=await map.analyzeMunicipalities([...rows,wrong,weak]);
assert.equal(found.movements,rows.length,'all valid split forms resolve with matching province');
assert.equal(found.cities,1);
for(const row of rows){
 const place=await map.movementPlace(row);
 assert.equal(place.city,"Mosciano Sant'Angelo");
 assert.ok(place.approximate);assert.equal(row.locationMapTest,undefined,'never write the archive');
}
assert.equal((await map.movementPlace(wrong))?.city,undefined);
assert.equal((await map.movementPlace(weak))?.city,undefined);
assert.equal(fetched,1);
console.log('PASS: province PDF separate, CAP e riscontro provinciale; archivio intatto.');
