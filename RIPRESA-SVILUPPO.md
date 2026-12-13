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
