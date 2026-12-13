import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const reference="function universalPlan(documents,bankId=''){\n    var keys=new Map();\n    function register(row,type){\n      movementKeys(row,type).forEach(function(key){if((key.startsWith('salary|')||sameDuplicateBankC(row.bankId,bankId))&&!keys.has(key))keys.set(key,row);});\n    }\n    state.expenses.forEach(function(row){register(row,'expense');});\n    state.bankIncomeEntries.forEach(function(row){register(row,'income');});\n    (state.paySalaryKeys||[]).forEach(function(key){if(!keys.has(key))keys.set(key,null);});\n    var plan=[];\n    var knownDocuments=new Map(universalArray(universalBillsKey).filter(Boolean).map(function(b){return [window.LannaTelecom.signature(b),b];}));\n    // Prima i movimenti degli estratti: le schede si possono collegare anche a quelli del lotto.\n    documents.slice().sort(function(a,b){return Number(!!(a.bill||a.pay))-Number(!!(b.bill||b.pay));}).forEach(function(doc){\n      doc.rows.forEach(function(row){\n        if(doc.newDocument){\n          var signature=window.LannaTelecom.signature(doc.bill),oldDoc=knownDocuments.get(signature);\n          var linked=oldDoc?.linkedMovement||null;\n          if(doc.documentOnly){\n            // Una fattura non pagata non crea un'uscita. Conserva un eventuale collegamento già noto.\n            if(!linked&&row.amount>0&&row.date){\n              var candidates=state.expenses.filter(function(x){return sameDuplicateBankC(x.bankId,bankId)&&x.date===row.date&&Math.round(x.amount*100)===Math.round(row.amount*100)&&window.Lanna91.normalize(x.desc).includes(window.Lanna91.normalize(doc.bill.provider));});\n              if(candidates.length===1)linked=candidates[0];\n            }\n            plan.push({doc:doc,row:row,duplicate:!!oldDoc,previous:linked,documentOnly:true});\n            if(!oldDoc)knownDocuments.set(signature,doc.bill);\n            return;\n          }\n          if(oldDoc&&(linked||oldDoc.newPendingMovement)){\n            plan.push({doc:doc,row:row,duplicate:true,previous:linked,invoiceDuplicate:true});return;\n          }\n          knownDocuments.set(signature,Object.assign({},doc.bill,{newPendingMovement:true}));\n        }\n        var aliases=movementKeys(row,row.type);\n        var key=aliases.find(function(key){return keys.has(key);});\n        var previous=key?keys.get(key):null;\n        if(doc.newDocument&&previous&&!window.Lanna91.normalize(previous.desc).includes(window.Lanna91.normalize(doc.bill.provider))){previous=null;}\n        if(!key&&doc.bill&&!doc.newDocument){\n          var same=window.Lanna91.findBillMatches(doc.bill).filter(x=>sameDuplicateBankC(x.bankId,bankId));\n          if(same.length===1&&Math.round(same[0].amount*100)===Math.round(row.amount*100)&&(!universalIso(doc.bill.fields.debitDate)||same[0].date===row.date)){\n            previous=same[0];key='bill-linked';\n          }\n        }\n        if(!key&&row.type==='income'&&salaryKeyFor(row)){\n          var y=row.date.slice(0,4),m=+row.date.slice(5,7)-1;\n          if(Math.round(Number(state.monthly[y]?.[m]||0)*100)===Math.round(row.amount*100)&&!state.bankIncomeEntries.some(function(x){return x.date?.slice(0,7)===row.date.slice(0,7);}))key='legacy-salary';\n        }\n        plan.push({doc:doc,row:row,duplicate:!!key,previous:previous});\n        if(!key)register(row,row.type);\n      });\n    });\n    return plan;\n  }";
async function run(html,reference){
 const extract=re=>{const m=html.match(re);if(!m)throw Error('Missing '+re);return m[0];};
 const money=extract(/window\.LannaMoney=Object\.freeze\(\(function\(\)\{[\s\S]*?\n\}\)\(\)\);/);
 const salaryDesc=extract(/function isSalaryDescription\(desc\) \{[\s\S]*?\n  \}/);
 const salary=extract(/function salaryKey\(date, amount\) \{[\s\S]*?\n  \}/);
 const salaryFor=extract(/function salaryKeyFor\(x\) \{[^\n]+\}/);
 const sameBank=extract(/function sameDuplicateBankC\(a,b\)\{[^\n]+\}/);
 const duplicate=extract(/function duplicateKey\(date, amount, type\) \{[\s\S]*?\n  \}/);
 const movement=extract(/function movementKeys\(x, type\) \{[\s\S]*?\n  \}/);
 const plan=extract(/function universalPlan\(documents,bankId=''\)\{[\s\S]*?\n  \}/);
 const context=money+'\n'+salaryDesc+'\n'+salary+'\n'+salaryFor+'\n'+sameBank+'\n'+duplicate+'\n'+movement;
 const make=src=>new Function('state','stored','documents','bankId','const window={LannaTelecom:{signature:b=>b.signature},Lanna91:{normalize:s=>String(s||"").toLowerCase(),findBillMatches:b=>state.expenses.filter(x=>x.desc===b.provider)}};const universalBillsKey="",universalArray=()=>stored,universalIso=x=>x||null;'+context+'\n'+src+'\nreturn universalPlan(documents,bankId);');
 const before=make(reference),after=make(plan);
 let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++;};
 for(const size of [0,1,100,10000]){
  const expenses=Array.from({length:size},(_,i)=>({date:'2025-'+String(1+i%12).padStart(2,'0')+'-27',amount:20+i%5,bankId:['A','B',''][i%3],desc:['Energia','Gas','Altro'][i%3]}));
  const bankIncomeEntries=Array.from({length:size},(_,i)=>({date:'2026-'+String(1+i%12).padStart(2,'0')+'-27',amount:100+i%7,category:i%2?'Stipendio':'Regalo',desc:'entrata',bankId:i%2?'A':'B'}));
  const state={expenses,bankIncomeEntries,paySalaryKeys:['salary|2026-03|9900'],monthly:{2026:Array(12).fill(100),2027:Array(12).fill(120)}};
  const stored=[{signature:'known',linkedMovement:expenses[0]||null}];
  const docs=[{rows:[{date:'2026-03-01',amount:99,type:'income',category:'Stipendio'},{date:'2027-01-27',amount:120,type:'income',category:'Stipendio'},{date:'2025-01-27',amount:20,type:'expense'},{date:'2025-01-27',amount:20,type:'expense'}]},
    ...Array.from({length:24},(_,i)=>({newDocument:true,documentOnly:true,bill:{signature:i===0?'known':'bill'+i,provider:['Energia','Gas','Altro'][i%3]},rows:[{date:'2025-'+String(1+i%12).padStart(2,'0')+'-27',amount:20+i%5,type:'expense'}]})),
    {newDocument:true,bill:{signature:'paid',provider:'Energia'},rows:[{date:'2025-01-27',amount:20,type:'expense'}]},
    {newDocument:true,bill:{signature:'paid',provider:'Energia'},rows:[{date:'2025-01-27',amount:20,type:'expense'}]},
    {bill:{signature:'legacy',provider:'Gas',fields:{debitDate:'2025-02-27'}},rows:[{date:'2025-02-27',amount:21,type:'expense'}]}];
  for(const bank of ['','A','B','C']){
   const snapshot=JSON.stringify({state,stored,docs});
   check(JSON.stringify(before(state,stored,docs,bank))===JSON.stringify(after(state,stored,docs,bank)),'plan equivalence '+size+' '+bank);
   check(JSON.stringify({state,stored,docs})===snapshot,'read only');
  }
  state.bankIncomeEntries.push({date:'2027-01-05',amount:1,category:'Regalo'});
  check(JSON.stringify(before(state,stored,docs,'A'))===JSON.stringify(after(state,stored,docs,'A')),'fresh after archive change');
 }
 const source=html.match(/\/\/ OCR-LIBRARY-START([\s\S]*?)\/\/ OCR-LIBRARY-END/)[1];
 let scripts=[],timers=new Map(),seq=0,api,success=0,errors=0,receipt=0;
 const document={createElement(){return {remove(){this.removed=true;}};},head:{appendChild(s){scripts.push(s);}},getElementById(){return null;}};
 const window={lannaChatReceipt(){receipt++;}};
 const load=new Function('document','window','setTimeout','clearTimeout','let Tesseract;'+source+';return {load:loadOcrLibrary,ready(){Tesseract={};}};')(document,window,fn=>{timers.set(++seq,fn);return seq;},id=>timers.delete(id));
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
 const ok=()=>success++,fail=()=>errors++;
 load.load(ok,fail);load.load(ok,fail);check(scripts.length===1,'concurrent OCR requests');scripts[0].onerror();await flush();
 check(errors===2&&success===0&&scripts[0].removed&&timers.size===0,'failure fanout');
 load.load(ok);scripts[1].onload();await flush();check(receipt===1,'missing API failure');
 load.load(ok,fail);[...timers.values()][0]();await flush();check(errors===3&&scripts[2].removed,'timeout retry');
 load.load(ok,fail);load.load(ok,fail);load.ready();scripts[3].onload();await flush();check(success===2&&scripts.length===4,'retry success fanout');
 load.load(ok,fail);check(success===3&&scripts.length===4,'already loaded');
 return n;
}
console.log('Importazione: '+await run(html,reference)+' controlli superati.');
