import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {chromium, webkit} from 'playwright';
import {root} from './file-pubblici.mjs';

const PREFIX='lanna-app-test-v1:', MAIN='lamiabp_pro_data_v1', DB='LannaAppTestArchivioLocaleV1';
const seed={monthly:{},expenses:[{date:'2025-01-01',amount:3,desc:'PREESISTENTE',category:'Altro'}],events:[],recurring:[],incomeRecurring:[],bankImportKeys:[],bankIncomeEntries:[],incomeCategories:[],payslips:[]};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4'};
// Verify the real published meta CSP, with no second HTTP policy.
const strictCandidate=process.env.LANNA_STRICT_CSP==='1';
if(strictCandidate){
  const html=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace(/\r\n?/g,'\n');
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>!(/\bsrc\s*=/i.test(m[1]))&&m[2].trim());
  const hashes=[...new Set(scripts.map(m=>"'sha256-"+createHash('sha256').update(m[2]).digest('base64')+"'"))];
  const old=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
  if(!old||!hashes.length)throw Error('Missing CSP or inline scripts');
  const directive=old.match(/(?:^|;\s*)script-src\s+([^;]+)/)?.[1];
  if(!directive)throw Error('Unexpected base CSP');
  const sources=directive.split(/\s+/).filter(v=>v&&v!=="'unsafe-inline'"&&!/^'sha256-/.test(v));
  const calculated="script-src "+[...sources,...hashes].join(' ');
  if(directive.includes("'unsafe-inline'")||calculated!=="script-src "+directive||!old.includes("script-src-attr 'none'"))throw Error('Published CSP hashes do not match HTML');
  console.log('CSP audit:',hashes.length,'unique inline script hashes; no script unsafe-inline');
  console.log('HTML bytes:',Buffer.byteLength(html),'gzip bytes:',gzipSync(html).length);
  for(const name of ['vendor/pdf.mjs','vendor/pdf.worker.mjs','vendor/tesseract-core.wasm','vendor/tesseract-core.wasm.js','vendor/lang/ita.traineddata.gz','vendor/lang/eng.traineddata.gz']){
    console.log('Offline resource:',name,(await fs.stat(path.join(root,name))).size,'bytes');
  }
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/seed'){res.setHeader('content-type','text/html');res.end('<!doctype html><title>Seed</title>');return;}
    if(!url.pathname.startsWith('/App-Test/')){res.writeHead(404).end();return;}
    const relative=decodeURIComponent(url.pathname.slice('/App-Test/'.length))||'index.html';
    const filename=path.resolve(root,relative);
    if(!filename.startsWith(path.resolve(root)+path.sep)){res.writeHead(403).end();return;}
    const bytes=await fs.readFile(filename);
    res.setHeader('content-type',types[path.extname(filename)]||'application/octet-stream');
    res.end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port, app=origin+'/App-Test/?walletpro_check=r13ci';
async function poll(page,predicate,timeout=60000){
  const deadline=Date.now()+timeout;
  do{if(await page.evaluate(predicate))return;await new Promise(r=>setTimeout(r,150));}while(Date.now()<deadline);
  throw Error('Timeout waiting for archive state');
}
async function boot(page){
  await page.goto(app,{waitUntil:'domcontentloaded'});
  await poll(page,()=>!!window.LannaDBPrimary?.canWrite||!!document.querySelector('#lannaPrimaryFault'));
  const fault=await page.locator('#lannaPrimaryFault').textContent({timeout:1000}).catch(()=>null);
  assert.equal(fault,null,'Startup fault: '+fault);
  if(strictCandidate)assert.deepEqual(await page.evaluate(()=>window.__lannaCspScriptViolations),[],'Script CSP violations at boot');
  await page.evaluate(async()=>{await window.LannaDBPrimary.flush();if(!await window.LannaDBPrimary.check())throw Error('archive not verified');});
}
async function live(page){
  return page.evaluate(async({DB})=>new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB);
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,t=db.transaction('snapshots','readonly'),r=t.objectStore('snapshots').get('live');t.oncomplete=()=>{db.close();resolve(r.result)};t.onabort=()=>{db.close();reject(t.error)}};
  }),{DB});
}
async function physical(context){
  // Separate document without application's Storage.prototype compatibility shim.
  const page=await context.newPage();await page.goto(origin+'/seed');
  const keys=await page.evaluate(()=>Object.keys(localStorage));await page.close();return keys;
}
async function stages(page){
  return page.evaluate(async({DB})=>new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,t=db.transaction('snapshots'),r=t.objectStore('snapshots').getAllKeys();t.oncomplete=()=>{db.close();resolve(r.result.filter(k=>String(k).startsWith('r13-stage-')))};t.onabort=()=>{db.close();reject(t.error)}};
  }),{DB});
}
async function scenario(engine,name){
  const browser=await engine.launch({headless:true});
  const context=await browser.newContext({serviceWorkers:'block'});
  if(strictCandidate)await context.addInitScript(()=>{
    window.__lannaCspScriptViolations=[];
    document.addEventListener('securitypolicyviolation',e=>{
      if(e.effectiveDirective.startsWith('script-src'))window.__lannaCspScriptViolations.push({directive:e.effectiveDirective,blocked:e.blockedURI,sample:e.sample});
    });
  });
  try{
    let page=await context.newPage();await page.goto(origin+'/seed');
    await page.evaluate(({PREFIX,MAIN,seed})=>{localStorage.setItem(PREFIX+MAIN,JSON.stringify(seed));localStorage.setItem('unrelated-app-key','KEEP');},{PREFIX,MAIN,seed});
    await boot(page);
    assert.equal(JSON.parse((await live(page)).keys[MAIN]).expenses[0].desc,'PREESISTENTE');
    assert(!(await physical(context)).includes(PREFIX+MAIN),'Financial copy still in localStorage');
    assert((await physical(context)).includes('unrelated-app-key'),'Unrelated storage removed');
    for(const n of [1000,5000,10000]){
      const result=await page.evaluate(async({n,MAIN})=>{
        const db=window.LannaDBPrimary, core=window.LannaStatementF62, before=await db.backupKeys();
        const state=JSON.parse(before[MAIN]);
        const rows=Array.from({length:n},(_,i)=>({date:'2026-01-01',type:'expense',amount:i+1,desc:'SYNTH '+i+' '+ 'x'.repeat(800),category:'Altro'}));
        // Real duplicate detector gets the entire batch, including a duplicate beyond a 500 boundary.
        const key=(r,type)=>[type+'|'+r.date+'|'+Math.round(r.amount*100)];
        const marks=core.duplicates([...rows,rows[0]],{expenses:[],bankIncomeEntries:[]},'',key);
        if(marks.at(-1)?.duplicate!==true||marks.slice(0,n).some(m=>m.duplicate))throw Error('cross-block duplicate');
        let cancelled=false;
        try{await db.stageImportRowsR13(rows,()=>{throw Error('synthetic cancellation');});}
        catch(e){if(e.message!=='synthetic cancellation')throw e;cancelled=true;}
        if(!cancelled||JSON.stringify(await db.backupKeys())!==JSON.stringify(before))throw Error('cancel changed archive');
        const next=structuredClone(state);next.expenses=state.expenses.filter(r=>!r.desc.startsWith('SYNTH '));
        let blocks=0;
        await db.stageImportRowsR13(rows,block=>{if(block.length>500)throw Error('oversize block');blocks++;core.apply(next,block,'',null);});
        if(JSON.stringify(await db.backupKeys())!==JSON.stringify(before))throw Error('preparation changed live archive');
        await db.commitVerifiedKeysR13([[MAIN,JSON.stringify(next)]]);
        const saved=await db.backupKeys();
        return {count:JSON.parse(saved[MAIN]).expenses.length,blocks,length:saved[MAIN].length};
      },{n,MAIN});
      assert.equal(result.count,n+1);assert.equal(result.blocks,Math.ceil(n/500));
      assert.equal((await stages(page)).length,0);
      assert(!(await physical(context)).includes(PREFIX+MAIN));
      if(n===10000)assert(result.length>5*1024*1024,'Large archive did not exceed 5 MiB');
      await page.reload({waitUntil:'domcontentloaded'});await boot(page);
      assert.equal(JSON.parse((await live(page)).keys[MAIN]).expenses.length,n+1);
      console.log(name,n,'PASS — real archive API, cancellation, commit, reload');
    }
    const before=await live(page);
    // Simulate interruption while a temporary block is durable, before final commit.
    await page.evaluate(()=>{window.LannaDBPrimary.stageImportRowsR13([{date:'2026-01-01',type:'expense',amount:9,desc:'CRASH',category:'Altro'}],()=>new Promise(()=>{}));});
    await poll(page,async()=>{const r=await new Promise((ok,fail)=>{const q=indexedDB.open('LannaAppTestArchivioLocaleV1');q.onerror=()=>fail(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('snapshots'),k=t.objectStore('snapshots').getAllKeys();t.oncomplete=()=>{d.close();ok(k.result)}}});return r.some(k=>String(k).startsWith('r13-stage-'));});
    await page.close();page=await context.newPage();await boot(page);
    assert.equal((await stages(page)).length,0);
    assert.equal((await live(page)).keys[MAIN],before.keys[MAIN]);
    console.log(name,'interrupted staging recovery PASS');
    if(strictCandidate){
      const violations=await page.evaluate(()=>window.__lannaCspScriptViolations);
      assert.deepEqual(violations,[],'Script CSP violations on recovery');
      await page.evaluate(()=>{const el=document.createElement('script');el.textContent='window.__lannaUnauthorizedScriptRan=true';document.head.appendChild(el);});
      await poll(page,()=>window.__lannaCspScriptViolations.some(v=>v.blocked==='inline'));
      assert.equal(await page.evaluate(()=>window.__lannaUnauthorizedScriptRan),undefined);
      console.log(name,'published script CSP PASS (archive API and unapproved inline rejection)');
    }
  }finally{await context.close();await browser.close();}
}
try{for(const [engine,name] of [[chromium,'Chromium'],[webkit,'WebKit']])await scenario(engine,name);}
finally{await new Promise(resolve=>server.close(resolve));}
