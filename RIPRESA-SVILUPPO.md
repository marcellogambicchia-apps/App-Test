# App-Test — ripresa sviluppo R13
Aggiornato 13 dicembre 2026.

## Istruzioni permanenti di Marcello
- Lavorare esclusivamente su marcellogambicchia-apps/App-Test, ramo main. Lanna 1.1.4 stabile intoccabile.
- Aggiornare l'app principale, non creare altri laboratori separati. Stesso indirizzo pubblico in uso, conservare tutti i dati e l'isolamento dello storage. Nessuna conferma intermedia necessaria.
- Mostrare versione completa dopo T, accanto a Lanna nell'intestazione, all'avvio e nelle informazioni. Aggiornare coerentemente service worker, hash SHA-256 e identificatore cache; verificare pubblicazione effettiva, non soltanto commit.
- Eseguire lavoro concreto; distinguere test eseguiti da test previsti. Aggiornare questo registro ad ogni revisione affinché una nuova chat riparta dal codice reale.

## Stato effettivo
- R12 commit 06b73d9bc068995f1612f8c4383072fb2b0c9ce7: fasi visibili, protezione riconferma.
- R13.1 commit 2f0e32eca8a8a038828c59ac85d3223a55c25496: modifica index.html, preparazione dei movimenti in blocchi da 500 in RAM con yield UI, salvataggio R12 invariato, etichetta 1.3.0T R13.1.
- Commit aab4859beb6e3913494e6abc7ec5fa72985f6eb0: aggiornamento sw.js e hash index. Pubblicazione web NON verificata; screenshot utente mostra ancora 1.3.0T. Collaudi reali non eseguiti.
- Laboratorio separato esiste ma utente NON lo vuole utilizzare; non proporlo nuovamente.
- Caso reale: 1533 da acquisire, 127 possibili doppioni esclusi, 2 in attesa di contabilizzazione esclusi; fallimento nella fase controllo memoria locale, messaggio limite di memoria del browser e archivio precedente ripristinato. Non presumere integrità senza verifica.

## Lavoro ancora da fare (R13)
1. Analizzare index.html: script lanna-app-test-storage (namespace lanna-app-test-v1:), lanna-idb-primary-bootstrap, DB LannaAppTestArchivioLocaleV1 store snapshots record live; MAIN lamiabp_pro_data_v1. Attualmente localSnapshot, restoreCache, stageVerifiedKeys, installMirror, flush, start, backupKeys, resetFinancialData, restoreWebR8 e syncBoundary dipendono dalla copia locale. universalImportVerified chiama stageVerifiedKeys prima di flush; questo è il collo di bottiglia. saveState usa safeSet e storage sincrono. Non confondere preparazione a blocchi in RAM con staging IndexedDB.
2. Integrare nell'app principale staging IndexedDB in blocchi da 500, dedup fra blocchi e archivio esistente conservando regole di banca, carta, duplicati confermati esplicitamente, saldo, storico, annullamento ultima importazione e profili. Conferma definitiva atomica con controllo revisione e readback; annulla non tocca archivio definitivo.
3. Eliminare copia finanziaria persistente in localStorage SOLO dopo migrazione verificata, senza cancellare preferenze, PIN, altri dati o altre app. Gestire avvio, salvataggi ordinari, backup/ripristino, sincronizzazione, revisioni concorrenti, crash e rollback. Possibile cache sincrona volatile in RAM per compatibilità da valutare; non lasciare scritture finanziarie su localStorage. Non disabilitare controlli integrità.
4. Collaudare davvero 1000, 5000, 10000 movimenti, duplicati fra blocchi, annullamento, conferma, riapertura, dati preesistenti, assenza copia finanziaria localStorage, regressione. Non dichiarare PASS senza esecuzione.
5. Aggiornare main, versione visibile completa, cache coerente e verificare effettiva pubblicazione sullo stesso sito. Non rinominare una modifica parziale come R13 completa. Non richiedere all'utente di ripetere queste istruzioni.

## Avvio nuova chat
Dire soltanto: «Riprendi Lanna App-Test dal file RIPRESA-SVILUPPO.md su GitHub e continua R13». Leggere il file e il main attuale prima di agire.

## Ultimo aggiornamento — R13.2 (sostituisce lo stato R13.1 sopra)
- Main: 527c538510a49336e8eac0aa26359bd8b3bfa8cf e f2bef7071a446b867182e1f96ed87542a3a0918f: cache finanziaria volatile RAM per chiavi lamiabp_ escluse preferenze; migrazione dopo verifica copia IndexedDB, rimozione copia fisica, lock esclusivo Web Locks, staging blocchi da 500 dopo conferma e commit diretto IndexedDB con CAS e rilettura. Il riconoscimento duplicati esistente usa l'intero lotto prima della suddivisione. Staging prima della conferma NON implementato; test annullamento, persistenza, regressione, migrazione e 1000/5000/10000 NON eseguiti. Controllo sintattico dei 3 script modificati eseguito con Function. Non dichiarare R13.2 stabile.
- Screenshot utente: ancora R13.1, 1639 da acquisire, 21 possibili doppioni esclusi, errore quota localStorage. Non è un test della R13.2.
- Individuato errore di release: assets/lanna-web.js richiede identificatore esadecimale a 12 caratteri, non r13-2-idb; corretto in index e sw con 13a2d120260d, hash ricalcolato e controllo sintassi worker. Commit a3f77c02bd12af7404acdb4cd1970f7314227d98 e 48f089dfbeb1cde79beabb2ad2d03c9a6ee629fb. Verifica pubblicazione esterna non riuscita (URL non accessibile dagli strumenti). R13.1 aveva rilevamento aggiornamenti disattivato dall'identificatore non valido. Per accesso alla rete senza cache del worker, stesso origin e percorso /App-Test/?walletpro_check=r132 (non cancellare storage). Fare backup prima di testare migrazione; chiudere altre schede App-Test. Verificare anche la gestione crash durante scritture ordinarie in RAM, revisione locale e preferenze persistenti; non presumere integrità in caso di interruzione.

## R13.3–R13.4 — interfaccia acquisizione
- R13.2: screenshot utente conferma avvio e analisi cartella, non ancora salvataggio. OneSignal di App-Test volutamente non configurato, Lanna stabile ha ID proprio da preservare nella futura migrazione.
- R13.3: pulsanti Movimenti finanziari e Documenti tecnici in capsule stile Lanna, selezione evidenziata e modalità scura; commit 13ed262 e 3651475.
- R13.4: elenchi inizialmente chiusi (file esclusi, file da verificare, elenco movimenti e date/schede tecniche incluse OCR); riepilogo e azioni conservati; avvisi visibili e apertura manuale. Commit b3f459a e d1e9133, hash e sintassi script verificati. Pubblicazione/resa browser e salvataggio reale ancora da verificare. Nessuna modifica alla logica finanziaria in queste due revisioni. Lanna stabile intatta.

- Collaudo utente R13.4: Marcello conferma «ok funziona» dopo le modifiche a capsule ed elenchi chiusi. Conferma positiva dell'interfaccia di acquisizione; non equivale a conferma esplicita di salvataggio massivo o persistenza dopo riapertura. Prossimo collaudo: acquisizione reale, verifica movimenti e riapertura, poi regressioni ancora aperte.

## R13.5 — audit di rilascio, 13 dicembre 2026
- Corretto il disallineamento note/versione: `manutenzione/aggiorna-cache.mjs`, `manutenzione/sw-template`, `assets/lanna-web.js`, index e sw. Versione 1.3.0T R13.5, release deterministica 8e5a8e881ae1, commit codice 7597475. Non usare identificatori arbitrari: rigenerare con lo script ufficiale.
- Workflow `.github/workflows/r13-release-audit.yml` a ogni push e PR. Run 49110058051: cache PASS 79 risorse, audit PASS 111 verifiche sintattiche e zero errori, regressioni esistenti PASS. Browser test saltato per incompatibilità Ubuntu 26.04; corretto runner Ubuntu 24.04. Run 49110132527: audit PASS, browser installati ma test bloccato dall'eval di waitForFunction vietato dalla CSP. Corretto test con polling da Node (commit 69003a2); run 49110290710 in attesa di risultato. CSP app NON allentata.
- Nuovo `manutenzione/r13-browser.mjs`: test vero index.html Chromium/WebKit, dati sintetici, migrazione, assenza copia fisica MAIN, dedup oltre 500, annullamento mediante eccezione durante staging, commit e riapertura 1000/5000/10000, archivio oltre 5 MiB, chiusura scheda durante staging. NON ancora prova completa UI Annulla, crash durante commit o salvataggi ordinari. Nessuna dichiarazione PASS browser senza log.
- Eliminati quattro README Wallet-PRO 3.0 e R13-laboratorio.html (restano nella cronologia Git). Manifest alias conservato intenzionalmente; manutenzione necessaria per CI; vendor PDF/OCR necessari offline. Da verificare esclusione di manutenzione dal deploy Pages, riduzione CSP inline e peso pacchetto. Nessuna modifica al motore finanziario in R13.5, Lanna stabile intatta.

## R13.5 — verifica successiva, 13 dicembre 2026
- Verificati i log reali del run 49110332763 sul commit 7c9ce2c: Chromium e WebKit PASS per 1000, 5000 e 10000 movimenti sintetici, annullamento mediante eccezione durante staging, commit, riapertura, recupero dopo interruzione dello staging; archivio preesistente conservato, copia MAIN fisica assente, chiave estranea preservata. Cache 79 risorse e suite regressioni PASS. Restano aperti test UI completa, crash durante commit e scritture ordinarie, Safari/iPhone fisico.
- Run Pages 49110331354 completato con successo per lo stesso commit; log Jekyll confermano esclusione della cartella manutenzione, compresi test, tool di release e collaudo; pubblicazione all'indirizzo https://marcellogambicchia-apps.github.io/App-Test/. Non verificata direttamente la risposta HTTP o la cache sul dispositivo utente. Esclusione dal sito non rende privati i file nel repository pubblico.
- CSP: aggiunta modalità sperimentale LANNA_STRICT_CSP=1 al test del vero index.html (commit 5dd0281), attivata come step non bloccante del workflow (c77a58b). La risposta HTTP di collaudo aggiunge script-src con hash SHA-256 dei blocchi inline (inclusi differiti) e script-src-attr 'none'; non modifica la CSP pubblicata. Verifica delle violazioni all'avvio/recupero e misure dimensioni HTML/gzip/vendor. Run 49114243612 ancora non concluso al momento del controllo; non dichiarare PASS per la CSP sperimentale senza leggere lo step e i log, il successo generale del job non basta. Stili inline non modificati.
- Inventario: index.html 2.121.316 byte, 84 tag script (74 senza src, 20 differiti). PDF, OCR e SheetJS risultano caricati su richiesta dal codice ma precache offline integrale preservata. PDF main/worker 3.140.370 byte; solo core OCR WASM e JS 8.196.675 byte. Nessuna libreria eliminata o compressione applicata. Prossimo intervento: verificare candidato CSP, poi riduzione reale con test delle funzioni UI e PDF/OCR offline; misurare prima di separare codice o risorse.
- Nessuna modifica a index.html, sw.js, release 8e5a8e881ae1, archivio finanziario o Lanna stabile in questo passaggio.

## R13.6 — CSP JavaScript, 13 dicembre 2026
- Run 49114243612: test CSP candidato PASS su Chromium e WebKit (1000/5000/10000, recupero staging), 74 hash inline; HTML 2.121.316 byte, gzip 622.079 byte. Il test copre API archivio e avvio, non tutte le UI/importazioni offline.
- R13.6: rimossa autorizzazione unsafe-inline per script, mantenuti hash SHA-256 (inclusi script differiti), script-src-attr none; stili inline e sorgenti già consentite invariate. Generazione hash integrata in aggiorna-cache.mjs; versione, note e cache coerenti, release a71cd79ab547. Nessuna modifica al motore finanziario o alle librerie.
- Collaudo CI e pubblicazione R13.6 da verificare; prove UI, OCR/PDF offline, Safari reale ancora aperte. Non dichiarare stabile.

- Controllo diretto del main: commit df0ed6c, release a71cd79ab547, 74 hash script, nessun unsafe-inline in script-src; unsafe-inline rimane solo per gli stili. Run 49116370622 audit/cache/regressioni PASS, browser ancora in corso al controllo.
- Commit 8f1411c: test della CSP meta effettiva senza header aggiuntivo; prova negativa con script non autorizzato. Commit fa09604: step CSP obbligatorio (non più continue-on-error). Nuovi risultati e deploy da verificare prima di dichiarare stabile. HTML e librerie non ancora alleggeriti; gzip iniziale 622.079 byte. Nessuna modifica ai dati o a Lanna stabile.

## R13.7 — candidato ottimizzazione offline, 13 dicembre 2026
- R13.6 verificata: run 49116470746, audit e browser PASS, rifiuto script inline non autorizzato PASS in Chromium e WebKit; Pages run 49116469572 PASS. Pubblicazione su GitHub Pages confermata dai log, non verifica su iPhone fisico.
- Rilevata una stringa base64 di 4.611.128 caratteri in vendor/tesseract-core.wasm.js, apparentemente duplicazione del file WASM separato. Non assumere uguaglianza: r137-candidato.mjs richiede uguaglianza byte per byte e SHA-256 prima di usare il file esterno, altrimenti si interrompe. Estrae anche il PNG originale dell'intestazione senza modificarne i pixel. Rigenera cache ufficiale nel checkout temporaneo. Nessun push automatico.
- r137-offline.mjs: test del vero sito con service worker attivo, rete disabilitata, riapertura app, estrazione e rendering PDF sintetico, OCR ita+eng sul canvas e verifica logo. Workflow aggiunto su main (2b1748f): prima baseline, poi candidato, audit e regressione IndexedDB/CSP. Run 49116801414 in attesa di risultato. Non dichiarare ottimizzazione riuscita prima di verificare i log. Se baseline fallisce, distinguere limiti del test da regressione reale.
- Versione pubblica ancora R13.6 a71cd79ab547. Le modifiche R13.7 sono solo strumenti di manutenzione e CI; nessuna modifica alle risorse dell'app pubblica, al DB o a Lanna stabile. Dopo PASS promuovere candidato atomico con versione completa R13.7, note, hash e cache, verificare deploy e test.

## R13.7 — candidato definitivo
- PDF.js 6.5.438: coppia ufficiale legacy, verificata dall'archivio npm con SHA-256, per risolvere `hashOriginal.toHex is not a function` / `getOrInsertComputed` riprodotti in Chromium 134. Nessuna modifica alle impostazioni CSP o al formato dell'archivio.
- Rimosso il duplicato WASM nell'OCR soltanto dopo confronto byte per byte; estratto senza modifiche il logo dall'HTML. Release `98f55620bf13`; 80 risorse precache, 111 controlli sintattici. Versione visibile 1.3.0T R13.7.
- Collaudo candidato: GitHub Actions run 49123295151. Il test di PDF e OCR ferma il server locale e controlla che una risorsa non in cache non risponda; PDF, OCR e logo devono restare disponibili. Il workflow successivo testa i file effettivamente pubblicati nel repository. Questo non è un test su iPhone fisico.
- Nessun reset dati o cambio di URL. Versione stabile Lanna e configurazione OneSignal di produzione non modificate.

## R13.8 — Andamento stipendio
- La richiesta generale in P.I.A. unisce gli accrediti della categoria Stipendio e il netto dei cedolini non rappresentati da un accredito dello stesso mese e importo. Le metriche del cedolino restano separate. La vista di una banca esclude i documenti non associati; le richieste esplicite a movimenti o cedolini mantengono le rispettive fonti.
- Verificati: regressione mirata, tutti i 20 script di regressione, audit (111 controlli), cache riproducibile e domanda reale in Chromium con archivio di prova. Nessuna modifica allo schema o all'archivio. Lanna stabile non inclusa. Verifiche iPhone fisico e pubblicazione non implicite in questi esiti.

## R13.9 — Riscontro visibile su «Sono qui»
- Il tasto del luogo esplicita il motivo quando la data non è oggi o la causale è online; ricerca, permessi, precisione e scadenza compaiono subito sotto il pulsante. Se il browser non risponde entro 15 secondi sblocca il pulsante e ignora risposte tardive. Non si aggiunge una posizione senza conferma e non si cambia la mappa di riepilogo.
- Verificati in Chromium con posizione simulata: salvataggio in bozza, data passata, permesso negato, precisione insufficiente, timeout e risultato tardivo. Non verificato il permesso del dispositivo di Marcello.

## R13.10 — Cerca una città nel movimento
- Campo digitabile per i luoghi di entrate e uscite. Usa l'indice GeoNames già presente in Lanna, senza inviare il testo al web. Nomi omonimi sono distinti; la selezione produce un centro città approssimativo nella bozza, salvato solo con l'azione già esistente. La ricerca della mappa principale e l'archivio non cambiano.
- Riprodotto il menu fisso e verificato in Chromium il nuovo campo con Nantes, Paceco e una ricerca non trovata che non sovrascrive il luogo già selezionato. R13.9 conserva il riscontro visibile del GPS.
- Completati anche il pannello movimento mobile (testata e Salva fermi, contenuto a scorrimento separato) e il link Google Maps nativo, che preserva la bozza quando si apre Maps in un'altra scheda. Solo i campi pubblici esplicitamente confermati vengono inviati a Maps. Flusso completo verificato con viewport mobile, rete Maps intercettata, ritorno dalla scheda e salvataggio in IndexedDB. Nessun test su iPhone fisico.

## R13.11 — Scorrimento solo verticale nell’editor mobile
- Il video di collaudo mostrava il modulo spostarsi lateralmente, mentre testata e azioni non si spostavano con il contenuto. Scorrimento orizzontale, gesto laterale e rimbalzo disattivati nel modulo; griglie limitate alla larghezza disponibile. Su schermi stretti la finestra mantiene altezza e posizione mentre si aprono i dettagli.
- Collaudo mobile in Chromium a 320 px: campi entro il pannello anche con Coordinate e Cerca negozio aperti, scorrimento verticale, Maps e ritorno, salvataggio. Non è un collaudo su iPhone fisico.

## R13.12 — Assegnazioni di luogo incomplete
- Mappa, dettaglio, chat e report possono mostrare il centro del comune dedotto dalla causale anche quando è già salvata un'etichetta compatibile senza coordinate. Nessuna riscrittura dell'archivio: punti salvati e scelte contrastanti restano intatti. Non geolocalizza acquisti online né comuni non presenti nell'indice. L'asset GeoNames è identico a 1.1.4.
- Regressione con i casi Brusciano, etichette compatibili e contrastanti, GPS e coordinate salvate, PayPal e comune assente.

## R13.13 — Analizza luoghi
- Pulsante blu accanto a Report PDF. Il nuovo indice pubblico CC BY 4.0 (7.894 comuni, dati ISTAT tramite ItaDatasets, circa 297 kB JSON / 103 kB gzip) entra nella cache verificata soltanto alla prima analisi, mai durante avvio, installazione o apertura mappa. Le causali restano sul dispositivo.
- Riconoscimento sui filtri correnti, solo per righe senza punto e con indicazione italiana compatibile. Le sigle provinciali disambiguano; conflitti, acquisti online e posizioni già definite non vengono modificati. I risultati restano visibili nella sessione e in report, ma l’archivio non viene riscritto. Si tratta di punti approssimativi del territorio comunale.
- Verificato in Chromium a 320 px il pulsante affiancato a Report PDF, zero richieste dell’indice aggiuntivo all’installazione o all’apertura mappa, una richiesta al clic, Pognano recuperato nei filtri attivi, copia successivamente disponibile offline e archivio invariato. Test ripetibile: manutenzione/r143-browser.mjs (Playwright).

## R13.14 — Lettura causali Bancomat
- La causale viene letta per intero per separare la parte del negozio dai riferimenti della carta e della transazione. Le sillabe separate dal PDF (es. «R if.») non fanno più scartare l’indirizzo. Il comune deve essere coerente con la sigla di provincia; una città nel riferimento bancario non è un luogo d’acquisto. Nessuna riscrittura dell’archivio.
- Caso Napoli riprodotto e verificato con riferimento spezzato, CAP, varianti di provincia e casi negativi. Gli indici geografici restano invariati.

## R13.15 — CAP senza provincia nelle causali Bancomat

- Legge il comune prima del CAP di cinque cifre anche se il PDF separa le cifre, con o senza sigla della provincia. Se indicata, la provincia resta vincolante. Il riferimento bancario, anche con punteggiatura separata, non entra nella ricerca.
- Verifica automatica con Marcianise, Napoli, separazioni diverse del CAP ed esclusione dei dati bancari e degli acquisti online. Nessuna riscrittura dell’archivio.

## R13.16 — Ricerca di città nella descrizione dell’acquisto

- Legge l’intero blocco esercente delle causali carta con Paese riconosciuto, anche quando contiene trattini interni. Se il formato non colloca la città alla fine, cerca un comune univoco fra le parole intere, inclusi i nomi composti. Conserva il filtro provincia, non tratta riferimenti bancari e nomi di strade come comuni, e non sceglie tra risultati ambigui.
- I caselli come Caserta Sud sono associati al comune, non alla posizione esatta dell’uscita. Posizioni confermate e archivio non modificati.

## R13.17 — Sigle provincia spezzate nelle causali Bancomat

- Legge sigle separate da spazi, ritorni a capo o punti se precedute da un CAP completo, e verifica la provincia del comune nell’indice caricato con Analizza luoghi. Coperto il caso Mosciano Sant’Angelo, senza modifiche all’archivio.

## R13.18 — Comuni completi e province senza CAP

- L’analisi dà priorità al nome completo del comune nell’indice italiano, anche se una lettura iniziale trovava solo un nome all’interno. Regolata collisione tra il comune Temù e il nome della piattaforma Temu, mantenendo esclusi gli acquisti online. Test su tutti i 7.894 comuni dell’indice per nome e provincia.
- Accetta la provincia spezzata senza CAP se può verificarla con il comune. Casello Giulianova–Mosciano associato a Mosciano Sant’Angelo solo nel formato Bancomat del casello, in base alla [scheda del Comune](https://www.comune.mosciano.te.it/vivere-il-comune-luoghi/mosciano-stazione/18-12.html). Gli altri nomi multipli restano ambigui. Nessun indice aggiuntivo o riscrittura d’archivio.

## R13.19 — Comune della ricerca anche nella mappa

- «Salva luogo» usa il centro del comune riconosciuto quando è compilato nel campo di ricerca e non è già stato scelto un punto preciso. Le ricerche esterne restano facoltative: il salvataggio non invia la causale.
- La mappa usa anche un comune affidabile già ricavato per la ricerca e può completare un nome di comune precedentemente salvato senza coordinate. Nessuna riscrittura automatica dell’archivio e nessun elenco più grande.
