import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {root, publicFiles, onlineOnly} from './file-pubblici.mjs';

const read = f => fs.readFileSync(path.join(root,f),'utf8');
const html = read('index.html');
const worker = read('sw.js');
const template = read('manutenzione/sw-template');
const errors = [];
const check = (v,m) => {if(!v) errors.push(m);};
const sha = data => createHash('sha256').update(data).digest('hex');
const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const styles = [...html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi)];
const version = html.match(/class="lanna-header-version" aria-label="([^"]+)"/)?.[1];
const marker = html.match(/<meta name="lanna-web-release" content="([^"]+)">/)?.[1];
const tag = worker.match(/const VERSION="([^"]+)";/)?.[1];
const notes = JSON.parse(template.match(/^\/\/ LANNA_RELEASE_NOTES (.*)$/m)[1]);
check(version===notes.version,'Versione HTML e note non allineate');
check(marker===tag,'Marcatore HTML e service worker non allineati');
check(worker.endsWith(template),'Template e service worker non allineati');
const hashes = JSON.parse(worker.match(/const HASH=Object\.freeze\(([\s\S]*?)\);/)[1]);
const files = publicFiles().filter(f=>f!=='sw.js'&&!onlineOnly.has(f));
check(JSON.stringify(Object.keys(hashes))===JSON.stringify(files.map(f=>'./'+f)),'Elenco precache diverso dai file pubblici');
for(const f of files)check(hashes['./'+f]===sha(fs.readFileSync(path.join(root,f))),'Hash non valido: '+f);
const cache = spawnSync(process.execPath,[path.join(root,'manutenzione/aggiorna-cache.mjs'),'--check'],{cwd:root,encoding:'utf8'});
check(cache.status===0,'Rigenerazione cache non riproducibile: '+(cache.stderr||cache.error||''));
let parsed=0;
function parse(code,name,isModule=false){
  try{
    if(isModule){
      const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
      if(r.status!==0)throw Error(r.stderr||r.error||'Syntax check failed');
    }else new vm.Script(code,{filename:name});
    parsed++;
  }catch(e){errors.push(name+': '+e.message);}
}
const names = new Map(), ids = new Map(), seen = new Map(), exact = [];
for(const [i,m] of blocks.entries()){
  const attrs=m[1],code=m[2],id=attrs.match(/\bid=["']([^"']+)["']/i)?.[1];
  const type=attrs.match(/\btype=["']([^"']+)["']/i)?.[1]||'';
  if(id){if(ids.has(id))errors.push('ID script duplicato: '+id);ids.set(id,i);}
  if(code.trim()&&['','module','text/javascript','application/javascript','application/x-lanna-deferred'].includes(type)){
    parse(code,id||'inline-'+i,type==='module');
    for(const f of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)){
      const a=names.get(f[1])||[];a.push(id||'inline-'+i);names.set(f[1],a);
    }
    const key=sha(code.trim());if(seen.has(key))exact.push([seen.get(key),id||i]);else seen.set(key,id||i);
  }
  const src=attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
  if(src&&!/^(?:https?:|data:|blob:|\/\/)/i.test(src)){
    const local=src.split(/[?#]/)[0].replace(/^\.\//,'');
    check(fs.existsSync(path.join(root,local)),'Script locale mancante: '+src);
  }
}
for(const f of [...files,'sw.js'].filter(f=>/\.m?js$/.test(f))){
  const code=read(f);
  // .mjs files use module syntax; .js libraries may also be modules.
  const r=spawnSync(process.execPath,['--check',path.join(root,f)],{encoding:'utf8'});
  if(r.status!==0){
    const asModule=spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
    check(asModule.status===0,'Sintassi risorsa '+f+': '+(r.stderr||r.error||''));
  }
  parsed++;
}
const recurring=[...names].filter(([,v])=>v.length>1).map(([name,locations])=>({name,locations}));
console.log(JSON.stringify({version,release:tag,htmlBytes:Buffer.byteLength(html),scriptBlocks:blocks.length,styleBlocks:styles.length,precacheFiles:files.length,syntaxChecks:parsed,exactInlineDuplicates:exact,repeatedFunctionNames:recurring,errors},null,2));
console.log('Nota: nomi ripetuti non dimostrano duplicazione semantica. Il parser Node non dimostra compatibilita Safari, esecuzione P.I.A. o integrita dei dati a runtime.');
if(errors.length)process.exitCode=1;
