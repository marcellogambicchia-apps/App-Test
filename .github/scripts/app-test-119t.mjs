import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
const exact=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Unexpected base: '+a.slice(0,160));return s.replace(a,b);};
let h=read('index.html');
const helper=String.raw`function mutateArchiveKey119(store,key,value,revisionKey,{set,remove,revision,onFault}){
 const old=store.getItem(key),oldRev=store.getItem(revisionKey);
 if(old===value)return false;
 const next=revision()+1;
 try{
  if(value===null)remove.call(store,key);else set.call(store,key,value);
  if(store.getItem(key)!==value)throw Error('Scrittura locale non verificata');
  set.call(store,revisionKey,String(next));
  if(store.getItem(revisionKey)!==String(next))throw Error('Revisione locale non verificata');
 }catch(error){
  try{
   if(store.getItem(key)!==old)remove.call(store,key);
   if(old!==null&&store.getItem(key)!==old)set.call(store,key,old);
   if(store.getItem(revisionKey)!==oldRev){
    if(oldRev===null)remove.call(store,revisionKey);else set.call(store,revisionKey,oldRev);
   }
   if(store.getItem(key)!==old||store.getItem(revisionKey)!==oldRev)throw Error('Ripristino locale non verificato');
  }catch(_){onFault('Scrittura locale interrotta: ripristino non verificato. Esporta le copie di emergenza.');}
  throw error;
 }
 return true;
}`;
h=exact(h,"function installMirror(){const oldSet=Storage.prototype.setItem,oldRemove=Storage.prototype.removeItem,oldClear=Storage.prototype.clear;",""+helper+"\nfunction installMirror(){const oldSet=Storage.prototype.setItem,oldRemove=Storage.prototype.removeItem,oldClear=Storage.prototype.clear;");
h=exact(h," Storage.prototype.setItem=function(k,v){if(this===localStorage&&match(String(k))){guardWrite();if(autonomous&&typeof k==='string'&&typeof v==='string'&&this.getItem(k)===v)return;}const result=oldSet.apply(this,arguments);if(this===localStorage&&match(String(k)))bump();return result};"," Storage.prototype.setItem=function(k,v){if(this===localStorage&&arguments.length>=2&&match(String(k))){guardWrite();if(mutateArchiveKey119(this,String(k),String(v),REV,{set:oldSet,remove:oldRemove,revision,onFault:faultScreen}))queue();return;}return oldSet.apply(this,arguments)};");
h=exact(h," Storage.prototype.removeItem=function(k){if(this===localStorage&&match(String(k))){guardWrite();if(autonomous&&typeof k==='string'&&this.getItem(k)===null)return;}const result=oldRemove.apply(this,arguments);if(this===localStorage&&match(String(k)))bump();return result};"," Storage.prototype.removeItem=function(k){if(this===localStorage&&arguments.length>=1&&match(String(k))){guardWrite();if(mutateArchiveKey119(this,String(k),null,REV,{set:oldSet,remove:oldRemove,revision,onFault:faultScreen}))queue();return;}return oldRemove.apply(this,arguments)};");
h=exact(h," Storage.prototype.clear=function(){const was=this===localStorage?Object.keys(localSnapshot()).length:0;if(this===localStorage)guardWrite();if(this===localStorage&&sqliteRaw!==null)throw Error(\"Azzeramento diretto non consentito\");const result=oldClear.apply(this,arguments);if(was)bump();return result};"," Storage.prototype.clear=function(){if(this===localStorage)throw Error('Azzeramento diretto non consentito: usa Backup e archivio.');return oldClear.apply(this,arguments)};");
h=exact(h,"function guardWrite(){if(switching||fault||resetting||siriSuspended)","function guardWrite(){if(switching||fault||resetting||restoring||siriSuspended)");
h=exact(h,"if(sqliteRaw!==null)faultScreen((autonomous?'Salvataggio SQLite non verificato: ':'Salvataggio SQLite/IndexedDB non verificato: ')+e.message);","faultScreen((sqliteRaw===null?'Salvataggio IndexedDB non verificato: ':autonomous?'Salvataggio SQLite non verificato: ':'Salvataggio SQLite/IndexedDB non verificato: ')+e.message);");
h=exact(h,"   if(quota||isIOS()||localStorage.getItem(SQLFLAG)==='1'||e?.code==='lanna-cache-hydration'||(typeof e?.code==='string'&&e.code.startsWith('lanna-writer-'))){\n    faultScreen(quota?'Spazio locale insufficiente per avviare Lanna in sicurezza. Esporta la copia di emergenza prima di liberare spazio.':'Avvio non verificato: '+e.message);return;\n   }","   faultScreen(quota?'Spazio locale insufficiente per avviare App Test in sicurezza. Esporta la copia di emergenza prima di liberare spazio.':'Avvio non verificato: '+e.message);return;");
h=exact(h,"window.LannaDBPrimary={flush,syncBoundary:","window.LannaDBPrimary={flush,protect:faultScreen,syncBoundary:");
h=exact(h,"catch(_){throw Error('ATTENZIONE: recupero incompleto. Conserva il backup originale.')}","catch(_){primary.protect?.('Ripristino non verificato. Conserva il backup originale ed esporta le copie di emergenza.');throw Error('ATTENZIONE: recupero incompleto. Conserva il backup originale.')}");
h=exact(h,"var pending=Object.create(null), last=0;","var pending=Object.create(null), last=0;\n window.LannaAppTestPendingRecovery=()=>Object.assign(Object.create(null),pending);");
h=exact(h,"for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);keys[k]=localStorage.getItem(k);}","for(const k of window.LannaAppTestStorageKeys()){keys[k]=localStorage.getItem(k);}");
h=exact(h,"beforeRestore:autonomousRecovery||checkpoint};","beforeRestore:autonomousRecovery||checkpoint,unsavedAttempts:window.LannaAppTestPendingRecovery?.()||{}};");
h=exact(h,"'Lanna-emergenza-195B.json'","'App-Test-emergenza-'+window.localCalendarDate()+'.json'");
h=exact(h,"if (!saveState()) {state=JSON.parse(beforeSave);currentYear=beforeYear;return false;}","if (!saveState()) {state=JSON.parse(beforeSave);currentYear=beforeYear;return false;}");
// Exercise the actual transactional helper with fault injection, including failure of revision after data write.
const ctx={};vm.createContext(ctx);vm.runInContext(helper,ctx);
function testStore({failAt=[],badRead=false}={}){
 const data=new Map([['main','original'],['rev','5']]);let operations=0,faults=0;
 const store={getItem:k=>data.get(k)??null};
 const mutate=fn=>function(k,v){operations++;if(failAt.includes(operations)){const e=Error('quota');e.name='QuotaExceededError';throw e;}fn(k,v);};
 const set=mutate((k,v)=>data.set(k,v)),remove=mutate(k=>data.delete(k));
 const options={set,remove,revision:()=>Number(store.getItem('rev')),onFault:()=>faults++};
 return {store,data,options,ops:()=>operations,faults:()=>faults};
}
let cases=0;
for(const value of ['replacement',null]){
 let f=testStore();assert.equal(ctx.mutateArchiveKey119(f.store,'main',value,'rev',f.options),true);assert.equal(f.store.getItem('main'),value);assert.equal(f.store.getItem('rev'),'6');cases++;
 for(const failAt of [[1],[2]]){
  f=testStore({failAt});assert.throws(()=>ctx.mutateArchiveKey119(f.store,'main',value,'rev',f.options));assert.equal(f.store.getItem('main'),'original');assert.equal(f.store.getItem('rev'),'5');assert.equal(f.faults(),0);cases++;
 }
}
let f=testStore({failAt:[2,3]});assert.throws(()=>ctx.mutateArchiveKey119(f.store,'main','replacement','rev',f.options));assert.equal(f.faults(),1);cases++;
f=testStore();assert.equal(ctx.mutateArchiveKey119(f.store,'main','original','rev',f.options),false);assert.equal(f.ops(),0);cases++;
assert.match(h,/protect:faultScreen/);assert.match(h,/unsavedAttempts:window.LannaAppTestPendingRecovery/);
h=h.replaceAll('1.1.8T','1.1.9T');
write('index.html',h);
let sw=read('manutenzione/sw-template');
const notes={version:'1.1.9T',it:['Scrittura e revisione locale con ripristino verificato in caso di errore.','Avvio protetto in caso di archivi discordanti o non leggibili.','Copie di emergenza con tentativi non salvati; blocco del reset diretto.'],en:['Local write and revision with verified rollback after failure.','Protected startup when archives disagree or are unreadable.','Emergency copies with unsaved attempts; direct reset blocked.']};
sw=sw.replace(/^\/\/ LANNA_RELEASE_NOTES .*$/m,'// LANNA_RELEASE_NOTES '+JSON.stringify(notes));write('manutenzione/sw-template',sw);
execFileSync('node',['manutenzione/aggiorna-cache.mjs'],{stdio:'inherit'});execFileSync('node',['manutenzione/aggiorna-cache.mjs','--check'],{stdio:'inherit'});
let count=0;for(const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/\bsrc\s*=/.test(m[1])||!m[2].trim()||/type\s*=\s*["'](?:module|application\/(?:json|ld\+json))["']/i.test(m[1]))continue;new vm.Script(m[2],{filename:'inline-'+(++count)+'.js'});}
for(const f of fs.readdirSync('assets').filter(f=>/^lanna-.*\.(mjs|js)$/.test(f)))execFileSync('node',['--check','assets/'+f],{stdio:'inherit'});
execFileSync('node',['--check','sw.js'],{stdio:'inherit'});
console.log('PASS: '+cases+' transactional fault-injection cases, '+count+' inline scripts, cache integrity.');
