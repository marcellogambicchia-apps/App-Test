# App Test — Lanna 1.3.0T R13.5

Candidata tecnica al collaudo. Non è la versione stabile e non va distribuita agli utenti finali. Ramo `main` di App-Test. La CI esegue verifiche senza pubblicare.

## Preparazione
- Usare un'anteprima HTTPS privata su un origin o profilo browser separato da Lanna e Wallet-PRO.
- Usare esclusivamente dati sintetici. Le chiavi separate non costituiscono una barriera di sicurezza sullo stesso origin.
- Conservare backup cifrati esterni delle installazioni reali; non cancellare l'archivio né disinstallare l'app stabile.
- Su iPhone/iPad provare sia Safari sia la PWA aggiunta alla schermata Home; su Mac provare Safari. Prima apertura online, poi modalità aereo.

## Checklist collaudo fisico (da completare)
- [ ] Avvio, logo e versione; rientro dalla sospensione senza schermo bianco o zoom automatico.
- [ ] PIN attivo/disattivo, PIN errato, cambio PIN, recupero, due schede, blocco dopo ritorno in primo piano. Il PIN non cifra l'archivio.
- [ ] Movimenti entrata/uscita, modifica, cancellazione e ricerca; confronto saldi e totali prima e dopo riavvio.
- [ ] Banca singola, più banche, conto senza movimenti, totale; filtri coerenti in dashboard, grafici, widget e P.I.A.
- [ ] P.I.A.: stipendio per anno, storico, confronto, andamenti e formule multibanca, salvataggio widget; nessuna perdita di apprendimenti.
- [ ] Importazioni PDF, Excel, CSV, OCR in locale; anteprima, duplicati, bollette e cedolini. Provare file invalidi e grandi.
- [ ] Backup JSON e cifrato: esportazione, ripristino, password errata, archivio precedente preservato se errore.
- [ ] Mappa offline, immagini online solo su consenso, permesso posizione rifiutato, report PDF senza dati sovrapposti.
- [ ] Conto condiviso: due telefoni con R10, QR nuovo, invito scaduto, rifiuto della ricezione, scambio delle sole banche selezionate, revoca e disconnessione. Nessun cambio ai conti privati.
- [ ] Tastiera in chat, rotazione, modalità chiara/scura, navigazione rapida, uso ripetuto e memoria.
- [ ] Notifica locale con permesso negato/concesso; nessuna iscrizione OneSignal di produzione. Le notifiche remote sono da provare solo con configurazione test dedicata.
- [ ] Aggiornamento offline con bozza aperta, riavvio e cache verificata; nessun azzeramento dell'archivio.

## Test automatici
`node manutenzione/aggiorna-cache.mjs --check` e `node manutenzione/audit-consolidamento.mjs`, poi tutti i file `manutenzione/test-*.mjs`. Il workflow `.github/workflows/r13-release-audit.yml` esegue questi controlli a ogni push e pull request; il job separato esegue `manutenzione/r13-browser.mjs` con Playwright Chromium e WebKit. Il workflow non esegue deploy. Risultati nella scheda Actions di App-Test.

## Condizioni per la promozione
Tutte le prove fisiche critiche superate, archivi invariati, revisione finale degli advisory e dei punti DOM dinamici. La CSP consente ancora script inline. Il PIN è solo un blocco di interfaccia. Non dichiarare cifratura dell'archivio né assenza di vulnerabilità.


## R11 — correzione parziale acquisizione
- Capsule coerenti con l'anteprima documenti; conferma verde, annulla rosso, solo saldo blu, annullamento ultima importazione a capsula. Pulsanti prima dell’elenco movimenti.
- Scrittura delle chiavi che si riducono prima di quelle che crescono: riduce il picco transitorio della quota, senza cambiare il contenuto o rimuovere chiavi per fare spazio. Messaggio italiano/inglese di quota con ripristino verificato.
- Non risolve il limite permanente di localStorage: il collaudo con estratti conto grandi e l’eventuale eliminazione della dipendenza dalla cache sincrona restano necessari. Non promuovere a stabile.


## R12 — diagnosi acquisizione bloccata
- Prima della verifica duplicati compare un messaggio e viene ceduto il controllo al browser. Durante la conferma sono mostrate le fasi di preparazione, cache, scrittura, verifica, aggiornamento interfaccia e controllo finale. In caso di errore o verifica incerta è impedita la riconferma dalla stessa anteprima. Le verifiche contabili e IndexedDB restano invariate.
- Rimosso il secondo aggiornamento di storico e selezione anno dopo il successo, già effettuato dal percorso verificato. Il collo di bottiglia effettivo non è ancora riprodotto su WebKit; la quota permanente localStorage non è risolta.


## R13.5 — catena di rilascio riproducibile e test
- Formato della versione visibile, generatore cache e lettore note aggiornamento concordano su 1.3.0T R13.5. Release 8e5a8e881ae1. Generare le prossime cache tramite `node manutenzione/aggiorna-cache.mjs`, non con un tag arbitrario. CI deve verificare sia audit sia --check.
- Esecuzione CI 49110058051: --check PASS (79 risorse), audit PASS (111 controlli sintattici, errori []), regressioni esistenti PASS. Test browser non eseguito in quella run a causa di Ubuntu 26.04 non supportato da Playwright 1.51.1. Runner fissato a Ubuntu 24.04; run 49110132527 audit PASS, browser avviati, risultato da verificare.
- Nuovo test carica il vero index.html in profili sintetici separati: migrazione copia locale, preservazione archivio preesistente, controllo chiavi fisiche localStorage, 1000/5000/10000 righe, duplicati oltre confine 500, annullamento della preparazione con eccezione, commit/readback, riapertura, recupero dopo interruzione dello staging. Non è ancora un test completo del clic Annulla nell'anteprima, della perdita di processo durante il commit o di tutte le scritture ordinarie. Non dichiarare risolto il caso reale prima di un test riuscito.
- Rimosso laboratorio HTML isolato e quattro README di Wallet-PRO 3.0 dal main. La cronologia Git li conserva. Conservati `manifest.json` (alias di compatibilità dichiarato in file-pubblici.mjs), vendor PDF/OCR e manutenzione necessaria ai test. L'allowlist del precache non equivale a esclusione dei file dal sito GitHub Pages; verificare la configurazione del deploy prima di promozione.
- CSP inline e riduzione delle dimensioni rimangono aperte. Non eliminare script inline o vendor essenziali senza regressioni Safari, P.I.A., import PDF/OCR offline. La migrazione finanziaria non autorizza cancellazione indiscriminata di tutte le chiavi localStorage. Lanna stabile intatta.
