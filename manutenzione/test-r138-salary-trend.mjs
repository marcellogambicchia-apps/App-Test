import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const window={addEventListener(){}};
const storage=new Map();
const context={window,localStorage:{getItem:k=>storage.get(k)??null},document:{addEventListener(){},getElementById(){return null;},querySelector(){return null;},querySelectorAll(){return [];}},setTimeout(){}};
for(const marker of ['window.LannaPeriods = {parse: periodRule','W.LannaSmartTrends=Object.freeze']){
  const code=scripts.find(s=>s.includes(marker));assert.ok(code,marker);runInNewContext(code,context);
}
const credit=(date,amount,bankId='a',category='Stipendio')=>({date,amount,bankId,category});
const doc=(period,net,gross=net*2)=>({period,net,fields:{total_earnings:gross}});
const set=(bankIncomeEntries,payslips)=>{storage.set('lamiabp_pro_data_v1',JSON.stringify({bankIncomeEntries}));storage.set('lamiabp_payslip_details_v1',JSON.stringify(payslips));};
const trend=(query,bank='all')=>window.LannaSmartTrends.model(window.LannaSmartTrends.parse(query),new Date('2026-12-13T16:00:00Z'),bank);
const total=m=>m.summary.find(r=>r.label===m.primary)?.values[0];
const close=(check,expected,label)=>assert.equal(total(check),expected,label);

set([credit('2026-01-27',1200),credit('2026-02-27',1500,'b'),credit('2026-01-25',600,'a','Rimborsi'),credit('2025-01-27',1700)], [doc('2026-01',1200),doc('2026-01',1200),doc('2026-03',1300)]);
const all=trend('Andamento stipendio 2026');
close(all,4000,'combine January bank/payslip once, February bank and March unmatched payslip');
assert.equal(all.financial,true);
assert.equal(all.series[0].values[0],1200);
assert.equal(all.series[0].values[1],1500);
assert.equal(all.series[0].values[2],1300);
assert.equal(all.summary.find(r=>r.label==='Totale competenze').values[0],5000);
close(trend('Andamento stipendio 2026','a'),1200,'unassigned payslips and bank b are excluded for bank a');
close(trend('Andamento stipendio 2026','b'),1500,'bank b separately');
close(trend('Andamento entrate stipendio 2026'),2700,'explicit bank-only request');
close(trend('Andamento cedolini 2026'),2500,'explicit payslip-only request');
close(trend('Andamento stipendio lordo 2026'),5000,'explicit technical request');

set([credit('2026-01-27',100),credit('2026-01-28',100)], [doc('2026-01',100),doc('2026-02',100)]);
close(trend('Andamento stipendio 2026'),300,'dedup does not erase distinct bank credits of same amount or unmatched document from another month');

set([], [doc('2026-03',700)]);
close(trend('Andamento stipendio 2026'),700,'document-only archive');
set([credit('2026-04-27',800)], []);
close(trend('Andamento stipendio 2026'),800,'bank-only archive');
console.log('Andamento stipendio: unione, dedup, banca, periodo e richieste esplicite PASS');
