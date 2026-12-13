import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {root} from './file-pubblici.mjs';

// This script changes only the disposable CI checkout; no push is performed.
const read=p=>fs.readFileSync(path.join(root,p));
const write=(p,v)=>fs.writeFileSync(path.join(root,p),v);
const sha=b=>createHash('sha256').update(b).digest('hex');
const corePath='vendor/tesseract-core.wasm.js', wasmPath='vendor/tesseract-core.wasm';
const old=read(corePath), source=old.toString('utf8');
const re=/\bz="data:application\/octet-stream;base64,([A-Za-z0-9+/=]+)";/g;
const matches=[...source.matchAll(re)];
assert.equal(matches.length,1,'Expected exactly one embedded WASM module');
const embedded=Buffer.from(matches[0][1],'base64'), external=read(wasmPath);
assert.equal(embedded.length,external.length,'WASM size differs');
assert.equal(sha(embedded),sha(external),'WASM copies are not identical; refuse optimization');
assert(embedded.equals(external),'WASM byte mismatch');
const changed=source.replace(re,'z="tesseract-core.wasm";');
write(corePath,changed);
console.log('OCR duplicate verified SHA-256:',sha(external));
console.log('OCR loader bytes:',old.length,'->',Buffer.byteLength(changed));
console.log('OCR gzip bytes:',gzipSync(old).length,'->',gzipSync(changed).length);

// Extract the exact header PNG, leaving all other UI and scripts unchanged.
const htmlPath='index.html', original=read(htmlPath), html=original.toString('utf8');
const logo=/(<img class="lanna-brand-logo" src=")data:image\/png;base64,([A-Za-z0-9+/=]+)(")/g;
const logos=[...html.matchAll(logo)];
assert.equal(logos.length,1,'Header logo anchor changed');
const logoBytes=Buffer.from(logos[0][2],'base64');
assert.equal(logoBytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
const logoPath='assets/lanna-header-logo.png';
assert(!fs.existsSync(path.join(root,logoPath)),'Unexpected existing header asset');
write(logoPath,logoBytes);
const lighter=html.replace(logo,'$1./'+logoPath+'$3');
write(htmlPath,lighter);
console.log('HTML bytes:',original.length,'->',Buffer.byteLength(lighter),'new PNG bytes:',logoBytes.length);
console.log('HTML gzip:',gzipSync(original).length,'->',gzipSync(lighter).length);
const result=spawnSync(process.execPath,['manutenzione/aggiorna-cache.mjs'],{cwd:root,stdio:'inherit'});
assert.equal(result.status,0,'Cache regeneration failed');
console.log('Candidate only; no release or push.');
