import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
import {root} from './file-pubblici.mjs';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4'};
let downloads=0;
async function startServer(){
  const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith('/App-Test/')){res.writeHead(404).end();return;}
    const relative=decodeURIComponent(url.pathname.slice('/App-Test/'.length))||'index.html';
    if(relative==='assets/lanna-italy-municipalities.json')downloads++;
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
const server=await startServer();
let browser;
try{
  const path=process.env.CHROMIUM_EXECUTABLE;
  browser=await chromium.launch({headless:true,...(path?{executablePath:path,args:['--disable-dev-shm-usage','--disable-gpu']}: {})});
  const context=await browser.newContext({viewport:{width:320,height:680},isMobile:true,hasTouch:true,locale:'it-IT'});
  const app='http://127.0.0.1:'+server.address().port+'/App-Test/';
  await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(app).origin?route.continue():route.abort());
  const page=await context.newPage();
  await page.goto(app,{waitUntil:'domcontentloaded'});
  await poll(page,()=>!!navigator.serviceWorker?.controller&&!!window.LannaDBPrimary?.canWrite);
  assert.equal(downloads,0,'Not fetched at startup, installation or activation');
  await page.evaluate(()=>{
    const row=(category,i)=>({idx:i,item:{date:'2026-10-26',amount:3,category,desc:'NEGOZIO POGNANO BG IT — VISA',locationMapTest:{source:'label',name:'Italia',precision:'country'}}});
    const rows=[row('Alimentari',0),row('Altro',1)];
    window.__analysisRows=rows;
    window.LannaSpendingMap.openMap({rows:()=>rows,year:2026,years:[2026]});
  });
  const panel=page.getByRole('dialog',{name:'Mappa Movimenti'});
  const btn=panel.getByRole('button',{name:'Analizza luoghi'});
  await panel.getByRole('combobox',{name:'Categoria'}).selectOption('Alimentari');
  await btn.waitFor({timeout:4000});
  assert.equal(downloads,0,'Not fetched by opening map or applying its filters');
  await btn.click();
  await panel.getByText('Comuni trovati: 1 · Movimenti aggiunti alla mappa: 1. Posizioni approssimative.',{exact:true}).waitFor({timeout:12000});
  assert.equal(downloads,1);
  await panel.getByRole('button',{name:'1 Movimenti sulla mappa',exact:true}).waitFor({timeout:6000});
  const [place,excluded,stored]=await page.evaluate(async()=>{
    const results=await Promise.all(window.__analysisRows.map(o=>window.LannaSpendingMap.movementPlace(o.item)));
    return [...results,window.__analysisRows[0].item.locationMapTest];
  });
  assert.equal(place.city,'Pognano');assert.equal(excluded.source,'label');assert.equal(stored.name,'Italia');
  const bounds=await panel.getByRole('button',{name:'Report PDF'}).boundingBox(),other=await btn.boundingBox();
  assert.ok(Math.abs(bounds.y-other.y)<1);
  await context.setOffline(true);
  const len=await page.evaluate(async()=>{const r=await fetch('./assets/lanna-italy-municipalities.json');return (await r.json()).length;});
  assert.equal(len,7894);assert.equal(downloads,1);
  console.log('PASS mappa e worker: zero richieste prima del clic; Pognano trovato rispettando il filtro; cache disponibile offline e archivio intatto.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
