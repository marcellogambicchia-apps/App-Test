import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const js=p=>readFileSync(new URL('../assets/'+p,import.meta.url),'utf8');
class El {
 constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.value='';this.open=true;this.isConnected=true;}
 append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
 prepend(...nodes){for(const node of nodes)node.parentElement=this;this.children.unshift(...nodes);}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 addEventListener(ev,fn){(this.handlers[ev]||=[]).push(fn);}
 dispatch(ev){for(const fn of this.handlers[ev]||[])fn({});}
 setAttribute(){}
}
const box={document:{createElement:t=>new El(t)},setTimeout,clearTimeout,fetch:()=>{throw Error('no online fetch');}};
runInNewContext(js('lanna-world-place-index.js')+'\n'+js('lanna-spending-map.js'),box);
const map=box.LannaSpendingMap;
const merchant='DISTRIBUTORE CASTELLO DI C IT — CONTACTLESS CHIP Visa';
const draft=map.onlineLookupDraft(merchant);
assert.equal(draft.area,'Castello di Cisterna, Italia');
const automatic=await map.movementPlace({desc:merchant,category:'Trasporti'});
assert.equal(automatic?.city,'Castello di Cisterna','the online area already inferred is used on the map');
const old=await map.movementPlace({desc:'DISTRIBUTORE',locationMapTest:{source:'label',name:'Acerra'},category:'Trasporti'});
assert.equal(old?.city,'Acerra','recover previously saved label without a point');
const setup=(desc,original)=>{
 const host=new El('div'),raw=new El('input'),date=new El('input');raw.value=desc;date.value='2026-07-06';
 const field=map.field(host,{desc:raw,date,original});
 const find=(n,match)=>match(n)?n:n.children.map(c=>find(c,match)).find(Boolean);
 const city=find(host,n=>n.tagName==='label'&&n.textContent==='Comune (facoltativo)').children[0];
 return [field,city];
};
const [prefilled,area]=setup(merchant);
assert.equal(area.value,draft.area);
assert.equal(prefilled.value().place?.source,'city','save the prefilled municipality as a point');
const [manual,city]=setup('DISTRIBUTORE');city.value='Acerra, Italia';city.dispatch('input');
const saved=manual.value().place;assert.equal(saved.source,'city');assert.equal(saved.name,'Acerra, Italia');
const mapped=await map.movementPlace({desc:'DISTRIBUTORE',category:'Trasporti',locationMapTest:saved});assert.equal(mapped.country,'IT');assert.equal(mapped.city,'Acerra');
const [precise,other]=setup('DISTRIBUTORE',{source:'coordinates',name:'Punto confermato',lat:40,lng:14});
other.value='Acerra, Italia';other.dispatch('input');assert.equal(precise.value().place.source,'coordinates');
const [unknown,unknownCity]=setup('DISTRIBUTORE');unknownCity.value='Città inesistente';unknownCity.dispatch('input');assert.ok(unknown.value().error);
const countryOnly=await map.movementPlace({desc:'DISTRIBUTORE IT — CONTACTLESS CHIP Visa'});assert.equal(countryOnly.precision,'country');
console.log('PASS: Comune precompilato e digitato, mappe e dati esistenti, nessuna ricerca online.');
