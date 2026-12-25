// El mapa mudo: países y provincias dibujados en canvas, que se colorean a lápiz. Funciona sin conexión.
{
const M=window.MUNDO, TAU=Math.PI*2;
const LAPIZ=['#e8452f','#f08a1d','#f2bd18','#36a35c','#e8609a','#7d5cc6','#1e9bb3'];
const TINTA='#1f3a9e';
const px=lon=>(lon+180)/360*256;
const py=lat=>{ const s=Math.sin(Math.max(-85,Math.min(85,lat))*Math.PI/180); return (0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256 };

/* ---- topología ---- */
const {scale:[sx,sy],translate:[tx,ty]}=M.transform;
const arcos=M.arcs.map(a=>{ let x=0,y=0; const o=new Float64Array(a.length*2); a.forEach((p,i)=>{ x+=p[0]; y+=p[1]; o[2*i]=x*sx+tx; o[2*i+1]=y*sy+ty }); return o });
const caja=(p,b=[1e9,1e9,-1e9,-1e9])=>{ for(let i=0;i<p.length;i+=2){ const x=p[i],y=p[i+1]; if(x<b[0])b[0]=x; if(x>b[2])b[2]=x; if(y<b[1])b[1]=y; if(y>b[3])b[3]=y } return b };
const proy=a=>{ const o=new Float64Array(a.length); for(let i=0;i<a.length;i+=2){ o[i]=px(a[i]); o[i+1]=py(a[i+1]) } return o };
const uso=arcos.map(()=>[]);
const anillo=(l,k)=>{ const o=[]; l.forEach((n,j)=>{ const r=n<0, i=r?~n:n, a=arcos[i]; uso[i].includes(k)||uso[i].push(k); const m=a.length/2; for(let q=j?1:0;q<m;q++){ const z=r?m-1-q:q; o.push(a[2*z],a[2*z+1]) } }); return Float64Array.from(o) };
const tierras=M.g.map(([polis,p],k)=>{ const an=polis.flatMap(pol=>pol.map(r=>anillo(r,k))).map(g=>({g,b:caja(g),p:proy(g)})); an.forEach(a=>a.q=caja(a.p)); const q=an.reduce((s,a)=>[Math.min(s[0],a.q[0]),Math.min(s[1],a.q[1]),Math.max(s[2],a.q[2]),Math.max(s[3],a.q[3])],[1e9,1e9,-1e9,-1e9]); return {...p,k,an,q,cont:p.k,prov:p.c==='ESP'} });
// colores de lápiz sin repetir entre vecinos
const vec=tierras.map(()=>new Set()); uso.forEach(u=>{ if(u.length>1) for(const a of u) for(const b of u) if(a!==b) vec[a].add(b) });
{ const n=LAPIZ.map(()=>0); [...tierras].sort((a,b)=>vec[b.k].size-vec[a.k].size).forEach(t=>{ const no=new Set([...vec[t.k]].map(v=>tierras[v].col)); let m=-1; LAPIZ.forEach((_,i)=>{ if(!no.has(i)&&(m<0||n[i]<n[m])) m=i }); t.col=Math.max(0,m); n[t.col]++ }) }
const lineas=arcos.map((a,i)=>{ const p=proy(a), u=uso[i]; return {p,q:caja(p),t:u.length<2?0:u.every(k=>tierras[k].prov)?2:1} });
const claveDe=t=>t.prov?'ES-'+t.n:t.c, porClave=new Map(tierras.map(t=>[claveDe(t),t]));

/* ---- trazo de lápiz ---- */
const RES=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1)));
const azar=s=>()=>(s=Math.imul(s^s>>>15,2246822519)+0x6D2B79F5|0,((s^s>>>13)>>>0)/4294967296);
const patrones={};
const patron=(g,col,modo)=>{ const id=col+'-'+modo; let c=patrones[id]; if(!c){ const S=128, r=azar(col*97+modo*13+7); c=patrones[id]=document.createElement('canvas'); c.width=c.height=S*RES; const x=c.getContext('2d'); x.scale(RES,RES); x.lineCap='round';
    if(modo===0){ x.fillStyle=LAPIZ[col]; x.globalAlpha=.42; x.fillRect(0,0,S,S) } else if(modo===1){ x.fillStyle='#fff'; x.fillRect(0,0,S,S); x.fillStyle=LAPIZ[col]; x.globalAlpha=.13; x.fillRect(0,0,S,S) } else { x.fillStyle='#fff'; x.fillRect(0,0,S,S) }
    x.strokeStyle=LAPIZ[col]; const n=modo===0?64:modo===1?0:16;
    for(let i=0;i<n;i++){ const y=i*S/n+r()*2, w=modo===0?1.3+r()*1.7:1.2, al=modo===0?.35+r()*.5:.55, d=r()*S, l=modo===0?60+r()*68:128, cv=(r()-.5)*5; x.lineWidth=w; x.globalAlpha=al; for(const ox of [-S,0,S]) for(const oy of [-S,0,S]){ x.beginPath(); x.moveTo(d+ox,y+oy-d*.5); x.quadraticCurveTo(d+ox+l/2,y+oy-d*.5-l*.25+cv,d+ox+l,y+oy-d*.5-l*.5); x.stroke() } } }
  const p=g.createPattern(c,'repeat'); p.setTransform(new DOMMatrix().scale(1/RES)); return p };

let idas=new Set(), deberes=new Set();
const modoDe=t=>{ const k=claveDe(t); return idas.has(k)?0:t.prov&&idas.has('ESP')?1:deberes.has(k)?2:-1 };
const corta=(q,x0,y0,x1,y1)=>q[2]>=x0&&q[0]<=x1&&q[3]>=y0&&q[1]<=y1;
const Suelo=L.GridLayer.extend({ createTile(c){
  const S=256, t=document.createElement('canvas'); t.width=t.height=(S+1)*RES; const g=t.getContext('2d'); g.scale(RES,RES); g.lineJoin=g.lineCap='round';
  const k=2**c.z, x0=c.x*S/k, y0=c.y*S/k, x1=x0+(S+1)/k, y1=y0+(S+1)/k, m=8/k, min=.35/k;
  const tr=(p,cierra)=>{ let ux=(p[0]-x0)*k, uy=(p[1]-y0)*k; g.moveTo(ux,uy); for(let i=2;i<p.length;i+=2){ const x=(p[i]-x0)*k,y=(p[i+1]-y0)*k; if(i<p.length-2&&Math.abs(x-ux)+Math.abs(y-uy)<.6) continue; g.lineTo(x,y); ux=x; uy=y } cierra&&g.closePath() };
  const ls=lineas.filter(l=>corta(l.q,x0-m,y0-m,x1+m,y1+m)&&(l.q[2]-l.q[0]>min||l.q[3]-l.q[1]>min));
  const traza=(f,col,w)=>{ g.beginPath(); for(const l of ls) if(f(l)) tr(l.p); g.strokeStyle=col; g.lineWidth=w; g.stroke() };
  traza(l=>l.t===0,'#ffffff40',9); traza(l=>l.t===0,'#ffffff59',4.5);
  for(const t2 of tierras){ if(!corta(t2.q,x0,y0,x1,y1)) continue; g.beginPath(); for(const a of t2.an) if(corta(a.q,x0,y0,x1,y1)) tr(a.p,1); g.fillStyle='#fff'; g.fill('evenodd'); const md=modoDe(t2); if(md>=0){ g.fillStyle=patron(g,md===1?porClave.get('ES-Madrid').col:t2.col,md); g.fill('evenodd') } }
  if(c.z>=4) traza(l=>l.t===2,'#1f3a9e59',.7); traza(l=>l.t===1,'#1f3a9e99',c.z<4?.6:1); traza(l=>l.t===0,TINTA,c.z<3?.6:c.z<6?.9:1.3);
  return t } });

/* ---- buscador ---- */
let ciu=null, zonas=[], cargando=null; const porIso=new Map(tierras.filter(t=>t.i).map(t=>[t.i,t]));
const carga=()=>cargando||=new Promise(ok=>{ const s=document.createElement('script'); s.src='lugares.js'; s.onload=()=>{ const U=window.LUGARES; ciu=[]; for(const l of U.c){ const [cc,...r]=l.split('|'); let a=0,o=0; for(const e of r){ const [n,da,dlo,k]=e.split(';'); a+=+da; o+=+dlo; const la=a/1e3, lo=o/1e3; ciu.push({n,cc,la,lo,x:px(lo),y:py(la),r:+k}) } } ciu.sort((a,b)=>b.r-a.r); zonas=U.z; window.LUGARES=null; ok(true) }; s.onerror=()=>{ cargando=null; ok(false) }; document.head.append(s) });
const nrm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const nomPais=cc=>cc==='ES'?'España':porIso.get(cc)?.n||'';
let ind;
const buscar=q=>{ q=nrm(q); if(q.length<2) return [];
  if(!ind||ind.con!==!!ciu){ ind=[]; ind.con=!!ciu; for(const t of tierras) ind.push({n:t.n,t:t.prov?'Provincia':'País',ll:[t.y,t.x],z:t.prov?8:5,p:t.prov?6.6:9.5}); ind.push({n:'España',t:'País',ll:[40,-3.7],z:6,p:9.5});
    for(const [n,t,la,lo,d] of zonas) ind.push({n,t,ll:[la,lo],z:d<.7?10:d<2?8:d<6?7:5,p:t==='Isla'?7:5.5}); for(const c of ciu||[]) ind.push({n:c.n,t:nomPais(c.cc),ll:[c.la,c.lo],z:c.r>=7?10:12,p:c.r+(c.cc==='ES'?1.6:0),c}); ind.forEach(e=>e.q=nrm(e.n)) }
  const pts=e=>(e.q===q?20:e.q.startsWith(q)?8:e.q.includes(' '+q)?3:0)+e.p, l=[]; for(const e of ind) if(e.q.includes(q)) l.push([pts(e),e]);
  return l.sort((a,b)=>b[0]-a[0]).slice(0,7).map(([,e])=>({...e,t:e.c?.cc==='ES'?[tierraDe(e.ll[0],e.ll[1])?.n,'España'].filter(Boolean).join(', '):e.t})) };

/* ---- qué hay en un punto ---- */
const dentro=(g,x,y)=>{ let r=false; for(let i=0,j=g.length-2;i<g.length;j=i,i+=2) if((g[i+1]>y)!==(g[j+1]>y)&&x<(g[j]-g[i])*(y-g[i+1])/(g[j+1]-g[i+1])+g[i]) r=!r; return r };
const memo=new Map();
const tierraDe=(lat,lon)=>{ const id=lat.toFixed(4)+','+lon.toFixed(4); if(memo.has(id)) return memo.get(id); let hay=null;
  for(const [c,la,lo,r] of [['VAT',41.9029,12.4534,.005],['MCO',43.738,7.424,.018]]) if(Math.hypot(lat-la,(lon-lo)*.74)<r) hay=porClave.get(c); if(hay) return hay;
  for(const t of tierras){ let n=0; for(const a of t.an) if(lon>=a.b[0]&&lon<=a.b[2]&&lat>=a.b[1]&&lat<=a.b[3]&&dentro(a.g,lon,lat)) n++; if(n%2){ hay=t; break } }
  if(!hay){ let m=.35**2, k=Math.cos(lat*Math.PI/180); for(const t of tierras) for(const a of t.an){ if(lon<a.b[0]-.5||lon>a.b[2]+.5||lat<a.b[1]-.5||lat>a.b[3]+.5) continue; for(let i=0;i<a.g.length;i+=2){ const d=((a.g[i]-lon)*k)**2+(a.g[i+1]-lat)**2; if(d<m){ m=d; hay=t } } } }
  memo.set(id,hay); return hay };
const cerca=(lat,lon)=>{ if(!ciu) return null; const k=Math.cos(lat*Math.PI/180); let m=1e9,h=null; for(const c of ciu){ const dy=c.la-lat; if(dy>.4||dy<-.4) continue; const d=(dy*dy+((c.lo-lon)*k)**2)/(1+c.r*c.r*.12); if(d<m){ m=d; h=c } } return h&&m<.05?h.n:null };
const info=(lat,lon)=>{ const t=tierraDe(lat,lon); if(!t) return {clave:null,pais:'',c:null,cont:null,t:'En el mar'}; return {tierra:t,clave:claveDe(t),c:t.c,cont:t.cont,oficial:t.prov||!!t.p,prov:t.prov?t.n:null,region:t.r,pais:t.prov?'España':t.n,t:t.prov?t.n+', España':t.n} };

/* ---- rótulos escritos a mano ---- */
const esp={x:px(-3.7),y:py(39.9)};
const Rotulos=L.Layer.extend({ todos:false,
  onAdd(map){ this._c=L.DomUtil.create('canvas','etq leaflet-zoom-hide',map.getPane('overlayPane')); map.on('moveend zoomend resize',this.pinta,this); this.pinta() },
  onRemove(map){ this._c.remove(); map.off('moveend zoomend resize',this.pinta,this) },
  pinta(){ const map=this._map; if(!map) return; const z=map.getZoom(), s=map.getSize(), pad=80, dp=Math.min(3,window.devicePixelRatio||1), W=s.x+2*pad, H=s.y+2*pad, c=this._c;
    c.width=W*dp; c.height=H*dp; c.style.width=W+'px'; c.style.height=H+'px'; L.DomUtil.setPosition(c,map.containerPointToLayerPoint([-pad,-pad]));
    const g=c.getContext('2d'); g.scale(dp,dp); if(this.calle&&z>=9) return; const o=map.getPixelBounds().min, k=2**z, ox=o.x-pad, oy=o.y-pad, cj=[], ya=new Set();
    g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round';
    const pon=(t,x,y,f,col,punto)=>{ if(punto&&ya.has(t)) return; x=x*k-ox; y=y*k-oy; if(x<0||x>W||y<0||y>H) return; g.font=f; const w=g.measureText(t).width+8, h=parseInt(f.match(/(\d+)px/)[1])+4, yy=punto?y-11:y; for(const b of cj) if(Math.abs(b[0]-x)<(b[2]+w)/2&&Math.abs(b[1]-yy)<(b[3]+h)/2) return; cj.push([x,yy,w,h]); ya.add(t); g.strokeStyle='#fffffff0'; g.lineWidth=4; g.strokeText(t,x,yy); g.fillStyle=col; g.fillText(t,x,yy); if(punto){ g.beginPath(); g.arc(x,y,2.6,0,TAU); g.lineWidth=2; g.stroke(); g.fill() } };
    const F='Playpen,"Comic Sans MS",cursive';
    if(z<5.5&&(this.todos||idas.has('ESP'))&&z>=2.5) pon('España',esp.x,esp.y,`700 ${z<4?13:17}px ${F}`,TINTA);
    for(const t of tierras){ const md=modoDe(t); if(t.prov){ if(z>=5.5&&(this.todos||md===0)) pon(t.n,px(t.x),py(t.y),`700 ${z<7?13:16}px ${F}`,TINTA) } else if(this.todos?z>=t.m-.6:(md===0||md===2)&&z>=2) pon(t.n,px(t.x),py(t.y),`700 ${z<4?13:16}px ${F}`,md===2?'#1f3a9eb0':TINTA) }
    if(ciu&&z>=4.5){ const r=z<5?9:z<6?8:z<7?6.5:z<8?5:z<9?4:z<10?3:1, x0=ox/k,y0=oy/k,x1=(ox+W)/k,y1=(oy+H)/k; let n=0; for(const c2 of ciu){ if(c2.r<r) break; if(c2.x<x0||c2.x>x1||c2.y<y0||c2.y>y1) continue; pon(c2.n,c2.x,c2.y,'400 13px Atk,sans-serif','#33415f',1); if(++n>140) break } } } });

/* ---- siluetas en SVG ---- */
let nSil=0;
const camino=(an,X,Y,paso)=>an.map(a=>{ let q='',ux=1e9,uy=1e9,n=0; for(let i=0;i<a.p.length;i+=2){ const x=X(a.p[i]),y=Y(a.p[i+1]); if(Math.abs(x-ux)+Math.abs(y-uy)<paso) continue; q+=(n++?'L':'M')+x.toFixed(1)+' '+y.toFixed(1); ux=x; uy=y } return n>2?q+'Z':'' }).join('');
const trama=(id,col)=>`<pattern id="${id}" width="9" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><rect width="9" height="5" fill="${col}" opacity=".42"/><path d="M0 1.200h9M0 3.600h7" stroke="${col}" stroke-width="1.500" opacity=".75"/></pattern>`;
const silueta=(lat,lon,hecho=true)=>{ const t=tierraDe(lat,lon), id='tr'+(++nSil); if(!t) return `<svg viewBox="0 0 160 110" aria-hidden="true"><path d="M20 60q12-12 24 0t24 0 24 0 24 0 24 0M20 78q12-12 24 0t24 0 24 0 24 0 24 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
  const x=px(lon),y=py(lat), ar=a=>(a.q[2]-a.q[0])*(a.q[3]-a.q[1]); let pr=t.an.filter(a=>dentro(a.g,lon,lat))[0]||[...t.an].sort((a,b)=>Math.hypot((a.q[0]+a.q[2])/2-x,(a.q[1]+a.q[3])/2-y)-Math.hypot((b.q[0]+b.q[2])/2-x,(b.q[1]+b.q[3])/2-y))[0]; const [a0,b0,a1,b1]=pr.q, f=Math.min(140/(a1-a0||1e-6),90/(b1-b0||1e-6)), X=v=>80+(v-(a0+a1)/2)*f, Y=v=>55+(v-(b0+b1)/2)*f, ve=t.an.filter(a=>X(a.q[2])>0&&X(a.q[0])<160&&Y(a.q[3])>0&&Y(a.q[1])<110), col=LAPIZ[t.col];
  return `<svg viewBox="0 0 160 110" aria-hidden="true"><defs>${trama(id,col)}</defs><path d="${camino(ve,X,Y,1)}" fill="#fff"/><path d="${camino(ve,X,Y,1)}" fill="${hecho?`url(#${id})`:'none'}" fill-rule="evenodd" stroke="${TINTA}" stroke-width="1.500" stroke-linejoin="round" ${hecho?'':'stroke-dasharray="4 4"'}/><circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="5.500" fill="#d8232a" stroke="#fff" stroke-width="2.500"/></svg>` };
const espana=hechas=>{ const f=30, X=v=>(v-px(-9.6))*f*1.42, Y=v=>(v-py(43.95))*f*1.42, cx=px(18.2)-px(0), cy=py(7.6)-py(0), pr=tierras.filter(t=>t.prov); return `<svg viewBox="0 0 430 352" role="img" aria-label="Provincias coloreadas"><defs>${LAPIZ.map((c,i)=>trama('es'+i,c)).join('')}</defs>${pr.map(t=>{ const can=/Tenerife|Palmas/.test(t.n), si=hechas.has('ES-'+t.n), d=camino(t.an,v=>X(can?v+cx:v),v=>Y(can?v+cy-.6:v),.9); return `<path d="${d}" fill="#fff" stroke="${TINTA}" stroke-width="${si?1.1:.6}" stroke-linejoin="round"/>${si?`<path d="${d}" fill="url(#es${t.col})"/>`:''}` }).join('')}</svg>` };

window.Mapa={Suelo,Rotulos,LAPIZ,carga,buscar,info,cerca,silueta,espana,provincias:52,paises:195,marca:(i,d)=>{ idas=i; deberes=d }};
}
