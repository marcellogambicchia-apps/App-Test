import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const block=html.match(/<script id="lanna-smart-trends">([\s\S]*?)<\/script>/)[1];
const accounts={a:[{date:'2025-01-02',amount:10},{date:'2025-02-02',amount:5}],b:[{date:'2025-01-02',amount:20},{date:'2026-01-02',amount:30}],empty:[]};
const seen=[];
const window={addEventListener(){},LannaPeriods:{parse(){return null;},dataset(q,id){seen.push(id);return {title:'Spese',financial:true,unit:'€',rows:id==='all'?Object.values(accounts).flat():accounts[id]||[]};},documentDate(d){return d;},billDate(b){return b.date;}}};
const document={readyState:'loading',addEventListener(){}};
const localStorage={getItem(k){return k.includes('payslip')?JSON.stringify([{period:'2025-01',net:100,fields:{tfr_accrued:123}}]):'[]';}};
new Function('window','document','localStorage',block)(window,document,localStorage);
const api=window.LannaSmartTrends,now=new Date(2026,11,13,12);
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++;}
for(const [id,total] of [['a',15],['b',50],['all',65],['empty',null],['deleted',null]]){
 const m=api.model('spese',now,id);eq(m.financial,true);eq(m.bankId,id);eq(m.summary[0]?.values[0]??null,total);
 const w=api.widget({periodSubject:'smart trend spese',bankId:id},{});eq(w.points.reduce((n,r)=>n+r.value,0),total??0);eq(seen.at(-1),id);
}
for(const id of ['a','b','all']){const m=api.model('tfr',now,id);eq(m.financial,undefined);eq(m.summary[0].values[0],123);}
const lines=html.split('\n');const chartCode=lines.filter(x=>/^(function (financialChartC|chartChoicesC|chartBankC)\()/.test(x)).join('\n');
const scope={choices:()=>[['a','A'],['b','B'],['empty','C'],['all','Totali conti']],scope:()=> 'a'};
const c=new Function('window',chartCode+';return {financialChartC,chartChoicesC,chartBankC}')({lannaBankChartScopeC:scope});
eq(c.chartBankC({domain:'expense',bankId:'empty'}),'empty');eq(c.chartBankC({domain:'income',bankId:'deleted'}),'deleted');eq(c.chartBankC({domain:'expense',bankId:'all'}),'all');eq(c.chartChoicesC({domain:'expense'}),scope.choices());eq(c.chartBankC({domain:'smartTrend',bankScoped:true,bankId:'b'}),'b');eq(c.chartChoicesC({domain:'smartTrend',bankScoped:false}),[]);
scope.choices=()=>[['a','A']];eq(c.chartBankC({domain:'expense',bankId:'all'}),'a');eq(c.chartBankC({domain:'expense',bankId:'deleted'}),'deleted');
console.log(checks+' controlli multibanca superati');
