import {readFileSync} from 'node:fs';
export async function testStability(html){
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++;};
 const openSource=html.match(/function open\(\)\{\n if\(isIOS\(\)\)return openNativeCompatibility\(\);[\s\S]*?\n\}\nfunction openNativeCompatibility/)[0].replace(/\nfunction openNativeCompatibility$/,'');
 function setup(){
  let timer,clears=0,closed=0,aborts=0,faults=0;
  const connection={close(){closed++},objectStoreNames:{contains:()=>true}};
  const request={result:connection,transaction:{abort(){aborts++}}};
  const indexedDB={open:()=>request};
  const open=new Function('window','indexedDB','setTimeout','clearTimeout','faultScreen','isIOS','DB','STORE','let db;'+openSource+';return open;')({indexedDB},indexedDB,fn=>{timer=fn;return 1},()=>{clears++},()=>{faults++},()=>false,'test','test');
  return {open,request,connection,timeout:()=>timer(),stats:()=>({clears,closed,aborts,faults})};
 }
 let s=setup(),p=s.open();s.request.onsuccess();await p;check(s.stats().clears===1,'success clears timer');s.connection.onversionchange();check(s.stats().closed===1&&s.stats().faults===1,'version change closes connection and protects UI');
 s=setup();p=s.open().catch(e=>e);s.timeout();check((await p).code==='lanna-open-timeout','timeout rejects');s.request.onupgradeneeded();check(s.stats().aborts===1,'late upgrade aborted');s.request.onsuccess();check(s.stats().closed===1,'late connection closed');
 s=setup();p=s.open().catch(e=>e);s.request.onblocked();check((await p).code==='lanna-writer-blocked','blocked rejects');check(s.stats().clears===1,'blocked clears timer');s.request.onsuccess();check(s.stats().closed===1,'blocked late connection closed');
 s=setup();p=s.open().catch(e=>e);s.request.error=Error('simulated');s.request.onerror();check((await p).message==='simulated'&&s.stats().clears===1,'open error rejects and clears timer');
 const getSource=html.match(/function get\(id=LIVE\)\{[^\n]+\}/)[0];
 function reader(){const req={result:{revision:7}},tx={objectStore:()=>({get:()=>req})};const get=new Function('db','STORE','LIVE',getSource+';return get;')({transaction:()=>tx},'test','live');return {req,tx,get};}
 let r=reader();p=r.get();r.tx.oncomplete();check((await p).revision===7,'read resolves on complete');
 r=reader();p=r.get().catch(e=>e);r.tx.onabort();check((await p).message==='Lettura archivio annullata','transaction abort rejects');
 r=reader();p=r.get().catch(e=>e);r.req.onerror();check((await p).message==='Lettura archivio fallita','request error rejects');
 const diag=html.match(/var diagnosticEntries=\[\];[\s\S]*?window\.addEventListener\('unhandledrejection',unexpected\);/)[0];
 const handlers={},pending=[];const document={readyState:'loading',body:null,getElementById:()=>null,addEventListener:(name,fn)=>pending.push(fn)};
 const location=new URL('https://example.test/App-Test/index.html');
 const api=new Function('window','document','location','URL',diag+';return {entries:diagnosticEntries,diagnosticName,diagnosticFile};')({addEventListener:(name,fn)=>handlers[name]=fn},document,location,URL);
 const event={type:'error',error:new TypeError('saldo 999999, Mario Rossi'),message:'IBAN privato',filename:location.href+'?private=123',lineno:42,colno:2};
 handlers.error(event);handlers.error(event);check(api.entries.length===1&&api.entries[0].ripetizioni===2,'duplicate diagnostics grouped');check(pending.length===1,'only one pending display');
 check(api.entries[0].nome==='TypeError'&&api.entries[0].file==='index.html','technical source recorded');
 check(!/999999|Mario Rossi|IBAN privato|private=123/.test(JSON.stringify(api.entries)),'no raw error content');
 handlers.unhandledrejection({type:'unhandledrejection',reason:'private account number'});check(api.entries.length===2&&!JSON.stringify(api.entries).includes('private account number'),'rejection without private data');
 for(let i=0;i<15;i++)handlers.error({...event,lineno:i+100});check(api.entries.length===10,'bounded log');
 check(html.includes("catch(error){console.error('Lanna UI startup',error);faultScreen("),'startup exception protection installed');
 check(html.includes(':not(#lannaWebPinGate):not(#lannaDebugNotice)'),'startup diagnostic visible without unlocking archive');
 return n;
}
console.log('Stabilità JavaScript: '+await testStability(readFileSync(new URL('../index.html',import.meta.url),'utf8'))+' controlli superati.');
