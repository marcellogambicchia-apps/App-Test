import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.match(/<script id="lanna-movimenti-actions-r22">([\s\S]*?)<\/script>/)?.[1];
if(!source)throw Error('Missing movement script');
function run(source){
 let count=0;
 const check=(v,m)=>{if(!v)throw Error(m);count++;};
 function setup(useIO){
  const events=new Map(),frames=new Map(),ios=[],mos=[];let serial=0,measurements=0;
  const listen=(target,type,fn)=>{const key=target+':'+type;events.set(key,[...(events.get(key)||[]),fn]);};
  const fire=(target,type)=>{for(const fn of events.get(target+':'+type)||[])fn({});};
  const node=(height=20,scroll=40)=>{const attrs=new Map();return {isConnected:true,classList:{add(){},remove(){}},get clientHeight(){measurements++;return height;},scrollHeight:scroll,setAttribute(k,v){attrs.set(k,v);},removeAttribute(k){attrs.delete(k);},getAttribute(k){return attrs.get(k)??null;}};};
  const a=node(),b=node(20,20),c=node(),d=node();
  const list=(name,nodes)=>({nodes,querySelectorAll(){return this.nodes;},closest(){return null;},addEventListener(t,f){listen(name,t,f);},contains(x){return this.nodes.includes(x);}});
  const income=list('income',[a,b]),expenses=list('expenses',[c]);
  const document={hidden:false,getElementById(id){return id==='incomeList'?income:id==='speseList'?expenses:null;},addEventListener(t,f){listen('doc',t,f);}};
  class IO{constructor(cb){this.cb=cb;this.added=[];this.removed=[];this.disconnected=0;ios.push(this);}observe(n){this.added.push(n);}unobserve(n){this.removed.push(n);}disconnect(){this.disconnected++;}emit(target,isIntersecting=true){this.cb([{target,isIntersecting}]);}}
  class MO{constructor(cb){this.cb=cb;}observe(target){mos.push({target,cb:this.cb});}}
  class RO{constructor(cb){this.cb=cb;}observe(){}}
  const window={IntersectionObserver:useIO?IO:undefined,ResizeObserver:RO,addEventListener(t,f){listen('window',t,f);}};
  const raf=fn=>{frames.set(++serial,fn);return serial;},cancel=id=>frames.delete(id);
  const flush=()=>{const f=[...frames.values()];frames.clear();for(const cb of f)cb();};
  new Function('document','window','IntersectionObserver','MutationObserver','ResizeObserver','requestAnimationFrame','cancelAnimationFrame',source)(document,window,IO,MO,RO,raf,cancel);
  return {a,b,c,d,income,expenses,ios,document,frames,fire,flush,measurements:()=>measurements,mutate:target=>mos.find(m=>m.target===target).cb()};
 }
 const s=setup(true),[i,e]=s.ios;
 check(i.added.length===2&&e.added.length===1,'initial observers');
 i.emit(s.a);i.emit(s.b);e.emit(s.c);s.flush();
 check(s.a.getAttribute('aria-expanded')==='false','long text');
 check(s.b.getAttribute('role')===null,'short text');
 s.mutate(s.income);check(i.added.length===2&&i.removed.length===0&&i.disconnected===0,'unchanged list');
 s.income.nodes=[s.b,s.d];s.a.isConnected=false;s.mutate(s.income);
 check(i.removed.length===1&&i.removed[0]===s.a,'removed node');
 check(i.added.length===3&&i.added[2]===s.d,'new node');
 check(e.added.length===1&&e.removed.length===0,'other list unaffected');
 i.emit(s.a);i.emit(s.d);s.flush();check(s.d.getAttribute('role')==='button','new text measured');
 s.fire('window','resize');check(s.frames.size===1,'single pending frame');
 s.document.hidden=true;s.fire('doc','visibilitychange');check(s.frames.size===0,'cancel pending on hide');
 const m=s.measurements();i.emit(s.d);s.fire('window','resize');s.mutate(s.income);s.flush();
 check(s.frames.size===0&&s.measurements()===m,'no hidden measurement');
 s.document.hidden=false;s.fire('doc','visibilitychange');check(s.frames.size===1,'resume frame');s.flush();check(s.measurements()>m,'resume measurement');
 s.fire('window','pageshow');check(s.frames.size===1,'bfcache resume');s.flush();
 const fallback=setup(false);fallback.flush();check(fallback.a.getAttribute('role')==='button'&&fallback.b.getAttribute('role')===null,'fallback without IO');
 fallback.document.hidden=true;fallback.fire('doc','visibilitychange');fallback.mutate(fallback.income);check(fallback.frames.size===0,'fallback hidden');
 fallback.document.hidden=false;fallback.fire('doc','visibilitychange');fallback.flush();check(fallback.c.getAttribute('role')==='button','fallback resumes');
 return count;
}
console.log('Movimenti: '+run(source)+' controlli simulati superati.');
