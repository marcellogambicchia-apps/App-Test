import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
const exact=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Unexpected base: '+a.slice(0,160));return s.replace(a,b);};
let h=read('index.html');
const old=h;
h=exact(h," window.LannaAppTestIsolated=true;"," Object.defineProperty(window,'LannaAppTestStorageKeys',{value:()=>keys().map(k=>k.slice(prefix.length)),writable:false,configurable:false});\n window.LannaAppTestIsolated=true;");
h=exact(h," for(let i=0;i<localStorage.length;i++){\n  const key=localStorage.key(i);\n  if(key&&backupKey(key))keys[key]=localStorage.getItem(key);\n }"," for(const key of window.LannaAppTestStorageKeys()){\n  if(key&&backupKey(key))keys[key]=localStorage.getItem(key);\n }");
h=exact(h,"function localSnapshot(){const out={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&match(k))out[k]=localStorage.getItem(k)}return out}","function localSnapshot(){const out={};for(const k of window.LannaAppTestStorageKeys()){if(k&&match(k))out[k]=localStorage.getItem(k)}return out}");
h=exact(h," for(var i=0;i<localStorage.length;i++){var key=localStorage.key(i),value=localStorage.getItem(key)||'',n=bytes(key)+bytes(value);total+=n;count++;"," for(const key of window.LannaAppTestStorageKeys()){var value=localStorage.getItem(key)||'',n=bytes(key)+bytes(value);total+=n;count++;");
h=exact(h,"  function fmtEur(n) {\n    var val = toDisplayAmount(n);\n    try { return new Intl.NumberFormat(currencyLocale(), { style:'currency', currency:prefs.currency, useGrouping: true, minimumFractionDigits: val % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(val); }","  const currencyFormats118=new Map();\n  function fmtEur(n) {\n    var val = toDisplayAmount(n), locale=currencyLocale(), digits=val % 1 === 0 ? 0 : 2;\n    try {\n      const key=JSON.stringify([locale,prefs.currency,digits]);let format=currencyFormats118.get(key);\n      if(!format){format=new Intl.NumberFormat(locale,{style:'currency',currency:prefs.currency,useGrouping:true,minimumFractionDigits:digits,maximumFractionDigits:2});if(currencyFormats118.size>=16)currencyFormats118.clear();currencyFormats118.set(key,format);}\n      return format.format(val);\n    }");
h=exact(h,"function diagnosticText(){return 'Lanna 1.0\\n'+diagnosticEntries.map(function(x){return JSON.stringify(x,null,2);}).join('\\n\\n');}","function diagnosticText(){return 'Lanna App Test '+(document.querySelector('.lanna-header-version')?.getAttribute('aria-label')||'1.1.8T')+'\\n'+diagnosticEntries.map(function(x){return JSON.stringify(x,null,2);}).join('\\n\\n');}");
h=exact(h,'<meta name="walletpro-build" content="lanna-1.3.5-B-20261125">','<meta name="walletpro-build" content="lanna-app-test-1.1.8T">');
// Keep metadata before the first script, while retaining the isolated-storage startup gate.
const gate=h.match(/<script id="lanna-app-test-storage">[\s\S]*?<\/script>\n<script id="lanna-app-test-storage-guard">[\s\S]*?<\/script>\n/)[0];
h=exact(h,gate,'');
const csp=h.match(/<meta http-equiv="Content-Security-Policy"[^>]+>\n/)[0];
h=exact(h,csp,csp+gate);
// Keep the header and existing visual layout; eliminate duplicate static metadata only.
h=exact(h,'<meta name="apple-mobile-web-app-title" content="Lanna">\n','');
h=exact(h,'<meta name="theme-color" content="#FFF3E8">\n','');
// Test real storage isolation code with realistic mock enumeration and external key changes.
let calls=0;
class Storage{
 constructor(){this.data=new Map();}
 get length(){return this.data.size}
 key(i){calls++;return [...this.data.keys()][i]??null}
 getItem(k){return this.data.get(String(k))??null}
 setItem(k,v){this.data.set(String(k),String(v))}
 removeItem(k){this.data.delete(String(k))}
 clear(){this.data.clear()}
}
const store=new Storage(),win={localStorage:store,addEventListener(){}};
for(let i=0;i<30;i++)store.setItem('stable-'+i,'s');
const rawGet=Storage.prototype.getItem,rawSet=Storage.prototype.setItem;
const isolation=h.match(/<script id="lanna-app-test-storage">([\s\S]*?)<\/script>/)[1];
vm.runInNewContext(isolation,{window:win,Storage});
for(let i=0;i<20;i++)store.setItem('test-'+i,'t');
calls=0;assert.equal(win.LannaAppTestStorageKeys().length,20);assert.equal(calls,50);
assert.equal(rawGet.call(store,'stable-0'),'s');assert.equal(store.getItem('stable-0'),null);
rawSet.call(store,'lanna-app-test-v1:external','t');assert.ok(win.LannaAppTestStorageKeys().includes('external'));
store.clear();assert.equal(win.LannaAppTestStorageKeys().length,0);assert.equal(rawGet.call(store,'stable-0'),'s');
// Compare exact money formatting with the preceding implementation in several locales/currencies.
const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);};
const context=()=>({prefs:{currency:'EUR',language:'it'},Intl,Map,JSON,toDisplayAmount:n=>n,currencyLocale(){return this.prefs?.language==='en'?'en-US':'it-IT';}});
const before=context(),after=context();
for(const c of [before,after]){vm.createContext(c);vm.runInContext("function currencyLocale(){return prefs.language==='en'?'en-US':'it-IT';}",c);}
vm.runInContext(extract(old,'  function fmtEur(n)','  function fmtShort(n)'),before);
vm.runInContext(extract(h,'  const currencyFormats118','  function fmtShort(n)'),after);
let comparisons=0;
for(const language of ['it','en'])for(const currency of ['EUR','USD','GBP','CHF','JPY','CAD','AUD','CNY','INR'])for(const value of [0,1,-1,1.25,-42.99,1234567.89]){
 for(const c of [before,after])Object.assign(c.prefs,{language,currency});
 assert.equal(after.fmtEur(value),before.fmtEur(value));comparisons++;
}
assert.ok(vm.runInContext('currencyFormats118.size<=16',after));
h=h.replaceAll('1.1.7T</','1.1.8T</').replaceAll('aria-label="1.1.7T"','aria-label="1.1.8T"').replaceAll('Lanna App Test 1.1.7T','Lanna App Test 1.1.8T');
write('index.html',h);
let sw=read('manutenzione/sw-template');
const notes={version:'1.1.8T',it:['Scansione archivio più efficiente senza modificare i dati.','Formattazione importi ottimizzata per lingua e valuta.','Pulizia metadati e diagnostica della versione.'],en:['More efficient archive scanning without changing data.','Optimised amount formatting by language and currency.','Cleaned metadata and version diagnostics.']};
sw=sw.replace(/^\/\/ LANNA_RELEASE_NOTES .*$/m,'// LANNA_RELEASE_NOTES '+JSON.stringify(notes));write('manutenzione/sw-template',sw);
execFileSync('node',['manutenzione/aggiorna-cache.mjs'],{stdio:'inherit'});execFileSync('node',['manutenzione/aggiorna-cache.mjs','--check'],{stdio:'inherit'});
let count=0;for(const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/\bsrc\s*=/.test(m[1])||!m[2].trim()||/type\s*=\s*["'](?:module|application\/(?:json|ld\+json))["']/i.test(m[1]))continue;new vm.Script(m[2],{filename:'inline-'+(++count)+'.js'});}
for(const f of fs.readdirSync('assets').filter(f=>/^lanna-.*\.(mjs|js)$/.test(f)))execFileSync('node',['--check','assets/'+f],{stdio:'inherit'});
execFileSync('node',['--check','sw.js'],{stdio:'inherit'});
console.log('PASS: archive isolation, '+comparisons+' currency equivalence comparisons, '+count+' inline scripts, cache integrity.');
