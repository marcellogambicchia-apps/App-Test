/* Inert simulation worker: no push handler, fetch interception or client claiming. */
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
