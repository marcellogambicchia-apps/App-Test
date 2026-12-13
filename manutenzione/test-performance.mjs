import {readFileSync} from 'node:fs';
export function testPerformance(html){
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++;};
 const source=html.match(/function e71ProcessDue\(\)\{[\s\S]*?\n  \}\n  function e71Init/)[0].replace(/\n  function e71Init$/,'');
 const reference=source.replace('let keys=null;','const keys=registeredMovementKeys();').replace('if(keys===null)keys=registeredMovementKeys();','');
 function run(src,fixture,size,hidden=false,corrupt=false){
  const copy=JSON.parse(JSON.stringify(fixture));
  let scans=0,visited=0;
  const state={expenses:Array.from({length:size},(_,i)=>({date:'2020-01-01',desc:'old'+i,amount:1})),bankIncomeEntries:[],monthly:{}};
  const key=(row,kind)=>kind+'|'+row.date+'|'+row.amount+'|'+row.desc;
  const window={LannaE71:{valid:c=>!!c,next:(a,c,o)=>c.dates[o-1]||null},localCalendarDate:()=> '2026-12-13',LannaMoney:{add:(a,b)=>a+b}};
  const func=new Function('stabilityMainCorrupt','document','window','registeredMovementKeys','e71Rules','bankFindC','isRegisteredMovement','state','makeZeroYear','movementKeys',src+';return e71ProcessDue;')(corrupt,{hidden},window,()=>{scans++;visited+=state.expenses.length+state.bankIncomeEntries.length;return new Set([...state.expenses.map(x=>key(x,'expense')),...state.bankIncomeEntries.map(x=>key(x,'income'))]);},k=>copy[k],()=>false,(r,k,s)=>s.has(key(r,k)),state,()=>Array(12).fill(0),(r,k)=>[key(r,k)]);
  const changed=func();return {changed,copy,state,scans,visited};
 }
 const rule=(dates,desc='rent',amount=10)=>({id:desc,cadence:{dates},ordinal:1,anchor:'2026-01-01',category:'Altro',desc,amount});
 const cases=[{expense:[],income:[]},{expense:[rule(['2027-01-01'])],income:[]},{expense:[rule(['2026-12-01','2026-12-02','2027-01-01'])],income:[rule(['2026-12-01'],'pay',20)]},{expense:[rule(['2026-12-01']),rule(['2026-12-01'])],income:[]},{expense:[rule(Array(510).fill('2026-12-01'))],income:[]},{expense:[rule(['2026-12-01'],'invalid',-1)],income:[]}];
 for(const size of [0,100,10000])for(const fixture of cases){
  const a=run(reference,fixture,size),b=run(source,fixture,size);
  check(JSON.stringify([a.changed,a.copy,a.state])===JSON.stringify([b.changed,b.copy,b.state]),'financial equivalence');
  check(b.scans===(b.changed?1:0),'only one index when needed');
 }
 check(run(source,cases[2],10000,true).scans===0,'hidden no scan');
 check(run(source,cases[2],10000,false,true).scans===0,'corrupt no scan');
 const composer=html.match(/<script id="lanna142-composer">([\s\S]*?)<\/script>/)[1];
 let resize=0,handlers={},active=true,hidden=false,intervals=0,cleared=0,observer;
 const i={value:'a',dataset:{},style:{height:'36px'},clientHeight:36,scrollHeight:36,addEventListener:(k,fn)=>handlers[k]=fn};
 const view={classList:{contains:()=>active}},button={};
 const document={readyState:'complete',get hidden(){return hidden},getElementById:id=>({lannaPaInput:i,'view-pa':view,lannaPaSend142:button})[id],addEventListener:(k,fn)=>handlers[k]=fn};
 const window={dispatchEvent:()=>resize++};
 new Function('document','window','Event','MutationObserver','setInterval','clearInterval',composer)(document,window,function(){},class{constructor(fn){observer=fn}observe(){}},()=>++intervals,()=>cleared++);
 check(resize===0,'same height no synthetic resize');i.value='b';handlers.input();check(resize===0,'same line no resize');
 i.value='a\nb';i.scrollHeight=60;handlers.input();check(resize===1&&i.style.height==='60px','new line resizes');
 i.value='';handlers.input();check(button.disabled===true,'send button remains responsive');
 hidden=true;handlers.visibilitychange();check(cleared===1,'hidden clears interval');hidden=false;handlers.visibilitychange();check(intervals===2,'resume creates one interval');observer();check(intervals===2,'no duplicate polling');
 return n;
}
console.log('Prestazioni: '+testPerformance(readFileSync(new URL('../index.html',import.meta.url),'utf8'))+' controlli superati.');
