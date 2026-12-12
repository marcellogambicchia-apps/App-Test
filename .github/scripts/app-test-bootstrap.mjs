import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const stable=process.argv[2];
if(!stable)throw Error('Missing stable checkout');
const read=f=>fs.readFileSync(f,'utf8');
const write=(f,s)=>fs.writeFileSync(f,s);
const exact=(s,old,next)=>{if(s.split(old).length!==2)throw Error('Unexpected base: '+old.slice(0,100));return s.replace(old,next)};
const prefix='lanna-app-test-v1:';
const isolation=[
"(()=>{'use strict';",
"const store=window.localStorage,p=Storage.prototype,prefix='lanna-app-test-v1:';",
"const get=p.getItem,set=p.setItem,remove=p.removeItem,key=p.key,len=Object.getOwnPropertyDescriptor(p,'length');",
"const keys=()=>{const out=[];for(let i=0;i<len.get.call(store);i++){const k=key.call(store,i);if(k!==null&&k.startsWith(prefix))out.push(k);}return out;};",
"p.getItem=function(k){return get.call(this,this===store?prefix+String(k):k);};",
"p.setItem=function(k,v){return set.call(this,this===store?prefix+String(k):k,v);};",
"p.removeItem=function(k){return remove.call(this,this===store?prefix+String(k):k);};",
"p.key=function(i){if(this!==store)return key.call(this,i);const k=keys()[Number(i)>>>0];return k===undefined?null:k.slice(prefix.length);};",
"const clear=p.clear;p.clear=function(){if(this!==store)return clear.call(this);for(const k of keys())remove.call(store,k);};",
"Object.defineProperty(p,'length',{...len,get(){return this===store?keys().length:len.get.call(this);}});",
"window.addEventListener('storage',e=>{if(e.storageArea===store&&(e.key===null||!e.key.startsWith(prefix)))e.stopImmediatePropagation();},true);",
"window.LannaAppTestIsolated=true;",
"})();"
].join('\n');
// Verify the exact isolation implementation before copying any application files.
class Storage {
 constructor(){this.data=new Map();}
 get length(){return this.data.size}
 key(i){return [...this.data.keys()][i]??null}
 getItem(k){return this.data.get(String(k))??null}
 setItem(k,v){this.data.set(String(k),String(v))}
 removeItem(k){this.data.delete(String(k))}
 clear(){this.data.clear()}
}
const localStorage=new Storage(),sessionStorage=new Storage();
localStorage.setItem('lamiabp_pro_data_v1','stable-data');
localStorage.setItem('lanna_web_screen_lock_v1','stable-pin');
const rawGet=Storage.prototype.getItem;
const win={localStorage,addEventListener(){}};
vm.runInNewContext(isolation,{window:win,Storage});
assert.equal(localStorage.length,0);assert.equal(localStorage.getItem('lamiabp_pro_data_v1'),null);
localStorage.setItem('lamiabp_pro_data_v1','test-data');assert.equal(localStorage.length,1);
assert.equal(localStorage.key(0),'lamiabp_pro_data_v1');
assert.equal(rawGet.call(localStorage,'lamiabp_pro_data_v1'),'stable-data');
assert.equal(rawGet.call(localStorage,prefix+'lamiabp_pro_data_v1'),'test-data');
sessionStorage.setItem('x','session');assert.equal(sessionStorage.getItem('x'),'session');
localStorage.clear();assert.equal(localStorage.length,0);assert.equal(rawGet.call(localStorage,'lanna_web_screen_lock_v1'),'stable-pin');
const dirs=['assets','licenze','push','sounds28','vendor','manutenzione'];
for(const f of dirs){fs.rmSync(f,{recursive:true,force:true});fs.cpSync(path.join(stable,f),f,{recursive:true});}
for(const f of ['index.html','manifest.webmanifest','manifest.json','apple-touch-icon.png','icon-192.png','icon-512.png','lanna-intro.mp4','sw.js','OneSignalSDKWorker.js','_config.yml']){
 if(fs.existsSync(path.join(stable,f)))fs.copyFileSync(path.join(stable,f),f);
}
let html=read('index.html');
html=exact(html,'<head>','<head>\n<script id="lanna-app-test-storage">'+isolation+'</script>\n<script id="lanna-app-test-storage-guard">if(!window.LannaAppTestIsolated){document.open();document.write("<h1>App Test: archivio isolato non disponibile</h1>");document.close();}</script>');
html=html.replaceAll('LannaArchivioLocaleV1','LannaAppTestArchivioLocaleV1');
html=html.replaceAll('/Lanna/','/App-Test/');
html=html.replaceAll('1.1.4</','1.1.4T</').replaceAll('aria-label="1.1.4"','aria-label="1.1.4T"');
html=html.replaceAll('Lanna 1.0 – il tuo portafoglio smart','Lanna App Test 1.1.4T');
html=html.replaceAll('<meta name="apple-mobile-web-app-title" content="Lanna">','<meta name="apple-mobile-web-app-title" content="App Test">');
html=exact(html,'    manualIncomeDuplicateApproval = null;\n    if (!state.monthly[yr])','    const beforeSave=JSON.stringify(state), beforeYear=currentYear;\n    manualIncomeDuplicateApproval = null;\n    if (!state.monthly[yr])');
html=exact(html,'    if (!saveState()) return;\n    if (typeof window.lannaVoiceLearnAfterSave','    if (!saveState()) {state=JSON.parse(beforeSave);currentYear=beforeYear;return false;}\n    if (typeof window.lannaVoiceLearnAfterSave');
html=exact(html,'    state.expenses.push({ date: dt, category: cat, desc: desc, amount: val, duplicateConfirmed: existingSameExpense,','    const beforeSave=JSON.stringify(state), beforeYear=currentYear;\n    state.expenses.push({ date: dt, category: cat, desc: desc, amount: val, duplicateConfirmed: existingSameExpense,');
html=exact(html,"    if (!saveState()){if(receiptJob)window.LannaImportProgress.fail(receiptJob,'Scontrino non salvato.');return;}","    if (!saveState()){state=JSON.parse(beforeSave);currentYear=beforeYear;if(receiptJob)window.LannaImportProgress.fail(receiptJob,'Scontrino non salvato.');return false;}");
write('index.html',html);
for(const entry of fs.readdirSync('assets')){
 if(!/\.(?:mjs|js)$/.test(entry)||!/^lanna-/.test(entry))continue;
 const f='assets/'+entry;
 if(entry==='lanna-onesignal-id.js'){write(f,'// App Test: no production OneSignal ID.\nwindow.LannaOneSignalAppId = "";\n');continue;}
 let s=read(f);s=s.replaceAll('LannaArchivioLocaleV1','LannaAppTestArchivioLocaleV1').replaceAll('/Lanna/','/App-Test/');write(f,s);
}
const manifest=JSON.parse(read('manifest.webmanifest'));manifest.name='Lanna App Test';manifest.short_name='App Test';write('manifest.webmanifest',JSON.stringify(manifest,null,2)+'\n');write('manifest.json',read('manifest.webmanifest'));
let template=read('manutenzione/sw-template');
const notes={version:'1.1.4T',it:['Base Lanna 1.1.4. Archivio App Test separato.','Ripristino dello stato dopo errori di salvataggio manuale.','Notifiche remote disattivate in attesa di configurazione di prova.'],en:['Based on Lanna 1.1.4. Separate test archive.','Rollback of manual transactions after save errors.','Remote notifications disabled pending test configuration.']};
template=template.replace(/^\/\/ LANNA_RELEASE_NOTES .*$/m,'// LANNA_RELEASE_NOTES '+JSON.stringify(notes));write('manutenzione/sw-template',template);
write('PUBBLICAZIONE.md','# App Test — 1.1.4T\n\nBase: Lanna commit 87ab0bc85106c0acb0c08ae765fd2ba4185e4b2b. Pubblicazione esclusivamente su /App-Test/. Non importare dati reali: archivio test separato per chiavi e IndexedDB, quota browser condivisa. Nessuna iscrizione OneSignal di produzione. Non cancellare i dati del browser. Eseguire node manutenzione/aggiorna-cache.mjs --check prima del deploy. Il collaudo sui dispositivi resta necessario.\n');
assert.match(html,/class="lanna-header-version" aria-label="1\.1\.4T"/);
assert.ok(!html.includes("const DB='LannaArchivioLocaleV1'"));
assert.match(html,/var state\s*=/); // rollback assigns the mutable state object
assert.ok(!/\blocalStorage\s*\[/.test(html),'Direct localStorage access requires review');
assert.ok(!/Object\.keys\(\s*localStorage\s*\)/.test(html),'Unfiltered enumeration requires review');
execFileSync('node',['manutenzione/aggiorna-cache.mjs'],{stdio:'inherit'});
execFileSync('node',['manutenzione/aggiorna-cache.mjs','--check'],{stdio:'inherit'});
// Compile inline classic scripts, including deferred scripts, without running app code.
let count=0;
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
 const attrs=m[1],code=m[2];if(/\bsrc\s*=/.test(attrs)||!code.trim()||/type\s*=\s*["'](?:module|application\/(?:json|ld\+json))["']/i.test(attrs))continue;
 new vm.Script(code,{filename:'index-inline-'+(++count)+'.js'});
}
for(const f of fs.readdirSync('assets').filter(f=>/^lanna-.*\.(mjs|js)$/.test(f)))execFileSync('node',['--check','assets/'+f],{stdio:'inherit'});
execFileSync('node',['--check','sw.js'],{stdio:'inherit'});
console.log('Isolation regression, syntax checks and cache integrity passed; inline scripts:',count);
