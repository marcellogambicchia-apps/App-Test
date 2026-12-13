import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const parse=new Function(html.split('\n').find(l=>l.trimStart().startsWith('function bankQueryR6('))+';return bankQueryR6')();
const choices=[['a','Intesa Sanpaolo'],['b','UniCredit'],['c','Banca Ètica'],['d','Intesa'],['all','Totali conti']];
for(const [q,id,clean] of [
 ['Grafico spese 2025 su Intesa Sanpaolo','a','grafico spese 2025'],
 ['Quanto ho speso con UniCredit nel 2026?','b','quanto ho speso nel 2026'],
 ['Andamento uscite per Banca Ètica','c','andamento uscite'],
 ['E per banca Intesa','d','e'],
 ['Grafico entrate tutti i conti','all','grafico entrate'],
 ['Andamento banca ore',undefined,'andamento banca ore'],
 ['Grafico spese UniCredit','b','grafico spese'],
 ['Spese del conto UniCredit','b','spese'],
 ['Andamento spese per tutte le banche','all','andamento spese']
]){const r=parse(q,choices);eq(r.bankId,id);eq(r.query,clean);}
eq(!!parse('Grafico spese banca sconosciuta',choices).error,true);
eq(!!parse('Spese su UniCredit e su Intesa',choices).error,true);
eq(!!parse('Grafico spese su Intesa',choices.concat([['z','Intesa']])).error,true);
const start=html.indexOf('    function rowsFor(src,period,bank='),end=html.indexOf('    // Parser a discesa ricorsiva',start);
const calcStart=html.indexOf('    function calculate(',end),calcEnd=html.indexOf('    function series(w)',calcStart);
const state={bankIncomeEntries:[{bankId:'a',category:'Stipendio',date:'2025-01-27',amount:100},{bankId:'b',category:'Stipendio',date:'2025-01-27',amount:200}],monthly:{2025:[300]},expenses:[{bankId:'a',category:'Spesa',date:'2025-01-02',amount:20},{bankId:'b',category:'Spesa',date:'2025-01-03',amount:70}]};
const api=new Function('state','window','bankFindC','inPeriod','t','finite','stabilityMainCorrupt','webFamily','sources','sharedWebBankF742','config',html.slice(start,end)+html.slice(calcStart,calcEnd)+';return {rowsFor,evaluate}')(
 state,{LannaMoney:{add:(a,b)=>(Math.round(a*100)+Math.round(b*100))/100}},id=>['a','b','c'].includes(id),(d,p)=>p==='all'||d.startsWith(p),a=>a,Number.isFinite,false,'family',()=>[['income:Stipendio'],['expense:Spesa']],()=>null,()=>({widgets:[]}));
const op=(src,bankId,period='2025')=>({src,bankId,period,agg:'sum'});
const ev=(formula,a,b)=>api.evaluate({formula,operands:[a,b],percent:false}).v;
eq(ev('A',op('income:*','all')),300);eq(ev('A',op('income:*','a')),100);eq(ev('A',op('income:*','b')),200);
eq(ev('A-B',op('income:*','a'),op('expense:*','a')),80);eq(ev('A-B',op('income:*','b'),op('expense:*','b')),130);
eq(ev('A+B',op('expense:*','a'),op('expense:*','b')),90);
eq(ev('A-B',op('income:*','all'),op('expense:*','all')),210);
for(const id of ['c','deleted']){let failed=false;try{ev('A',op('expense:*',id));}catch(_){failed=true;}eq(failed,true);}
state.monthly[2025][0]=350;eq(ev('A',op('income:*','all')),350);eq(ev('A',op('income:*','a')),100);eq(ev('A',op('income:*','b')),200);
eq(html.includes('const wanted=new Map(c.widgets.filter(w=>w.visible!==false).map(w=>[w.id,JSON.parse(JSON.stringify(w))]));'),true);
console.log(checks+' controlli P.I.A. e formule multibanca superati');
