/* Private App Test only. Additive: does not load or change the OneSignal SDK. */
(function(factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory();return;}
 factory().boot(window);
})(function(){
 'use strict';
 const dbName='ONE_SIGNAL_SDK_DB';
 const syntheticCases=new Set(['wallet','residue','active','clean','unconfirmed']);
 const publicHost=/(^|\.)github\.io$/i;
 const scripts=r=>[r.active,r.waiting,r.installing].filter(Boolean).map(w=>w.scriptURL);
 function waitActive(registration,url,timeoutMs=12000){
  return new Promise((resolve,reject)=>{
   const watched=new Set(), cleanups=[];
   const on=(obj,evt,fn)=>{obj.addEventListener(evt,fn);cleanups.push(()=>obj.removeEventListener(evt,fn));};
   function finish(ok){clearTimeout(timer);for(const off of cleanups)off();ok?resolve():reject(Error('worker-not-ready'));}
   function check(){
    if(registration.active?.state==='activated'&&registration.active.scriptURL===url){finish(true);return;}
    for(const worker of [registration.active,registration.waiting,registration.installing]){
     if(worker&&!watched.has(worker)){watched.add(worker);on(worker,'statechange',check);}
    }
   }
   const timer=setTimeout(()=>finish(false),timeoutMs);
   on(registration,'updatefound',check);check();
  });
 }
 async function ensureWorker(sw,scope,timeout){
  const script=new URL('sw.js',scope).href;
  const found=(await sw.getRegistrations()).find(r=>r.scope===scope);
  if(found&&scripts(found).some(url=>url!==script))throw Error('different-worker');
  const reg=found??await sw.register(script,{scope});
  if(reg.scope!==scope)throw Error('wrong-scope');
  await waitActive(reg,script,timeout);
  return reg;
 }
 async function readHistoricalAppId(idb){
  if(typeof idb?.databases!=='function')throw Error('unknown');
  if(!(await idb.databases()).some(x=>x.name===dbName))return null;
  return new Promise((resolve,reject)=>{
   const rq=idb.open(dbName); // Only open a known DB; never leave behind a new DB.
   rq.onupgradeneeded=()=>rq.transaction.abort();
   rq.onerror=rq.onblocked=()=>reject(Error('unknown'));
   rq.onsuccess=()=>{
    const db=rq.result;
    try{
     if(!db.objectStoreNames.contains('Ids'))throw Error('unknown');
     const tx=db.transaction('Ids','readonly'), entry=tx.objectStore('Ids').get('appId');
     tx.oncomplete=()=>{db.close();resolve(String(entry.result?.id??'').toLowerCase()||null);};
     tx.onerror=tx.onabort=()=>{db.close();reject(Error('unknown'));};
    }catch(error){db.close();reject(error);}
   };
  });
 }
 async function detect(root,sw,readId,walletId){
  try{
   const regs=await sw.getRegistrations();
   const legacyScope=new URL('push/onesignal/',root).href;
   const sharedScope=new URL('/Lanna/push/onesignal/',root).href;
   const lannaRoots=new Set([new URL(root).href,new URL('/Lanna/',root).href]);
   for(const r of regs){
    if(r.scope===legacyScope||r.scope===sharedScope||lannaRoots.has(r.scope)){
     if(!r.pushManager?.getSubscription)return 'unknown';
     if(await r.pushManager.getSubscription())return 'existing';
    }
   }
   if(regs.some(r=>scripts(r).some(s=>{
    const url=new URL(s);
    return url.origin===new URL(root).origin&&/^\/Wallet-PRO\/.*OneSignalSDKWorker\.js$/i.test(url.pathname);
   })))return 'conflict';
   const id=await readId();
   return !id?'clean':id===walletId?'conflict':'unknown';
  }catch(_){return 'unknown';}
 }
 function privateConfig(win){
  const c=win.LannaAppTestPushConfig;
  if(c?.confirmedPrivateOrigin!==win.location.origin||c?.enableLiveIsolatedPush!==true||win.location.protocol!=='https:')return null;
  try{
   const endpoint=new URL(c.registrationEndpoint,win.location.origin);
   if(endpoint.origin!==win.location.origin||endpoint.username||endpoint.password||endpoint.search||endpoint.hash||!c.registrationEndpoint||endpoint.pathname==='/')return null;
   if(!/^[A-Za-z0-9_-]{87}$/.test(c.publicVapidKey))return null;
   const key=Uint8Array.from(win.atob(c.publicVapidKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   if(key.length!==65||key[0]!==4)return null;
   return {endpoint:endpoint.href,key,walletId:typeof c.walletHistoricalAppId==='string'?c.walletHistoricalAppId.trim().toLowerCase():undefined};
  }catch(_){return null;}
 }
 async function activateLive({sw,scope,notification,online,inspect,key,confirm}){
  if(!online())return 'offline';
  // This executes in the trusted click before the first await.
  const permission=notification.permission==='granted'?'granted':await notification.requestPermission();
  if(permission!=='granted')return 'permission';
  const state=await inspect(); // Preserve a subscription that may have appeared since initial read.
  if(state!=='conflict')return state;
  const reg=await ensureWorker(sw,scope);
  const subscription=await reg.pushManager.getSubscription()??await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  return await confirm(subscription.toJSON())?'confirmed':'unconfirmed';
 }
 async function sendRegistration(win,endpoint,subscription){
  const r=await win.fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({channel:'lanna-app-test-isolated-v1',subscription}),credentials:'same-origin',redirect:'error',cache:'no-store',signal:win.AbortSignal.timeout(12000)});
  if(!r.ok||!r.headers.get('Content-Type')?.toLowerCase().includes('application/json'))return false;
  const result=await r.json();
  return result?.registered===true&&result?.channel==='lanna-app-test-isolated-v1';
 }
 function boot(win){
  const doc=win.document;
  if(!win.isSecureContext||publicHost.test(win.location.hostname)||!win.navigator.serviceWorker)return;
  const root=new URL('.',win.location.href).href;
  const requested=new URL(win.location.href).searchParams.get('lannaPushTest');
  const synthetic=syntheticCases.has(requested)?requested:null;
  const config=synthetic?null:privateConfig(win);
  if(!synthetic&&!config)return;
  function mount(){
   const card=doc.getElementById('lannaNotificationsCardC');
   if(!card||card.querySelector('#lannaAppTestPush'))return;
   const box=doc.createElement('section'), title=doc.createElement('strong'), status=doc.createElement('p'), button=doc.createElement('button');
   box.id='lannaAppTestPush';box.className='row-sub';box.style.marginBlock='8px';
   title.textContent=synthetic?'App Test · simulazione notifiche':'App Test · notifiche separate';
   status.setAttribute('role','status');status.id='lannaAppTestPushStatus';
   button.type='button';button.className='action-btn';button.setAttribute('aria-describedby',status.id);
   button.textContent=synthetic?'Prova attivazione (simulata)':'Attiva notifiche';
   function showAction(show){button.hidden=!show;button.style.display=show?'':'none';button.disabled=!show;}
   showAction(false);box.append(title,status,button);
   const desc=card.querySelector('.notify-description-c');
   if(desc)desc.after(box);else card.append(box);
   const sw=win.navigator.serviceWorker;
   const scope=new URL(synthetic?'push/app-test-isolato/prova/':'push/app-test-isolato/',root).href;
   const inspect=synthetic?async()=>synthetic==='active'?'existing':synthetic==='clean'?'clean':'conflict':
    ()=>detect(root,sw,()=>readHistoricalAppId(win.indexedDB),config.walletId);
   const appleMobile=/iPhone|iPad|iPod/.test(win.navigator.userAgent)||(win.navigator.platform==='MacIntel'&&win.navigator.maxTouchPoints>1);
   const standalone=win.navigator.standalone===true||win.matchMedia('(display-mode: standalone)').matches;
   const render=(text,action=false)=>{status.textContent=text;showAction(action);};
   const renderState=state=>{
    if(state==='existing')render(synthetic?'Iscrizione Lanna simulata già presente. Lasciata invariata.':'Iscrizione Lanna già presente. Lasciata invariata.');
    else if(state==='clean')render(synthetic?'Nessun conflitto simulato. Il percorso OneSignal resta invariato.':'Nessun conflitto Wallet PRO rilevato. Il percorso OneSignal resta invariato.');
    else if(state==='unknown')render('Non posso verificare lo stato delle iscrizioni. Nessuna modifica.');
    else if(synthetic)render(synthetic==='residue'?'Simulazione: è rimasta una configurazione Wallet PRO. Nessuna iscrizione reale verrà creata.':'Simulazione: conflitto Wallet PRO. Nessuna iscrizione reale verrà creata.',true);
    else if(appleMobile&&!standalone)render('Aggiungi Lanna alla schermata Home, poi aprila da lì.');
    else if(!win.Notification||!win.PushManager)render('Questo browser non supporta le notifiche web.');
    else if(win.Notification.permission==='denied')render('Permesso negato. Puoi cambiarlo nelle impostazioni del dispositivo o del sito.');
    else render('Wallet PRO è già configurato. Puoi attivare Lanna con una registrazione separata.',true);
   };
   status.textContent='Verifica in corso…';
   inspect().then(renderState);
   button.addEventListener('click',async event=>{
    if(!event.isTrusted||button.disabled||button.hidden)return;
    button.disabled=true;status.textContent='Verifica in corso…';
    try{
     if(synthetic){
      if(await inspect()!=='conflict')return;
      await ensureWorker(sw,scope);
      if(synthetic==='unconfirmed')render('Simulazione: conferma non ricevuta. Nessuna notifica reale attivata.',true);
      else render('Simulazione riuscita: worker separato registrato. Nessuna notifica reale attivata.');
     }else{
      const result=await activateLive({sw,scope,inspect,notification:win.Notification,online:()=>win.navigator.onLine,key:config.key,
        confirm:payload=>sendRegistration(win,config.endpoint,payload)});
      if(result==='confirmed')render('Registrazione confermata dal servizio App Test. La consegna non è stata verificata.');
      else if(result==='unconfirmed')render('Registrazione non confermata dal servizio. Riprova.',true);
      else if(result==='offline')render('Serve una connessione Internet. Riprova quando sei online.',true);
      else if(result==='permission')render('Permesso non concesso. Nessuna iscrizione confermata.',win.Notification.permission!=='denied');
      else renderState(result);
     }
    }catch(_){render(synthetic?'Simulazione non completata. Nessuna notifica reale attivata.':'Registrazione non confermata. Riprova.',true);}
   });
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
 return {boot,detect,ensureWorker,activateLive,privateConfig,sendRegistration,readHistoricalAppId};
});
