import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isPinStorageEvent} from '../assets/lanna-web-pin.mjs';
import {PIN_KEY} from '../assets/lanna-web-pin-core.mjs';
import {createPairChannel,pairProtocol} from '../assets/lanna-sync-pair-channel.mjs';
const store={},other={};let n=0;
const eq=(a,b)=>{assert.equal(a,b);n++;};
for(const [key,area,isolated,expected] of [
 [PIN_KEY,store,false,true],[PIN_KEY,store,true,false],
 ['lanna-app-test-v1:'+PIN_KEY,store,true,true],
 ['lanna-app-test-v1:'+PIN_KEY,store,false,false],
 ['lanna-app-test-v1:'+PIN_KEY,other,true,false],
 ['unrelated',store,true,false],[null,store,true,true],[null,other,true,false]
])eq(isPinStorageEvent({key,storageArea:area},store,isolated),expected);
const sdp=x=>'v=0\r\na=fingerprint:sha-256 '+Array(32).fill(x).join(':')+'\r\n';
const packet=(kind,data)=>({protocol:pairProtocol,kind,data});
const peer='ab'.repeat(32);let release,verifies=0,received=0;
const proofStore={
 createChallenge:c=>c,
 async verifyProof(){verifies++;await new Promise(r=>{release=r});return {fingerprint:peer};}
};
const frames=[];
const link=await createPairChannel({room:'abcdef123456abcdef123456',offerSdp:sdp('11'),answerSdp:sdp('22'),store:proofStore,send:f=>frames.push(f),onPayload:()=>{received++;}});
try{
 link.start();
 const session=frames[0].data.session;
 await link.receive(packet('payload',{}));eq(received,0);
 assert.throws(()=>link.send({}));n++;
 const proof=packet('proof',{context:{session}});
 const first=link.receive(proof);
 await link.receive(proof);eq(verifies,1);
 await link.receive(packet('verified',session));
 release();await first;
 eq(await link.ready,peer);
 eq(frames.filter(f=>f.kind==='refused').length,0);
 await link.receive(packet('payload',{}));eq(received,1);
 link.send({test:1});eq(frames.at(-1).kind,'payload');
 link.close();await link.receive(packet('payload',{}));eq(received,1);
 assert.throws(()=>link.send({}));n++;
}finally{link.close();}
const timeoutLink=await createPairChannel({room:'abcdef123456abcdef123456',offerSdp:sdp('11'),answerSdp:sdp('22'),store:proofStore,send:f=>{if(f.kind==='refused')throw Error('offline');},onPayload:()=>{},timeout:5});
timeoutLink.start();eq(await timeoutLink.ready,null);
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
eq(read('index.html').includes("catch{document.documentElement.classList.add('lanna-web-pin-locked');}"),true);
eq(read('assets/lanna-web-push.js').includes('OneSignal remoto non configurato per App Test'),true);
eq(/LannaOneSignalAppId\s*=\s*""/.test(read('assets/lanna-onesignal-id.js')),true);
console.log('R10 protezione PIN e associazione: '+n+' controlli superati.');
