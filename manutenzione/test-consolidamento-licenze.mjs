import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const license=fs.readFileSync(new URL('../licenze/TERZE-PARTI.txt',import.meta.url),'utf8');
assert.equal(createHash('sha256').update(license).digest('hex'),'ccea6c7b6d466370a7996c4b12ea1f9d98d7df4881202941659167ca8182b8b1');
const code=html.match(/<script id="lanna-license-on-demand">([\s\S]*?)<\/script>/)[1];
let checks=0;
function check(v,m){assert.ok(v,m);checks++;}
function fixture(open=false){
 const requests=[],handlers={};
 const section={open,addEventListener(n,f){handlers[n]=f;}};
 const output={textContent:'',closest:n=>n==='details'?section:null};
 const document={getElementById:n=>n==='lanna-about-license-text'?output:null};
 function fetch(url,options){return new Promise((resolve,reject)=>requests.push({url,options,resolve,reject}));}
 new Function('document','fetch',code)(document,fetch);
 return {requests,section,output,toggle(){return handlers.toggle();}};
}
async function run(){
 const f=fixture();
 check(f.requests.length===0,'no request on startup');
 await f.toggle();check(f.requests.length===0,'closed section');
 f.section.open=true;const first=f.toggle();
 check(f.requests.length===1,'first open');await f.toggle();check(f.requests.length===1,'no parallel duplicates');
 check(f.requests[0].url==='./licenze/TERZE-PARTI.txt','local file');
 check(f.requests[0].options.redirect==='error','no redirect');
 f.requests[0].resolve({ok:true,text:async()=>license});await first;
 check(f.output.textContent===license,'exact full text');
 f.section.open=false;await f.toggle();f.section.open=true;await f.toggle();
 check(f.requests.length===1,'no second download');
 for(const mode of ['network','http','invalid']){
  const g=fixture();g.section.open=true;const p=g.toggle();
  if(mode==='network')g.requests[0].reject(Error('offline'));
  else g.requests[0].resolve({ok:mode!=='http',text:async()=>'<html>error</html>'});
  await p;check(g.output.textContent.includes('Testo non disponibile'),'visible error');
  g.section.open=false;await g.toggle();g.section.open=true;const q=g.toggle();
  check(g.requests.length===2,'retry on reopening');
  g.requests[1].resolve({ok:true,text:async()=>license});await q;
  check(g.output.textContent===license,'retry successful');
 }
 const g=fixture(true);check(g.requests.length===1,'initially open loads');
 g.requests[0].resolve({ok:true,text:async()=>license});
 check(html.includes('href="./licenze/TERZE-PARTI.txt"'),'direct fallback link');
 return checks;
}
console.log((await run())+' controlli licenze superati.');
