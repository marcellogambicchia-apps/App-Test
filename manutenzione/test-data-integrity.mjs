import {readFileSync} from 'node:fs';
export async function testDataIntegrity(html){
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++;};
 const validation=html.match(/function valid\(keys\)\{[\s\S]*?function validArchiveRevision\(value\)\{[^\n]+\}/)[0];
 const {valid,validArchiveRevision}=new Function('MAIN',validation+';return {valid,validArchiveRevision};')('main');
 const main={monthly:{},expenses:[],bankIncomeEntries:[],banksC:[]};
 check(valid({main:JSON.stringify(main)}),'valid archive');
 for(const bad of [{...main,monthly:null},{...main,monthly:[]},{...main,expenses:{}},{...main,bankIncomeEntries:{}},{...main,banksC:'bad'},{...main,events:null},{...main,syncDeletedV5:{}}])check(!valid({main:JSON.stringify(bad)}),'corrupt shape rejected');
 check(!valid({main:'{'})&&!valid({}),'invalid JSON and missing main rejected');
 check(valid({main:JSON.stringify({monthly:{},expenses:[]})}),'legacy optional keys allowed');
 for(const bad of [-1,0.5,NaN,Infinity,'2',Number.MAX_SAFE_INTEGER])check(!validArchiveRevision(bad),'invalid revision');
 check(validArchiveRevision(0)&&validArchiveRevision(42),'valid revisions');
 const restore=html.match(/function restoreCache\(keys\)\{[\s\S]*?\n\}\nfunction status/)[0].replace(/\nfunction status$/,'');
 function setup(initial,quota,failSet=()=>false,silent=false){
  const values=new Map(Object.entries(initial));let faults=0;
  const store={getItem:k=>values.has(k)?values.get(k):null};
  const snapshot=()=>Object.fromEntries(values);
  const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
  function set(k,v){if(failSet(k,v)){if(silent)return;throw Object.assign(Error('write failed'),{name:'QuotaExceededError'});}const total=[...values].filter(([key])=>key!==k).reduce((a,[,x])=>a+x.length,0)+v.length;if(total>quota)throw Object.assign(Error('quota'),{name:'QuotaExceededError'});values.set(k,v);}
  const fn=new Function('localStorage','localSnapshot','same','nativeSet','nativeRemove','faultScreen',restore+';return restoreCache;')(store,snapshot,same,set,k=>values.delete(k),()=>faults++);
  return {fn,snapshot,same,faults:()=>faults};
 }
 let s=setup({a:'1111',b:'22'},6);s.fn({a:'11',b:'2222'});check(s.same(s.snapshot(),{a:'11',b:'2222'}),'same footprint restored');
 s=setup({a:'11',b:'2222'},6);s.fn({a:'1111',b:'22'});check(s.same(s.snapshot(),{a:'1111',b:'22'}),'quota-neutral redistribution');
 s=setup({a:'old',b:'old'},6);try{s.fn({a:'new',b:'toolong'});throw Error('expected failure')}catch(e){check(e.name==='QuotaExceededError','quota failure propagated');}
 check(s.same(s.snapshot(),{a:'old',b:'old'})&&s.faults()===0,'old cache recovered exactly');
 s=setup({a:'old'},100,(k,v)=>v==='new',true);try{s.fn({a:'new'});throw Error('expected failure')}catch(e){check(e.message==='Copia locale non verificata','silent failure detected');}check(s.snapshot().a==='old','silent failure rolled back');
 s=setup({a:'old'},100,()=>true);try{s.fn({a:'new'});throw Error('expected failure')}catch(e){check(e.code==='lanna-cache-rollback','failed rollback escalated');}check(s.faults()===1,'write protection invoked');
 const put=html.match(/function put\(keys,revision,id=LIVE\)\{[\s\S]*?\n\}\nfunction putNativeCompatibility/)[0].replace(/\nfunction putNativeCompatibility$/,'');
 function writer(mode){
  const record={schema:2,revision:1,keys:{a:'x'}},old={result:record},journal={result:null};let write,aborts=0;
  const tx={objectStore:()=>({get:k=>k==='live'?old:journal,put:v=>{if(mode==='throw')throw Error('put failed');write={record:v};return write}}),abort(){aborts++;this.onabort();}};
  const fn=new Function('isIOS','LIVE','STORE','WEB_SYNC_JOURNAL','db','expected','same', 'let webExpected=expected;'+put+';return put;')(()=>false,'live','store','journal',{transaction:()=>tx},record,(a,b)=>JSON.stringify(a)===JSON.stringify(b));
  return {fn,tx,journal,old,write:()=>write,aborts:()=>aborts};
 }
 let q=writer('throw'),p=q.fn({a:'y'},2).catch(e=>e);q.journal.onsuccess();check((await p).message==='put failed'&&q.aborts()===1,'sync put exception aborts');
 q=writer('ok');p=q.fn({a:'y'},2).catch(e=>e);q.journal.onsuccess();q.write().error=Error('quota write');q.write().onerror();q.tx.onabort();check((await p).message==='quota write','request error preserved');
 q=writer('ok');p=q.fn({a:'y'},2);q.journal.onsuccess();q.tx.oncomplete();await p;check(q.write().record.revision===2,'commit completed');
 q=writer('ok');p=q.fn({a:'y'},2).catch(e=>e);q.old.result={schema:2,revision:2,keys:{a:'z'}};q.journal.onsuccess();check((await p).code==='lanna-writer-stale','stale writer blocked');
 check(html.includes("if(localStorage.getItem(REV)!==String(rev+1))throw Error('Revisione del lotto non verificata')"),'batch revision checked');
 return n;
}
console.log('Integrità dati: '+await testDataIntegrity(readFileSync(new URL('../index.html',import.meta.url),'utf8'))+' controlli superati.');
