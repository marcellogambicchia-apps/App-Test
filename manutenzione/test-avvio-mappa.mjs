import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const asset=readFileSync(new URL('../assets/lanna-spending-map.js',import.meta.url),'utf8');
const source=asset.match(/\/\/ LAZY-MAP-START[^\n]*\n([\s\S]*?)\/\/ LAZY-MAP-END/)?.[1];
if(!source)throw Error('Missing lazy loader');
async function run(source,html){
 let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++;};
 const scripts=[],timers=new Map(),api={};let id=0,throwAppend=false;
 const document={createElement(){return {remove(){this.removed=true;}};},head:{append(s){if(throwAppend)throw Error('append');scripts.push(s);}}};
 const setTimeout=fn=>{timers.set(++id,fn);return id;},clearTimeout=i=>timers.delete(i);
 const load=new Function('document','globalThis','setTimeout','clearTimeout',source+'\nreturn {loadLeaflet,loadMapReport};')(document,api,setTimeout,clearTimeout);
 check(scripts.length===0,'no eager loading');
 check(!/<script[^>]+src="[^"]*leaflet-1.9.4.js/.test(html),'no eager leaflet tag');
 check(!/<script[^>]+src="[^"]*lanna-map-report.js/.test(html),'no eager report tag');
 const p=load.loadLeaflet(),q=load.loadLeaflet();check(p===q&&scripts.length===1,'concurrent leaflet loads share one request');
 check(scripts[0].src==='./assets/leaflet-1.9.4.js','local leaflet URL');
 api.L={map(){}};scripts[0].onload();check(await p&&await q,'leaflet ready');
 check(scripts[0].removed&&timers.size===0,'cleanup');
 check(await load.loadLeaflet()&&scripts.length===1,'no reload if ready');
 let rep=load.loadMapReport();check(scripts[1].src==='./assets/lanna-map-report.js','local report URL');
 scripts[1].onerror();check(!await rep,'network failure');
 rep=load.loadMapReport();scripts[2].onload();check(!await rep,'missing API failure');
 rep=load.loadMapReport();[...timers.values()][0]();check(!await rep&&scripts[3].removed&&timers.size===0,'timeout cleanup');
 throwAppend=true;check(!await load.loadMapReport()&&timers.size===0,'append failure');
 throwAppend=false;rep=load.loadMapReport();api.LannaMapReport={preview(){}};scripts[4].onload();check(await rep,'retry succeeds');
 check(await load.loadMapReport()&&scripts.length===5,'report reused');
 return n;
}
console.log('Avvio: '+await run(source,html)+' controlli simulati superati.');
