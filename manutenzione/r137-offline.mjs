import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium,webkit} from 'playwright';
import {root} from './file-pubblici.mjs';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4'};
async function startServer(){
  const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith('/App-Test/')){res.writeHead(404).end();return;}
    const relative=decodeURIComponent(url.pathname.slice('/App-Test/'.length))||'index.html';
    const filename=path.resolve(root,relative);
    if(!filename.startsWith(path.resolve(root)+path.sep)){res.writeHead(403).end();return;}
    const data=await fs.readFile(filename);
    res.setHeader('content-type',types[path.extname(filename)]||'application/octet-stream');
    res.end(data);
  }catch{res.writeHead(404).end();}
});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  return server;
}
async function poll(page,predicate,timeout=90000){
  const end=Date.now()+timeout;
  do{if(await page.evaluate(predicate))return;await new Promise(r=>setTimeout(r,200));}while(Date.now()<end);
  throw Error('Timeout: offline readiness');
}
// A valid one-page PDF with a text stream and an exact xref table.
function pdfFixture(){
  const stream='BT /F1 24 Tf 30 100 Td (LANNA TEST 12345) Tj ET';
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 150] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
  let pdf='%PDF-1.4\n';const offsets=[0];
  for(let i=0;i<objs.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n';}
  const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n';
  for(const off of offsets.slice(1))pdf+=String(off).padStart(10,'0')+' 00000 n \n';
  return pdf+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
}
async function run(engine,name){
  const browser=await engine.launch({headless:true});
  const context=await browser.newContext();
  let server;
  try{
    server=await startServer();
    const app='http://127.0.0.1:'+server.address().port+'/App-Test/';
    const page=await context.newPage();
    await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(app).origin?route.continue():route.abort());
    await page.goto(app,{waitUntil:'domcontentloaded'});
    await poll(page,()=>!!navigator.serviceWorker?.controller&&!!window.LannaDBPrimary?.canWrite);
    const cached=await page.evaluate(async()=>{
      const keys=await caches.keys(),cache=await caches.open(keys.find(k=>k.startsWith('lanna-web:')));
      return (await cache.keys()).map(r=>new URL(r.url).pathname);
    });
    for(const file of ['index.html','vendor/pdf.mjs','vendor/pdf.worker.mjs','vendor/tesseract-core.wasm','vendor/tesseract-core.wasm.js','vendor/worker.min.js','vendor/tesseract.min.js','vendor/lang/ita.traineddata.gz','vendor/lang/eng.traineddata.gz']){
      assert(cached.includes('/App-Test/'+file),'Offline missing: '+file);
    }
    // Remove the origin, not just the ability to reach it in the test client.
    // WebKit can fail a cached reload when Playwright switches setOffline.
    await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
    assert.equal(server.listening,false);
    await page.reload({waitUntil:'domcontentloaded'});
    await poll(page,()=>!!window.LannaDBPrimary?.canWrite);
    const result=await page.evaluate(async pdfText=>{
      let phase='PDF import';
      try{
      const base=document.baseURI;
      const pdfjs=await import(new URL('vendor/pdf.mjs',base).href);
      pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.mjs',base).href;
      const task=pdfjs.getDocument({data:new TextEncoder().encode(pdfText),isEvalSupported:false});
      let extracted,canvas=document.createElement('canvas');
      try{
        phase='PDF open';
        const doc=await task.promise;
        phase='PDF render';
        const p=await doc.getPage(1),vp=p.getViewport({scale:2});
        extracted=(await p.getTextContent()).items.map(x=>x.str).join(' ');
        canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
        await p.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
      }finally{await task.destroy();}
      phase='OCR setup';
      if(!window.Tesseract)await new Promise((ok,fail)=>{
        const el=document.createElement('script');el.src=new URL('vendor/tesseract.min.js',base).href;el.onload=ok;el.onerror=fail;document.head.appendChild(el);
      });
      const worker=await window.Tesseract.createWorker({
        workerPath:new URL('vendor/worker.min.js',base).href,
        corePath:new URL('vendor/tesseract-core.wasm.js',base).href,
        langPath:new URL('vendor/lang',base).href,workerBlobURL:false,gzip:true
      });
      try{
        await worker.loadLanguage('ita+eng');await worker.initialize('ita+eng');
        await worker.setParameters({tessedit_pageseg_mode:7});
        phase='OCR recognition';
        const recognized=(await worker.recognize(canvas)).data.text;
        const logo=document.querySelector('.lanna-brand-logo');
        if(!logo.complete)await logo.decode();
        const originDown=await fetch(new URL('../outside-app-canary',base),{cache:'no-store'}).then(()=>false,()=>true);
        return {extracted,recognized,logoWidth:logo.naturalWidth,originDown};
      }finally{await worker.terminate();}
      }catch(error){throw new Error(phase+': '+String(error?.message||error));}
    },pdfFixture());
    assert.match(result.extracted,/LANNA TEST 12345/);
    assert.match(result.recognized,/12345/);
    assert(result.logoWidth>0,'Logo not rendered');
    assert.equal(result.originDown,true,'Uncached origin canary unexpectedly reachable');
    console.log(name,'PDF text, PDF render, bilingual OCR, logo and offline cache PASS',JSON.stringify(result));
  }finally{
    if(server?.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
    await context.close();
    await browser.close();
  }
}
for(const [engine,name] of [[chromium,'Chromium'],[webkit,'WebKit']])await run(engine,name);
