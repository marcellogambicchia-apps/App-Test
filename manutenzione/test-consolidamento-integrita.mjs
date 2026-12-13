import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const validation=html.match(/function valid\(keys\)\{[\s\S]*?function validArchiveRevision\(value\)\{[^\n]+\}/)[0];
const recovery=html.slice(html.indexOf('function webRestoreRecoverableR8('),html.indexOf('async function restoreWebR8('));
const same=html.split('\n').find(l=>l.startsWith('function same(a,b)'));
const api=new Function('MAIN',validation+'\n'+same+'\n'+recovery+';return webRestoreRecoverableR8')('main');
const old={main:JSON.stringify({monthly:{},expenses:[]}),a:'old',b:'old'},next={main:JSON.stringify({monthly:{},expenses:[{date:'2025-01-01',amount:3}]}),a:'new',c:'new'};
const cp={kind:'web-restore-r8',schema:2,revision:4,targetRevision:5,keys:old},live={schema:2,revision:5,keys:next};
eq(api(old,4,live,cp),true);eq(api(next,5,live,cp),true);eq(api({a:'new',b:'old'},4,live,cp),true);eq(api({},4,live,cp),true);
eq(api({...old,a:'unknown'},4,live,cp),false);eq(api(old,6,live,cp),false);eq(api(old,5,live,cp),false);eq(api(old,4,{...live,revision:6},cp),false);eq(api(old,4,live,{...cp,targetRevision:6}),false);
const put=html.match(/function put\(keys,revision,id=LIVE\)\{[\s\S]*?\n\}\nfunction putNativeCompatibility/)[0].replace(/\nfunction putNativeCompatibility$/,'');
function fixture(existing=null,stale=false){
 const current={schema:2,revision:4,keys:old},req={live:{result:stale?{...current,revision:5}:current},checkpoint:{result:existing},journal:{result:null}},writes=[];
 const tx={objectStore:()=>({get:k=>req[k],put:r=>{writes.push(r);return {};}}),abort(){this.onabort();}};
 const putFn=new Function('isIOS','LIVE','STORE','WEB_SYNC_JOURNAL','CHECKPOINT','db','expected','same','let webExpected=expected;'+put+';return put;')(()=>false,'live','store','journal','checkpoint',{transaction:()=>tx},current,(a,b)=>JSON.stringify(a)===JSON.stringify(b));
 return {putFn,tx,req,writes};
}
let f=fixture(),p=f.putFn(next,5,'live',{keys:old,revision:4});f.req.journal.onsuccess();eq(f.writes.map(r=>r.id),['checkpoint','live']);eq(f.writes[0].keys,old);eq(f.writes[1].keys,next);f.tx.oncomplete();await p;checks++;
for(const [existing,stale] of [[{},false],[null,true]]){f=fixture(existing,stale);p=f.putFn(next,5,'live',{keys:old,revision:4}).catch(e=>e);f.req.journal.onsuccess();eq((await p) instanceof Error,true);eq(f.writes.length,0);}
const validate=html.slice(html.indexOf('function validateImportKeys(keys)'),html.indexOf('function snapshot(){',html.indexOf('function validateImportKeys(keys)')));
const v=new Function('MAIN','validateKeys','obj','window',validate+';return validateImportKeys')('main',()=>true,x=>x!==null&&typeof x==='object'&&!Array.isArray(x),{});
const data={main:JSON.stringify({expenses:[],bankIncomeEntries:[],banksC:[{balanceC:{date:'2025-01-01',cents:100,snapshot:{'-10':2}}}]}),lanna_intelligence_learning_v1:'{"paga":"stipendio"}',lamiabp_utility_details_v1:'[{"provider":"test"}]'};
eq(v(data),data);for(const [k,value] of [['lanna_intelligence_learning_v1','[]'],['lanna_intelligence_learning_v1','{"x":4}'],['lamiabp_utility_details_v1','{'],['lamiabp_payslip_details_v1','[null]'],['main',JSON.stringify({expenses:[],banksC:[{balanceC:{date:'2025-02-30',cents:100}}]})]]){let error=false;try{v({...data,[k]:value});}catch(_){error=true;}eq(error,true);}
const balance=html.split('\n').find(l=>l.startsWith('  function bankBalanceC(b,'));
const getBalance=new Function('bankTodayC','bankDateValidC','bankDatedC','bankSnapshotC',balance+';return bankBalanceC')(()=> '2026-01-01',()=>true,()=>[{date:'2025-02-01',cents:Number.MAX_SAFE_INTEGER},{date:'2025-03-01',cents:-Number.MAX_SAFE_INTEGER}],()=>({'100':2}));
eq(getBalance({id:'a',balanceC:{date:'2025-01-01',cents:100,snapshot:{100:1}}}),200);
eq(getBalance({id:'a',balanceC:{date:'2025-01-01',cents:100,snapshot:{100:1.5}}}),null);
eq(getBalance({id:'a',balanceC:{date:'2025-01-01',cents:Number.MAX_SAFE_INTEGER,snapshot:{100:1}}}),null);
eq(html.includes("if(fault||restoring||resetting)throw Error('Salvataggio precedente non verificato')"),true);
eq(html.includes('actual.length!==shown.length'),true);
eq(html.includes('var next=JSON.parse(JSON.stringify(state)),oldDocs=universalUndoDocs()'),true);
console.log(checks+' controlli integrità, ripristino e saldi superati');
