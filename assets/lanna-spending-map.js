/* Location module for App Test only. No requests from the map, external tiles or background location. Optional public map search opens only from an explicit tap. */
(() => {
  'use strict';
  const cities = [
    ['Acerra',40.943,14.373],
    // Approximate town points: GeoNames 6543280 and 6538767 (CC BY 4.0), rounded.
    ['Castello di Cisterna',40.915,14.406],["Pomigliano d'Arco",40.908,14.386],
    ['Bari',41.126,16.869],['Bologna',44.494,11.343],
    ['Cagliari',39.223,9.122],['Catania',37.502,15.087],['Firenze',43.770,11.255],
    ['Genova',44.407,8.933],['Milano',45.464,9.190],['Napoli',40.852,14.268],
    ['Palermo',38.116,13.362],['Roma',41.903,12.496],['Torino',45.070,7.687],['Venezia',45.438,12.329]
  ];
  // Original schematic trace: low-detail country and island shapes, not a road map or legal boundaries.
  const outlines = [
    [[7.5,43.8],[7.1,44.1],[6.9,44.6],[7.0,45],[6.7,45.2],[7.1,45.5],[6.8,45.8],[7.8,45.9],[8.4,46.4],[9.2,46],[9.9,46.4],[10.5,46.5],[11.1,47.0],[12.2,47.0],[12.7,46.6],[13.7,46.5],[13.5,46.0],[13.8,45.6],[12.7,45.7],[12.3,45.5],[12.4,45.0],[12.3,44.5],[13.0,43.9],[13.6,43.6],[14.0,42.7],[14.8,42.1],[15.9,42.0],[16.2,41.8],[16.0,41.5],[17.0,41.1],[18.2,40.5],[18.5,40.0],[18.3,39.8],[17.9,40.2],[17.2,40.4],[16.7,40.0],[16.6,39.6],[17.1,39.3],[17.2,38.9],[16.6,38.8],[16.1,38.0],[15.7,37.9],[15.6,38.1],[15.9,38.7],[16.1,39.3],[15.6,40.0],[15.0,40.2],[14.8,40.6],[14.2,40.6],[14.1,40.9],[13.7,41.2],[13.0,41.2],[12.7,41.5],[12.2,41.8],[11.3,42.4],[10.6,42.9],[10.3,43.5],[10.1,44.0],[9.4,44.3],[8.9,44.4],[8.1,43.9]],
    [[12.4,38.1],[13.3,38.2],[13.5,38.0],[15.0,38.3],[15.6,38.2],[15.15,37.5],[15.3,37.05],[15.1,36.65],[14.5,36.75],[13.6,37.25],[12.65,37.55],[12.4,37.8]],
    [[8.2,40.9],[8.2,40.4],[8.4,40.1],[8.4,39.7],[8.4,39.0],[9.05,39.2],[9.6,39.1],[9.65,39.8],[9.8,40.2],[9.7,40.8],[9.3,41.25],[8.85,41.0]]
  ];
  const t=(it,en)=>globalThis.LannaLocale?.language?.()==='en'?en:it;
  const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const label=s=>typeof s==='string'?Array.from(s.trim()).slice(0,100).join(''):'';
  const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  function clean(raw){
    if(!raw||typeof raw!=='object'||!['gps','coordinates','city','archive','label'].includes(raw.source))return null;
    const name=label(raw.name);
    if(raw.source==='label')return name?{source:'label',name}:null;
    if(!finite(raw.lat,-90,90)||!finite(raw.lng,-180,180))return null;
    const v={source:raw.source,name,lat:raw.lat,lng:raw.lng};
    if(raw.source==='gps'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.day||''))v.day=raw.day;
    if(raw.source==='archive'&&raw.approximate===true)v.approximate=true;
    if(raw.source==='gps'&&finite(raw.accuracy,0,1e7))v.accuracy=raw.accuracy;
    return v;
  }
  function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  const online=d=>/\b(online|amazon|paypal|e commerce|ebay|aliexpress|temu|shein|bonifico|addebito|abbonamento|shopify|web|digitale)\b/.test(norm(d));
  const bankCities=new Map(cities.map(([n,lat,lng])=>[norm(n),{source:'city',name:n,lat,lng}]));
  const cityKeys=[...bankCities.keys()].sort((a,b)=>b.length-a.length);
  const localProvince=new Map([['acerra','na'],['napoli','na'],['castello di cisterna','na'],['pomigliano d arco','na']]);
  function cityFromDescription(desc){
    if(online(desc))return null;
    const left=String(desc??'').split(/[—–]|\s-\s/,1)[0].trim();
    const province=/\(([a-z]{2})\)\s*$/i.exec(left)?.[1]?.toLowerCase();
    const country=/\s+it(?:a)?\s*$/i.test(left);
    if(!province&&!country)return null;
    const unmarked=norm(left.replace(country?/\s+it(?:a)?\s*$/i:/\([a-z]{2}\)\s*$/i,''));
    // Known abbreviation with a trailing country code; no fuzzy guess or street-level match.
    const normalized=country?unmarked.replace(/\bcastello di c$/,'castello di cisterna'):unmarked;
    const tokenized=' '+normalized+' ';
    const found=cityKeys.filter(k=>tokenized.includes(' '+k+' '));
    if(found.length!==1||!normalized.endsWith(' '+found[0]))return null;
    if(province&&localProvince.get(found[0])!==province)return null;
    return bankCities.get(found[0]);
  }
  function placeSearch(merchant,city=''){
    const name=String(merchant).trim(),town=String(city).trim();
    const valid=s=>s.length>=2&&s.length<=75&&/^[\p{L}\p{M}][\p{L}\p{M} .’'&-]*$/u.test(s)&&
      !/\b(?:iban|xxxx|carta|pos|chip|bonifico|unired|contabilizzato|importo|pagamento|addebito)\b/.test(norm(s));
    if(!valid(name)||(town&&!valid(town)))return null;
    const u=new URL('https://www.google.com/maps/search/');
    u.searchParams.set('api','1');u.searchParams.set('query',[name,town].filter(Boolean).join(', '));
    return u.href;
  }
  function suggestion(desc,archive,skip){
    const text=norm(desc);
    if(/^(?:spesa|acquisto|pagamento)(?: (?:spesa|acquisto|pagamento|negozio|supermercato|alimentare|casa|varie|generico|pos|carta|contanti))*$/.test(text))return null;
    if(text.length<7||!text.includes(' ')||online(desc))return null;
    if(!Array.isArray(archive))return cityFromDescription(desc);
    // Confirm only a location stemming from an explicitly saved place; never learn from a prior suggestion.
    const options=new Map();
    for(const row of archive){
      if(row===skip||norm(row?.desc)!==text)continue;
      const place=clean(row.locationMapTest);
      if(!place||!['gps','coordinates','city'].includes(place.source))continue;
      // Do not infer the same branch if the description has multiple local points.
      options.set(place.lat+':'+place.lng,place);
      if(options.size>1)return cityFromDescription(desc);
    }
    const p=options.values().next().value;
    return p?{source:'archive',name:p.name,lat:p.lat,lng:p.lng,...(p.source==='city'?{approximate:true}:{})}:cityFromDescription(desc);
  }
  function make(tag,content,cl){const n=document.createElement(tag);if(content)n.textContent=content;if(cl)n.className=cl;return n;}
  function button(text,run,cl='mini-btn'){const b=make('button',text,cl);b.type='button';b.addEventListener('click',run);return b;}
  function input(parent,title,initial=''){
    const lab=make('label',title),i=make('input',null,'form-input');
    i.type='text';i.maxLength=100;i.value=initial;i.setAttribute('data-lanna-user-text','');
    lab.append(i);parent.append(lab);return i;
  }
  const positionName=p=>p?.name||(p?.lat!==undefined?[p.lat,p.lng].map(v=>v.toFixed(5)).join(', '):'');
  function field(parent,{desc,date,original,seed,archive,skip}){
    const host=make('details',null,'lsm-field');parent.append(host);
    const heading=make('summary',t('Luogo della spesa (facoltativo)','Spending location (optional)'));
    const controls=make('div',null,'lsm-field-body');host.append(heading,controls);
    const caption=make('p',t('Il luogo resta nell’archivio locale e nei backup che esporti. Non è incluso nel Conto Condiviso.','The location is kept in your local archive and exported backups. It is not included in Shared Account.'),'lsm-note');
    const status=make('p',null,'lsm-note');status.setAttribute('role','status');
    const name=input(controls,t('Nome del luogo','Place name'));
    name.placeholder=t('Es. Negozio o città','E.g. shop or city');
    const cityLabel=make('label',t('Centro di una città (facoltativo)','City centre (optional)'));
    const citySelect=make('select',null,'form-input');
    const blank=make('option',t('Scegli una città','Choose a city'));blank.value='';citySelect.append(blank);
    cities.forEach(([n])=>{const option=make('option',n);option.value=n;citySelect.append(option);});
    cityLabel.append(citySelect);controls.append(cityLabel);
    const quick=make('div',null,'lsm-actions');
    const precise=make('details',null,'lsm-coordinates');
    precise.append(make('summary',t('Inserisci coordinate','Enter coordinates')));
    const coords=make('div',null,'lsm-coordinate-grid');
    const latitude=input(coords,t('Latitudine','Latitude')),longitude=input(coords,t('Longitudine','Longitude'));
    latitude.inputMode=longitude.inputMode='decimal';precise.append(coords);
    const note=make('p',t('Usa il GPS solo se sei nel luogo di una spesa di oggi. Il sistema può usare servizi di posizione propri; Lanna non invia il luogo.','Use GPS only at the place of a purchase made today. Your system may use its own location services; Lanna does not send the location.'),'lsm-note');
    let base=clean(original),selected=base||clean(seed),deviceRequest=0,pending=false,suggestionText=null;
    name.value=selected?.name||'';
    if(!base&&selected?.source==='archive')suggestionText=norm(desc.value);
    const lockReason=()=>date.value!==today()?t('Posizione attuale disponibile solo per le spese di oggi.','Current location is only available for today’s expenses.'):online(desc.value)?t('Per una spesa online non viene usata la posizione attuale.','Current location is not used for online purchases.'):'';
    const setStatus=s=>{status.textContent=s;};
    const locate=button(t('Sono qui · Usa posizione','I’m here · Use location'),()=>{
      const why=lockReason();if(why){setStatus(why);return;}
      if(!navigator.geolocation){setStatus(t('Posizione non disponibile su questo dispositivo.','Location is not available on this device.'));return;}
      const request=++deviceRequest, requestDate=date.value;pending=true;
      setStatus(t('Cerco la posizione…','Finding your location…'));draw();
      const notAvailable=(e)=>{if(request!==deviceRequest||!host.isConnected)return;pending=false;draw();setStatus(e?.code===1?t('Accesso non consentito. Puoi indicare il luogo a mano.','Access denied. Enter the place manually instead.'):t('Posizione non trovata. Puoi indicare il luogo a mano.','Location not found. Enter the place manually instead.'));};
      try{
        navigator.geolocation.getCurrentPosition(({coords:c})=>{
          if(request!==deviceRequest||!host.isConnected)return;
          pending=false;
          if(lockReason()||date.value!==requestDate){draw();setStatus(t('Data o descrizione modificata: posizione non usata.','Date or description changed: location was not used.'));return;}
          if(!finite(c?.accuracy,0,1000)){notAvailable();return;}
          selected=clean({source:'gps',lat:+c.latitude.toFixed(5),lng:+c.longitude.toFixed(5),accuracy:Math.round(c.accuracy),day:requestDate,name:name.value});
          latitude.value=longitude.value=citySelect.value='';draw();
          setStatus(selected?t('Posizione da salvare ±','Position to save ±')+selected.accuracy+' m':t('Coordinate non valide.','Invalid coordinates.'));
        },notAvailable,{maximumAge:0,timeout:10000,enableHighAccuracy:true});
      }catch(e){notAvailable(e);}
    });
    const suggestionBox=make('div',null,'lsm-suggestion');
    const remove=button(t('Rimuovi luogo','Remove place'),()=>{
      ++deviceRequest;pending=false;selected=null;citySelect.value=name.value=latitude.value=longitude.value='';
      setStatus(t('Luogo rimosso dalla bozza. Conferma per salvare.','Place removed from the draft. Confirm to save.'));draw();
    });
    quick.append(locate,remove);
    const web=make('details',null,'lsm-coordinates');
    web.append(make('summary',t('Cerca negozio online','Find shop online')));
    const merchant=input(web,t('Solo il nome pubblico del negozio','Public shop name only'));
    const searchCity=input(web,t('Comune (facoltativo)','Town (optional)'));
    merchant.maxLength=searchCity.maxLength=75;
    merchant.autocomplete=searchCity.autocomplete='off';
    web.append(make('p',t('Si apre Google Maps con il nome e il comune che scrivi. Non incollare la causale. Il risultato non viene salvato in automatico.','Google Maps opens with the name and town you enter. Do not paste the transaction description. Results are not saved automatically.'),'lsm-note'),
      button(t('Cerca su Google Maps','Search Google Maps'),()=>{
        const url=placeSearch(merchant.value,searchCity.value);
        if(!url){setStatus(t('Scrivi solo il nome del negozio e, se vuoi, del comune: niente importi, codici o causali.','Enter only the shop and optional town name, not amounts, codes or descriptions.'));return;}
        globalThis.open(url,'_blank','noopener,noreferrer');
      }));
    controls.append(quick,note,precise,suggestionBox,web,status,caption);
    function drawSuggestion(){
      suggestionBox.replaceChildren();
      if(!host.open||selected||name.value.trim()||latitude.value.trim()||longitude.value.trim())return;
      const found=suggestion(desc.value,archive?.(),skip);
      if(found)suggestionBox.append(make('p',(found.source==='city'?t('Comune suggerito dalla causale, da verificare: ','Town suggested from the description, please verify: '):t('Da un’uscita locale con la stessa descrizione: ','From a local expense with the same description: '))+positionName(found),'lsm-note'),
        button(found.source==='city'?t('Usa il centro del comune','Use town centre'):t('Usa questo luogo','Use this place'),()=>{++deviceRequest;pending=false;selected=found;suggestionText=norm(desc.value);name.value=found.name;draw();}));
    }
    function draw(){
      locate.disabled=pending||!!lockReason();
      const why=lockReason();
      note.textContent=why||t('Usa il GPS solo se sei nel luogo della spesa. Il sistema può usare servizi di posizione propri; Lanna non invia il luogo.','Use GPS only at the place of purchase. Your system may use its own location services; Lanna does not send the location.');
      remove.hidden=!selected&&!name.value.trim()&&!latitude.value.trim()&&!longitude.value.trim()&&!pending;
      heading.textContent=t('Luogo della spesa','Spending location')+(selected&&selected.source!=='label'?' · '+positionName({...selected,name:label(name.value)}):' ('+t('facoltativo','optional')+')');
      drawSuggestion();
    }
    function updateControl(){
      if(['archive','city'].includes(selected?.source)&&suggestionText!==null&&suggestionText!==norm(desc.value)){
        selected=null;suggestionText=null;name.value='';
        setStatus(t('Descrizione cambiata: il luogo suggerito è stato rimosso dalla bozza.','Description changed: suggested place removed from this draft.'));
      }
      draw();
    }
    desc.addEventListener('input',updateControl);date.addEventListener('input',updateControl);date.addEventListener('change',updateControl);
    host.addEventListener('toggle',draw);
    name.addEventListener('input',draw);
    [latitude,longitude].forEach(i=>i.addEventListener('input',()=>{++deviceRequest;pending=false;draw();}));
    citySelect.addEventListener('change',()=>{
      ++deviceRequest;pending=false;
      const city=cities.find(([n])=>n===citySelect.value);
      if(!city){if(selected?.source==='city')selected=null;draw();return;}
      suggestionText=null;name.value=city[0];selected={source:'city',name:city[0],lat:city[1],lng:city[2]};
      latitude.value=longitude.value='';draw();
      setStatus(t('Punto approssimativo: centro città.','Approximate point: city centre.'));
    });
    if(selected||suggestion(desc.value,archive?.(),skip))host.open=true;draw();
    function value(){
      if(pending)return {error:t('Attendi la posizione o tocca Rimuovi luogo per annullare.','Wait for the location or tap Remove place to cancel.')};
      const n=label(name.value);
      let place=selected;
      if(latitude.value.trim()||longitude.value.trim()){
        const parse=s=>/^[+-]?\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN;
        place=clean({source:'coordinates',name:n,lat:parse(latitude.value),lng:parse(longitude.value)});
        if(!place)return {error:t('Inserisci coordinate valide: latitudine ±90°, longitudine ±180°.','Enter valid coordinates: latitude ±90°, longitude ±180°.')};
      }else if(place)place=clean({...place,name:n});
      else place=clean({source:'label',name:n});
      if(place?.source==='gps'){
        // Existing saved GPS coordinates stay attached if date/description are edited.
        const newPoint=base?.source!=='gps'||base.lat!==place.lat||base.lng!==place.lng||base.day!==place.day;
        if(newPoint&&(lockReason()||place.day!==date.value))return {error:t('Rimuovi la posizione attuale o usa un luogo manuale.','Remove the current location or enter a place manually.')};
      }
      return {place,changed:JSON.stringify(place)!==JSON.stringify(base)};
    }
    return {value};
  }
  const ns='http://www.w3.org/2000/svg';
  function svg(tag,attr={},text=''){
    const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,String(v));if(text)n.textContent=text;return n;
  }
  const eur=v=>new Intl.NumberFormat(t('it-IT','en-IE'),{style:'currency',currency:'EUR'}).format(v);
  const fmtDate=d=>String(d||'').split('-').reverse().join('/');
  let rows=null,year,edit,launch,mapDialog;
  function setRows(list,y,openEdit){
    rows=list;year=y;edit=openEdit;
    const host=document.getElementById('movCtlSpese');
    if(!host)return;
    if(!launch){launch=button('',openMap,'mini-btn lsm-open');host.querySelector('.bank-summary-c')?.after(launch);}
    launch.textContent=t('Mappa delle spese','Spending map');
    launch.hidden=!list;
    if(!list)mapDialog?.close();
  }
  function openMap(){
    if(!rows||mapDialog?.open)return;
    const d=make('dialog',null,'lsm-dialog');
    d.setAttribute('aria-labelledby','lsm-title');
    mapDialog=d;
    const panel=make('div',null,'lsm-panel');
    const bar=make('header',null,'lsm-bar');
    const header=make('div');const title=make('h2',t('Mappa delle spese','Spending map'));title.id='lsm-title';
    const month=document.getElementById('expenseMonthFilter')?.selectedOptions?.[0]?.textContent;
    const bank=document.querySelector('#bankCapsuleC .bank-logo-c')?.textContent?.trim();
    const search=document.getElementById('expenseSearch')?.value?.trim();
    header.append(title,make('p',[year,month,bank,search?('«'+search+'»'):null].filter(Boolean).join(' · '),'lsm-note'));
    bar.append(header,button(t('Chiudi','Close'),()=>d.close()));
    const tools=make('div',null,'lsm-filter');
    const lab=make('label',t('Categoria','Category'));
    const cat=make('select',null,'form-input');
    const all=make('option',t('Tutte le categorie','All categories'));all.value='';cat.append(all);
    const snapshot=rows;
    const categories=[...new Set(snapshot.map(({item})=>item.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    categories.forEach(k=>{const o=make('option',globalThis.LannaLocale?.text?.(k)||k);o.value=k;cat.append(o);});
    lab.append(cat);tools.append(lab);
    const details=make('p',null,'lsm-note');details.setAttribute('role','status');
    const mapHost=make('div',null,'lsm-canvas');
    const result=make('div',null,'lsm-results');
    panel.append(bar,tools,details,mapHost,result);d.append(panel);document.body.append(d);
    let focusGroup=null, zoomed=false, activeCluster=null;
    function draw(){
      if(!d.isConnected)return;
      const filtered=snapshot.filter(({item})=>!cat.value||item.category===cat.value);
      let arr=filtered.map(o=>({...o,place:clean(o.item.locationMapTest)}));
      const mapped=arr.filter(r=>r.place?.source&&r.place.source!=='label');
      const labels=arr.filter(r=>r.place?.source==='label');
      const noLocation=arr.length-mapped.length-labels.length;
      const total=mapped.reduce((sum,r)=>sum+Math.round(Math.abs(Number(r.item.amount)||0)*100),0)/100;
      details.textContent=t('Sulla mappa: ','On map: ')+mapped.length+' · '+eur(total)+' · '+t('Solo nome: ','Name only: ')+labels.length+' · '+t('Senza luogo: ','Without location: ')+noLocation;
      result.replaceChildren();mapHost.replaceChildren();
      if(mapped.length){
        // A coarse geographic view and an optional close-up of saved points. Longitudes outside
        // Italy remain plot-able on a coordinate grid; no implied streets/buildings.
        const v=make('div',null,'lsm-map-canvas');
        const W=520,H=340,hasElsewhere=mapped.some(({place:p})=>p.lat<35||p.lat>48||p.lng<6||p.lng>19.5);
        let b=hasElsewhere?fitBounds(mapped,3):[4.2,33.3,21.5,49.5];
        if(zoomed)b=fitBounds(mapped,.025);
        const midLat=(b[1]+b[3])/2, k=Math.max(.08,Math.cos(midLat*Math.PI/180));
        const sx=(b[2]-b[0])*k, sy=b[3]-b[1], scale=Math.min((W-50)/sx,(H-36)/sy);
        const P=(lng,lat)=>[W/2+(lng-(b[0]+b[2])/2)*k*scale,H/2-(lat-midLat)*scale];
        const surface=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':t('Carta schematica con punti delle spese','Schematic map with spending markers')});
        const gridStep=(b[3]-b[1])>25?20:(b[3]-b[1])>3?2:(b[3]-b[1])>.4?.2:.02;
        const lo=P(b[0],b[1]),hi=P(b[2],b[3]);
        for(let lon=Math.ceil(b[0]/gridStep)*gridStep;lon<b[2];lon+=gridStep){const [x]=P(lon,0);surface.append(svg('line',{x1:x,x2:x,y1:hi[1],y2:lo[1],class:'lsm-grid'}));}
        for(let lat=Math.ceil(b[1]/gridStep)*gridStep;lat<b[3];lat+=gridStep){const [,y]=P(0,lat);surface.append(svg('line',{x1:lo[0],x2:hi[0],y1:y,y2:y,class:'lsm-grid'}));}
        for(const points of outlines)surface.append(svg('polygon',{points:points.map(p=>P(...p).join(',')).join(' '),class:'lsm-land'}));
        v.append(surface);
        const coordsGroup=new Map();
        for(const m of mapped){
          const pt=P(m.place.lng,m.place.lat);
          let cluster=[...coordsGroup.values()].find(c=>Math.hypot(pt[0]-c.pt[0],pt[1]-c.pt[1])<24);
          if(!cluster){cluster={pt,indices:[],rows:[]};coordsGroup.set(m.idx,cluster);}
          cluster.indices.push(m.idx);cluster.rows.push(m);
        }
        for(const cluster of coordsGroup.values()){
          const location=cluster.rows.length>1?t('Spese in quest’area: ','Expenses in this area: ')+cluster.rows.length:positionName(cluster.rows[0].place);
          const btn=button(String(cluster.rows.length),()=>{
            activeCluster=cluster.indices;
            renderList(cluster.rows,labels,location);
            result.querySelector('h3')?.focus({preventScroll:true});
          },'lsm-marker');
          btn.title=location;btn.setAttribute('aria-label',location);
          btn.style.left=cluster.pt[0]/W*100+'%';btn.style.top=cluster.pt[1]/H*100+'%';v.append(btn);
        }
        mapHost.append(v);
        const bottom=make('div',null,'lsm-map-footer');
        bottom.append(make('p',t('Carta schematica offline · senza mappa stradale','Offline schematic map · no street map'),'lsm-note'),
          button(zoomed?t('Vista d’insieme','Overview'):t('Avvicina ai punti','Fit to markers'),()=>{
            zoomed=!zoomed;activeCluster=null;draw();mapHost.querySelector('.lsm-map-footer button')?.focus();
          }));
        mapHost.append(bottom);
      }else mapHost.append(make('p',t('Nessuna spesa con coordinate per questi filtri.','No expenses with coordinates for these filters.'),'lsm-empty'));
      focusGroup=activeCluster?mapped.filter(m=>activeCluster.includes(m.idx)):null;
      renderList(focusGroup||mapped,labels);
    }
    function renderList(mapped, labels, name){
      result.replaceChildren();
      if(activeCluster)result.append(button(t('Mostra tutti i punti','Show all markers'),()=>{activeCluster=null;draw();result.querySelector('h3')?.focus();}));
      const items=(entries,title)=>{
        if(!entries.length)return;
        const heading=make('h3',title);heading.tabIndex=-1;result.append(heading);
        for(const row of entries){
          const title=row.item.desc||row.item.category||t('Uscita','Expense');
          const loc=positionName(row.place)+((row.place.source==='city'||row.place.approximate)?t(' (centro città)',' (city centre)'):'');
          const card=make('article',null,'lsm-result');
          const copy=make('div');copy.append(make('strong',title),make('span',[fmtDate(row.item.date),loc].filter(Boolean).join(' · '),'lsm-note'));
          const buttons=make('div',null,'lsm-result-actions');buttons.append(make('strong',eur(Math.abs(Number(row.item.amount)||0))),
            button(t('Modifica luogo','Edit place'),()=>{d.close();edit?.(row.idx);}));
          card.append(copy,buttons);result.append(card);
        }
      };
      items(mapped,name||t('Spese sulla mappa','Expenses on the map'));
      items(labels,t('Luogo senza coordinate','Named places without coordinates'));
      if(!activeCluster){
        const suggested=[];
        for(const row of snapshot){
          if((cat.value&&row.item.category!==cat.value)||clean(row.item.locationMapTest))continue;
          const place=cityFromDescription(row.item.desc);
          if(place)suggested.push({...row,place});
          if(suggested.length>=30)break;
        }
        if(suggested.length){
          const h=make('h3',t('Comuni suggeriti dalla causale','Towns suggested from descriptions'));
          result.append(h,make('p',t('Controlla il comune e salva per mostrarlo sulla mappa.','Check and save the town to add it to the map.'),'lsm-note'));
          for(const row of suggested){
            const card=make('article',null,'lsm-result');
            const copy=make('div');copy.append(make('strong',row.place.name),make('span',[fmtDate(row.item.date),row.item.desc].filter(Boolean).join(' · '),'lsm-note'));
            card.append(copy,button(t('Verifica luogo','Check place'),()=>{d.close();edit?.(row.idx);}));
            result.append(card);
          }
        }
      }
    }
    cat.addEventListener('change',()=>{activeCluster=null;zoomed=false;draw();});
    d.addEventListener('close',()=>{d.remove();mapDialog=null;if(!document.getElementById('bankDialogC'))launch?.focus();});
    d.showModal();draw();bar.querySelector('button').focus();
  }
  function fitBounds(mapped,min){
    let x0=180,x1=-180,y0=90,y1=-90;
    for(const {place:{lng:x,lat:y}} of mapped){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const padX=Math.max(min,(x1-x0)*.10),padY=Math.max(min,(y1-y0)*.12);
    return [x0-padX,y0-padY,x1+padX,y1+padY];
  }
  globalThis.LannaSpendingMap=Object.freeze({field,clean,setRows,suggestion,placeSearch});
})();
