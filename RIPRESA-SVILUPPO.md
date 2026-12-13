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
