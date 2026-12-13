import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const block=html.match(/<script id="lanna-smart-trends">([\s\S]*?)<\/script>/)[1];
const oldAggregate="function aggregate(rows,m){if(!rows.length)return null;if(m.mode==='latest'){const ordered=rows.slice().sort((a,b)=>b.date.localeCompare(a.date));const last=ordered.filter(x=>x.date===ordered[0].date);return last.some(x=>x.amount!==last[0].amount)?null:last[0].amount;}if(m.mode==='weighted'){const a=rows.filter(r=>finite(r.weight)&&r.weight>0);return a.length?a.reduce((s,r)=>s+r.amount*r.weight,0)/a.reduce((s,r)=>s+r.weight,0):null;}return Math.round(rows.reduce((s,r)=>s+r.amount,0)*100)/100;}";
const oldSeries="series=p.ys.map(y=>({name:y,values:labels.map((_,i)=>aggregate(primary.rows.filter(r=>r.date.startsWith(y+'-'+String(i+1).padStart(2,'0'))),primary))}));";
const newSeries="const buckets=by(primary.rows,7);series=p.ys.map(y=>({name:y,values:labels.map((_,i)=>aggregate(buckets.get(y+'-'+String(i+1).padStart(2,'0'))||[],primary))}));";
const baseline=block.replace(/function aggregate\(rows,m\)\{[^\n]+/,oldAggregate).replace(newSeries,oldSeries);
let checks=0;
function check(a,b,label){assert.deepEqual(a,b,label);checks++;}
function make(code,rows,docs={}){
 const window={addEventListener(){},LannaPeriods:{parse(){return null;},dataset(){return {title:'Spese test',rows,unit:'€'};},documentDate(d){return d;},billDate(b){return b.date;}},LannaIntelligence:{normalize(q){return q==='carburante auto'?'benzina':q;}}};
 const document={readyState:'loading',addEventListener(){}};
 const localStorage={getItem(k){return JSON.stringify(docs[k]||[]);}};
 new Function('window','document','localStorage',code)(window,document,localStorage);
 return window.LannaSmartTrends;
}
const current=make(block,[]),previous=make(baseline,[]);
const now=new Date(2026,11,13,12);
for(const size of [0,1,2,12,100,10000]){
 const rows=Array.from({length:size},(_,i)=>({date:(2023+i%4)+'-'+String(1+(i*7)%12).padStart(2,'0')+'-'+String(1+i%27).padStart(2,'0'),amount:(i%31-15)*.37,weight:[null,0,-1,1,3.8,undefined][i%6]}));
 for(const list of [rows,rows.slice().reverse(),rows.concat([{date:'2026-12-01',amount:3,weight:2},{date:'2026-12-01',amount:4,weight:2}])]){
  for(const mode of ['sum','latest','weighted'])check(current.aggregate(list,{mode}),previous.aggregate(list,{mode}),'aggregate '+mode);
  const a=make(block,list),b=make(baseline,list);
  for(const q of ['spese','spese 2024','spese 2024 2025','spese 2025 2026','carburante auto','spese marzo 2025'])check(a.model(q,now),b.model(q,now),'model '+q);
 }
}
for(const q of ['Andamento luce 2026','Mostrami l’andamento stipendi 2025','Crea andamento gas','Trend spese','Grafico stipendio 2026','Andamento','Quanto ho speso?','Andamento dal 01/01/2025 al 31/12/2025'])check(current.parse(q),previous.parse(q),'parse '+q);
console.log(checks+' confronti P.I.A. superati');
