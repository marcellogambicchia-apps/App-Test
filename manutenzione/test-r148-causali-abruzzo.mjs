import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url),'utf8');
const box={fetch:async()=>({ok:true,json:async()=>JSON.parse(read('lanna-italy-municipalities.json'))}),setTimeout,clearTimeout};
runInNewContext(read('lanna-world-place-index.js')+'\n'+read('lanna-spending-map.js'),box);
const map=box.LannaSpendingMap;
const item=text=>Object.freeze({desc:'Pag. del 05/07/26 ora 12:10 presso: '+text+' Carta N *****123 Nessuna Commissione — Pagamento Bancomat',category:'Trasporti'});
const ave=item('AVEZ ZANO AVEZZANO AVEZZANO A Q ITA');
const casello=item('GIUL IANOVA-MOSCIANO S. ANGELO GIULIANOVA-M OSCIANO S. ANGELO GIULIANOVA-MOSCIANO S.');
const unverified=item('GIULIANOVA-AVEZZANO GIULIANOVA-AVEZZANO');
const wrong=item('AVEZZANO N A ITA');
const plain=item('AGENZIA GIULIANOVA MOSCIANO S. ANGELO');
const expected=new Map([[ave,'Avezzano'],[casello,"Mosciano Sant'Angelo"]]);
await map.analyzeMunicipalities([ave,casello,unverified,wrong,plain]);
for(let row of [ave,casello,unverified,wrong,plain]){
 assert.equal((await map.movementPlace(row))?.city,expected.get(row),row.desc);
 assert.equal(row.locationMapTest,undefined,'never write the archive');
}
console.log("PASS: Avezzano senza CAP e casello verificato a Mosciano Sant’Angelo; casi ambigui esclusi.");
