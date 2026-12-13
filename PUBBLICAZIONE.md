# App Test — 1.2.4T

Base: Lanna commit 87ab0bc85106c0acb0c08ae765fd2ba4185e4b2b. Pubblicazione esclusivamente su /App-Test/. Non importare dati reali: archivio test separato per chiavi e IndexedDB, quota browser condivisa. Nessuna iscrizione OneSignal di produzione. Non cancellare i dati del browser. Eseguire node manutenzione/aggiorna-cache.mjs --check prima del deploy. Il collaudo sui dispositivi resta necessario.

Collaudo 1.2.0T: confronto di 18 casi sintetici delle aggregazioni bollette con 1.1.9T; nessuna modifica alle regole contabili o alle chiavi di archivio. Il collaudo browser e dispositivo rimane necessario.

Collaudo 1.2.1T: 17 controlli simulati dell’osservatore Movimenti. Eseguire `node manutenzione/test-movimenti-osservatori.mjs`. Collaudo WebKit reale ancora necessario.

Collaudo 1.2.2T: 15 controlli simulati del caricamento differito. Eseguire `node manutenzione/test-avvio-mappa.mjs`. Collaudare mappa e report PDF online e offline su WebKit.

Collaudo 1.2.3T: 155 controlli di confronto per aggregazioni stipendio, conti separati e rinnovo cache; eseguire `node manutenzione/test-dashboard-stipendi.mjs`. Collaudo grafico e prestazioni su WebKit ancora necessario.

Collaudo 1.2.4T: 42 controlli di confronto anteprima e caricamento OCR simulato; eseguire `node manutenzione/test-import-ocr.mjs`. Collaudare PDF, Excel, CSV e OCR reali su WebKit.
