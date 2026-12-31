{
const C=window.CONFIG, $=s=>document.querySelector(s), P=C.personas;
const DEMO=(()=>{try{return window.top!==window}catch{return true}})();
const APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const NUBE=!DEMO&&window.NUBE?.projectId?window.NUBE:null;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const n1=n=>Number(n).toFixed(1).replace('.',',');
const cuantas=(n,a,b)=>`${n} ${n===1?a:b}`;
const idNuevo=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const guarda=(k,v)=>{try{v==null?localStorage.removeItem('mm-'+k):localStorage.setItem('mm-'+k,JSON.stringify(v))}catch{}};
const lee=k=>{try{return JSON.parse(localStorage.getItem('mm-'+k))}catch{return null}};
let tT; const toast=(t,f)=>{const e=$('#toast');e.textContent=t;e.classList.toggle('toca',!!f);e.onclick=()=>{e.classList.remove('on');f&&f()};e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),f?7000:3000)};

/* ---- fechas ---- */
const dia=f=>{const [a,m,d]=String(f).split('-').map(Number);return new Date(a,m-1,d)};
const hoy=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const noches=s=>s.desde&&s.hasta&&!s.aprox?Math.max(0,Math.round((dia(s.hasta)-dia(s.desde))/864e5)):0;
const faltan=s=>s.desde?Math.round((dia(s.desde)-dia(hoy()))/864e5):-1;
const cuando=s=>{ if(!s.desde) return 'Sin fecha'; const a=dia(s.desde), f=(d,o)=>d.toLocaleDateString('es-ES',o); if(s.aprox) return f(a,{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase()); const T={day:'numeric',month:'long',year:'numeric'}; if(!noches(s)) return f(a,T); const b=dia(s.hasta), y=a.getFullYear()===b.getFullYear(), m=y&&a.getMonth()===b.getMonth(); return `Del ${m?a.getDate():f(a,y?{day:'numeric',month:'long'}:T)} al ${f(b,T)}` };

/* ---- quién es quién ---- */
let yo=DEMO?lee('yo')||P[1].correo:lee('yo'); if(!P.some(p=>p.correo===yo)) yo=DEMO?P[1].correo:null;
P.forEach((p,i)=>document.documentElement.style.setProperty('--p'+(i+1),p.tinta));
const persona=c=>P.find(p=>p.correo===c), nombre=c=>persona(c)?.nombre||'Alguien', tinta=c=>persona(c)?.tinta||'#1f3a9e';
const otro=()=>P.find(p=>p.correo!==yo)||P[0], clavePag=(id,c)=>id+'__'+c.split('@')[0];

/* ---- datos en este móvil ---- */
let bd=null; const S=new Map(), G=new Map(), tengo=new Set(), memF=new Map();
const abrir=()=>new Promise(ok=>{try{const q=indexedDB.open('mapa-mudo',1);q.onupgradeneeded=()=>{for(const s of 'sgfx') q.result.createObjectStore(s,{keyPath:'id'})};q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch{ok(null)}});
const op=(st,modo,f)=>new Promise((ok,no)=>{ if(!bd) return ok(); const t=bd.transaction(st,modo), q=f(t.objectStore(st)); t.oncomplete=()=>ok(q?.result); t.onerror=t.onabort=()=>no(t.error) });
const ponS=async s=>{ await op('s','readwrite',o=>o.put(s)); S.set(s.id,s) };
const ponG=async g=>{ await op('g','readwrite',o=>o.put(g)); G.set(g.id,g) };
const ponF=async f=>{ if(!bd) memF.set(f.id,f); await op('f','readwrite',o=>o.put(f)); tengo.add(f.id) };
const quitaF=async id=>{ memF.delete(id); await op('f','readwrite',o=>o.delete(id)); tengo.delete(id) };
const cogeF=async id=>bd?await op('f','readonly',o=>o.get(id)):memF.get(id);
const FOTO=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const txt=(v,n)=>typeof v==='string'?v.slice(0,n):'', fec=v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
const limpiaS=d=>{ const lat=+d.lat, lon=+d.lon; if(!d||typeof d.id!=='string'||!(Math.abs(lat)<=90&&Math.abs(lon)<=180)) return null; return {id:d.id,nombre:txt(d.nombre,80)||'Sin nombre',lat,lon,viaje:txt(d.viaje,60),desde:fec(d.desde),hasta:fec(d.hasta),estado:d.estado==='deberes'?'deberes':'ido',idea:txt(d.idea,600),era:d.era?1:0,aprox:d.aprox?1:0,borrado:d.borrado?1:0,vaciado:d.vaciado?1:0,autor:txt(d.autor,120),rev:txt(d.rev,40)} };
const nota5=v=>typeof v==='number'&&v>=1&&v<=5?Math.round(v*10)/10:null;
const limpiaG=d=>{ if(!d||typeof d.id!=='string'||typeof d.sitio!=='string'||!persona(d.autor)) return null; const a={}; for(const [k] of C.asignaturas) if(d.asig?.[k]>=1&&d.asig[k]<=5) a[k]=Math.round(d.asig[k]); return {id:d.id,sitio:d.sitio,autor:d.autor,nota:nota5(d.nota),asig:a,volver:['si','quiza','no'].includes(d.volver)?d.volver:'',texto:txt(d.texto,4000),pregunta:txt(d.pregunta,600),respuesta:txt(d.respuesta,2000),fotos:(Array.isArray(d.fotos)?d.fotos:[]).filter(f=>typeof f?.id==='string'&&FOTO.test(f.mini)).slice(0,24).map(f=>({id:f.id,mini:f.mini})),rev:txt(d.rev,40)} };

/* ---- notas ---- */
const sitios=e=>[...S.values()].filter(s=>!s.borrado&&(!e||s.estado===e)), pag=(s,c)=>c?G.get(clavePag(s.id,c)):null;
const tapada=(s,g)=>C.notaCiega!==false&&yo&&g.autor!==yo&&g.nota!=null&&pag(s,yo)?.nota==null;
const pags=s=>P.map(p=>pag(s,p.correo)).filter(Boolean);
const nota=s=>{ const l=pags(s).filter(g=>g.nota!=null&&!tapada(s,g)); return l.length?Math.round(l.reduce((a,g)=>a+g.nota,0)/l.length*10+1e-6)/10:null };
const califica=n=>C.calificaciones.filter(v=>n>=v[0]).pop()?.[1]||C.calificaciones[0][1];
const lugar=s=>Mapa.info(s.lat,s.lon), fotosDe=s=>pags(s).flatMap(g=>g.fotos.map(f=>({...f,autor:g.autor})));
const porFecha=(a,b)=>(b.desde||'0').localeCompare(a.desde||'0')||b.id.localeCompare(a.id);
const cartaPara=s=>{ const t=yo&&pag(s,otro().correo); return !!(t?.pregunta&&!pag(s,yo)?.respuesta) }, misCartas=()=>yo?sitios('ido').filter(cartaPara):[];
const meFaltan=()=>yo?sitios('ido').filter(s=>pag(s,yo)?.nota==null):[];

const CERCO='<path pathLength="1" d="M34 5C16 3 4 15 5 31c1 15 14 25 29 24 14-1 23-12 21-27C53 13 42 5 25 8"/>';
const cerco=`<svg class="cerco" viewBox="0 0 60 60" preserveAspectRatio="none" aria-hidden="true">${CERCO}</svg>`;
const est=(n,c)=>`<span class="est" style="--p:${n/5*100}%${c?`;--t:${c}`:''}" role="img" aria-label="${n1(n)} de 5"></span>`;
const LIBRO='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';
const chin=s=>{ const n=nota(s); return s.estado==='deberes'?`<div class="chin deb">${LIBRO}</div>`:n==null?'<div class="chin falta"><b>?</b></div>':`<div class="chin">${cerco}<b>${n1(n)}</b></div>` };

/* ---- mapa ---- */
const minZ=()=>Math.max(.5,Math.log2(innerWidth/256)-.05);
const map=L.map('mapa',{zoomControl:false,attributionControl:false,minZoom:minZ(),maxZoom:DEMO?11:18,zoomSnap:.25,zoomDelta:1,wheelPxPerZoomLevel:90,center:[41,-2],zoom:4,maxBounds:[[-72,-215],[86,215]],maxBoundsViscosity:.9});
const suelo=new Mapa.Suelo({zIndex:1,noWrap:true,keepBuffer:1,maxNativeZoom:10,maxZoom:18,updateWhenZooming:false,bounds:[[-85,-180],[85,180]]}).addTo(map);
const rot=new Mapa.Rotulos();
if(!DEMO){ L.control.attribution({position:'bottomleft',prefix:false}).addTo(map); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{className:'calles',minZoom:9,maxZoom:19,zIndex:2,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).on('tileload',()=>{ if(!rot.calle){ rot.calle=true; rot.pinta() } }).on('tileerror',()=>{ if(rot.calle&&!navigator.onLine){ rot.calle=false; rot.pinta() } }).addTo(map) }
rot.addTo(map);
addEventListener('resize',()=>map.setMinZoom(minZ()));
const rutas=L.layerGroup().addTo(map), pines=L.layerGroup().addTo(map); let clave='', caeId=null, selId=null;
// Manda la nota más alta. El que no cabe se mete detrás si es del mismo viaje o si queda tapado; si no, se queda en un punto.
const pisa=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const pintaPines=()=>{ pines.clearLayers(); const z=map.getZoom(), l=sitios().map(s=>({s,q:map.project([s.lat,s.lon]),f:s.estado==='ido'?fotosDe(s)[0]:null})), puestos=[], cerca=z>=5.5||l.length<=20, marca=(s,o)=>L.marker([s.lat,s.lon],o).addTo(pines);
  const caja=e=>{ const w=e.f?23:20,a=e.f?63:48; return [e.q.x-w,e.q.y-a,e.q.x+w,e.q.y+2] };
  l.sort((a,b)=>(b.s.id===selId||b.s.id===caeId)-(a.s.id===selId||a.s.id===caeId)||(b.s.estado==='ido')-(a.s.estado==='ido')||(nota(b.s)??0)-(nota(a.s)??0)||!!b.f-!!a.f||porFecha(a.s,b.s));
  const mismo=(a,b)=>a.viaje&&a.viaje.toLowerCase()===b.viaje.toLowerCase(), sueltos=[];
  for(const e of l){ const {s,q,f}=e, c=caja(e), junto=l.filter(x=>Math.hypot(x.q.x-q.x,x.q.y-q.y)<14).map(x=>x.s), nue=pags(s).some(g=>g.nueva)||s.nueva;
    const cabe=s.id===selId||s.id===caeId||(junto.length===1||!puestos.some(p=>junto.includes(p.s)))&&(cerca?!puestos.some(p=>pisa(p.c,c)):!l.some(x=>x!==e&&Math.hypot(x.q.x-q.x,x.q.y-q.y)<46));
    e.nue=nue; e.junto=junto;
    if(cabe){ puestos.push({s,c,e,pila:[]}); continue }
    const tapado=p=>q.x>p.c[0]-4&&q.x<p.c[2]+4&&q.y>p.c[1]-4&&q.y<p.c[3]+3, choca=puestos.filter(p=>p.s.estado==='ido'&&s.estado==='ido'), casa=choca.find(p=>mismo(p.s,s)&&pisa(p.c,c))||choca.find(tapado);
    casa?casa.pila.push(e):sueltos.push(e) }
  for(const {s,e,pila} of puestos){ const n=nota(s), f=e.f, nue=e.nue||pila.some(x=>x.nue), tras=pila.slice(0,2).map((x,i)=>`<div class="foto tras t${i+1}">${x.f?`<img src="${h(x.f.mini)}" alt="">`:''}<b></b></div>`).reverse().join('');
    marca(s,{title:s.nombre+(pila.length?` y ${pila.length} más`:''),alt:(s.estado==='deberes'?`${s.nombre}, pendiente`:`${s.nombre}, ${n==null?'sin nota':'nota '+n1(n)}`)+(pila.length?`, y ${pila.length} más`:''),zIndexOffset:s.estado==='ido'?500:0,icon:L.divIcon({className:'pin'+(s.id===caeId?' cae':'')+(s.id===selId?' sel':''),iconSize:[48,64],iconAnchor:[24,64],html:`<div>${tras}${f?`<div class="foto"><img src="${h(f.mini)}" alt=""><b>${n==null?'?':n1(n)}</b></div>`:chin(s)}${nue?'<span class="nue"></span>':''}${pila.length?`<span class="tapa">+${pila.length}</span>`:''}</div>`})}).on('click',()=>selId===s.id?ver(s.id):pila.length?abrePila([s,...pila.map(x=>x.s)]):e.junto.length>1?abreMonton(e.junto):ver(s.id)) }
  for(const {s,q,nue,junto} of sueltos) marca(s,{title:s.nombre,alt:s.nombre,zIndexOffset:puestos.some(p=>pisa(p.c,[q.x-4,q.y-4,q.x+4,q.y+4]))?-3000:700,icon:L.divIcon({className:'punto'+(s.estado==='deberes'?' deb':'')+(nue?' nue2':''),iconSize:[30,30],iconAnchor:[15,15],html:'<i></i>'})}).on('click',()=>junto.length>1?abreMonton(junto):ver(s.id));
  if(rutas.mg){ const libres=sueltos.map(e=>({c:[e.q.x-9,e.q.y-9,e.q.x+9,e.q.y+9]})); const o=map.project([OR.lat,OR.lon]), ops=[[4,-26],[14,-26],[4,2],[14,2],[-30,-26],[-40,-26],[-30,2]], p=ops.find(([x,y])=>![...puestos,...libres].some(p=>pisa(p.c,[o.x+x-2,o.y+y-2,o.x+x+28,o.y+y+28]))); rutas.mg.setOpacity(p?1:0); rutas.mg.setIcon(iconoMg(p||ops[0])) }
  caeId=null };
const porNota=(a,b)=>(nota(b)??0)-(nota(a)??0)||porFecha(a,b);
const abrePila=l=>{ const v=l[0].viaje, uno=v&&l.every(s=>s.viaje.toLowerCase()===v.toLowerCase()); abre(`<div class="t"><h2 class="tit">${uno?h(v):`${l.length} sitios por aquí`}</h2>${uno?`<p class="gris">${l.length} sitios en este viaje</p>`:''}</div><div class="t">${[...l].sort(porNota).map(fila).join('')}</div>`,{nombre:uno?v:'Sitios de esta zona'}); enlaza(papel) };
const abreMonton=l=>{ const b=L.latLngBounds(l.map(s=>[s.lat,s.lon])); if(map.distance(b.getNorthWest(),b.getSouthEast())>400&&map.getZoom()<map.getMaxZoom()) return map.flyToBounds(b,{paddingTopLeft:[60,120],paddingBottomRight:[60,140],maxZoom:map.getMaxZoom(),duration:.6});
  abre(`<div class="t"><h2 class="tit">${l.length} veces aquí</h2></div><div class="t">${[...l].sort(porFecha).map(fila).join('')}</div>`,{nombre:'Sitios en este punto'}); enlaza(papel) };
map.on('zoomend',()=>{ pintaPines(); if(hebras) sueltaCuerda() });
const OR=C.origen, CORAZON='<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27C6 19.500 3 14.500 3 9.800 3 6 5.900 3.300 9.400 3.300c2.700 0 5 1.500 6.600 4.200 1.600-2.700 3.900-4.200 6.600-4.200C26.100 3.300 29 6 29 9.800c0 4.700-3 9.700-13 17.200z"/></svg>';
const nudos=()=>[OR,...sitios('ido').filter(s=>s.desde).sort((a,b)=>-porFecha(a,b))];
const kmCuerda=()=>{ const n=nudos(); let k=0; for(let i=1;i<n.length;i++) k+=L.latLng(n[i-1].lat,n[i-1].lon).distanceTo([n[i].lat,n[i].lon]); return Math.round(k/1000) };
let hebras=null, tocando=0, fundido=0; const TRAMOS=4;
const trenza=()=>{ const n=nudos(), z=map.getZoom(), P2=n.map(x=>map.project([x.lat,x.lon],z)); if(n.length<2) return null; const u=P2[P2.length-1]; P2.push(L.point(u.x+36,u.y+34)); const c=[], corte=[0]; let largo=0;
  for(let i=1;i<P2.length;i++){ const a=P2[i-1],b=P2[i],d=a.distanceTo(b); if(d<3) continue; const g=i===P2.length-1?-.35:.17*(i%2?1:-1), q=L.point((a.x+b.x)/2-(b.y-a.y)*g,(a.y+b.y)/2+(b.x-a.x)*g), k=Math.max(8,Math.min(420,Math.ceil(d/4))); for(let j=0;j<=k;j++){ const t=j/k,x=(1-t)*(1-t)*a.x+2*t*(1-t)*q.x+t*t*b.x,y=(1-t)*(1-t)*a.y+2*t*(1-t)*q.y+t*t*b.y; if(c.length){ const p=c[c.length-1]; largo+=Math.hypot(x-p[0],y-p[1]) } c.push([x,y,largo]) } corte.push(c.length-1) }
  const o=[[],[]]; c.forEach(([x,y,l],i)=>{ const p=c[Math.max(0,i-1)],q=c[Math.min(c.length-1,i+1)],m=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=-(q[1]-p[1])/m,ny=(q[0]-p[0])/m,s=2.4*Math.sin(l/26*Math.PI*2); [s,-s].forEach((w,k)=>o[k].push(map.unproject([x+nx*w,y+ny*w],z))) }); o.corte=corte; return o };
const sueltaCuerda=()=>{ cancelAnimationFrame(tocando); clearTimeout(fundido); rutas.clearLayers(); hebras=null; $('#vCuerda').setAttribute('aria-pressed','false') };
const recorre=()=>{ if(hebras) return sueltaCuerda(); const n=nudos(); if(n.length<2) return toast('La cuerda sale con el primer viaje que tenga fecha'); map.fitBounds(n.map(s=>[s.lat,s.lon]),{paddingTopLeft:[56,170],paddingBottomRight:[70,150],maxZoom:7,animate:false}); const o=trenza(); if(!o) return;
  const l=(color,weight,opacity=1)=>L.polyline([],{color,weight,opacity,lineCap:'round',interactive:false,smoothFactor:.5}).addTo(rutas), ls=[l('#fff',7,.85),...P.map(p=>l(p.tinta,2.6))]; hebras={o,ls}; $('#vCuerda').setAttribute('aria-pressed','true');
  const N=o[0].length, saltos=o.corte.length-1, T=Math.min(22000,1400+saltos*650), t0=performance.now(), quieta=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const hasta=m=>{ let k=0; while(k<saltos&&o.corte[k+1]<m) k++; const a=o.corte[Math.max(0,k-TRAMOS+1)]; ls[0].setLatLngs(o[0].slice(a,m)); ls[1].setLatLngs(o[0].slice(a,m)); ls[2]?.setLatLngs(o[1].slice(a,m)) };
  const paso=t=>{ const e=quieta?1:Math.min(1,Math.max(0,(t-t0)/T)), h=e*saltos, k=Math.min(saltos-1,Math.floor(h)); hasta(Math.max(2,Math.round(o.corte[k]+(o.corte[k+1]-o.corte[k])*(h-k))+(e===1?1:0))); if(e<1) return tocando=requestAnimationFrame(paso);
    const u=n[n.length-1]; L.marker([u.lat,u.lon],{title:'¿Cuál es el siguiente?',alt:'¿Cuál es el siguiente?',zIndexOffset:1200,icon:L.divIcon({className:'fin late',iconSize:[34,32],iconAnchor:[-19,-19],html:CORAZON})}).on('click',()=>ir('deberes')).addTo(rutas); fundido=setTimeout(sueltaCuerda,9000) }; tocando=requestAnimationFrame(paso) };
const iconoMg=([x,y])=>L.divIcon({className:'mg',iconSize:[26,26],iconAnchor:[-x,-y],html:'<b>Mg</b>'});
if(OR) rutas.mg=L.marker([OR.lat,OR.lon],{title:OR.nombre,alt:OR.nombre,zIndexOffset:300,icon:iconoMg([4,-26])}).on('click',()=>{ situar(OR.lat,OR.lon,6); abre(`<div class="t"><div class="mg grande"><b>Mg</b></div><h2 class="tit" style="margin-top:14px">${h(OR.titulo)}</h2><p class="lug">${h(OR.nombre)}</p><p style="white-space:pre-wrap;margin-top:12px">${h(OR.texto)}</p></div>${nudos().length>1?`<div class="acc"><button class="b1" id="rec">Recorrer la cuerda, ${kmCuerda().toLocaleString('es-ES')} km</button></div>`:''}`,{nombre:OR.nombre}); if($('#rec')) $('#rec').onclick=()=>{ cierra(); recorre() } }).addTo(rutas.origen=L.layerGroup().addTo(map));
$('#vCuerda').onclick=()=>recorre();
const claves=e=>{ const o=new Set(); for(const s of sitios(e)){ const i=lugar(s); if(i.clave){ o.add(i.clave); o.add(i.c) } } return o };
const cuenta=()=>{ const p=new Set(),t=new Set(),v=new Set(),c=new Set(); for(const s of sitios('ido')){ const i=lugar(s); if(!i.clave) continue; (i.oficial?p:t).add(i.c); if(i.prov) v.add(i.prov); if(i.cont&&!/Seven/.test(i.cont)) c.add(i.cont) } return {p:p.size,t:t.size,v:v.size,c:c.size} };
const pintaMapa=()=>{ const a=claves('ido'), b=claves('deberes'), k=[...a].sort()+'|'+[...b].sort(); Mapa.marca(a,b); if(k!==clave){ clave=k; suelo.redraw() } rot.pinta(); pintaPines(); if(hebras) sueltaCuerda();
  const n=cuenta(), e=$('#sub'); e.textContent=sitios('ido').length?`${cuantas(n.p,'país','países')} y ${cuantas(n.v,'provincia','provincias')}`:'A pie de vía. Pulsa + para salir'; pintaHistoria() };
const pintaHistoria=()=>{ $('#historia')?.remove(); if(DEMO||S.size||!yo||!C.historia?.length||$('#instala')||vista!=='mapa'||lee('sinhistoria')||(NUBE&&!enLinea)) return; const d=document.createElement('div'); d.id='historia'; d.className='tarj'; d.innerHTML=`<h3>Ya lleváis cuerda gastada</h3><p>${h(C.historia.map(x=>x.nombre).join(', '))}. ¿Los pongo en el mapa? Las notas, fechas y fotos son cosa vuestra.</p><div class="fila"><button class="b1" id="hiS">Ponerlos</button><button class="b2" id="hiN">Empezar en blanco</button></div>`; document.body.append(d); $('#hiN').onclick=()=>{ guarda('sinhistoria',1); d.remove() }; $('#hiS').onclick=async()=>{ d.remove(); await ponHistoria(); todo(); encuadra(); setTimeout(recorre,500); sincroniza() } };
const ponHistoria=async()=>{ for(const x of C.historia) if(!S.has(x.id)) await ponS({...limpiaS({...x,desde:x.mes+'-01',hasta:x.mes+'-01',aprox:1,autor:yo,rev:idNuevo()}),...(DEMO?{}:{pend:1})}) };
const encuadra=(anima)=>{ let l=sitios('ido').length?sitios('ido'):sitios(); if(l.length>=8){ const md=k=>l.map(s=>s[k]).sort((a,b)=>a-b)[l.length>>1], c=[md('lat'),md('lon')]; l=[...l].sort((a,b)=>map.distance(c,[a.lat,a.lon])-map.distance(c,[b.lat,b.lon])).slice(0,Math.ceil(l.length*.9)) } const o={paddingTopLeft:[56,170],paddingBottomRight:[56,130],maxZoom:7,animate:!!anima}; l.length?map.fitBounds(l.map(s=>[s.lat,s.lon]),o):map.setView([40,-2],4.5,{animate:!!anima}) };
$('#vMundo').onclick=()=>map.setView([22,8],map.getMinZoom()); $('#vNos').onclick=()=>encuadra(true);
const situar=(lat,lon,z)=>{ const zz=Math.max(z,map.getZoom()); if(innerWidth>=760) return map.setView([lat,lon],zz); map.setView(map.unproject(map.project([lat,lon],zz).add([0,map.getSize().y*.32]),zz),zz) };

/* ---- hoja ---- */
const hoja=$('#hoja'), papel=$('#papel'); let foco=null;
const abre=(html,{alta=false,osc=false,nombre='Ficha'}={})=>{ if(!hoja.classList.contains('on')) foco=document.activeElement; papel.innerHTML=html; papel.scrollTop=0; hoja.setAttribute('aria-label',nombre); hoja.style.setProperty('--dy','0px'); hoja.classList.toggle('alta',alta); hoja.inert=false; hoja.classList.add('on'); $('#velo').hidden=false; $('#velo').classList.toggle('osc',osc); papel.focus({preventScroll:true}) };
const cierra=()=>{ if(!hoja.classList.contains('on')) return; hoja.classList.remove('on','drag'); hoja.inert=true; $('#velo').hidden=true; if(selId){ selId=null; pintaPines() } foco?.focus?.({preventScroll:true}) };
$('#cerrar').onclick=$('#velo').onclick=cierra;
addEventListener('keydown',e=>{ if(!$('#visor').hidden&&/^Arrow(Left|Right)$/.test(e.key)) return pasa(e.key==='ArrowLeft'?-1:1); if(e.key!=='Escape') return; if(!$('#visor').hidden) $('#visor').hidden=true; else if(hoja.classList.contains('on')) cierra(); else if(!$('#elegir').hidden) finElegir() });
{ let y0=null,dy=0; const a=$('#asa'); a.onpointerdown=e=>{y0=e.clientY;dy=0;a.setPointerCapture(e.pointerId);hoja.classList.add('drag')}; a.onpointermove=e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);hoja.style.setProperty('--dy',dy+'px')}; a.onpointerup=a.onpointercancel=()=>{ if(y0==null)return; y0=null;hoja.classList.remove('drag'); dy>110?cierra():hoja.style.setProperty('--dy','0px') } }

/* ---- fotos ---- */
const entera=async f=>{ const x=await cogeF(f.id); if(x&&FOTO.test(x.datos)) return x.datos; if(!nube||!yo) return null; const d=await nube.leer('mapa_fotos',f.id).catch(()=>null); if(d&&FOTO.test(d.datos)){ await ponF({id:f.id,sitio:d.sitio,autor:d.autor,datos:d.datos,sub:1}).catch(()=>{}); return d.datos } return null };
const pasa=d=>{ const c=$('#visor .car'); c?.scrollTo({left:(Math.round(c.scrollLeft/c.clientWidth)+d)*c.clientWidth,behavior:'smooth'}) };
const visor=(l,i)=>{ const v=$('#visor'); v.innerHTML=`<div class="car">${l.map((f,j)=>`<figure><img src="${h(f.mini)}" alt="Foto ${j+1} de ${l.length}"><figcaption>${h(nombre(f.autor))}, ${j+1} de ${l.length}</figcaption></figure>`).join('')}</div><button class="redondo" id="vX" aria-label="Cerrar fotos">✕</button>${l.length>1?'<button class="redondo fl an" aria-label="Anterior">‹</button><button class="redondo fl" id="vS" aria-label="Siguiente">›</button>':''}`; v.hidden=false; const c=v.querySelector('.car'); c.scrollLeft=i*c.clientWidth; $('#vX').onclick=()=>v.hidden=true; if(l.length>1){ v.querySelector('.an').onclick=()=>pasa(-1); $('#vS').onclick=()=>pasa(1) } $('#vX').focus();
  l.forEach((f,j)=>entera(f).then(d=>{ const m=c.querySelectorAll('img')[j]; if(d&&m) m.src=d })) };
const lienzo=(i,w,hh,sx,sy,sw,sh)=>{ const c=document.createElement('canvas'); c.width=w; c.height=hh; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,hh); g.drawImage(i,sx,sy,sw,sh,0,0,w,hh); return c };
const reducir=f=>new Promise((ok,no)=>{ const u=URL.createObjectURL(f), i=new Image; i.onload=()=>{ const W=i.naturalWidth,H=i.naturalHeight,k=Math.min(1,1500/Math.max(W,H)), c=lienzo(i,Math.round(W*k),Math.round(H*k),0,0,W,H); let d; for(const q of [.8,.65,.5,.35,.2]){ d=c.toDataURL('image/jpeg',q); if(d.length<8e5) break } const l=Math.min(W,H), mini=lienzo(i,240,240,(W-l)/2,(H-l)/2,l,l).toDataURL('image/jpeg',.7); URL.revokeObjectURL(u); ok({datos:d,mini}) }; i.onerror=()=>{ URL.revokeObjectURL(u); no() }; i.src=u });

/* ---- ficha de un sitio ---- */
const cuenAtras=s=>{ const n=faltan(s); return n<0?'':n===0?'¡Es hoy!':n===1?'Falta 1 día':`Faltan ${n} días` };
const VOL={si:'Volvería mañana',quiza:'Volvería, sin prisa',no:'Con una vez basta'};
const bloque=(s,g)=>`<div class="pg" style="--t:${tinta(g.autor)}"><h3>${h(nombre(g.autor))}${g.nota!=null?`<b>${n1(g.nota)}</b>`:''}</h3>${g.nota!=null?est(g.nota,tinta(g.autor)):'<p class="gris">Sin nota todavía</p>'}${g.texto?`<p class="txt">${h(g.texto)}</p>`:''}${Object.keys(g.asig).length?`<div class="asig">${C.asignaturas.filter(([k])=>g.asig[k]).map(([k,t])=>`<span>${h(t)}</span><i style="--p:${g.asig[k]*20}%"></i><b>${g.asig[k]}</b>`).join('')}</div>`:''}${g.volver?`<p class="volver">${VOL[g.volver]}</p>`:''}</div>`;
const cartas=s=>{ if(!yo) return ''; const m=pag(s,yo), t=pag(s,otro().correo), o=otro().nombre, sobre=(q,a)=>{ const d=P.find(p=>p.correo!==q.autor); return `<div class="sobre" style="--t:${tinta(q.autor)};--u:${d.tinta}"><p class="de">${h(nombre(q.autor))} pregunta</p><p class="q">${h(q.pregunta)}</p>${a?.respuesta?`<p class="de r">${h(d.nombre)} contesta</p><p class="txt">${h(a.respuesta)}</p>`:q.autor===yo?`<p class="gris">Sin abrir. ${h(d.nombre)} todavía no ha contestado.</p>`:`<label class="campo"><span>Tu respuesta</span><textarea id="cRes" maxlength="2000"></textarea></label><button class="b1 ancho" id="cResB">Contestar</button>`}</div>` };
  return `<div class="t"><h3 class="leg" style="font-size:22px">Correspondencia</h3></div>${t?.pregunta?sobre(t,m):''}${m?.pregunta?sobre(m,t):`<div class="acc" id="cPre"><button class="b2" id="cPreB">Dejarle una pregunta a ${h(o)}</button></div>`}` };
const miPagina=(s,c)=>{ const g=pag(s,yo)||{id:clavePag(s.id,yo),sitio:s.id,autor:yo,nota:null,asig:{},volver:'',texto:'',fotos:[]}; return ponG({...limpiaG({...g,...c,rev:idNuevo()}),pend:1}) };
const ver=async id=>{ const s=S.get(id); if(!s||s.borrado) return; let tocado=false; if(s.nueva){ delete s.nueva; tocado=true; ponS(s).catch(()=>{}) } for(const g of pags(s)) if(g.nueva){ delete g.nueva; tocado=true; ponG(g).catch(()=>{}) }
  ir('mapa'); selId=id; const z=map.getZoom(); situar(s.lat,s.lon,6.5); if(map.getZoom()===z||tocado) pintaPines();
  const i=lugar(s), l=fotosDe(s), n=nota(s), mio=pag(s,yo), suyo=pag(s,otro().correo), deb=s.estado==='deberes', no=noches(s);
  abre(`${l.length?`<div class="tiras">${l.map((f,j)=>`<button data-f="${j}" aria-label="Ampliar foto ${j+1} de ${l.length}"><img src="${h(f.mini)}" alt="" style="aspect-ratio:1"><span style="color:${tinta(f.autor)}">${h(nombre(f.autor))}</span></button>`).join('')}</div>`:`<div class="sil"><div>${Mapa.silueta(s.lat,s.lon,!deb)}</div></div>`}
  <div class="t"><h2 class="tit">${h(s.nombre)}</h2><p class="lug">${h(i.t===s.nombre?i.region||i.t:i.t)}</p><p class="gris cuando">${deb&&!s.desde?`Pendiente desde que lo apuntó ${h(nombre(s.autor))}`:h(cuando(s))+(no?`, ${cuantas(no,'noche','noches')}`:'')+(deb&&faltan(s)>=0?`. ${cuenAtras(s)}`:'')}</p>${s.viaje?`<p class="gris">Viaje: ${h(s.viaje)}</p>`:''}</div>
  ${deb?`${s.idea?`<div class="t"><p style="white-space:pre-wrap">${h(s.idea)}</p></div>`:''}<div class="acc"><button class="b1" id="hecho">Ya hemos ido</button></div>`:`
  ${n!=null?`<div class="t junta"><div class="cercada">${cerco}<span>${n1(n)}</span></div><div><h3>${h(califica(n))}</h3><p class="gris">${pags(s).filter(g=>g.nota!=null).length>1?'Media de los dos':`Falta la nota de ${h(P.find(p=>pag(s,p.correo)?.nota==null)?.nombre)}`}</p></div></div>`:''}
  ${mio?.nota==null?`<div class="acc">${suyo&&tapada(s,suyo)?`<p>${h(otro().nombre)} ya ha puesto nota. Pon la tuya para verla.</p>`:''}<button class="b1" id="puntuo">Poner mi nota</button></div>`:''}
  ${pags(s).filter(g=>!tapada(s,g)&&(g.nota!=null||g.texto||g.volver||Object.keys(g.asig).length)).map(g=>bloque(s,g)).join('')}${cartas(s)}`}
  <div class="acc" id="acc"><div class="fila"><button class="b2" id="edita">Editar</button><button class="b3" id="tira">Borrar</button></div></div>`,{nombre:s.nombre});
  papel.querySelectorAll('[data-f]').forEach(b=>{ const f=l[b.dataset.f]; b.onclick=()=>visor(l,+b.dataset.f); entera(f).then(d=>{ const m=b.querySelector('img'); if(d&&m){ m.onload=()=>m.style.aspectRatio=Math.max(.7,Math.min(1.35,m.naturalWidth/m.naturalHeight)); m.src=d } }) });
  $('#edita').onclick=()=>exigeYo(()=>formulario({...s})); if($('#puntuo')) $('#puntuo').onclick=()=>exigeYo(()=>formulario({...s},{aMio:true}));
  if($('#hecho')) $('#hecho').onclick=()=>exigeYo(()=>formulario({...s,estado:'ido',era:1}));
  if($('#cResB')) $('#cResB').onclick=async()=>{ const v=$('#cRes').value.trim(); if(!v) return $('#cRes').focus(); await miPagina(s,{respuesta:v}); await ver(id); todo(); toast('Respuesta enviada'); sincroniza() };
  if($('#cPreB')) $('#cPreB').onclick=()=>{ const Q=C.preguntas; let i=Math.floor(Math.random()*Q.length); $('#cPre').innerHTML=`<label class="campo" style="margin:0"><span>Tu pregunta para ${h(otro().nombre)}</span><textarea id="cTxt" maxlength="600" placeholder="${h(Q[i]||'')}"></textarea></label><div class="fila"><button class="b1" id="cEnv">Cerrar el sobre</button><button class="b2" id="cIde">Dame una idea</button></div>`; $('#cTxt').focus(); $('#cIde').onclick=()=>{ $('#cTxt').value=Q[i++%Q.length] }; $('#cEnv').onclick=async()=>{ const v=$('#cTxt').value.trim(); if(!v) return $('#cTxt').focus(); await miPagina(s,{pregunta:v}); await ver(id); todo(); toast('Sobre cerrado'); sincroniza() } };
  $('#tira').onclick=()=>{ $('#acc').innerHTML=`<p><b>¿Borrar ${h(s.nombre)}?</b> Desaparece para los dos${suyo?`, con lo que ha escrito ${h(otro().nombre)}`:''}. Se puede recuperar desde la papelera del Boletín.</p><div class="fila"><button class="b2" id="no">Conservar</button><button class="b1" id="si">Borrar</button></div>`; $('#acc').scrollIntoView({block:'end'}); $('#no').onclick=()=>ver(id); $('#si').onclick=()=>exigeYo(async()=>{ await cambia(s,{borrado:1}); cierra(); todo(); toast('Borrado. Toca para deshacer',async()=>{ await cambia(S.get(id),{borrado:0}); todo() }) }) } };
const cambia=async(s,c)=>{ await ponS({...s,...c,rev:idNuevo(),pend:1}); sincroniza() };

/* ---- elegir sitio ---- */
let alElegir=null, elegido=null;
const elegir=(f,ll)=>{ cierra(); ir('mapa'); alElegir=f; elegido=null; $('#elegir').hidden=false; for(const e of ['#barra','#marca','#vistas']) $(e).hidden=true; document.querySelectorAll('.tarj').forEach(t=>t.remove()); pines.remove(); rutas.remove(); rutas.origen.remove(); rot.todos=true; $('#mira').innerHTML='<svg viewBox="0 0 46 58"><path d="M23 56C23 56 4 34 4 21a19 19 0 0 1 38 0c0 13-19 35-19 35z" stroke-width="3"/><circle cx="23" cy="21" r="7" fill="#fff"/></svg>'; $('#q').value=''; $('#res').innerHTML=''; $('#gps').hidden=DEMO; Mapa.carga().then(()=>{ rot.pinta(); mira(); $('#q').value&&$('#q').oninput() });
  if(ll) map.setView(ll,Math.max(DEMO?8:10,map.getZoom())); rot.pinta(); mira() };
const mira=()=>{ if($('#elegir').hidden) return; const c=map.getCenter(); if(elegido&&map.distance(c,elegido.ll)>Math.max(3000,4e7/2**map.getZoom()/8)) elegido=null; const i=Mapa.info(c.lat,c.lng), n=elegido?.n||(map.getZoom()>=6?Mapa.cerca(c.lat,c.lng):null); $('#pickZ').textContent=n&&n!==i.pais&&n!==i.prov?`${n}, ${i.t}`:i.t };
map.on('moveend',mira);
const finElegir=()=>{ $('#elegir').hidden=true; for(const e of ['#barra','#marca','#vistas']) $(e).hidden=false; pines.addTo(map); rutas.addTo(map); rutas.origen.addTo(map); rot.todos=false; rot.pinta(); $('#q').blur() };
$('#gps').onclick=()=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{ if(!$('#elegir').hidden) map.setView([p.coords.latitude,p.coords.longitude],14) },()=>toast('No hay ubicación. Activa el permiso en Ajustes o mueve el mapa'),{enableHighAccuracy:true,timeout:12000,maximumAge:30000}):toast('Este móvil no da la ubicación');
$('#pickX').onclick=finElegir;
$('#aqui').onclick=()=>{ const c=map.getCenter(); if(map.getZoom()<5&&!elegido){ toast('Acerca un poco más el mapa para afinar'); return map.setZoom(6) } const e=elegido, la=+c.lat.toFixed(5), lo=+c.lng.toFixed(5), i=Mapa.info(la,lo), f=alElegir; finElegir(); f(la,lo,e?.n||Mapa.cerca(la,lo)||i.prov||i.pais||'') };
const pintaRes=(l,extra='')=>{ $('#res').innerHTML=l.map((x,i)=>`<li><button data-i="${i}"><span>${h(x.n)}</span><small>${h(x.t)}</small></button></li>`).join('')+extra; $('#res').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ const x=l[b.dataset.i]; $('#q').value=x.n; $('#res').innerHTML=''; $('#q').blur(); map.setView(x.ll,Math.min(x.z,map.getMaxZoom()),{animate:false}); elegido=x; mira() }) };
$('#q').oninput=()=>{ const q=$('#q').value.trim(), l=Mapa.buscar(q); pintaRes(l,q.length>2?(DEMO?(l.length?'':'<li><button disabled>Nada con ese nombre. Mueve el mapa a mano</button></li>'):`<li><button id="red"><span>Buscar «${h(q)}» en internet</span></button></li>`):''); if($('#red')) $('#red').onclick=()=>enRed(q) };
const enRed=async q=>{ const b=$('#red span'); if(b) b.textContent='Buscando…'; try{ const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=es&q='+encodeURIComponent(q)); if(!r.ok) throw 0; const l=(await r.json()).map(x=>({n:String(x.name||x.display_name).split(',')[0],t:String(x.display_name).split(',').slice(1).slice(-2).join(',').trim(),ll:[+x.lat,+x.lon],z:13})).filter(x=>isFinite(x.ll[0])&&isFinite(x.ll[1])); l.length?pintaRes(l):pintaRes([],'<li><button disabled>Nada con ese nombre. Mueve el mapa a mano</button></li>') }catch{ toast('No se ha podido buscar. Mueve el mapa a mano'); $('#q').oninput() } };
map.on('contextmenu',e=>{ if($('#elegir').hidden) exigeYo(()=>elegir(nuevo(),e.latlng)) });
const nuevo=(estado='ido')=>(lat,lon,n)=>formulario({id:idNuevo(),nombre:n,lat,lon,viaje:'',desde:'',hasta:'',estado,idea:'',autor:yo});
const empezar=estado=>exigeYo(()=>{ const b=lee('borrador'); if(b?.s?.lat!=null&&!S.has(b.s.id)){ formulario(b.s,{g:b.g,borr:true}); toast('Seguimos con lo que dejaste a medias') } else elegir(nuevo(estado)) });

/* ---- formulario ---- */
const ESTRELLA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700-6-3.400-6 3.400 1.300-6.700-5-4.600 6.800-.8z"/></svg>';
const formulario=(s,{g,aMio=false,borr=false}={})=>{ const edita=S.has(s.id), viejo=S.get(s.id), previo=pag(s,yo), T=tinta(yo);
  g=g||(previo?{...previo,asig:{...previo.asig},fotos:[...previo.fotos]}:{id:clavePag(s.id,yo),sitio:s.id,autor:yo,nota:null,asig:{},volver:'',texto:'',fotos:[]}); g.fotos||=[]; const nuevas=new Map();
  const vs=[...new Set(sitios().map(x=>x.viaje).filter(Boolean))];
  abre(`<form id="fo" novalidate><div class="t"><h2 class="tit">${edita?h(viejo.nombre):'Nuevo sitio'}</h2></div>
  <div class="t"><label class="campo"><span>Sitio</span><input id="fNom" maxlength="80" value="${h(s.nombre)}" autocomplete="off"></label><p class="mal" id="eNom" hidden>Ponle nombre para poder guardarlo.</p>
   <div class="fila" style="align-items:center;margin-bottom:14px"><p id="fLug" class="lug" style="margin:0"></p><button type="button" class="b2" id="mueve" style="flex:none">Mover</button></div>
   <div class="seg" role="radiogroup" aria-label="Estado" style="margin-bottom:16px"><label><input type="radio" name="es" value="ido" id="eIdo">Ya hemos ido</label><label><input type="radio" name="es" value="deberes" id="eDeb">Queremos ir</label></div>
   <div class="dos"><label class="campo"><span>Desde</span><input id="fDes" type="date" value="${h(s.desde)}"></label><label class="campo"><span>Hasta</span><input id="fHas" type="date" value="${h(s.hasta)}"></label></div><p class="mal" id="eFec" hidden>La vuelta no puede ser antes que la ida.</p>${s.aprox?'<p class="gris" style="margin:-6px 0 14px">Fecha aproximada: solo cuenta el mes. Pon la buena si te acuerdas.</p>':''}
   <label class="campo"><span>Viaje</span><input id="fVia" list="lv" maxlength="60" value="${h(s.viaje)}" placeholder="Opcional" autocomplete="off"><small>Pon el mismo nombre a varios sitios y saldrán juntos en la lista y apilados en el mapa.</small></label><datalist id="lv">${vs.map(v=>`<option value="${h(v)}">`).join('')}</datalist>
   <label class="campo" id="cIde"><span>Por qué queremos ir</span><textarea id="fIde" maxlength="600">${h(s.idea)}</textarea></label></div>
  <div id="mio"><div class="pg" style="--t:${T};--tinta:${T};--rojo:${T}"><h3 style="margin-bottom:12px">Tu parte, ${h(nombre(yo))}<b id="vN"></b></h3>
   <p id="vV" class="gris" style="margin-bottom:4px"></p><div class="punt"><button type="button" class="paso" id="men" aria-label="Quitar una décima">−</button><input id="fNot" type="range" min="1" max="5" step="0.1" aria-label="Nota de 1 a 5"><button type="button" class="paso" id="mas" aria-label="Sumar una décima">+</button></div>
   <div class="aspa" style="margin:12px 0 16px">${C.asignaturas.map(([k,t])=>`<span>${h(t)}</span><div role="group" aria-label="${h(t)}">${[1,2,3,4,5].map(n=>`<button type="button" data-a="${h(k)}" data-n="${n}" aria-label="${h(t)}: ${n} de 5">${ESTRELLA}</button>`).join('')}</div>`).join('')}</div>
   <div class="leg">¿Volverías?</div><div class="seg" role="group" aria-label="¿Volverías?" style="margin-bottom:16px">${[['si','Mañana'],['quiza','Sin prisa'],['no','Con una vez basta']].map(([k,t])=>`<button type="button" data-v="${k}">${t}</button>`).join('')}</div>
   <label class="campo"><span>Reseña</span><textarea id="fTxt" maxlength="4000" placeholder="Qué hicisteis, qué comisteis, qué salió mal">${h(g.texto)}</textarea></label>
   <div class="leg">Fotos</div><div class="min" id="mins"></div></div></div>
  <div class="acc"><button class="b1">Guardar</button>${borr?'<button type="button" class="b3" id="desc">Descartar y empezar de cero</button>':''}</div></form>`,{alta:true,osc:true,nombre:edita?'Editar sitio':'Nuevo sitio'});
  $(s.estado==='deberes'?'#eDeb':'#eIdo').checked=true; $('#fNot').value=g.nota??3;
  const recoge=()=>{ s.nombre=$('#fNom').value; s.estado=$('#eDeb').checked?'deberes':'ido'; const d0=fec($('#fDes').value), h0=fec($('#fHas').value); if(d0!==s.desde||h0!==s.hasta) s.aprox=0; s.desde=d0; s.hasta=h0; s.viaje=$('#fVia').value; s.idea=$('#fIde').value; g.texto=$('#fTxt').value };
  const pinta=()=>{ recoge(); const d=s.estado==='deberes'; $('#mio').hidden=d; $('#cIde').hidden=!d; $('#fLug').textContent=Mapa.info(s.lat,s.lon).t; $('#vN').textContent=g.nota==null?'':n1(g.nota); $('#vV').textContent=g.nota==null?'Mueve la barra para poner nota':califica(g.nota); $('#fNot').style.setProperty('--p',g.nota==null?'0%':(g.nota-1)*25+'%'); $('#fNot').setAttribute('aria-valuetext',g.nota==null?'Sin nota':n1(g.nota));
    papel.querySelectorAll('[data-a]').forEach(b=>{ b.classList.toggle('on',+b.dataset.n<=(g.asig[b.dataset.a]||0)); b.setAttribute('aria-pressed',+b.dataset.n===g.asig[b.dataset.a]) }); papel.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===g.volver)) };
  const toca=()=>{ pinta(); if(!edita) guarda('borrador',{s,g:{...g,fotos:[]}}) };
  const minis=()=>{ $('#mins').innerHTML=`${g.fotos.length<24?'<label>Añadir<br>fotos<input id="fFot" type="file" accept="image/*" multiple></label>':''}`+g.fotos.map((f,i)=>`<div><img src="${h(f.mini)}" alt="Foto ${i+1}"><button type="button" data-q="${i}" aria-label="Quitar foto ${i+1}"></button></div>`).join('');
    if($('#fFot')) $('#fFot').onchange=async e=>{ let mal=0; const l=[...e.target.files], c=24-g.fotos.length; if(l.length>c) toast('Caben 24 fotos por persona y sitio'); for(const f of l.slice(0,c)) try{ const r=await reducir(f), id=s.id+'_'+idNuevo(); nuevas.set(id,r.datos); g.fotos.push({id,mini:r.mini}); if($('#mins')) minis() }catch{ mal++ } if(mal) toast(mal>1?'Hay fotos que no se han podido abrir':'Esa foto no se ha podido abrir. Prueba con otra') };
    $('#mins').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{ g.fotos.splice(+b.dataset.q,1); minis() }) };
  minis(); pinta(); const fo=$('#fo'); if(aMio) $('#mio').scrollIntoView();
  fo.oninput=e=>{ if(e.target.type==='file') return; if(e.target.id==='fNot') g.nota=nota5(+e.target.value); if(e.target.id==='fNom') $('#eNom').hidden=true; if(e.target.id==='fDes'&&$('#fDes').value&&(!$('#fHas').value||$('#fHas').value<$('#fDes').value)) $('#fHas').value=$('#fDes').value; $('#eFec').hidden=true; toca() };
  $('#fNot').onclick=()=>{ if(g.nota==null){ g.nota=nota5(+$('#fNot').value); toca() } };
  const paso=d=>{ g.nota=nota5(Math.min(5,Math.max(1,(g.nota??3)+d))); $('#fNot').value=g.nota; toca() }; $('#men').onclick=()=>paso(-.1); $('#mas').onclick=()=>paso(.1);
  papel.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ const k=b.dataset.a,n=+b.dataset.n; if(g.asig[k]===n) delete g.asig[k]; else g.asig[k]=n; toca() });
  papel.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ g.volver=g.volver===b.dataset.v?'':b.dataset.v; toca() });
  $('#mueve').onclick=()=>{ recoge(); const fs=g.fotos, nv=new Map(nuevas); elegir((la,lo)=>{ formulario({...s,lat:la,lon:lo},{g:{...g,fotos:fs},borr}); formulario.nuevas?.(nv) },[s.lat,s.lon]) };
  formulario.nuevas=m=>m.forEach((v,k)=>nuevas.set(k,v));
  if($('#desc')) $('#desc').onclick=()=>{ guarda('borrador',null); cierra(); empezar() };
  fo.onsubmit=async e=>{ e.preventDefault(); recoge(); if(!s.nombre.trim()){ $('#eNom').hidden=false; return $('#fNom').focus() } if(s.desde&&s.hasta&&s.hasta<s.desde){ $('#eFec').hidden=false; return $('#fHas').focus() }
    s.nombre=s.nombre.trim(); s.viaje=s.viaje.trim(); if(s.desde&&!s.hasta) s.hasta=s.desde; if(!s.desde&&s.hasta) s.desde=s.hasta; const act=S.get(s.id), bot=fo.querySelector('.acc .b1'); bot.disabled=true;
    const huella=x=>x&&JSON.stringify(['nombre','lat','lon','viaje','desde','hasta','estado','idea','era','aprox'].map(k=>x[k]||'')), pasado=act?.estado==='deberes'&&s.estado==='ido', prim=!act, antes=cuenta();
    try{ for(const f of g.fotos) if(nuevas.has(f.id)) await ponF({id:f.id,sitio:s.id,autor:yo,datos:nuevas.get(f.id)});
      if(huella(s)!==huella(act)) await ponS({...limpiaS({...s,autor:s.autor||yo,rev:idNuevo()}),pend:1,...(s.ejemplo?{ejemplo:1}:{})});
      const algo=g.nota!=null||g.texto.trim()||g.fotos.length||g.volver||Object.keys(g.asig).length; if(s.estado==='ido'&&(algo||previo)) await ponG({...limpiaG({...g,texto:g.texto.trim(),rev:idNuevo()}),pend:1});
      if(s.estado==='ido'&&previo) for(const f of previo.fotos) if(!g.fotos.some(x=>x.id===f.id)){ await quitaF(f.id); if(NUBE) await op('x','readwrite',o=>o.put({id:f.id,col:'mapa_fotos'})) } }
    catch(x){ console.error(x); bot.disabled=false; return toast('No cabe en el móvil. Quita alguna foto y vuelve a guardar') }
    if(prim) guarda('borrador',null); navigator.storage?.persist?.().catch(()=>{}); hoja.classList.remove('on'); hoja.inert=true; $('#velo').hidden=true; ir('mapa'); selId=null; if(prim||pasado) caeId=s.id; const c=cuenta(), i=lugar(s), np=c.p>antes.p&&i.c!=='ESP'; map.setView([s.lat,s.lon],np?5:Math.max(7.25,Math.min(9,map.getZoom()))); todo();
    toast(np?`Oficina comercial abierta en ${i.pais}`:c.v>antes.v?`Provincia nueva coloreada: ${i.prov}`:pasado?'Uno menos pendiente':'Guardado'); sincroniza() } };

/* ---- viajes ---- */
let orden='fecha';
const difer=s=>{ const l=pags(s).filter(g=>g.nota!=null&&!tapada(s,g)); return l.length>1?Math.abs(l[0].nota-l[1].nota):-1 };
const ORD={fecha:'Por fecha',nota:'Mejor nota',careo:'Donde no coincidís'};
const fila=s=>{ const f=fotosDe(s)[0], i=lugar(s); return `<button class="fil" data-id="${h(s.id)}"><span class="mini">${f?`<img src="${h(f.mini)}" alt="">`:Mapa.silueta(s.lat,s.lon,s.estado==='ido')}</span><span><h3>${h(s.nombre)}</h3><p>${h(i.t)}</p><p>${h(cuando(s))}</p></span>${chin(s)}</button>` };
const enlaza=e=>e.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>ver(b.dataset.id));
const avisoEj=()=>[...S.values()].some(s=>s.ejemplo)?'<div class="aviso"><span>Los sitios son los vuestros. Las notas, reseñas y cartas son de ejemplo.</span><button data-ej>Quitarlas</button></div>':'';
const borraEj=e=>e.querySelectorAll('[data-ej]').forEach(b=>b.onclick=async()=>{ for(const s of [...S.values()]) if(s.ejemplo){ for(const g of pags(s)){ G.delete(g.id); await op('g','readwrite',o=>o.delete(g.id)) } const n={...s}; delete n.ejemplo; await ponS(n) } todo(); toast('Ya podéis poner las vuestras') });
const pintaViajes=()=>{ const e=$('#viajes'), l=sitios('ido').sort(porFecha), F=meFaltan(), K=misCartas(); let html='';
  if(!l.length) html=`<div class="vacio"><h3>Ni un viaje todavía</h3><p class="gris">Aquí saldrán por años, con su foto y su nota.</p><button class="b1" data-mas>Añadir el primero</button></div>`;
  else if(orden==='fecha'){ const an={}; for(const s of l) (an[s.desde.slice(0,4)||'Sin fecha']||=[]).push(s); html=Object.entries(an).sort((a,b)=>(b[0]==='Sin fecha'?'0':b[0]).localeCompare(a[0]==='Sin fecha'?'0':a[0])).map(([a,v])=>{ const ya=new Set(); return `<h3 class="anio">${a}<small>${cuantas(v.length,'sitio','sitios')}</small></h3>`+v.map(s=>{ if(ya.has(s.id)) return ''; const k=s.viaje.toLowerCase(), gr=k?v.filter(x=>x.viaje.toLowerCase()===k):[]; if(gr.length<2) return fila(s); gr.forEach(x=>ya.add(x.id)); return `<div class="grupo"><p>${h(s.viaje)}</p>${[...gr].sort(porNota).map(fila).join('')}</div>` }).join('') }).join('') }
  else html=`<div style="margin-top:16px">${[...l].sort((a,b)=>orden==='nota'?(nota(b)??0)-(nota(a)??0):difer(b)-difer(a)).map(fila).join('')}</div>`;
  e.innerHTML=`<div><h2>Viajes</h2>${avisoEj()}${F.length?`<div class="aviso"><span>${F.length===1?`Te falta la nota de ${h(F[0].nombre)}.`:`Te faltan ${F.length} notas.`}</span><button data-id="${h(F[0].id)}">Ponerla</button></div>`:''}${K.length?`<div class="aviso carta" style="--otro:${otro().tinta}"><span>${h(otro().nombre)} te ha dejado ${K.length===1?`una pregunta en ${h(K[0].nombre)}`:`${K.length} preguntas`}.</span><button data-id="${h(K[0].id)}">Abrir</button></div>`:''}${l.length>1?`<div class="seg barrita" role="group" aria-label="Ordenar">${Object.entries(ORD).map(([k,t])=>`<button data-o="${k}" aria-pressed="${k===orden}">${t}</button>`).join('')}</div>`:''}${html}</div>`;
  e.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{ orden=b.dataset.o; pintaViajes() }); e.querySelectorAll('[data-mas]').forEach(b=>b.onclick=()=>empezar()); enlaza(e); borraEj(e) };
const pintaDeberes=()=>{ const e=$('#deberes'), l=sitios('deberes').sort((a,b)=>(faltan(b)>=0)-(faltan(a)>=0)||(faltan(a)>=0?faltan(a)-faltan(b):b.id.localeCompare(a.id))); e.innerHTML=`<div><h2>Pendientes</h2><p class="gris" style="margin:6px 0 16px">Los sitios que nos faltan por ir.</p>${l.map(s=>`<div class="tarea"><button data-id="${h(s.id)}"><h3>${h(s.nombre)}</h3><p>${h(lugar(s).t)}</p>${faltan(s)>=0?`<p class="cuenta">${cuenAtras(s)}</p>`:''}${s.idea?`<p>${h(s.idea)}</p>`:''}</button><button class="b2" data-ya="${h(s.id)}">Ya fuimos</button></div>`).join('')||'<div class="vacio"><h3>Nada pendiente</h3><p class="gris">Apunta aquí los sitios a los que queréis ir. En el mapa salen rayados flojito hasta que llegue la cuerda.</p></div>'}<button class="b1 ancho" data-mas style="margin-top:12px">Apuntar un sitio</button></div>`;
  enlaza(e); e.querySelector('[data-mas]').onclick=()=>empezar('deberes'); e.querySelectorAll('[data-ya]').forEach(b=>b.onclick=()=>exigeYo(()=>formulario({...S.get(b.dataset.ya),estado:'ido',era:1}))) };

/* ---- boletín ---- */
const PEG=[
 ['La primera escapada','Salir de Madrid juntos por primera vez.',l=>l.length>0],
 ['Se acabó el temario','Irse a Galicia después del examen.',l=>l.some(s=>lugar(s).region==='Galicia')],
 ['Debut en Castro','Pasar por Castro-Urdiales los dos.',l=>l.some(s=>s.lat>43.33&&s.lat<43.43&&s.lon>-3.28&&s.lon<-3.16)],
 ['Oficina en el exterior','Pisar otro país.',l=>l.some(s=>lugar(s).c&&lugar(s).c!=='ESP')],
 ['Otro continente','Salir de Europa.',l=>l.some(s=>lugar(s).cont&&lugar(s).cont!=='Europe'&&lugar(s).c!=='ESP')],
 ['Cornisa cantábrica','Galicia, Asturias, Cantabria y País Vasco.',l=>['Galicia','Asturias','Cantabria','País Vasco'].every(r=>l.some(s=>lugar(s).region===r))],
 ['Plaza por unanimidad','Un 5,0 de los dos en el mismo sitio.',l=>l.some(s=>pags(s).filter(g=>g.nota===5&&!tapada(s,g)).length===2)],
 ['Tribunal dividido','Separarse 1,5 o más en la nota.',l=>l.some(s=>difer(s)>=1.5)],
 ['Correspondencia','Cinco preguntas contestadas.',l=>l.reduce((a,s)=>a+P.filter(p=>pag(s,p.correo)?.pregunta&&pag(s,P.find(q=>q!==p).correo)?.respuesta).length,0)>=5],
 ['Dicho y hecho','Ir a un sitio que estaba apuntado.',l=>l.some(s=>s.era)]];
const PEGA='<svg viewBox="0 0 64 64" aria-hidden="true"><path stroke-width="2.500" d="M32 6l7.600 16.200 17.700 2.100-13.100 12.100 3.500 17.500L32 45.200 16.300 53.900l3.500-17.500L6.700 24.300l17.700-2.100z"/></svg>';
let vMun='mundo';
const paisesDe=(e,k)=>{ const m=new Map(); for(const s of sitios(e)){ const i=lugar(s); if(i.c&&(k==='mundo'||Mapa.contPais(i.c)===k)) m.set(i.c,{n:i.pais,of:i.oficial}) } return m };
const pintaMundo=()=>{ const e=$('#mun'); if(!e) return; const hc=paisesDe('ido','mundo'), pe=paisesDe('deberes','mundo'), aqui=paisesDe('ido',vMun), of=[...aqui.values()].filter(x=>x.of).length, tot=vMun==='mundo'?Mapa.paises:Mapa.totales[vMun], nom=[...aqui.values()].map(x=>x.n).sort((a,b)=>a.localeCompare(b,'es')), falta=[...paisesDe('deberes',vMun)].filter(([c])=>!hc.has(c)).map(([,x])=>x.n);
  e.innerHTML=`<div class="seg scroll" role="group" aria-label="Zona del mundo">${Object.entries(Mapa.VISTAS).map(([k,v])=>`<button data-m="${k}" aria-pressed="${k===vMun}">${v[0]}</button>`).join('')}</div><div class="esp mun" style="margin-top:12px">${Mapa.mundo(vMun,new Set(hc.keys()),new Set(pe.keys()))}<p>${of} de ${tot} países</p><div class="barra" style="--p:${Math.max(of?1.5:0,of/tot*100)}%"></div></div><p style="margin-top:8px">${nom.length?h(nom.join(', ')):`Todavía en blanco. ¿Quién abre la primera oficina?`}</p>${falta.length?`<p class="gris">Pendiente: ${h(falta.join(', '))}</p>`:''}`;
  e.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ const x=e.querySelector('.seg').scrollLeft; vMun=b.dataset.m; pintaMundo(); e.querySelector('.seg').scrollLeft=x }) };
const media=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
const pintaBoletin=()=>{ const e=$('#boletin'), l=sitios('ido'), n=cuenta(), no=l.reduce((a,s)=>a+noches(s),0), pap=[...S.values()].filter(s=>s.borrado&&!s.vaciado);
  const vistas=l.flatMap(s=>pags(s).filter(g=>!tapada(s,g))), de=c=>vistas.filter(g=>g.autor===c), M=[['Nota media',g=>g.nota],...C.asignaturas.map(([k,t])=>[t,g=>g.asig[k]??null])].map(([t,f])=>[t,P.map(p=>media(de(p.correo).map(f).filter(x=>x!=null)))]).filter(([,v])=>v.some(x=>x!=null));
  const pun=l.filter(s=>nota(s)!=null), mej=[...pun].sort((a,b)=>nota(b)-nota(a))[0], car=[...pun].sort((a,b)=>difer(b)-difer(a))[0], casa=L.latLng(40.4168,-3.7038), lej=[...l].sort((a,b)=>casa.distanceTo([b.lat,b.lon])-casa.distanceTo([a.lat,a.lon]))[0];
  const dest=[mej&&['La mejor nota',mej,`${n1(nota(mej))}, ${califica(nota(mej)).toLowerCase()}`],car&&difer(car)>=.5&&['El tribunal no se pone de acuerdo',car,P.map(p=>`${p.nombre} ${n1(pag(car,p.correo).nota)}`).join(', ')],lej&&['Lo más lejos de Madrid',lej,`${Math.round(casa.distanceTo([lej.lat,lej.lon])/1000).toLocaleString('es-ES')} km en línea recta`]].filter(Boolean);
  e.innerHTML=`<div><h2>Boletín</h2>${avisoEj()}
  ${(()=>{ const r=C.rangos, k=r.reduce((a,x,i)=>l.length>=x[0]?i:a,0), sg=r[k+1]; return `<div class="carne"><p>Cordada de ${h(P.map(p=>p.nombre).join(' y '))}</p><h3>${h(r[k][1])}</h3><svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">${[1,-1].map((q,i)=>`<path stroke="${P[i].tinta}" d="M0 6${Array.from({length:75},(_,x)=>`L${(x+1)*4} ${(6+q*3.6*Math.sin((x+1)*4/24*Math.PI*2)).toFixed(1)}`).join('')}"/>`).join('')}</svg><p>${sg?`${sg[0]-l.length===1?'Falta 1 sitio':`Faltan ${sg[0]-l.length} sitios`} para ${h(sg[1].toLowerCase())}`:'No queda pared más alta'}</p></div>` })()}
  <div class="cif"><div><b>${n.p}</b><span>${n.p===1?'país':'países'} de ${Mapa.paises}</span></div><div><b>${n.v}</b><span>${n.v===1?'provincia':'provincias'} de ${Mapa.provincias}</span></div><div><b>${no}</b><span>${no===1?'noche':'noches'} fuera</span></div><div><b>${kmCuerda().toLocaleString('es-ES')}</b><span>km de cuerda</span></div></div>
  <h3 class="sec">El mundo por colorear</h3><div id="mun"></div>
  <h3 class="sec">España por colorear</h3><div class="esp">${Mapa.espana(claves('ido'))}</div><p class="gris" style="margin-top:6px">Contando Ceuta y Melilla.</p>
  ${M.length?`<h3 class="sec">Quién puntúa más alto</h3><div class="cara"><div class="clave">${P.map(p=>`<span style="--t:${p.tinta}">${h(p.nombre)}</span>`).join('')}</div>${M.map(([t,v])=>`<div class="lin"><span>${h(t)}</span><div class="br">${v.map((x,i)=>x==null?'':`<div style="--t:${P[i].tinta}"><i style="--p:${x*20}%"></i>${n1(x)}</div>`).join('')}</div></div>`).join('')}</div>`:''}
  ${dest.length?`<div class="destac">${dest.map(([t,s,d])=>`<button data-id="${h(s.id)}"><span class="gris">${t}</span><b>${h(s.nombre)}</b>${h(d)}</button>`).join('')}</div>`:''}
  <h3 class="sec">Pegatinas</h3><ul class="peg">${PEG.map(([t,d,f])=>`<li class="${f(l)?'si':''}">${PEGA}<b>${t}</b><p>${d}</p></li>`).join('')}</ul>
  ${DEMO?`<h3 class="sec">Vista previa</h3><p class="gris">Mira la app como la vería cada uno. Quien no ha puesto nota no ve la del otro.</p><div class="seg" style="margin-top:12px" role="group" aria-label="Ver como">${P.map(p=>`<button data-yo="${h(p.correo)}" aria-pressed="${p.correo===yo}">${h(p.nombre)}</button>`).join('')}</div>`
   :NUBE?`<h3 class="sec">Compartido</h3>${yo?`<p>Has entrado como ${h(nombre(yo))}. <span id="est">${h(estado())}</span></p><div class="copia"><button class="b2" id="resi">Actualizar ahora</button><button class="b2" id="sal">Cerrar sesión</button></div>`:'<p>Entra para que lo que ponga cada uno salga en los dos móviles.</p><div class="copia"><button class="b1" id="entra">Entrar</button></div>'}`:'<h3 class="sec">Sin compartir</h3><p>Lo que pongas se queda en este móvil hasta que rellenes nube.js.</p>'}
  ${DEMO?'':`<h3 class="sec">Copia de seguridad</h3><p class="gris">Un archivo con todos los sitios, reseñas y fotos.</p><div class="copia"><button class="b2" id="exp">Guardar copia</button><button class="b2" id="imp">Abrir copia</button></div>`}
  ${pap.length?`<h3 class="sec">Papelera</h3>${pap.map(s=>`<div class="tarea"><div><h3>${h(s.nombre)}</h3><p>${h(cuando(s))}</p></div><button class="b2" data-rec="${h(s.id)}">Recuperar</button></div>`).join('')}<button class="b3" id="vac">Vaciar la papelera</button>`:''}
  <p class="cred">${h(C.firma)}. Mapa: Natural Earth. Pueblos y ciudades: <a href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a>, CC BY 4.0.${DEMO?'':' Calles y búsqueda en internet: OpenStreetMap.'}</p></div>`;
  pintaMundo(); enlaza(e); borraEj(e); e.querySelectorAll('[data-yo]').forEach(b=>b.onclick=()=>{ yo=b.dataset.yo; guarda('yo',yo); todo() }); e.querySelectorAll('[data-rec]').forEach(b=>b.onclick=()=>exigeYo(async()=>{ await cambia(S.get(b.dataset.rec),{borrado:0}); todo(); toast('Recuperado') }));
  const on=(i,f)=>{ if($(i)) $(i).onclick=f }; on('#resi',()=>sincroniza(true)); on('#sal',salir); on('#entra',()=>pideEntrar()); on('#exp',exporta); on('#imp',()=>$('#fImport').click());
  let seguro=false; on('#vac',()=>{ if(!seguro){ seguro=true; $('#vac').textContent='Pulsa otra vez: se borran las fotos de los dos para siempre'; return } exigeYo(async()=>{ for(const s of pap){ await vacia(s,true); await cambia(s,{vaciado:1}) } todo(); toast('Papelera vacía') }) }) };
const vacia=async(s,nubeTb)=>{ for(const g of pags(s)){ for(const f of g.fotos){ await quitaF(f.id); if(nubeTb&&NUBE) await op('x','readwrite',o=>o.put({id:f.id,col:'mapa_fotos'})) } G.delete(g.id); await op('g','readwrite',o=>o.delete(g.id)); if(nubeTb&&NUBE) await op('x','readwrite',o=>o.put({id:g.id,col:'mapa_paginas'})) } };
const exporta=async()=>{ toast('Preparando la copia…'); try{ for(const g of G.values()) for(const f of g.fotos) if(!tengo.has(f.id)) await entera(f); const fotos=(await op('f','readonly',o=>o.getAll()))||[], b=new Blob([JSON.stringify({mapaMudo:1,sitios:[...S.values()],paginas:[...G.values()],fotos})],{type:'application/json'}), n=`cordada-${hoy()}.json`, f=new File([b],n,{type:b.type});
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){ try{ return await navigator.share({files:[f]}) }catch(e){ if(e.name==='AbortError') return } } const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=n; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),6e4); toast('Copia guardada') }catch(e){ console.error(e); toast('No se ha podido hacer la copia') } };
$('#fImport').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; try{ const d=JSON.parse(await f.text()); if(!d.mapaMudo) throw 0; let n=0; for(const x of d.fotos||[]) if(typeof x?.id==='string'&&FOTO.test(x.datos)&&!tengo.has(x.id)) await ponF({id:x.id,sitio:txt(x.sitio,60),autor:txt(x.autor,120),datos:x.datos}); for(const x of d.sitios||[]){ const s=limpiaS(x); if(s&&!S.has(s.id)){ await ponS({...s,pend:1}); n++ } } for(const x of d.paginas||[]){ const g=limpiaG(x); if(g&&!G.has(g.id)) await ponG({...g,...(g.autor===yo?{pend:1}:{})}) } todo(); sincroniza(); toast(n?`${cuantas(n,'sitio recuperado','sitios recuperados')}`:'Ya lo tenías todo') }catch{ toast('Ese archivo no es una copia de la cordada') } };

/* ---- navegación ---- */
const IC={mapa:'<path d="M9 4L3 6.500v13L9 17l6 2.500 6-2.500V4l-6 2.500z"/><path d="M9 4v13M15 6.500v13"/>',viajes:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M8 8v12M16 8v12"/>',mas:'<path d="M12 5v14M5 12h14"/>',deberes:'<path d="M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 20l1.500 1.500L8 19M12 6.500h8M12 13.500h8M12 20.500h8"/>',boletin:'<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>'};
let vista='mapa';
const pintaBarra=()=>{ const f=meFaltan().length+misCartas().length; $('#barra').innerHTML=[['mapa','Mapa'],['viajes','Viajes'],['mas',''],['deberes','Pendientes'],['boletin','Boletín']].map(([k,t])=>`<button data-v="${k}" class="${k==='mas'?'mas':''}" ${k==='mas'?'aria-label="Añadir un sitio"':''} ${vista===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${t}${k==='viajes'&&f?`<i aria-label="${cuantas(f,'cosa pendiente','cosas pendientes')}">${f}</i>`:''}</button>`).join(''); $('#barra').querySelectorAll('button').forEach(b=>b.onclick=()=>{ const k=b.dataset.v; if(k==='mas') return empezar(vista==='deberes'?'deberes':'ido'); cierra(); ir(k) }) };
const PAG={viajes:pintaViajes,deberes:pintaDeberes,boletin:pintaBoletin};
const ir=v=>{ if(v===vista) return; vista=v; for(const k in PAG){ $('#'+k).hidden=k!==v; if(k===v){ PAG[k](); $('#'+k).scrollTop=0 } } for(const t of document.querySelectorAll('.tarj')) t.hidden=v!=='mapa'; document.querySelector('meta[name=theme-color]').content=v==='mapa'?'#8fd0ea':'#ffffff'; pintaBarra() };
const todo=()=>{ pintaMapa(); PAG[vista]?.(); pintaBarra() };

/* ---- nube: lo de cada uno aparece en el móvil del otro ---- */
let nube=null, cortes=[], enCurso=false, otra=false, fallo='', enLinea=false, cola=Promise.resolve(), confirmaSal=false;
const CS=['nombre','lat','lon','viaje','desde','hasta','estado','idea','era','aprox','borrado','vaciado','autor','rev'], CG=['sitio','autor','nota','asig','volver','texto','pregunta','respuesta','fotos','rev'];
const coge=(o,l)=>Object.fromEntries(l.map(k=>[k,o[k]??null]));
const pendientes=()=>[...S.values()].filter(s=>s.pend&&!s.ejemplo).length+[...G.values()].filter(g=>g.pend&&g.autor===yo).length;
const estado=()=>{ const n=pendientes(); if(fallo&&navigator.onLine) return fallo; if(!navigator.onLine||!enLinea) return n?`Sin conexión. ${cuantas(n,'cambio subirá solo','cambios subirán solos')} cuando vuelva.`:'Sin conexión. Se pondrá al día cuando vuelva.'; return n?`Subiendo ${cuantas(n,'cambio','cambios')}…`:'Todo al día.' };
const refresca=()=>{ const e=$('#est'); if(e) e.textContent=estado() };
const motivo=e=>e?.code==='permission-denied'?'La base de datos no os deja pasar. Falta publicar las reglas nuevas en Firestore.':e?.code==='resource-exhausted'?'Se ha gastado el cupo gratuito de hoy. Mañana sigue solo.':'';
const guion=f=>new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=f; s.onload=ok; s.onerror=no; document.head.append(s) });
const arrancaNube=async()=>{ if(!NUBE) return; try{ if(!window.FB) await guion('firebase.js'); nube=FB.conectar(NUBE,window.EMU) }catch(e){ console.error(e); fallo='No se ha podido conectar. Revisa nube.js.'; return refresca() }
  nube.sesion(c=>{ if(c) return entra(c); corta(); if(yo){ yo=null; guarda('yo',null); todo() } if(!hoja.classList.contains('on')&&!$('#instala')&&$('#elegir').hidden) pideEntrar() }) };
const corta=()=>{ cortes.forEach(f=>f()); cortes=[] };
const entra=c=>{ if(!persona(c)){ fallo='Ese correo no está en config.js.'; return refresca() } yo=c; guarda('yo',c); fallo=''; todo(); escucha(); sincroniza() };
const escucha=()=>{ corta(); const mal=e=>{ corta(); fallo=motivo(e)||'Se ha cortado la conexión. Pulsa Actualizar ahora.'; refresca() }; let sLista=false;
  const enc=f=>{ cola=cola.then(f).catch(e=>console.error(e)) };
  cortes=[nube.escuchar('mapa_sitios',(l,cache)=>{ enLinea=!cache; enc(async()=>{ await recibeS(l); sLista=true; if(!cache) pintaHistoria() }); refresca() },mal), nube.escuchar('mapa_paginas',(l,cache)=>enc(async()=>{ for(let i=0;i<50&&!sLista;i++) await new Promise(r=>setTimeout(r,100)); await recibeG(l,cache) }),mal)] };
const recibeS=async l=>{ let cambio=false; for(const x of l){ const d=limpiaS(x), v=d&&S.get(d.id); if(!d||v?.pend||v?.rev===d.rev) continue; if(d.vaciado){ await vacia(d,false) } await ponS({...d,...(!v&&lee('puesta')&&d.autor!==yo&&!d.borrado?{nueva:1}:{})}); if(!v&&lee('puesta')&&d.autor!==yo&&d.estado==='deberes'&&!d.borrado) toast(`${nombre(d.autor)} ha apuntado ${d.nombre} en Pendientes`); cambio=true } if(cambio) avisaTodo() };
const recibeG=async(l,cache)=>{ let cambio=false; const nue=[], car=[]; for(const x of l){ const d=limpiaG(x), v=d&&G.get(d.id); if(!d||(v?.pend&&d.autor===yo)||v?.rev===d.rev) continue; if(S.get(d.sitio)?.vaciado) continue; const s=S.get(d.sitio), aj=d.autor!==yo&&!!lee('puesta'); await ponG({...d,...(aj&&(!v||v.nueva||d.pregunta!==(v.pregunta||'')||d.respuesta!==(v.respuesta||''))?{nueva:1}:{})}); if(v) for(const f of v.fotos) if(!d.fotos.some(y=>y.id===f.id)) await quitaF(f.id); if(aj&&s&&!s.borrado){ if(d.nota!=null&&v?.nota==null) nue.push([d,s]); if((d.pregunta&&!v?.pregunta)||(d.respuesta&&!v?.respuesta)) car.push([d,s,!(d.pregunta&&!v?.pregunta)]) } cambio=true }
  if(!cache) guarda('puesta',1); if(cambio) avisaTodo(); if(car.length&&!hoja.classList.contains('on')&&$('#elegir').hidden){ const [d,s,r]=car[0]; toast(r?`${nombre(d.autor)} ha contestado a tu pregunta de ${s.nombre}`:`Tienes carta de ${nombre(d.autor)} desde ${s.nombre}`,()=>ver(s.id)) } else if(nue.length&&!hoja.classList.contains('on')&&$('#elegir').hidden){ const [d,s]=nue[0]; toast(nue.length>1?`${nombre(d.autor)} ha puesto ${nue.length} notas nuevas`:tapada(s,d)?`${nombre(d.autor)} ya ha puesto nota a ${s.nombre}. Te toca`:`${nombre(d.autor)} le pone un ${n1(d.nota)} a ${s.nombre}`,()=>nue.length>1?ir('viajes'):ver(s.id)) } bajaFotos() };
const avisaTodo=()=>{ if($('#elegir').hidden) todo(); refresca() };
let bajando=false; const bajaFotos=async()=>{ if(bajando||!nube) return; bajando=true; try{ for(const g of [...G.values()]) for(const f of g.fotos) if(!tengo.has(f.id)&&navigator.onLine) await entera(f) }catch{} bajando=false };
const sincroniza=async aMano=>{ if(!nube||!yo) return; if(aMano){ fallo=''; escucha() } if(enCurso){ otra=true; return } enCurso=true; refresca();
  try{ for(const s of [...S.values()].filter(s=>s.pend&&!s.ejemplo)){ await nube.poner('mapa_sitios',s.id,coge(s,CS)); const a=S.get(s.id); if(a.rev===s.rev){ const n={...a}; delete n.pend; await ponS(n) } }
    for(const g of [...G.values()].filter(g=>g.pend&&g.autor===yo&&!S.get(g.sitio)?.ejemplo)){ for(const f of g.fotos){ const x=await cogeF(f.id); if(x&&!x.sub){ await nube.poner('mapa_fotos',f.id,{autor:yo,sitio:g.sitio,datos:x.datos}); if(tengo.has(f.id)) await ponF({...x,sub:1}) } }
      await nube.poner('mapa_paginas',g.id,coge(g,CG)); const a=G.get(g.id); if(a&&a.rev===g.rev){ const n={...a}; delete n.pend; await ponG(n) } }
    for(const x of (await op('x','readonly',o=>o.getAll()))||[]){ await nube.quitar(x.col,x.id); await op('x','readwrite',o=>o.delete(x.id)) }
    fallo=''; if(aMano) toast('Todo al día') }
  catch(e){ console.error(e); fallo=motivo(e)||'No se ha podido subir. Se volverá a intentar.' }
  enCurso=false; refresca(); if(otra){ otra=false; sincroniza() } };
addEventListener('online',()=>{ refresca(); sincroniza(); bajaFotos() }); addEventListener('offline',refresca); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sincroniza() });
const quienes=()=>`<div class="quien">${P.map((p,i)=>`<label style="--t:${p.tinta}"><input type="radio" name="quien" id="q${i}" value="${h(p.correo)}">${h(p.nombre)}</label>`).join('')}</div>`;
const exigeYo=f=>yo?f():pideEntrar(f);
const pideEntrar=luego=>{ if(NUBE&&!nube) return toast('Sin conexión. Prueba en un momento');
  abre(`<form id="fe"><div class="t"><h2 class="tit">¿Quién se ata?</h2><p style="margin-top:8px">${NUBE?'Entra con la misma contraseña que en El Trono Final. Solo se pide una vez.':'Para firmar tus notas. Solo se pregunta una vez.'}</p></div><div class="t">${quienes()}</div><div class="t">${NUBE?'<label class="campo"><span>Contraseña</span><input id="fCla" type="password" autocomplete="current-password"></label>':''}<p class="mal" id="eCla" hidden></p></div><div class="acc" style="padding-top:0"><button class="b1">Entrar</button></div></form>`,{osc:true,nombre:'Entrar'});
  $('#fe').onsubmit=async e=>{ e.preventDefault(); const c=papel.querySelector('[name=quien]:checked')?.value, er=t=>{ const p=$('#eCla'); if(p){ p.textContent=t; p.hidden=false } }; if(!c) return er('Elige quién eres.'); if(!NUBE){ yo=c; guarda('yo',c); cierra(); todo(); return luego?.() } const b=papel.querySelector('.b1'); b.disabled=true; b.textContent='Entrando…';
    try{ await nube.entrar(c,$('#fCla').value); cierra(); toast('Hola, '+nombre(c)); if(yo) luego?.() }catch(x){ b.disabled=false; b.textContent='Entrar'; const k=x?.code||''; er(/network/.test(k)?'No hay conexión. Prueba cuando vuelva.':/too-many/.test(k)?'Demasiados intentos. Espera unos minutos.':/operation-not-allowed|configuration-not-found/.test(k)?'Falta activar «Correo electrónico/contraseña» en Firebase.':/api-key/.test(k)?'La configuración de nube.js no es correcta.':'Esa contraseña no es. Prueba otra vez.') } } };
const salir=async()=>{ if(pendientes()&&!confirmaSal){ confirmaSal=true; $('#sal').textContent='Salir igualmente'; return toast('Quedan cambios sin subir') } confirmaSal=false; corta(); await nube.salir(); guarda('puesta',null); toast('Sesión cerrada') };

/* ---- instalar ---- */
let promo; addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); promo=e; $('#ins')&&($('#ins').textContent='Instalar') });
const avisoInst=()=>{ if(DEMO||APP||!matchMedia('(pointer:coarse)').matches) return; const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1), d=document.createElement('div'); d.id='instala'; d.className='tarj'; d.innerHTML=`<h3>Ponla en la pantalla de inicio</h3><p>${ios?'En Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».':'Abre el menú del navegador y pulsa «Instalar aplicación».'} Hazlo antes de empezar y entra desde el icono.</p><button class="b1 ancho" id="ins">${promo?'Instalar':'Entendido'}</button>`; document.body.append(d); $('#ins').onclick=async()=>{ if(promo) try{ await promo.prompt() }catch{} d.remove(); if(nube&&!yo) pideEntrar(); else if(!NUBE&&!yo) pideEntrar(); else pintaHistoria() } };

(async()=>{ bd=await abrir(); try{ for(const s of (await op('s','readonly',o=>o.getAll()))||[]) S.set(s.id,s); for(const g of (await op('g','readonly',o=>o.getAll()))||[]) G.set(g.id,g); for(const k of (await op('f','readonly',o=>o.getAllKeys()))||[]) tengo.add(k) }catch(e){ console.error(e) }
  if(DEMO&&!lee('cordada')) await guion('ejemplos.js').catch(()=>{});
  if(DEMO&&window.EJEMPLOS&&!lee('cordada')){ const E=window.EJEMPLOS; for(const s of [...S.values()]) if(/^ej\d+$/.test(s.id)&&s.rev==='e'){ for(const g of pags(s)) if(g.rev==='e'){ G.delete(g.id); await op('g','readwrite',o=>o.delete(g.id)) } if(!pags(s).length){ S.delete(s.id); await op('s','readwrite',o=>o.delete(s.id)) } }
    await ponHistoria(); for(const d of E.deberes) await ponS(limpiaS({...d,estado:'deberes',autor:P[1].correo,rev:'e'})); for(const [id,v] of Object.entries(E.paginas)){ await ponS({...S.get(id),ejemplo:1}); for(const [i,x] of v.entries()) if(x) await ponG(limpiaG({id:clavePag(id,P[i].correo),sitio:id,autor:P[i].correo,nota:x[0],asig:x[1],volver:x[2],texto:x[3],pregunta:x[4],respuesta:x[5],fotos:[],rev:'e'})) } guarda('cordada',1) }
  $('#marca h1').textContent=C.titulo; encuadra(); pintaMapa(); pintaBarra(); document.fonts?.load('700 16px Playpen').then(()=>rot.pinta()); avisoInst(); setTimeout(()=>Mapa.carga().then(()=>rot.pinta()),900);
  if(!NUBE&&!yo&&!$('#instala')) pideEntrar(); arrancaNube();
  if('serviceWorker' in navigator&&!DEMO&&(location.protocol==='https:'||location.hostname==='localhost')) navigator.serviceWorker.register('sw.js').catch(()=>{}) })();
}
