# App Test — 1.3.0T (candidata tecnica, non approvata)

Base: Lanna commit 87ab0bc85106c0acb0c08ae765fd2ba4185e4b2b. Pubblicazione esclusivamente su /App-Test/. Non importare dati reali: archivio test separato per chiavi e IndexedDB, quota browser condivisa. Nessuna iscrizione OneSignal di produzione. Non cancellare i dati del browser. Eseguire node manutenzione/aggiorna-cache.mjs --check prima del deploy. Il collaudo sui dispositivi resta necessario.

Collaudo 1.2.0T: confronto di 18 casi sintetici delle aggregazioni bollette con 1.1.9T; nessuna modifica alle regole contabili o alle chiavi di archivio. Il collaudo browser e dispositivo rimane necessario.

Collaudo 1.2.1T: 17 controlli simulati dell’osservatore Movimenti. Eseguire `node manutenzione/test-movimenti-osservatori.mjs`. Collaudo WebKit reale ancora necessario.

Collaudo 1.2.2T: 15 controlli simulati del caricamento differito. Eseguire `node manutenzione/test-avvio-mappa.mjs`. Collaudare mappa e report PDF online e offline su WebKit.

Collaudo 1.2.3T: 155 controlli di confronto per aggregazioni stipendio, conti separati e rinnovo cache; eseguire `node manutenzione/test-dashboard-stipendi.mjs`. Collaudo grafico e prestazioni su WebKit ancora necessario.

Collaudo 1.2.4T: 42 controlli di confronto anteprima e caricamento OCR simulato; eseguire `node manutenzione/test-import-ocr.mjs`. Collaudare PDF, Excel, CSV e OCR reali su WebKit.

## Consolidamento 1.3.0T

Base di consolidamento: ramo `1.2.9T-security-privacy`; non pubblicare sul repository Lanna. Rami 1.2.5T–1.2.9T inclusi nella storia di sviluppo. Conservare tutti i moduli P.I.A., le regole contabili, le chiavi dell'archivio e le dipendenze di sincronizzazione. I test sintetici non sostituiscono il collaudo Safari/iPhone. Eseguire anche `node manutenzione/audit-consolidamento.mjs` e tutti i test di regressione presenti in manutenzione. Non promuovere a stabile prima dell'approvazione e del collaudo generale.

### R1 — categorie
Ridotte da due a una le scansioni per aggiornare ciascun menu Entrate/Uscite; insieme Set per le icone senza alterare ordine o selezione. Verificati 576 casi sintetici di equivalenza e 73 blocchi script con parser V8 (non WebKit). Test ripetibile: `node manutenzione/test-consolidamento-categorie.mjs`. Nessuna rimozione di moduli P.I.A. o dipendenze condivise. Il peso HTML non diminuisce in modo significativo; la priorità e' evitare regressioni.

### R2 — caricamento Excel e codice privato
Caricamento Excel locale condiviso fra richieste contemporanee; rimozione dello script fallito e nuovo tentativo possibile. Rimosse due funzioni private senza riferimenti (`bump`, `unb64`), lasciando intatte le API di archivio e backup. 49 controlli sintetici del loader e 73 blocchi script analizzati con V8. Test: `node manutenzione/test-consolidamento-excel.mjs`. Le librerie QR sono ancora richieste da due moduli di condivisione; PDF, OCR e Excel vengono caricati su richiesta. Nessuna libreria o licenza rimossa. Peso HTML non ridotto significativamente. Collaudo Safari e importazioni reali ancora necessari.

### R3 — alleggerimento HTML
Il testo delle licenze era duplicato nel documento HTML e in `licenze/TERZE-PARTI.txt`: equivalenza integrale verificata, hash del file invariato. Caricamento solo all'apertura della sezione, testo inserito con textContent, link diretto e recupero dopo errore. Risorsa locale ancora inclusa nella precache; nessuna licenza rimossa. HTML da 2390100 a 2093673 byte; 19 controlli sintetici, 74 script analizzati con V8. Test: `node manutenzione/test-consolidamento-licenze.mjs`. Verifica offline e Safari reale ancora necessaria.

### R4 — P.I.A. e andamenti
Aggregazione ultimo valore senza ordinamento dell'intero archivio; media ponderata in un passaggio; confronto mensile con indice per mese invece di scansioni ripetute. Conservati conflitti, dati mancanti, ordine dei valori e vocabolario. 170 confronti sintetici con R3, 74 script analizzati con V8. Test: `node manutenzione/test-consolidamento-pia.mjs`. Limite rilevato: `smartTrend` non inoltra il filtro banca al modello degli andamenti salvati, a differenza dei grafici ordinari; serve revisione separata delle regole di attribuzione per movimenti e documenti. Non dichiarare completato il collaudo multibanca, Safari o P.I.A. end-to-end.


### R5 — multibanca
Per grafici finanziari e andamenti di movimenti, conservare l’identificativo del conto anche con zero dati; nessuna sostituzione automatica del conto eliminato. Anteprime P.I.A. senza conto esplicito mantengono il totale in presenza di più banche; gli andamenti finanziari espongono la capsula di selezione e la Dashboard eredita il conto. I dati documentali (cedolini, consumi, TFR) restano separati e non sono attribuiti a banche senza collegamento. Il widget dei grafici eredita il conto. Test: `node manutenzione/test-consolidamento-multibanca.mjs`. Collaudo Safari, flussi testuali avanzati e widget formula ancora necessari. Nessuna modifica alle chiavi di archivio o alla versione stabile.


### R6 — P.I.A. e formule multibanca
Riconoscimento dei nomi dei conti configurati e perimetro mantenuto nelle continuazioni riconosciute. Analisi avanzate e formule usano i conti selezionati; rimosso il cambio automatico del conto durante il ridisegno dei widget. Grafici con stessa categoria e periodo possono essere salvati separatamente per conto. Test: `node manutenzione/test-consolidamento-pia-banche.mjs`. Collaudo dei flussi chat e interfaccia su Safari ancora necessario; nessuna modifica alle chiavi o ai dati finanziari.


### R7 — Safari, tastiera e aggiornamento offline
Sospensione e ripristino della geometria della chat su pagehide/visibilitychange, eliminazione delle correzioni generiche in conflitto con il compositore, annullamento dei timer di rotazione. Zoom manuale mantenuto. Aggiornamento consentito solo con archivio verificato, nessuna bozza aperta e controller Service Worker della release richiesta. La risposta di rete verificata resta utilizzabile se la scrittura in cache fallisce; errori di pulizia della cache non impediscono l'attivazione. Test: `node manutenzione/test-consolidamento-safari.mjs`. Test sintetici V8: non equivalgono a collaudo Safari, iPhone, PWA installata o misurazione RAM. Nessuna modifica alle chiavi di archivio o alla versione stabile.


### R8 — integrità e ripristino
Ripristino web con commit IndexedDB e checkpoint nella stessa transazione, conservazione della copia precedente fino a verifica della nuova cache. Recupero all'avvio solo se revisione e valori corrispondono alle copie verificate; divergenze bloccate. Validazione dei saldi e degli archivi documentali e di apprendimento nei backup importati; valori in centesimi calcolati con BigInt. Anteprima importazione ricontrollata anche sui collegamenti, nessuna modifica alle regole dei duplicati o al vocabolario. Test: `node manutenzione/test-consolidamento-integrita.mjs`. Collaudo reale IndexedDB/WebKit, JSON, backup cifrati, PDF, Excel, CSV e OCR ancora necessario. Nessuna modifica alla versione stabile.


### R9 — sicurezza e privacy

- Condivisione familiare: QR v2 con scadenza assoluta di cinque minuti (timeout connessione preesistente conservato), verifica del tipo SDP e dei candidati ICE host privati/link-local/mDNS, rifiuto di relay e indirizzi pubblici, risposta vincolata a stanza e scadenza, controllo della scadenza anche all'apertura del canale. I due telefoni devono usare R9 e creare un nuovo QR. Resta necessaria la conferma manuale e il confronto visivo del QR; la rete Wi-Fi non costituisce da sola una garanzia di identità.
- Archivio: il PIN è un blocco di interfaccia, non cifratura di IndexedDB/localStorage. La separazione dei nomi non equivale a isolamento di sicurezza fra siti sullo stesso origin GitHub Pages; usare un profilo/origin separato e dati sintetici. Nessuna migrazione o cancellazione.
- Comunicazioni: mappa locale per impostazione iniziale, immagini online solo dopo consenso esplicito (IP e area visualizzata); PDF/Excel/OCR locali; OneSignal remoto non configurato, notifica locale distinta; niente credenziali di produzione. Le richieste al sito di hosting e i metadati di rete non sono anonimizzati.
- Dipendenze: inventario locale PDF.js 6.5.438, SheetJS 0.20.3 (licenza), Tesseract 4.1.4/core 4.0.4 (licenze), Leaflet 1.9.4, jsQR 1.4.0, qrcode-generator 1.4.4. Le versioni indicate dalle licenze non sostituiscono verifica binaria e consultazione degli advisory. Nessuna sostituzione di librerie senza prove di importazione.
- JavaScript: CSP limita le origini ma consente script inline e WebAssembly; non costituisce protezione completa contro XSS. Revisione dei sink DOM dinamici e rimozione graduale di unsafe-inline ancora necessarie. Permessi fotocamera e posizione richiesti da azioni utente; fotocamera fermata quando la schermata viene chiusa o nascosta. Verifica fisica Safari, ricezione push remota con ID dedicato, condivisione fra due telefoni e regressione completa rimangono condizioni di accettazione.
- Test ripetibile: `node manutenzione/test-consolidamento-sicurezza.mjs`, `node manutenzione/audit-consolidamento.mjs`, `node manutenzione/aggiorna-cache.mjs --check`. Non promuovere a stabile senza collaudo.

#### R9 — controllo advisory e regressione
Verificati i numeri di versione interni PDF.js 6.5.438 e SheetJS 0.20.3. Per gli advisory noti CVE-2024-4367 (PDF.js, corretta dalla 4.2.67), CVE-2023-30533 e CVE-2024-22363 (SheetJS, corrette rispettivamente dalla 0.19.3 e 0.20.2), le versioni dichiarate sono successive alle correzioni; non è una certificazione di assenza di altre vulnerabilità. Fonti: https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq ; https://cdn.sheetjs.com/advisories/CVE-2023-30533 ; https://cdn.sheetjs.com/advisories/CVE-2024-22363 . Leaflet 1.9.4 è interessato da CVE-2025-69993 (contenuto HTML non sanitizzato nei popup, https://github.com/advisories/GHSA-h5cx-hfj5-x8v3). Nei due moduli mappa esaminati non si usa bindPopup/setPopupContent; divIcon riceve un elemento DOM costruito mediante textContent. Conservare tale regola; non considerare il rischio eliminato per eventuali nuovi usi.
La prima CI completa ha rilevato un test storico non aggiornato al refactoring R2 del loader Excel: corretto l'ancoraggio al corpo del validatore, senza modificare il validatore o ridurre i controlli. La CI non pubblica né modifica l'app.
