/* No fetch interception, clients.claim, caches, unsubscribe or OneSignal. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('push',event=>{
 if(event.data?.text()!=='LANNA_APP_TEST_PUSH_V1')return;
 event.waitUntil(self.registration.showNotification('Lanna App Test',{
  body:'Notifica di prova di Lanna',tag:'lanna-app-test-push-v1'
 }));
});
