import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const reference="function salaryTotalForYear(year,scope='all') {\n    const scoped=bankScopeDataC(scope);\n    var months = scoped.monthly[year] || makeZeroYear();\n    const buckets=incomeBucketsR105(scoped);\n    var total = 0;\n    for (var m = 0; m < 12; m++) {\n      var details = buckets.get(Number(year)+'|'+(m+1))||[];\n      var detailTotal = details.reduce(function(sum, e) { return window.LannaMoney.add(sum,e.amount); }, 0);\n      var salaryDetails = details.reduce(function(sum, e) {\n        return window.LannaMoney.add(sum,String(e.category || '').trim().toLowerCase() === 'stipendio' ? e.amount : 0);\n      }, 0);\n      var residual = Math.max(0,window.LannaMoney.subtract(months[m]||0,detailTotal));\n      var residualCategory = (scoped.monthlyIncomeCategories || {})[year + '-' + m] || 'Stipendio';\n      total=window.LannaMoney.sum([total,salaryDetails,residualCategory === 'Stipendio' ? residual : 0]);\n    }\n    return total;\n  }";
function run(html,reference){
 const extract=(re)=>{const m=html.match(re);if(!m)throw Error('Missing source: '+re);return m[0];};
 const money=extract(/window\.LannaMoney=Object\.freeze\(\(function\(\)\{[\s\S]*?\n\}\)\(\)\);/);
 const salaryDesc=extract(/function isSalaryDescription\(desc\) \{[\s\S]*?\n  \}/);
 const buckets=extract(/function incomeBucketsR105\(scoped\)\{[\s\S]*?\n  \}/);
 const helper=extract(/function salaryMonthTotalsR123\(rows,strict\)\{[\s\S]*?\n  \}/);
 const annual=extract(/function salaryTotalForYear\(year,scope='all'\) \{[\s\S]*?\n  \}/);
 // Use a closure for mutable synthetic scopes and per-render cache.
 const create=new Function('reference','const window={};let dashboardPassR105=null,scopes={};const bankScopeDataC=id=>scopes[id],makeZeroYear=()=>Array(12).fill(0);'+money+'\n'+salaryDesc+'\n'+buckets+'\n'+helper+'\n'+annual+'\n'+
 'const old=new Function("window","bankScopeDataC","makeZeroYear","incomeBucketsR105",reference+";return salaryTotalForYear;")(window,bankScopeDataC,makeZeroYear,incomeBucketsR105);return {annual:salaryTotalForYear,month:salaryMonthTotalsR123,reference:old,setPass(p){dashboardPassR105=p;},setScopes(s){scopes=s;},money:window.LannaMoney,desc:isSalaryDescription};');
 const api=create(reference);let n=0;
 const check=(v,m)=>{if(!v)throw Error(m);n++;};
 const pass=()=>({income:new Map(),salaryAnnual:new Map(),salaryStrict:new Map(),salaryLegacy:new Map()});
 const scope=rows=>{const monthly={},monthlyIncomeCategories={};for(const e of rows){const y=e.date.slice(0,4),m=Number(e.date.slice(5,7))-1;monthly[y]??=Array(12).fill(0);monthly[y][m]=api.money.add(monthly[y][m],e.amount);}monthly[2026]??=Array(12).fill(0);monthly[2026][0]=api.money.add(monthly[2026][0],123.45);monthlyIncomeCategories['2026-1']='Regalo';return {monthly,monthlyIncomeCategories,bankIncomeEntries:rows};};
 for(const size of [0,1,7,100,10000]){
  const rows=Array.from({length:size},(_,i)=>({date:String(2024+i%3)+'-'+String(1+i%12).padStart(2,'0')+'-27',bankId:i%2?'A':'B',category:['Stipendio',' stipendio ','Regalo','',null,'STIPENDIO'][i%6],desc:i%2?'cedolino':'altro',amount:[-1.235,0,10.125,'19.99',null,123.45][i%6]}));
  const scopes={all:scope(rows),A:scope(rows.filter(r=>r.bankId==='A')),B:scope(rows.filter(r=>r.bankId==='B'))};api.setScopes(scopes);
  const p=pass();api.setPass(p);
  for(const id of ['all','A','B'])for(const year of [2023,2024,2025,2026]){
   const expected=api.reference(year,id);check(api.annual(year,id)===expected,'annual '+size+' '+id+' '+year);check(api.annual(year,id)===expected,'cached annual');
  }
  for(const strict of [true,false]){
   const expected={total:rows.reduce((s,e)=>api.money.add(s,e.amount),0),salary:rows.reduce((s,e)=>api.money.add(s,(strict?String(e.category||'').trim().toLowerCase()==='stipendio':e.category==='Stipendio'||(!e.category&&api.desc(e.desc)))?e.amount:0),0)};
   check(JSON.stringify(api.month(rows,strict))===JSON.stringify(expected),'month classification');
   check(api.month(rows,strict)===api.month(rows,strict),'month cache identity');
  }
  check(p.salaryAnnual.size===3,'separate account caches');
  api.setPass(null);scopes.all.monthly[2026][0]=api.money.add(scopes.all.monthly[2026][0],1.11);
  check(api.annual(2026,'all')===api.reference(2026,'all'),'fresh outside pass');
  api.setPass(pass());check(api.annual(2026,'all')===api.reference(2026,'all'),'new pass');
 }
 return n;
}
console.log('Dashboard: '+run(html,reference)+' controlli superati.');
