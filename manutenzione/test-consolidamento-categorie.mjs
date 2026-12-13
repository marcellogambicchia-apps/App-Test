import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const names=['fillCategoryEmojiSelect','syncExpenseCategoryOptions','syncIncomeCategoryOptions'];
const baseline=["function fillCategoryEmojiSelect(sel, initial) {\n    if (!sel) return;\n    var existing = Array.from(sel.options).map(function(o){return o.value;});\n    EXTRA_CATEGORY_EMOJIS.concat(initial ? [initial] : []).forEach(function(emoji){if(emoji && existing.indexOf(emoji)<0){var o=document.createElement('option');o.value=emoji;o.textContent=emoji;sel.appendChild(o);existing.push(emoji);}});\n    if(initial)sel.value=initial;\n  }","function syncExpenseCategoryOptions() {\n    var sel = document.getElementById('expCategory'); if (!sel) return;\n    var old = sel.value; sel.innerHTML = allCategories().map(function(c) { return '<option value=\"'+escapeHtml(c)+'\">'+categoryIcon(c)+' '+escapeHtml(categoryLabel(c))+'</option>'; }).join('');\n    if (allCategories().indexOf(old)>=0) sel.value=old;\n  }","function syncIncomeCategoryOptions() {\n    var sel=document.getElementById('monthlyIncomeCategory');if(!sel)return;\n    var old=sel.value;\n    sel.innerHTML=incomeCategories().map(function(c){return '<option value=\"'+escapeHtml(c)+'\">'+incomeIcon(c)+' '+escapeHtml(categoryLabel(c))+'</option>';}).join('');\n    if(incomeCategories().indexOf(old)>=0)sel.value=old;\n    if (document.getElementById('incomeDayGroup')) document.getElementById('incomeDayGroup').style.display=sel.value==='Stipendio'?'none':'block';\n  }"];
const current=names.map(n=>{const m=[...html.matchAll(new RegExp('function '+n+'\\([^\\n]*\\) \\{[\\s\\S]*?\\n  \\}','g'))];assert.equal(m.length,1);return m[0][0];});
const emojis=['🏷️','💰','💰','🚗','🍕',''];
function run(source,kind,fixture){
  const calls={categories:0,day:0};
  const sel={options:fixture.options.map(value=>({value,textContent:value})),value:fixture.value,appendChild(o){this.options.push(o);}};
  Object.defineProperty(sel,'innerHTML',{set(v){this.markup=v;this.value=fixture.categories[0]||'';}});
  const day=fixture.day?{style:{}}:null;
  const document={createElement(){return {};},getElementById(id){if(id==='incomeDayGroup'){calls.day++;return day;}return fixture.present?sel:null;}};
  const categories=()=>{calls.categories++;return fixture.categories.slice();};
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const fn=new Function('document','EXTRA_CATEGORY_EMOJIS','allCategories','incomeCategories','escapeHtml','categoryIcon','incomeIcon','categoryLabel','return ('+source+');')(document,emojis,categories,categories,esc,()=> '🏷️',()=> '💰',x=>x);
  if(kind===0)fn(fixture.present?sel:null,fixture.initial);else fn();
  return {result:{options:sel.options,value:sel.value,markup:sel.markup,display:day?.style.display},calls};
}
let cases=0;
for(let kind=0;kind<3;kind++){
 for(const present of [true,false])for(const day of [true,false])for(const value of ['Stipendio','Altro','Non presente',''])for(const initial of ['','💰','🆕'])for(const categories of [[],['Stipendio','Altro'],['Altro','A<&"','Stipendio'],Array.from({length:1000},(_,i)=>'Cat '+i)]){
  const fixture={present,day,value,initial,categories,options:['🏷️','💰']};
  const a=run(baseline[kind],kind,fixture),b=run(current[kind],kind,fixture);
  assert.deepEqual(b.result,a.result);
  if(kind!==0&&present){assert.equal(a.calls.categories,2);assert.equal(b.calls.categories,1);}
  if(kind===2&&present){assert.equal(b.calls.day,1);}
  cases++;
 }
}
console.log(cases+' casi di equivalenza categorie superati; scansioni categorie 2 → 1 per menu.');
