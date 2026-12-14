{
/* ---------- utilità ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtY=y=>y<0?`${-y} a.C.`:`${y} d.C.`;
const fmtN=(n,d=0)=>n==null||isNaN(n)?'n.d.':Number(n).toLocaleString('it-IT',{maximumFractionDigits:d});
const fmtPop=m=>m==null?'n.d.':m>=1?`${fmtN(m,m<10?1:0)} mln`:`${fmtN(m*1000)} mila`;
const YEARS=IDX.years, NAMES=IDX.names, NOW=2026;
const AFF={alta:['b-alta','Affidabilità alta'],media:['b-media','Affidabilità media'],bassa:['b-bassa','Affidabilità bassa'],'molto bassa':['b-molto','Affidabilità molto bassa']};
const badge=a=>{const x=AFF[a]||AFF['bassa'];return `<span class="badge ${x[0]}">${x[1]}</span>`};
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h%360};
const ENTBY={};const ALIAS={};
for(const e of ENT)ENTBY[e.id]=e;

const EXTRA={seleucidi:["Seleucid Kingdom"],cartagine:["Carthaginian Empire","Carthage"],ittiti:["Hittites"],prussia:["Prussia"],urss:["USSR"],arabia:["Saudi Arabia"],papato:["Papal States"],"Stati NATO":["United Kingdom","France","Italy","West Germany","Canada","Norway","Denmark","Netherlands","Belgium","Portugal","Turkey","Greece"],"Patto di Varsavia":["Poland","East Germany","Czechoslovakia","Hungary","Romania","Bulgaria"],ue:["France","Germany","Italy","Spain","Netherlands","Belgium","Poland","Sweden","Austria","Portugal","Greece","Ireland","Finland","Denmark","Czech Republic","Romania","Hungary"]};
const NONSTATE=/hunter|gatherer|nomad|pastoral|tribes|peoples|cultures?$|culture |farmers|chiefdoms|herders|fishers|fichers|^Bantu|Khoisan|^Semites|Dravidians|Austronesians|Aryans|^Saami|^Inuit|^Thule|^Dorset|Papuan|[Aa]boriginal|^Siberians|^Celts|Germanic|^Slav|^Berbers|Bedouins|Tuareg|Touareg|^Arabs$|^Ainu$|^Malays?$|^Koreans$|^Thai$|^Tibetans$|Mon-Khmer|Iron Age|Bronze Age|[Nn]eolithic|Proto-|Paleo-|^minor |^\?$|rice cultures|Samoy|Tungus|Turcik|Permians|Cimerians|Scythians|Sarmates|Yuezhi|Xiongnu|Mongols$|^Huns$|Avars$|^Franks$|Anglo-Saxons|Saxons|Frisians|Norsemen|Goths$|Ostrogoths|Visigoths$|Vandals|Alans|Lombard|^Jōmon|Yayoi|Late Jomon|^Quechua$|^Tupis$|^Mbya$|Mandes|Azandes|^Oromo$|Cushites|Kushites$|Hausa States|Islamic and Hindu|Hindu kingdoms|Hindu states|Islamic states|Rajput Clans/;
const isState=n=>!!ALIAS[n]||!NONSTATE.test(n);
const nm=n=>typeof itName==='function'?itName(n):n;
const relNames=k=>ENTBY[k]?ENTBY[k].al:EXTRA[k]?EXTRA[k]:(NAMES[k]?[k]:[]);
const nowName=e=>{if(!e)return null;let d;try{d=DY}catch(_){return null}let best=null,ba=-1;for(const a of e.al){const r=(NAMES[a]||[]).find(v=>v[0]===d);if(r&&r[1]>ba){ba=r[1];best=a}}return best?nm(best):null};
const relLabel=k=>ENTBY[k]?(nowName(ENTBY[k])||ENTBY[k].n):k==='urss'?'URSS':k==='ue'?'Unione europea':NAMES[k]?nm(k):String(k).charAt(0).toUpperCase()+String(k).slice(1);
/* ---------- dati consegnati dagli altri moduli (data/ext) ---------- */
const X=window.EXT||{},XY=window.EXTY||{};
const MAN=X.manifest||{};
const GEO_BY_NAME={};
const normK=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
function ensureEnt(id,nome,alias){if(!id)return null;let e=ENTBY[id];if(!e){e={id,n:nome||id,al:[],ep:[],fonti:[],ext:true};ENT.push(e);ENTBY[id]=e}for(const a of alias||[])if(a&&!e.al.includes(a))e.al.push(a);if(nome&&e.ext)e.n=nome;return e}
(function mergeExt(){
  for(const s of X.economia_stati||[]){const e=ensureEnt(s.id,s.nome,s.alias);if(!e)continue;e.eco=(s.serie||[]).filter(r=>r&&r.anno!=null).sort((a,b)=>a.anno-b.anno);if(s.fonti)e.fonti=[...new Set([...(e.fonti||[]),...s.fonti])]}
  for(const p of X.politica_stati||[]){const e=ensureEnt(p.id,p.nome,p.alias);if(!e)continue;e.pol=p;if(p.fondazione!=null)e.da=p.fondazione;if(p.fine!==undefined&&(e.ext||p.fine!=null))e.a=p.fine;if(p.fonti)e.fonti=[...new Set([...(e.fonti||[]),...p.fonti])]}
  for(const[k,g]of Object.entries(X.geografia_oggi||{})){for(const a of g.alias||[])GEO_BY_NAME[a]={...g,iso:k};if(ENTBY[k])ENTBY[k].geo=g}
  for(const e of ENT){if(e.da==null){const ys=(e.al||[]).flatMap(a=>(NAMES[a]||[]).map(r=>r[0]));const se=(e.eco||[]).map(r=>r.anno);const all=[...ys,...se];e.da=all.length?Math.min(...all):null;e.daCalc=true}if(!e.ep)e.ep=[]}
  // città
  if(Array.isArray(X.citta)){const idx={};const put=(n,i)=>{if(n)(idx[normK(n)]=idx[normK(n)]||[]).push(i)};CITIES.forEach((c,i)=>put(c[0],i));
    // stessa città solo se il nome coincide E la posizione è vicina (Menfi in Egitto non è Memphis nel Tennessee)
    const near=(c,n)=>(idx[normK(n||'')]||[]).find(i=>Math.abs(CITIES[i][1]-c.lat)<1.5&&Math.abs(CITIES[i][2]-c.lon)<1.5);
    for(const c of X.citta){if(c.lat==null||c.lon==null||!c.nome)continue;const pops=(c.pop||[]).filter(r=>Array.isArray(r)&&r[1]!=null).sort((a,b)=>a[0]-b[0]);
      const k=near(c,c.nome)??near(c,c.nome_en);const old=k!=null?CITIES[k]:null;
      let fond=c.fondazione,att=false;if(fond==null){if(old&&!(old[5]&&old[5].att)){fond=old[3]}else{fond=c.attestata_dal??(pops[0]?pops[0][0]:null);att=true}}
      if(fond==null)continue;const rec=[c.nome,+c.lat,+c.lon,fond,pops,{aff:c.aff,fonte:c.fonte,paese:c.paese,att}];
      if(k!=null)CITIES[k]=rec;else{put(c.nome,CITIES.length);put(c.nome_en,CITIES.length);CITIES.push(rec)}}}
  // vie di commercio
  if(X.vie&&Array.isArray(X.vie.features)){const PAL=['#d4a017','#1f77b4','#a0522d','#7b2d8b','#2a9d8f','#c0504d','#4b6cb7','#8b0000','#e76f51','#5d8aa8'];const have=new Set(ROUTES.map(r=>normK(r[0])));let i=0;
    const fresh=[];for(const f of X.vie.features){const p=f.properties||{},g=f.geometry;if(!g)continue;const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];if(!lines.length)continue;
      fresh.push([p.nome||'Via commerciale',p.da??-4000,p.a??NOW,[p.descrizione,(p.merci&&p.merci.length)?'Merci: '+p.merci.join(', '):''].filter(Boolean).join(' · '),p.colore||PAL[i++%PAL.length],lines.map(l=>l.map(([x,y])=>[y,x]))])}
    const names=new Set(fresh.map(r=>normK(r[0])));for(let j=ROUTES.length-1;j>=0;j--)if(names.has(normK(ROUTES[j][0])))ROUTES.splice(j,1);ROUTES.push(...fresh)}
})();
const extYearFiles=y=>[['confini',`data/ext/confini_${y}.js`],['geo',`data/ext/geo_${y}.js`]].filter(([k])=>(MAN[k]||[]).includes(y));
const extLoaded={};
function loadExtYear(y){const fs=extYearFiles(y).filter(([k])=>!(XY[k]&&XY[k][y]));if(!fs.length)return Promise.resolve();return Promise.all(fs.map(([k,src])=>{const key=src;if(extLoaded[key])return extLoaded[key];return extLoaded[key]=new Promise(res=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=()=>res();document.body.appendChild(s)})}))}

for(const e of ENT)for(const a of e.al){const o=ALIAS[a];if(!o||e.al.length<o.al.length)ALIAS[a]=e} // a parità vince la prima; altrimenti la scheda più specifica (meno alias)


/* ---------- anno e cursore ---------- */
const SEG=[[0,-4000],[250,-1000],[500,1000],[750,1800],[1000,NOW]];
const posToYear=p=>{for(let i=1;i<SEG.length;i++)if(p<=SEG[i][0]){const[a,ya]=SEG[i-1],[b,yb]=SEG[i];let y=ya+(p-a)/(b-a)*(yb-ya);const st=y<-1000?50:y<1000?10:y<1800?5:1;return Math.round(y/st)*st}return NOW};
const yearToPos=y=>{for(let i=1;i<SEG.length;i++)if(y<=SEG[i][1]){const[a,ya]=SEG[i-1],[b,yb]=SEG[i];return a+(y-ya)/(yb-ya)*(b-a)}return 1000};
const dsYear=y=>{let r=YEARS[0];for(const v of YEARS)if(v<=y)r=v;return r};
let Y=1500,DY=1500,sel=null,mode='pol';let cityShown=0,cityTot=0;

/* ---------- caricamento dati per epoca ---------- */
const loadYear=y=>new Promise(res=>{if(DATA[y])return res(DATA[y]);(_hbw[y]=_hbw[y]||[]).push(res);if(_hbw[y].length>1)return;const s=document.createElement('script');s.src=`data/w_${y}.js`;s.onerror=()=>res({features:[]});document.body.appendChild(s)});

/* ---------- geometria ---------- */
function inRing(p,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if(((yi>p[1])!=(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))c=!c}return c}
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const inGeom=(p,g)=>polys(g).some(pl=>inRing(p,pl[0])&&!pl.slice(1).some(h=>inRing(p,h)));
function bboxOf(feats){let b=[180,90,-180,-90];for(const f of feats)for(const pl of polys(f.geometry))for(const[x,y]of pl[0]){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return b}
const pathD=g=>polys(g).map(pl=>pl.map(r=>'M'+r.map(([x,y])=>x.toFixed(2)+' '+(-y).toFixed(2)).join('L')+'Z').join('')).join('');
const LAND_D=LAND.features.map(f=>pathD(f.geometry)).join('');
function miniMap(layers,pts=[],bb){
  const all=layers.flatMap(l=>l.f);
  let b=bb||(all.length?bboxOf(all):[-180,-60,180,80]);
  let w=b[2]-b[0],h=b[3]-b[1];const pad=Math.max(w,h)*.15+2;b=[b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad];w=b[2]-b[0];h=b[3]-b[1];
  if(w/h<1.6){const d=(h*1.6-w)/2;b[0]-=d;b[2]+=d;w=h*1.6}else{const d=(w/1.6-h)/2;b[1]-=d;b[3]+=d;h=w/1.6}
  const L=layers.map(l=>`<path d="${l.f.map(f=>pathD(f.geometry)).join('')}" fill="${l.c}" fill-opacity="${l.o??.85}" stroke="${l.s||'#333'}" stroke-width="0.8" vector-effect="non-scaling-stroke" ${l.dash?'stroke-dasharray="3 2"':''}/>`).join('');
  const P=pts.map(p=>`<circle cx="${p[1].toFixed(2)}" cy="${(-p[0]).toFixed(2)}" r="${(w/90).toFixed(2)}" fill="${p[2]}" stroke="#fff" stroke-width="0.6" vector-effect="non-scaling-stroke"><title>${esc(p[3])}</title></circle>`).join('');
  return `<svg class="mini" viewBox="${b[0]} ${-b[3]} ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img"><path class="land" d="${LAND_D}"/>${L}${P}</svg>`;
}

/* ---------- bandiere ---------- */
function flagSVG(f){
  if(!f)return '';const W=90,H=60;let s='';const c=f.c||['#999'];
  const sym=(t,col)=>t==='circle'?`<circle cx="45" cy="30" r="12" fill="${col}"/>`:t==='star'?`<polygon points="18,10 21,19 30,19 23,24 26,33 18,27 10,33 13,24 6,19 15,19" fill="${col}"/>`:t==='star8'?`<g fill="${col}" transform="translate(45 30)"><polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4"/><polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4" transform="rotate(45)"/></g>`:t==='crescent'?`<circle cx="42" cy="30" r="13" fill="${col}"/><circle cx="46" cy="30" r="10.5" fill="${c[0]}"/><polygon points="58,30 53,32 54,27 51,31 56,33" fill="${col}"/>`:t==='eagle'?`<path d="M45 16 L50 24 L64 20 L55 31 L60 42 L45 36 L30 42 L35 31 L26 20 L40 24 Z" fill="${col}"/>`:t==='wheel'?`<circle cx="45" cy="30" r="7" fill="none" stroke="${col}" stroke-width="1.5"/>`:t==='lion'?`<path d="M30 40 Q32 22 45 20 Q58 18 60 30 L56 40 L52 34 L46 40 L40 34 Z" fill="${col}"/>`:t==='temple'?`<path d="M28 42 H62 V38 H58 V28 L54 24 V18 L50 24 L45 12 L40 24 L36 18 V24 L32 28 V38 H28 Z" fill="${col}"/>`:t==='cross'?`<rect x="0" y="0" width="34" height="34" fill="#0d5eaf"/><rect x="13" y="0" width="8" height="34" fill="${col}"/><rect x="0" y="13" width="34" height="8" fill="${col}"/>`:'';
  if(f.k==='h'||f.k==='h3w'){const hs=f.k==='h3w'?[15,30,15]:c.map(()=>H/c.length);let y=0;c.forEach((col,i)=>{s+=`<rect x="0" y="${y}" width="${W}" height="${hs[i]}" fill="${col}"/>`;y+=hs[i]})}
  else if(f.k==='v'){c.forEach((col,i)=>s+=`<rect x="${i*W/c.length}" y="0" width="${W/c.length+.5}" height="${H}" fill="${col}"/>`)}
  else if(f.k==='v2'){s=`<rect width="36" height="60" fill="${c[0]}"/><rect x="36" width="54" height="60" fill="${c[1]}"/>`;s+=`<circle cx="36" cy="30" r="11" fill="${f.sc}"/>`;return `<svg class="flag" viewBox="0 0 90 60">${s}</svg>`}
  else if(f.k==='stripes'){for(let i=0;i<9;i++)s+=`<rect y="${i*H/9}" width="${W}" height="${H/9+.3}" fill="${c[i%2]}"/>`}
  else if(f.k==='union'){s=`<rect width="90" height="60" fill="#012169"/><path d="M0 0L90 60M90 0L0 60" stroke="#fff" stroke-width="12"/><path d="M0 0L90 60M90 0L0 60" stroke="#c8102e" stroke-width="4"/><path d="M45 0V60M0 30H90" stroke="#fff" stroke-width="18"/><path d="M45 0V60M0 30H90" stroke="#c8102e" stroke-width="10"/>`}
  else if(f.k==='usa'){for(let i=0;i<13;i++)s+=`<rect y="${i*H/13}" width="${W}" height="${H/13+.3}" fill="${i%2?'#fff':'#b22234'}"/>`;s+=`<rect width="38" height="${H*7/13}" fill="#3c3b6e"/>`;for(let r=0;r<5;r++)for(let k=0;k<6;k++)s+=`<circle cx="${4+k*6}" cy="${4+r*6}" r="1.2" fill="#fff"/>`}
  else if(f.k==='brasil'){s=`<rect width="90" height="60" fill="#009c3b"/><polygon points="45,6 84,30 45,54 6,30" fill="#ffdf00"/><circle cx="45" cy="30" r="12" fill="#002776"/>`}
  else if(f.k==='rainbow'){['#e50000','#ff8d00','#ffee00','#028121','#004cff','#760088','#9cf'].forEach((col,i)=>s+=`<rect y="${i*H/7}" width="${W}" height="${H/7+.3}" fill="${col}"/>`)}
  else s=`<rect width="${W}" height="${H}" fill="${c[0]}"/>`;
  if(f.sym&&f.k!=='v2')s+=sym(f.sym,f.sc||'#fff');
  if(f.txt)s+=`<text x="45" y="36" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="${f.sc||'#fff'}">${esc(f.txt)}</text>`;
  return `<svg class="flag" viewBox="0 0 90 60" role="img" aria-label="Bandiera">${s}</svg>`;
}

/* ---------- calcoli sui dati ---------- */
const entOf=n=>ALIAS[n]||null;
const namesOf=s=>s.ent?s.ent.al:[s.name];
const areaAt=(names,y)=>{let a=0;for(const n of names){const r=(NAMES[n]||[]).find(v=>v[0]===y);if(r)a+=r[1]}return a};
function maxExp(names){const by={};for(const n of names)for(const[y,a]of NAMES[n]||[])by[y]=(by[y]||0)+a;let best=null;for(const y in by)if(!best||by[y]>best[1])best=[+y,by[y]];return best}
function yearsPresent(names){const s=new Set();for(const n of names)for(const r of NAMES[n]||[])s.add(r[0]);return [...s].sort((a,b)=>a-b)}
function runStart(name,y){const ys=new Set((NAMES[name]||[]).map(r=>r[0]));let i=YEARS.indexOf(y);if(!ys.has(y))return null;while(i>0&&ys.has(YEARS[i-1]))i--;return YEARS[i]}
function epochOf(e,y){if(!e||!e.ep)return null;let r=null;for(const p of e.ep)if(p.a<=y)r=p;return r||e.ep[0]}
function nearEpoch(e,y,tol=200){const p=epochOf(e,y);return p&&Math.abs(p.a-y)<=tol?p:null}
function cityPop(c,y){if(y<c[3])return undefined;const s=c[4];if(!s.length)return null;if(y<s[0][0])return null;const last=s[s.length-1];if(y>last[0])return (last[0]>=1950||y-last[0]<150)?last[1]:undefined;for(let i=1;i<s.length;i++)if(y<=s[i][0]){const[a,pa]=s[i-1],[b,pb]=s[i];if(b-a>600&&y-a>150&&b-y>150)return null;const t=(y-a)/(b-a);return pa*Math.pow(pb/pa,t)}return last[1]}
const WPOP=[[-4000,7],[-3000,14],[-2000,27],[-1000,50],[-500,100],[1,200],[500,210],[1000,275],[1200,400],[1300,430],[1400,350],[1500,450],[1600,550],[1700,610],[1800,980],[1850,1260],[1900,1650],[1950,2520],[2000,6140],[2026,8200]];
function worldPop(y){for(let i=1;i<WPOP.length;i++)if(y<=WPOP[i][0]){const[a,pa]=WPOP[i-1],[b,pb]=WPOP[i];return pa*Math.pow(pb/pa,(y-a)/(b-a))}return 8200}

/* ---------- mappa ---------- */
const map=L.map('map',{worldCopyJump:true,minZoom:2,maxZoom:8,zoomSnap:.5,preferCanvas:true}).setView([35,30],3);
const BASES={osm:['https://tile.openstreetmap.org/{z}/{x}/{y}.png','© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors'],carto:['https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png','© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors © CARTO']};
map.attributionControl.setPrefix(false);
let tiles=null,tilesOk=false;
const landLayer=L.geoJSON(LAND,{interactive:false,style:{fillColor:'#efeee8',fillOpacity:1,color:'#b9b6a8',weight:.6}}).addTo(map);
function setBase(k){if(tiles){map.removeLayer(tiles);tiles=null}tilesOk=false;landLayer.setStyle({fillOpacity:1});
  if(k!=='none'){tiles=L.tileLayer(BASES[k][0],{attribution:BASES[k][1]+' · Confini: historical-basemaps (A. Ourednik)',subdomains:'abcd',maxZoom:19}).addTo(map);tiles.bringToBack();
    tiles.on('tileload',()=>{if(!tilesOk){tilesOk=true;landLayer.setStyle({fillOpacity:0,opacity:0});legend()}})}}
setTimeout(()=>{if(tiles&&!tilesOk)legend()},5000);
const BASE0=location.protocol==='file:'?'carto':'osm';setBase(BASE0);$('#base').value=BASE0;
map.createPane('raster');map.getPane('raster').style.zIndex=350;map.getPane('raster').style.pointerEvents='none';
let rasterLayer=null;
function denRasterYear(){const ys=(MAN.densita||[]).filter(y=>y<=DY);return ys.length?Math.max(...ys):null}
function drawRaster(){if(rasterLayer){map.removeLayer(rasterLayer);rasterLayer=null}if(mode!=='den')return;const y=denRasterYear();if(y==null)return;rasterLayer=L.imageOverlay(`data/ext/densita_${y}.png`,[[-85.0511,-180],[85.0511,180]],{pane:'raster',opacity:.85,interactive:false}).addTo(map)}
let polLayer=null;const lblLayer=L.layerGroup().addTo(map),cityLayer=L.layerGroup().addTo(map),routeLayer=L.layerGroup().addTo(map),overLayer=L.layerGroup().addTo(map);
const SEQ=['#fde9c9','#fbc58a','#f39a5a','#e0663c','#b8402a','#7d2418'];
const AGEC=['#e8f4e4','#b6dfb0','#76c08a','#3a9c78','#1d7067','#123f52'];
const grey='#cfd3cf';
function ageOfFeature(p){const e=entOf(p.NAME);if(e&&!e.daCalc&&e.da!=null&&e.da<=DY)return Y-e.da;const s=runStart(p.NAME,DY);return s==null?null:Math.max(0,Y-s)}
const ageBucket=a=>a==null?-1:a<50?0:a<100?1:a<250?2:a<500?3:a<1000?4:5;
let denCache={};
function densityOf(p){const k=p.NAME+'|'+DY;if(k in denCache)return denCache[k];const conf=XY.confini&&XY.confini[DY];let pop=null,ar=null;
  if(conf&&conf[p.NAME]&&conf[p.NAME].pop_mln!=null){pop=conf[p.NAME].pop_mln;ar=areaAt([p.NAME],DY)}
  else{const e=entOf(p.NAME);if(e){const ep=nearEpoch(e,Y,150);const r=pickRow(e.eco,Y,r=>r.pop_mln!=null);pop=r?r.pop_mln:ep&&ep.pop;ar=areaAt(e.al,DY)}}
  return denCache[k]=pop&&ar?pop*1e6/ar:null}
const PILC=['#efe9f5','#d3c4e6','#b29bd4','#8c6fbf','#6448a3','#3d2a78'];
function pilPcOf(p){const c=XY.confini&&XY.confini[DY];const r=c&&c[p.NAME];return r&&r.pil_pc_2011!=null?r.pil_pc_2011:null}
const pilBucket=v=>v==null?-1:v<1000?0:v<2000?1:v<4000?2:v<10000?3:v<25000?4:5;
const denBucket=d=>d==null?-1:d<2?0:d<10?1:d<30?2:d<80?3:d<200?4:5;
function relSets(){const out={me:new Set(),all:new Set(),gue:new Set(),ten:new Set(),fan:new Set()};if(!sel)return out;namesOf(sel).forEach(n=>out.me.add(n));const v=vmOf(sel);for(const k of['all','gue','ten','fan'])for(const r of v.rel[k])relNames(r.k).forEach(n=>out[k].add(n));return out}
let RS=relSets();
function styleF(f){
  const p=f.properties,sub=p.SUBJECTO&&p.SUBJECTO!==p.NAME,isSel=sel&&namesOf(sel).includes(p.NAME);
  const base={weight:isSel?2.4:.8,color:isSel?'#c2361b':'#4b4b4b',opacity:.9,fillOpacity:.55,dashArray:null};
  if(mode==='pol'){const h=hue(sub?p.SUBJECTO:p.NAME);return{...base,fillColor:isSel?'#ff6b4a':`hsl(${h} 55% ${sub?72:60}%)`,dashArray:sub?'4 3':null,fillOpacity:isSel?.75:.55}}
  if(mode==='eta'){const b=isState(p.NAME)?ageBucket(ageOfFeature(p)):-1;return{...base,fillColor:b<0?grey:AGEC[b],fillOpacity:.8}}
  if(mode==='den'&&rasterLayer)return{...base,fillOpacity:0,weight:isSel?2.4:.6,color:isSel?'#c2361b':'#333'};
  if(mode==='den'){const b=denBucket(densityOf(p));return{...base,fillColor:b<0?grey:SEQ[b],fillOpacity:b<0?.35:.85}}
  if(mode==='pil'){const b=pilBucket(pilPcOf(p));return{...base,fillColor:b<0?grey:PILC[b],fillOpacity:b<0?.35:.85}}
  if(mode==='rel'){const n=p.NAME;const c=RS.me.has(n)?'#ff6b4a':RS.gue.has(n)?'#d64545':RS.ten.has(n)?'#e9a23b':RS.all.has(n)?'#2a9d6f':grey;return{...base,fillColor:c,fillOpacity:c===grey?.35:.85}}
  if(mode==='sog'){if(sel){const me=namesOf(sel);const fan=RS.fan.has(p.NAME)&&!me.includes(p.NAME);const c=me.includes(p.NAME)?'#ff6b4a':(me.includes(p.SUBJECTO)||fan)?'#ffb4a3':grey;return{...base,fillColor:c,fillOpacity:c===grey?.35:.85,dashArray:(me.includes(p.SUBJECTO)||fan)&&!me.includes(p.NAME)?'4 3':null}}
    return{...base,fillColor:sub?'#ffb4a3':`hsl(${hue(p.NAME)} 25% 70%)`,fillOpacity:sub?.85:.45,dashArray:sub?'4 3':null}}
  return base;
}
let legendOpen=innerWidth>600;
function legend(){
  const lg=$('#legend');let h='';
  if(mode==='pol')h=`<b>Confini politici, ${esc(fmtY(DY))}</b><div class="note">Stesso colore = stesso Stato; tratteggio = territorio soggetto a un altro Stato (colonia, vassallo, protettorato). Clicca un territorio per la scheda.</div>`;
  if(mode==='eta')h=`<b>Età dello Stato nel ${esc(fmtY(Y))}</b><div class="bar" style="background:linear-gradient(90deg,${AGEC.join(',')})"></div><div class="row"><span>&lt;50 anni</span><span>100</span><span>250</span><span>500</span><span>1000+</span></div><div class="note">Per gli Stati senza scheda: anni di presenza continua nel dataset dei confini. Grigio: popoli e culture senza Stato.</div>`;
  if(mode==='den'&&rasterLayer){const lgd=X.densita_legenda||[];h=`<b>Densità (ab./km²), griglia HYDE ${esc(fmtY(denRasterYear()))}</b><div>${lgd.map(c=>`<div><span class="sw" style="background:${esc(c.colore)}"></span>${esc(fmtN(c.da))}${c.a!=null?'–'+esc(fmtN(c.a)):'+'}</div>`).join('')}</div><div class="note">Popolazione stimata per cella (HYDE 3.3), indipendente dai confini.</div>`}
  else if(mode==='den')h=`<b>Densità (ab./km²)</b><div class="bar" style="background:linear-gradient(90deg,${SEQ.join(',')})"></div><div class="row"><span>&lt;2</span><span>10</span><span>30</span><span>80</span><span>200+</span></div><div class="note">${XY.confini&&XY.confini[DY]?'Popolazione HYDE entro i confini di ogni Stato diviso la sua superficie.':'Solo per gli Stati con scheda e stima di popolazione vicina all\'epoca'}; grigio = dato assente.</div>`;
  if(mode==='pil')h=`<b>PIL pro capite, ${esc(fmtY(DY))}</b><div class="bar" style="background:linear-gradient(90deg,${PILC.join(',')})"></div><div class="row"><span>&lt;1000 $</span><span>2000</span><span>4000</span><span>10 000</span><span>25 000+</span></div><div class="note">Dollari internazionali 2011 (Maddison Project 2023) dei paesi attuali compresi nei confini; grigio = dato assente. ${XY.confini&&XY.confini[DY]?'':'Nessun dato per questa epoca.'}</div>`;
  if(mode==='rel')h=sel?`<b>Relazioni di ${esc(sel.ent?sel.ent.n:sel.name)}</b><div><span class="sw" style="background:#ff6b4a"></span>Paese scelto <span class="sw" style="background:#2a9d6f"></span>Alleati <span class="sw" style="background:#d64545"></span>In guerra <span class="sw" style="background:#e9a23b"></span>Tensioni</div>`:`<b>Alleanze e guerre</b><div class="note">Scegli prima un paese con scheda completa.</div>`;
  if(mode==='sog')h=`<b>Controllo diretto e Stati soggetti</b><div><span class="sw" style="background:#ff6b4a"></span>Controllo diretto <span class="sw" style="background:#ffb4a3"></span>Soggetti, colonie, Stati fantoccio</div><div class="note">${sel?'':'Scegli un paese per vedere i suoi soggetti.'}</div>`;
  if(tiles&&!tilesOk&&performance.now()>4500)h+=`<div class="note" style="margin-top:6px">Lo sfondo OpenStreetMap non si carica in questa anteprima: lo vedi aprendo il sito da GitHub o dal tuo computer.</div>`;
  if($('#tCity').checked&&cityTot>cityShown)h+=`<div class="note" style="margin-top:6px">Città: le ${esc(fmtN(cityShown))} più popolose su ${esc(fmtN(cityTot))}; ingrandisci la mappa per vederne di più.</div>`;
  if($('#tCityAge').checked)h+=`<div style="margin-top:6px"><b>Età delle città</b><div class="bar" style="background:linear-gradient(90deg,${AGEC.join(',')})"></div><div class="row"><span>giovane</span><span>millenaria</span></div></div>`;
  lg.innerHTML=`<details ${legendOpen?'open':''}><summary>Legenda</summary>${h}</details>`;lg.querySelector('details').ontoggle=e=>legendOpen=e.target.open;
}
function labels(){
  lblLayer.clearLayers();const g=DATA[DY];if(!g)return;const z=map.getZoom();const th=z<=2.5?1.5e6:z<=3.5?3e5:z<=4.5?8e4:1.5e4;
  const big={};for(const f of g.features){const p=f.properties;if(!big[p.NAME]||p.A>big[p.NAME].properties.A)big[p.NAME]=f}
  for(const[n,f]of Object.entries(big)){const tot=areaAt([n],DY);if(tot<th)continue;const b=bboxOf([f]);
    L.tooltip({permanent:true,direction:'center',className:'lbl',interactive:false}).setLatLng([(b[1]+b[3])/2,(b[0]+b[2])/2]).setContent(esc(nm(n))).addTo(lblLayer)}
}
map.on('zoomend',labels);map.on('zoomend',drawCities);
function drawPol(){
  const g=DATA[DY];if(!g)return;denCache={};RS=relSets();
  if(polLayer)map.removeLayer(polLayer);
  polLayer=L.geoJSON(g,{style:styleF,onEachFeature:(f,l)=>{const p=f.properties;const e=entOf(p.NAME);
    l.bindTooltip(`<b>${esc(nm(p.NAME))}</b>${nm(p.NAME)!==p.NAME?` <small>(${esc(p.NAME)})</small>`:''}${e?'<br>scheda completa: '+esc(e.n):''}${p.SUBJECTO&&p.SUBJECTO!==p.NAME?`<br>soggetto a ${esc(nm(p.SUBJECTO))}`:''}${isState(p.NAME)?'':'<br><i>popolo o cultura, non uno Stato</i>'}`,{sticky:true});
    l.on('click',()=>select(p.NAME))}}).addTo(map);
  labels();legend();
}
function restyle(){drawRaster();if(polLayer){RS=relSets();polLayer.setStyle(styleF)}legend()}
function drawCities(){
  cityLayer.clearLayers();cityShown=0;if(!$('#tCity').checked){legend();return}const byAge=$('#tCityAge').checked;
  // con migliaia di città: a scala mondiale solo le più popolose, le altre compaiono ingrandendo
  const z=map.getZoom(),lim=z<=2?40:z===3?90:z===4?180:z===5?400:z===6?900:1e9;
  const list=[];for(const c of CITIES){const p=cityPop(c,Y);if(p===undefined||(!p&&z<6))continue;list.push([c,p])}
  list.sort((a,b)=>(b[1]||0)-(a[1]||0));cityTot=list.length;
  for(const [c,p] of list.slice(0,lim)){const age=Y-c[3];cityShown++;
    const col=byAge?AGEC[ageBucket(age)]:'#1d3a40';const r=p?Math.min(24,2.5+Math.sqrt(p)*.3):2.5;
    L.circleMarker([c[1],c[2]],{radius:r,color:'#fff',weight:1.2,fillColor:col,fillOpacity:p?.85:.4}).bindTooltip(`<b>${esc(c[0])}</b><br>${p?'circa '+esc(fmtN(Math.round(p/ (p>100?10:1))*(p>100?10:1)))+' mila abitanti':'popolazione non nota'}<br>fondata ${esc(fmtY(c[3]))} · età ${esc(fmtN(age))} anni`).on('click',()=>citySel(c)).addTo(cityLayer)}
  legend();
}
function drawRoutes(){
  routeLayer.clearLayers();if(!$('#tRoute').checked)return;
  for(const r of ROUTES){if(Y<r[1]||Y>r[2])continue;L.polyline(r[5],{color:r[4],weight:3.2,opacity:.9,dashArray:'8 6'}).bindTooltip(`<b>${esc(r[0])}</b><br>${esc(fmtY(r[1]))} – ${r[2]>=NOW?'oggi':esc(fmtY(r[2]))}<br>${esc(r[3])}`,{sticky:true}).addTo(routeLayer)}
}

/* ---------- aggiornamento anno ---------- */
let loadTok=0;
async function setYear(y,fromSlider){
  Y=Math.max(-4000,Math.min(NOW,y));const d=dsYear(Y);
  $('#yr').firstChild.nodeValue=Y>=NOW?'Oggi ':fmtY(Y)+' ';
  $('#ds').textContent=`confini del ${fmtY(d)}`;
  if(!fromSlider)$('#rng').value=Math.round(yearToPos(Y));
  document.querySelectorAll('#eras button').forEach(b=>b.classList.toggle('on',+b.dataset.y===Y));
  drawCities();drawRoutes();
  const tok=++loadTok;
  if(d!==DY||!polLayer){if(!DATA[d])$('#loading').style.display='block';await Promise.all([loadYear(d),loadExtYear(d)]);if(tok!==loadTok)return;$('#loading').style.display='none';DY=d;if(sel&&sel.ent&&!curFeats([sel.name]).length){const pr=sel.ent.al.filter(a=>curFeats([a]).length);if(pr.length)sel.name=pr.sort((a,b)=>areaAt([b],DY)-areaAt([a],DY))[0]}overLayer.clearLayers();drawRaster();drawPol();drawRoutes();drawCities()}else restyle();
  renderPanel();renderWorld();try{localStorage.setItem('atl-y',Y)}catch(e){}
}
$('#rng').addEventListener('input',e=>{clearTimeout(window._rt);const y=posToYear(+e.target.value);$('#yr').firstChild.nodeValue=fmtY(y)+' ';window._rt=setTimeout(()=>setYear(y,true),120)});
const step=dir=>{const d=dsYear(Y);const i=YEARS.indexOf(d);let j=i+dir;if(dir<0&&Y>d)j=i;if(j<0||j>=YEARS.length){if(dir>0&&Y<NOW)setYear(NOW);return}setYear(YEARS[j])};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
let playT=null;$('#play').onclick=()=>{if(playT){clearInterval(playT);playT=null;$('#play').textContent='▶ Scorri';return}$('#play').textContent='❚❚ Ferma';playT=setInterval(()=>{if(Y>=YEARS[YEARS.length-1]){clearInterval(playT);playT=null;$('#play').textContent='▶ Scorri';return}step(1)},1600)};
const ERAS=[["Prime città",-3500],["Piramidi",-2500],["Età del bronzo",-1500],["Grecia classica",-430],["Alessandro",-323],["Augusto",14],["Traiano",117],["Giustiniano",565],["Carlo Magno",800],["Anno 1000",1000],["Mongoli",1279],["Scoperte",1500],["Guerra dei Trent'anni",1630],["Napoleone",1812],["Belle Époque",1900],["Grande guerra",1914],["Seconda guerra mondiale",1938],["Guerra fredda",1960],["Oggi",NOW]];
$('#eras').innerHTML=ERAS.map(([l,y])=>`<button data-y="${y}">${esc(l)} · ${esc(y>=NOW?'oggi':fmtY(y))}</button>`).join('');
$('#eras').onclick=e=>{const b=e.target.closest('button');if(b)setYear(+b.dataset.y)};
$('#mode').onchange=e=>{mode=e.target.value;restyle()};
$('#base').onchange=e=>setBase(e.target.value);
['tCity','tCityAge'].forEach(id=>$('#'+id).onchange=()=>{drawCities();legend()});$('#tRoute').onchange=drawRoutes;

/* ---------- ricerca ---------- */
const SEARCH=[...ENT.map(e=>({t:e.n,k:'ent',e,sub:'Scheda completa · '+e.al.slice(0,3).join(', ')})),...CITIES.map(c=>({t:c[0],k:'city',c,sub:'Città · fondata '+fmtY(c[3])})),...Object.keys(NAMES).map(n=>({t:nm(n),n,k:'name',sub:(nm(n)!==n?n+' · ':'')+`Nei confini dal ${fmtY(NAMES[n][0][0])} al ${fmtY(NAMES[n][NAMES[n].length-1][0])}`}))];
$('#q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();const box=$('#sres');if(q.length<2){box.style.display='none';return}
  const r=SEARCH.filter(s=>s.t.toLowerCase().includes(q)||(s.n&&s.n.toLowerCase().includes(q))||(s.e&&s.e.al.some(a=>a.toLowerCase().includes(q)))).sort((a,b)=>(a.k==='ent'?0:1)-(b.k==='ent'?0:1)||(a.t.toLowerCase().startsWith(q)?0:1)-(b.t.toLowerCase().startsWith(q)?0:1)).slice(0,30);
  box.innerHTML=r.length?r.map((s,i)=>`<button data-i="${SEARCH.indexOf(s)}">${esc(s.t)}<br><small>${esc(s.sub)}</small></button>`).join(''):'<div class="empty" style="padding:10px">Nessun risultato</div>';box.style.display='block'});
$('#sres').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=SEARCH[+b.dataset.i];$('#sres').style.display='none';$('#q').value='';
  if(s.k==='city'){citySel(s.c);map.setView([s.c[1],s.c[2]],5);return}
  const names=s.k==='ent'?s.e.al:[s.n];const ys=yearsPresent(names);
  if(ys.length&&!ys.includes(dsYear(Y))){const mx=maxExp(names);setYear(mx?mx[0]:ys[0]).then(()=>{select(s.k==='ent'?s.e.al.find(a=>areaAt([a],DY))||s.e.al[0]:s.n,true)})}else select(s.k==='ent'?s.e.al.find(a=>areaAt([a],DY))||s.e.al[0]:s.n,true)};
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('#sres').style.display='none'});

/* ---------- tab ---------- */
function tab(t){document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='p-'+t))}
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};

/* ---------- selezione e scheda ---------- */
function select(name,fly){sel={name,ent:entOf(name),ai:null,ever:null};restyle();renderPanel();tab('scheda');
  if(fly&&DATA[DY]){const fs=DATA[DY].features.filter(f=>namesOf(sel).includes(f.properties.NAME));if(fs.length){const b=bboxOf(fs);map.fitBounds([[b[1],b[0]],[b[3],b[2]]],{maxZoom:5,padding:[30,30]})}}}
const curFeats=(names,g=DATA[DY])=>g?g.features.filter(f=>names.includes(f.properties.NAME)):[];
const subFeats=(names,g=DATA[DY])=>g?g.features.filter(f=>names.includes(f.properties.SUBJECTO)&&!names.includes(f.properties.NAME)):[];
const list=a=>a&&a.length?`<ul class="l">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="note">Nessun dato.</p>';
const chips=(a,cls)=>a&&a.length?`<div class="chips">${a.map(x=>`<span class="chip ${cls}">${esc(relLabel(x))}</span>`).join('')}</div>`:'<span class="note">nessuno noto</span>';
const TER=[['p','Pianura','#c9d98b'],['c','Collina','#9fbf6a'],['m','Montagna','#8a7b6a'],['d','Deserto','#e3c27a'],['f','Foreste','#3e8e5a'],['a','Laghi e fiumi','#3f8fc4']];
/* ---------- vista unita dei dati per l'anno scelto ---------- */
const tolOf=y=>y<0?300:y<1000?200:y<1800?100:y<1950?30:15;
function pickRow(rows,y,ok){let best=null,bd=1e9;for(const r of rows||[]){if(ok&&!ok(r))continue;const d=r.anno<=y?y-r.anno:(r.anno-y)*1.5;if(d<bd){bd=d;best=r}}return best&&bd<=tolOf(y)*(best.anno<=y?1:1)?best:null}
const active=(x,y)=>x&&(x.da==null||x.da<=y)&&(x.a==null||y<=x.a);
const yShort=y=>y<0?`${-y} a.C.`:String(y);
const yrs=(da,a)=>da==null?'':a==null?`dal ${fmtY(da)}`:da===a?fmtY(da):`${fmtY(da)} – ${fmtY(a)}`;
const sumOr=(rows,k)=>{let s=0,n=0;for(const r of rows){if(r[k]==null)return null;s+=r[k];n++}return n?s:null};
const refLabel=k=>ENTBY[k]?(nowName(ENTBY[k])||ENTBY[k].n):NAMES[k]?nm(k):relLabel(k);
// testo sull'economia della macro-regione per l'epoca (vale per ogni territorio della mappa)
// un primato vale dal suo anno (o dall'intervallo "record mantenuto dal X al Y") con un margine che cresce andando indietro nel tempo
function primActive(p,y){if(p.anno==null)return true;const m=String(p.testo||'').match(/mantenuto dal (-?\d+) al (-?\d+)/);const da=m?Math.min(+m[1],p.anno):p.anno,a=Math.max(p.fino??p.anno,m?+m[2]:p.anno);const wb=y<0?tolOf(y)/2:y<1500?50:10,wa=y<1800?Math.max(50,tolOf(y)/2):25;return y>=da-wb&&y<=a+wa}
// tra più voci dello stesso record (stesso tipo e stesso intervallo) tiene la più recente fino all'anno scelto
function primPick(list,y){const g=new Map();for(const p of list){const m=String(p.testo||'').match(/mantenuto dal (-?\d+) al (-?\d+)/);const k=m?(p.tipo||'')+'|'+m[1]+'|'+m[2]:'#'+g.size+p.testo;const o=g.get(k);if(!o||(p.anno<=y&&(o.anno>y||p.anno>o.anno))||(o.anno>y&&p.anno<o.anno))g.set(k,p)}return [...g.values()].sort((a,b)=>(a.anno??0)-(b.anno??0))}
const nameAt=(e,y)=>{const d=dsYear(Math.min(Math.max(y,-4000),NOW));let best=null,ba=-1;for(const a of e.al){const r=(NAMES[a]||[]).find(v=>v[0]===d);if(r&&r[1]>ba){ba=r[1];best=a}}return best?nm(best):e.n};
function regEco(rows){const R=X.economia_regioni;if(!R||!rows||!rows.length)return null;const rg=R.regioni[rows[0].regione];if(!rg)return null;const i=R.epoche.findIndex(p=>Y>=p.da&&Y<p.a);const t=i>=0&&rg.testi&&rg.testi[i];return t?{t,fonte:`Quadro regionale: ${rg.nome}, ${R.epoche[i].nome}`}:null}
function vmOf(s){
  const e=s.ent,names=namesOf(s),ep=e?epochOf(e,Y):null,epN=e?nearEpoch(e,Y,tolOf(Y)):null,ai=s.ai,P=e&&e.pol,v={fonti:[],aiUsed:false};
  // popolazione e PIL: 1) confini dell'istantanea  2) serie storiche  3) schede curate  4) Claude
  const conf=XY.confini&&XY.confini[DY];const crow=conf?names.filter(n=>conf[n]).map(n=>conf[n]):[];
  const srow=e&&pickRow(e.eco,Y,r=>r.pop_mln!=null),grow=e&&pickRow(e.eco,Y,r=>r.pil_pc_2011!=null||r.pil_pc_1990!=null);
  if(crow.length){v.pop=sumOr(crow,'pop_mln');v.popSrc={aff:crow[0].aff,fonte:(crow[0].fonte||'HYDE')+` · somma entro i confini del ${fmtY(DY)}`}}
  if(v.pop==null&&srow){v.pop=srow.pop_mln;v.popSrc={aff:srow.aff,fonte:(srow.fonte||'')+(srow.ambito?` · ${srow.ambito}`:'')+` · stima del ${fmtY(srow.anno)}`}}
  if(v.pop==null&&epN&&epN.pop!=null){v.pop=epN.pop;v.popSrc={aff:epN.aff,fonte:`scheda del sito · ${fmtY(epN.a)}`}}
  if(v.pop==null&&ai&&ai.popolazione_milioni!=null){v.pop=ai.popolazione_milioni;v.popSrc={ia:true};v.aiUsed=true}
  const cg=crow.length&&sumOr(crow,'pil_mld_2011')!=null?{pil:sumOr(crow,'pil_mld_2011'),pc:null,u:'2011',aff:crow[0].aff_pil||crow[0].aff,fonte:(crow[0].fonte_pil||crow[0].fonte||'Maddison 2023')+` · confini del ${fmtY(DY)}`}:null;
  if(cg){const w=crow.filter(r=>r.pil_pc_2011!=null&&r.pop_mln);const wp=w.reduce((t,r)=>t+r.pop_mln,0);cg.pc=wp?w.reduce((t,r)=>t+r.pil_pc_2011*r.pop_mln,0)/wp:v.pop?cg.pil*1e3/v.pop:null;const cov=Math.min(...crow.map(r=>r.copertura_pil??1));if(cov<.95)cg.fonte+=` · il dato copre il ${Math.round(cov*100)}% della popolazione`;v.gdp=cg}
  else if(grow){const u=grow.pil_pc_2011!=null?'2011':'1990';v.gdp={pil:grow['pil_mld_'+u]??null,pc:grow['pil_pc_'+u],u,aff:grow.aff,fonte:(grow.fonte||'')+(grow.ambito?` · ${grow.ambito}`:'')+` · ${fmtY(grow.anno)}`}}
  else if(epN&&(epN.pc!=null||epN.pil!=null))v.gdp={pil:epN.pil??null,pc:epN.pc??null,u:'1990',aff:epN.aff,fonte:`scheda del sito · ${fmtY(epN.a)}`};
  // esercito
  const ar=P&&pickRow((P.esercito||[]).map(r=>({...r,anno:r.anno})),Y,r=>r.effettivi!=null||r.nota);
  v.es=ar?{t:(ar.effettivi!=null?'circa '+fmtN(Math.round(ar.effettivi/(ar.effettivi>1e4?1000:1))*(ar.effettivi>1e4?1000:1)):'')+(ar.nota?(ar.effettivi!=null?' · ':'')+ar.nota:'')+` (${fmtY(ar.anno)})`,aff:ar.aff,fonte:ar.fonte}:epN&&epN.es?{t:epN.es,aff:epN.aff}:ai&&ai.esercito?{t:ai.esercito,ia:true}:null;
  // capi, persone
  const fmtCapo=c=>`${c.nome}${c.titolo?', '+c.titolo:''}${c.da!=null?' ('+yrs(c.da,c.a)+')':''}`;
  if(P&&P.capi&&P.capi.length){let cur=P.capi.filter(c=>active(c,Y));let note='';if(!cur.length){const prev=P.capi.filter(c=>c.da!=null&&c.da<=Y).sort((a,b)=>b.da-a.da).slice(0,2);if(prev.length&&Y-(prev[0].a??prev[0].da)<tolOf(Y)){cur=prev;note=`ultimi prima del ${fmtY(Y)}`}}
    if(cur.length)v.capi={l:cur.slice(0,8).map(fmtCapo),note}}
  if(!v.capi&&epN&&epN.capi)v.capi={l:epN.capi};if(!v.capi&&ai&&ai.capi&&ai.capi.length){v.capi={l:ai.capi,ia:true};v.aiUsed=true}
  if(P&&P.persone&&P.persone.length){const al=P.persone.filter(p=>p.nascita!=null&&p.nascita+22<=Y&&Y<=(p.morte??p.nascita+85)).sort((a,b)=>(b.importanza||1)-(a.importanza||1));
    const near=al.length?al:P.persone.filter(p=>p.nascita!=null&&Math.abs((p.nascita+30)-Y)<=Math.max(40,tolOf(Y)/2)).sort((a,b)=>(b.importanza||1)-(a.importanza||1));
    if(near.length)v.pers={l:near.slice(0,12).map(p=>`${p.nome}${p.ruolo?', '+p.ruolo:''}${p.nascita!=null?' ('+(p.morte!=null?yShort(p.nascita)+'–'+yShort(p.morte):'n. '+yShort(p.nascita))+')':''}`)}}
  if(!v.pers&&epN&&epN.pers&&epN.pers.length)v.pers={l:epN.pers};if(!v.pers&&ai&&ai.persone&&ai.persone.length){v.pers={l:ai.persone,ia:true};v.aiUsed=true}
  // economia
  const erow=e&&pickRow(e.eco,Y,r=>!!r.economia);v.eco=erow?{t:erow.economia}:epN&&epN.eco?{t:epN.eco}:regEco(crow)||(ai&&ai.economia?{t:ai.economia,ia:true}:null);
  v.com=(epN&&epN.com)||(ai&&ai.commercio)||[];
  // relazioni
  v.rel={all:[],gue:[],ten:[],fan:[],dip:[]};
  if(P){const T={alleanza:'all',guerra:'gue',tensione:'ten',fantoccio:'fan',dipendenza:'dip'};for(const r of P.relazioni||[])if(T[r.tipo]&&active(r,Y))v.rel[T[r.tipo]].push({k:r.con,nota:r.nota});
    for(const w of P.guerre||[])if(active({da:w.da,a:w.a??w.da},Y)){for(const k of w.contro||[])v.rel.gue.push({k,nota:w.nome});for(const k of w.alleati||[])v.rel.all.push({k,nota:w.nome})}}
  const relEmpty=!Object.values(v.rel).some(a=>a.length);
  if(relEmpty&&epN){v.rel.all=(epN.all||[]).map(k=>({k}));v.rel.gue=(epN.gue||[]).map(k=>({k}));v.rel.ten=(epN.ten||[]).map(k=>({k}))}
  else if(relEmpty&&ai){v.rel.all=(ai.alleati||[]).map(k=>({k}));v.rel.gue=(ai.nemici||[]).map(k=>({k}));v.rel.ten=(ai.tensioni||[]).map(k=>({k}));if(ai.alleati||ai.nemici)v.aiUsed=true}
  for(const k in v.rel){const seen=new Set();v.rel[k]=v.rel[k].filter(r=>r.k&&!seen.has(r.k)&&seen.add(r.k))}
  // guerre
  const fmtW=w=>`${yrs(w.da,w.a)} · ${w.nome}${w.contro&&w.contro.length?' — contro '+w.contro.map(refLabel).join(', '):''}${w.esito?' · esito: '+w.esito:''}${w.vittime?' · vittime: '+(typeof w.vittime==='number'?fmtN(w.vittime):w.vittime):''}`;
  if(P&&P.guerre&&P.guerre.length){const win=P.guerre.filter(w=>w.da!=null&&w.da<=Y+tolOf(Y)/2&&(w.a??w.da)>=Y-tolOf(Y)/2).sort((a,b)=>(b.importanza||1)-(a.importanza||1)||a.da-b.da);
    v.guerre={l:win.slice(0,10).map(fmtW)};v.guerreTop=P.guerre.filter(w=>(w.importanza||1)>=3).sort((a,b)=>a.da-b.da).slice(0,12).map(fmtW)}
  if((!v.guerre||!v.guerre.l.length)&&epN&&epN.guerre&&epN.guerre.length)v.guerre={l:epN.guerre};if((!v.guerre||!v.guerre.l.length)&&ai&&ai.guerre&&ai.guerre.length){v.guerre={l:ai.guerre,ia:true};v.aiUsed=true}
  // primati
  const pr=P&&primPick((P.primati||[]).filter(p=>primActive(p,Y)),Y);v.prim=pr&&pr.length?{l:pr.map(p=>(p.anno!=null?fmtY(p.anno)+': ':'')+p.testo)}:epN&&epN.prim&&epN.prim.length?{l:epN.prim}:ai&&ai.primati&&ai.primati.length?{l:ai.primati,ia:true}:null;
  // capitali e bandiera
  const caps=P&&(P.capitali||[]).filter(c=>active(c,Y));v.cap=caps&&caps.length?caps.map(c=>c.nome).join(', '):e&&e.cap?e.cap:null;
  const fl=P&&(P.bandiere||[]).filter(b=>active(b,Y));v.flag=fl&&fl.length?{svg:fl[fl.length-1].svg,desc:fl[fl.length-1].descrizione}:e&&e.fl?{spec:e.fl}:null;
  // territorio fisico
  const gy=XY.geo&&XY.geo[DY];const gk=gy&&[s.name,...names].find(n=>gy[n]);
  if(gk)v.ter={...gy[gk],src:`confini del ${fmtY(DY)} (${nm(gk)})`};
  else{const mk=names.slice().reverse().find(n=>GEO_BY_NAME[n]);if(mk)v.ter={...GEO_BY_NAME[mk],src:`territorio attuale di ${GEO_BY_NAME[mk].nome||nm(mk)}`};else if(e&&e.geo)v.ter={...e.geo,src:'territorio attuale'};else if(e&&e.ter)v.ter={legacy:e.ter,src:e.terNote||'territorio dello Stato attuale'}}
  v.fonti=[...(e&&e.fonti||[]),...(ai&&ai.fonti||[])];
  v.serie=e?mergeSeries(e):[];
  return v;
}
function mergeSeries(e){const m=new Map();for(const p of e.ep||[])m.set(p.a,{anno:p.a,t:p.t,pop:p.pop,pc:p.pc,u:'1990',aff:p.aff});
  for(const r of e.eco||[]){const u=r.pil_pc_2011!=null?'2011':'1990';const o=m.get(r.anno)||{anno:r.anno};if(r.pop_mln!=null)o.pop=r.pop_mln;if(r['pil_pc_'+u]!=null){o.pc=r['pil_pc_'+u];o.u=u}o.aff=r.aff||o.aff;m.set(r.anno,o)}
  return [...m.values()].sort((a,b)=>a.anno-b.anno)}
const srcLine=x=>x?(x.ia?'<span class="badge b-ia">Generato da IA, da verificare</span>':`${x.aff?badge(x.aff):''}${x.fonte?` <span class="note">${esc(x.fonte)}</span>`:''}`):'';
function flagHTML(f){if(!f)return '';if(f.svg){const b64=btoa(unescape(encodeURIComponent(f.svg)));return `<img class="flag" alt="${esc(f.desc||'Bandiera')}" src="data:image/svg+xml;base64,${b64}">`}return f.spec?flagSVG(f.spec):''}

function renderPanel(){
  const P=$('#p-scheda');if(!sel){return}
  const e=sel.ent,names=namesOf(sel),ai=sel.ai,v=vmOf(sel);sel.vm=v;
  const cf=curFeats(names),sf=subFeats(names);const area=areaAt(names,DY);
  const exists=cf.length>0;const me=maxExp(names);const yrsP=yearsPresent(names);
  const age=e&&e.da!=null&&!e.daCalc?(Y>=e.da?Y-e.da:null):(()=>{const s=runStart(sel.name,DY);return s==null?null:Y-s})();
  const ended=e&&e.a!=null&&Y>e.a;const ep=e?nearEpoch(e,Y,tolOf(Y)):null;
  const full=e&&(e.ep.length||e.eco||e.pol);
  let h=`<div class="hd">${flagHTML(v.flag)}<div><h2>${esc(e?e.n:nm(sel.name))}</h2>${e&&nm(sel.name)!==e.n?`<p class="sub">Territorio scelto: <b>${esc(nm(sel.name))}</b>${nm(sel.name)!==sel.name?' ('+esc(sel.name)+')':''}</p>`:''}<p class="sub">${e?`Nella mappa come: ${esc(e.al.filter(a=>NAMES[a]).slice(0,8).map(nm).join(', ')||'—')}`:(isState(sel.name)?'Stato':'Popolo o cultura')+` dal dataset dei confini storici${nm(sel.name)!==sel.name?' · nome originale: '+esc(sel.name):''}`}${v.cap?` · capitale: ${esc(v.cap)}`:''}</p>${v.flag&&v.flag.spec&&e&&e.da<1700?'<p class="sub">Bandiera: stendardo storico stilizzato o bandiera moderna dello Stato erede.</p>':v.flag&&v.flag.desc?`<p class="sub">Bandiera: ${esc(v.flag.desc)}</p>`:''}</div></div>`;
  h+=`<p class="note">Anno scelto: <b>${esc(fmtY(Y))}</b>${exists?` · territorio presente nei confini del ${esc(fmtY(DY))}`:` · <b>non presente</b> nei confini del ${esc(fmtY(DY))}`}${ended?` · lo Stato è finito nel ${esc(fmtY(e.a))}`:''}${ep&&ep.t?` · periodo: <b>${esc(ep.t)}</b>`:''}</p>`;
  // numeri principali
  const g=v.gdp||{};const u=g.u||'1990';
  h+=`<div class="sec"><h3>Numeri dell'epoca</h3><div class="kv">
  <div><b>${esc(fmtPop(v.pop))}</b><span>Popolazione totale</span></div>
  <div><b>${g.pil!=null?esc(fmtN(g.pil,g.pil<10?1:0))+' mld $':'n.d.'}</b><span>PIL (miliardi di $ internazionali ${u})</span></div>
  <div><b>${g.pc!=null?esc(fmtN(g.pc))+' $':'n.d.'}</b><span>PIL pro capite ($ ${u})</span></div>
  <div><b>${area?esc(fmtN(area))+' km²':'n.d.'}</b><span>Superficie controllata direttamente <span class="badge b-calc">calcolata</span></span></div>
  <div><b>${age!=null?esc(fmtN(age))+' anni':'n.d.'}</b><span>Età dello Stato${e&&!e.daCalc&&e.da!=null?' (dal '+esc(fmtY(e.da))+')':' (presenza continua nei confini)'}</span></div>
  <div><b title="${esc(v.es?v.es.t:'')}">${esc(v.es?v.es.t:'n.d.')}</b><span>Grandezza dell'esercito</span></div></div>
  <p class="note">Popolazione: ${v.popSrc?srcLine(v.popSrc):'nessuna stima'}<br>PIL: ${v.gdp?srcLine(v.gdp):'nessuna stima'}${v.es?'<br>Esercito: '+srcLine(v.es):''}</p>
  ${g.pil==null&&g.pc!=null?'<p class="note">PIL totale non stimato per quest\'epoca: c\'è solo il reddito medio.</p>':''}</div>`;
  // controllo diretto + soggetti
  const fan=v.rel.fan;
  h+=`<div class="sec"><h3>Controllo diretto dei territori <span class="badge b-calc">dai confini</span></h3>
  <p class="note">Corallo pieno: territori governati direttamente nel ${esc(fmtY(DY))}. Corallo chiaro tratteggiato: Stati soggetti, colonie, vassalli o fantoccio.</p>
  ${exists||sf.length?miniMap([{f:sf,c:'#ffb4a3',s:'#c2361b',dash:1},{f:cf,c:'#ff6b4a',s:'#7d2418'}]):'<p class="note">Nessun territorio in questa epoca.</p>'}
  <h3 style="font-size:15px;margin-top:10px">Paesi soggetti e fantoccio nel ${esc(fmtY(DY))}</h3>${sf.length?`<div class="chips">${[...new Set(sf.map(f=>f.properties.NAME))].map(n=>`<button class="chip" data-sel="${esc(n)}">${esc(nm(n))}</button>`).join('')}</div>`:'<span class="note">Nessuno nel dataset dei confini per quest\'anno.</span>'}
  ${fan.length?`<p class="note" style="margin-top:6px">Stati fantoccio o vassalli secondo le fonti storiche</p><div class="chips">${fan.map(r=>`<span class="chip c-ten" title="${esc(r.nota||'')}">${esc(refLabel(r.k))}</span>`).join('')}</div>`:''}
  ${v.rel.dip.length?`<p>Dipende da: <b>${esc(v.rel.dip.map(r=>refLabel(r.k)).join(', '))}</b></p>`:''}
  ${(()=>{const sup=cf.map(f=>f.properties.SUBJECTO).filter(s=>s&&!names.includes(s));return sup.length?`<p>Questo territorio è <b>soggetto a ${esc([...new Set(sup)].map(nm).join(', '))}</b>.</p>`:''})()}</div>`;
  // massima espansione
  h+=`<div class="sec"><h3>Massima espansione <span class="badge b-calc">dai confini</span></h3>${me?`<p><b>${esc(fmtN(me[1]))} km²</b> nel ${esc(fmtY(me[0]))} (tra le ${yrsP.length} epoche in cui compare nel dataset).</p><div id="mxmap"><p class="note">Carico la mappa…</p></div><div class="row"><button class="btn alt" data-go="${me[0]}">Vai al ${esc(fmtY(me[0]))}</button></div>`:'<p class="note">Non presente nel dataset dei confini.</p>'}</div>`;
  // tutti i territori
  h+=`<div class="sec"><h3>Tutti i territori mai controllati</h3>${yrsP.length?`<p class="note">Sovrappone i territori in tutte le ${yrsP.length} epoche (${esc(fmtY(yrsP[0]))} – ${esc(fmtY(yrsP[yrsP.length-1]))}).</p><div id="evmap">${sel.ever?miniMap([{f:sel.ever,c:'#ff6b4a',s:'#7d2418',o:.25}]):''}</div><div class="row"><button class="btn alt" id="evbtn">${sel.ever?'Mostra anche sulla mappa grande':'Calcola la mappa di tutti i territori'}</button></div>`:'<p class="note">Nessun dato.</p>'}</div>`;
  // densità
  const den=v.pop&&area?v.pop*1e6/area:null;
  h+=`<div class="sec"><h3>Densità di popolazione</h3>${den?`<p><b>${esc(fmtN(den,1))} abitanti per km²</b> (popolazione diviso superficie nel ${esc(fmtY(DY))}).</p>${miniMap([{f:cf,c:SEQ[denBucket(den)],s:'#7d2418'}])}<p class="note">Colore nella scala della mappa tematica "Densità".</p>`:'<p class="note">Serve una stima di popolazione per quest\'epoca.</p>'}</div>`;
  // città
  const cts=CITIES.filter(c=>cityPop(c,Y)!==undefined&&cf.some(f=>inGeom([c[2],c[1]],f.geometry))).sort((a,b)=>(cityPop(b,Y)||0)-(cityPop(a,Y)||0));
  h+=`<div class="sec"><h3>Città: popolazione ed età</h3>${cts.length?`<table class="t2"><tr><th>Città</th><th>Abitanti</th><th>Età</th></tr>${cts.slice(0,25).map(c=>{const p=cityPop(c,Y);return `<tr><td><button class="chip" data-city="${CITIES.indexOf(c)}">${esc(c[0])}</button></td><td class="n">${p?'≈ '+esc(fmtN(p>100?Math.round(p/10)*10:Math.round(p)))+' mila':'n.d.'}</td><td class="n">${c[5]&&c[5].att?'≥ ':''}${esc(fmtN(Y-c[3]))} anni</td></tr>`}).join('')}</table>${cts.length>25?`<p class="note">Altre ${cts.length-25} città sulla mappa.</p>`:''}${miniMap([{f:cf,c:'#f4efe2',s:'#7d2418',o:.9}],cts.map(c=>[c[1],c[2],AGEC[ageBucket(Y-c[3])],c[0]]))}<p class="note">Punti colorati per età della città (chiaro = giovane, scuro = millenaria). "≥" = data di fondazione ignota, età dalla prima attestazione.</p>`:'<p class="note">Nessuna città del catalogo in questo territorio e in quest\'epoca.</p>'}</div>`;
  const L2=(x,empty='Nessun dato per quest\'epoca.')=>x&&x.l&&x.l.length?`${x.note?`<p class="note">${esc(x.note)}</p>`:''}${list(x.l)}${x.ia?'<span class="badge b-ia">Generato da IA, da verificare</span>':''}`:`<p class="note">${empty}</p>`;
  h+=`<div class="sec"><h3>Capi di Stato</h3>${L2(v.capi)}</div>`;
  h+=`<div class="sec"><h3>Generali e persone più importanti</h3>${L2(v.pers)}</div>`;
  h+=`<div class="sec"><h3>Su cosa si basa l'economia</h3>${v.eco?`<p>${esc(v.eco.t)}</p>${v.eco.fonte?`<p class="note">${esc(v.eco.fonte)}</p>`:''}${v.eco.ia?'<span class="badge b-ia">Generato da IA, da verificare</span>':''}`:'<p class="note">Nessun dato per quest\'epoca.</p>'}<h3 style="font-size:15px">Vie di commercio</h3>${v.com.length?list(v.com):'<p class="note">Vedi le vie attive sulla mappa e nella scheda "Il mondo nell\'anno".</p>'}</div>`;
  const rc=(a,cls)=>a.length?`<div class="chips">${a.map(r=>`<span class="chip ${cls}" title="${esc(r.nota||'')}">${esc(refLabel(r.k))}</span>`).join('')}</div>`:'<span class="note">nessuno noto</span>';
  h+=`<div class="sec"><h3>Alleanze, guerre e rapporti</h3><p class="note">Alleati</p>${rc(v.rel.all,'c-all')}<p class="note">In guerra con</p>${rc(v.rel.gue,'c-gue')}<p class="note">Brutti rapporti</p>${rc(v.rel.ten,'c-ten')}<div class="row"><button class="btn alt" id="relbtn">Mostra sulla mappa</button></div></div>`;
  h+=`<div class="sec"><h3>Guerre più importanti</h3>${L2(v.guerre,'Nessuna guerra nota intorno a quest\'anno.')}${v.guerreTop&&v.guerreTop.length?`<details><summary class="note">Le guerre più importanti di tutta la sua storia</summary>${list(v.guerreTop)}</details>`:''}</div>`;
  h+=`<div class="sec"><h3>Primati nel mondo</h3>${L2(v.prim,'Nessun primato noto per quest\'epoca.')}</div>`;
  if(v.serie.length>1)h+=`<div class="sec"><h3>Serie storica</h3><table class="t2"><tr><th>Anno</th><th>Popolazione</th><th>PIL pro capite</th></tr>${v.serie.map(p=>`<tr><td><button class="chip" data-go="${p.anno}">${esc(fmtY(p.anno))}</button> ${esc(p.t||'')}</td><td class="n">${esc(fmtPop(p.pop))}</td><td class="n">${p.pc!=null?esc(fmtN(p.pc))+' $'+(p.u==='2011'?' (2011)':''):'n.d.'}</td></tr>`).join('')}</table></div>`;
  if(v.ter)h+=terHTML(v.ter);
  if(!full)h+=`<div class="sec"><h3>Scheda dettagliata</h3><p class="note">Per questo Stato non ci sono ancora dati raccolti: sopra vedi i dati calcolati dai confini.</p><div class="row"><button class="btn" id="aibtn" ${SAMPLE?'':'disabled'}>Completa la scheda con Claude</button></div><p class="msg" id="aimsg">${SAMPLE?'Claude scrive popolazione, capi, guerre ed economia stimati per quest\'epoca, segnando ciò che è incerto.':'Disponibile nella versione pubblicata su claude.ai.'}</p></div>`;
  h+=`<div class="sec"><h3>Fonti</h3>${v.fonti.length?list([...new Set(v.fonti)]):''}<p class="note">Confini: historical-basemaps di A. Ourednik (GPL-3.0); precisione dei confini variabile, specie nell'antichità.</p><div class="row"><button class="btn" id="mkslides">Crea testo e slide su questo paese</button></div></div>`;
  P.innerHTML=h;
  P.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>select(b.dataset.sel));
  P.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>setYear(+b.dataset.go));
  P.querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>citySel(CITIES[+b.dataset.city]));
  const rb=$('#relbtn');if(rb)rb.onclick=()=>{mode='rel';$('#mode').value='rel';restyle()};
  const ms=$('#mkslides');if(ms)ms.onclick=()=>{tab('slide');$('#stipo').value='Paese';$('#sarg').value=e?e.n:nm(sel.name)};
  const ab=$('#aibtn');if(ab)ab.onclick=aiCard;
  const eb=$('#evbtn');if(eb)eb.onclick=()=>everAll(names);
  if(me){const s=sel;loadYear(me[0]).then(g=>{if(sel!==s)return;const el=$('#mxmap');if(el)el.innerHTML=miniMap([{f:subFeats(names,g),c:'#ffb4a3',s:'#c2361b',dash:1},{f:curFeats(names,g),c:'#ff6b4a',s:'#7d2418'}])})}
}
function terHTML(t){
  if(t.legacy){const T=t.legacy;return `<div class="sec terr"><h3>Territorio fisico <span class="badge b-media">Stima indicativa</span></h3><p class="note">${esc(t.src)}. Le categorie si sovrappongono (una montagna può essere coperta da foreste), quindi la somma non fa 100.</p>${TER.map(([k,l,c])=>`<div class="t"><span>${l}</span><i style="width:${Math.max(2,T[k])}%;background:${c}"></i><em>${esc(fmtN(T[k],1))}%</em></div>`).join('')}</div>`}
  const R=t.rilievo||{},C=t.copertura||{};const bar=(l,v,c)=>v==null?'':`<div class="t"><span>${l}</span><i style="width:${Math.max(1.5,Math.min(100,v))}%;background:${c}"></i><em>${esc(fmtN(v,1))}%</em></div>`;
  return `<div class="sec terr"><h3>Territorio fisico ${t.aff?badge(t.aff):''}</h3><p class="note">Calcolato su: ${esc(t.src)}.</p><p class="note">Rilievo (somma 100)</p>${bar('Pianura',R.pianura,'#c9d98b')}${bar('Collina',R.collina,'#9fbf6a')}${bar('Montagna',R.montagna,'#8a7b6a')}<p class="note">Copertura (% della superficie)</p>${bar('Foreste',C.foreste,'#3e8e5a')}${bar('Deserto',C.deserto,'#e3c27a')}${bar('Laghi e fiumi',C.acque,'#3f8fc4')}${Object.entries(C).filter(([k])=>!['foreste','deserto','acque'].includes(k)).map(([k,v])=>bar(k.charAt(0).toUpperCase()+k.slice(1),v,'#b9b6a8')).join('')}${t.fonte?`<p class="note">Fonte: ${esc(t.fonte)}</p>`:''}</div>`;
}

async function everAll(names){
  const s=sel;if(s.ever){overLayer.clearLayers();L.geoJSON({type:'FeatureCollection',features:s.ever},{style:{color:'#c2361b',weight:1,fillColor:'#ff6b4a',fillOpacity:.15},interactive:false}).addTo(overLayer);return}
  const ys=yearsPresent(names);const out=[];let i=0;const btn=$('#evbtn');
  for(const y of ys){if(btn)btn.textContent=`Carico ${++i} di ${ys.length} epoche…`;const g=await loadYear(y);out.push(...curFeats(names,g))}
  if(sel!==s)return;s.ever=out;renderPanel();
}
function citySel(c){
  const P=$('#p-scheda');tab('scheda');const p=cityPop(c,Y);
  const own=DATA[DY]?DATA[DY].features.find(f=>inGeom([c[2],c[1]],f.geometry)):null;
  P.innerHTML=`<div class="hd"><div><h2>${esc(c[0])}</h2><p class="sub">Città · fondata intorno al ${esc(fmtY(c[3]))}</p></div></div>
  <div class="kv"><div><b>${p?'≈ '+esc(fmtN(p>100?Math.round(p/10)*10:Math.round(p)))+' mila':'n.d.'}</b><span>Abitanti nel ${esc(fmtY(Y))}</span></div><div><b>${Y>=c[3]?esc(fmtN(Y-c[3]))+' anni':'non ancora fondata'}</b><span>Età della città</span></div></div>
  <div class="sec"><h3>Popolazione nelle epoche ${badge(c[4].some(r=>r[0]<1800)?'bassa':'media')}</h3><table class="t2"><tr><th>Anno</th><th>Abitanti</th></tr>${c[4].map(r=>`<tr><td><button class="chip" data-go="${r[0]}">${esc(fmtY(r[0]))}</button></td><td class="n">${esc(fmtN(r[1]))} mila</td></tr>`).join('')}</table><p class="note">Dal 1950: agglomerato urbano (ONU). Prima: stime di Chandler e Modelski.</p></div>
  <div class="sec"><h3>Età della città, con mappa</h3>${miniMap(own?[{f:[own],c:'#f4efe2',s:'#7d2418'}]:[],[[c[1],c[2],AGEC[ageBucket(Y-c[3])],c[0]]],[c[2]-8,c[1]-5,c[2]+8,c[1]+5])}<p class="note">${own?`Nel ${esc(fmtY(DY))} la città si trova in: <b>${esc(nm(own.properties.NAME))}</b>`:'Territorio non attribuito nel dataset dei confini.'}</p></div>
  <div class="row"><button class="btn" id="ctsl">Crea testo e slide su questa città</button>${own?`<button class="btn alt" data-sel="${esc(own.properties.NAME)}">Apri la scheda di ${esc(nm(own.properties.NAME))}</button>`:''}</div>`;
  P.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{setYear(+b.dataset.go).then(()=>citySel(c))});
  P.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>select(b.dataset.sel));
  $('#ctsl').onclick=()=>{tab('slide');$('#stipo').value='Città';$('#sarg').value=c[0]};
}

/* ---------- il mondo nell'anno ---------- */
function renderWorld(){
  const P=$('#p-mondo');const g=DATA[DY];if(!g)return;
  const dir={},emp={};for(const f of g.features){const p=f.properties;dir[p.NAME]=(dir[p.NAME]||0)+p.A;const s=p.SUBJECTO||p.NAME;emp[s]=(emp[s]||0)+p.A}
  const top=o=>Object.entries(o).filter(([n])=>isState(n)&&!/city-states|states$/i.test(n)).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const cts=CITIES.map(c=>[c,cityPop(c,Y)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const conf=XY.confini&&XY.confini[DY];const cPop=conf?Object.entries(conf).filter(([n,r])=>r.pop_mln!=null&&isState(n)).sort((a,b)=>b[1].pop_mln-a[1].pop_mln).slice(0,10):[];const cGdp=conf?Object.entries(conf).filter(([n,r])=>r.pil_mld_2011!=null).sort((a,b)=>b[1].pil_mld_2011-a[1].pil_mld_2011).slice(0,10):[];const cPc=conf?Object.entries(conf).filter(([n,r])=>r.pil_pc_2011!=null&&r.pop_mln>=1&&isState(n)).sort((a,b)=>b[1].pil_pc_2011-a[1].pil_pc_2011).slice(0,10):[];
  const confSum=conf?Object.values(conf).reduce((t,r)=>t+(r.pop_mln||0),0):0;
  const eco=ENT.map(e=>[e,nearEpoch(e,Y,120)]).filter(x=>x[1]&&x[1].pil).sort((a,b)=>b[1].pil-a[1].pil).slice(0,8);
  const pcs=ENT.map(e=>[e,nearEpoch(e,Y,120)]).filter(x=>x[1]&&x[1].pc).sort((a,b)=>b[1].pc-a[1].pc).slice(0,8);
  const routes=ROUTES.filter(r=>Y>=r[1]&&Y<=r[2]);
  const wars=ENT.map(e=>[e,nearEpoch(e,Y,60)]).filter(x=>x[1]&&x[1].guerre?.length);
  const fx=([n,a])=>`<tr><td><button class="chip" data-sel="${esc(n)}">${esc(nm(n))}</button></td><td class="n">${esc(fmtN(a))} km²</td></tr>`;
  P.innerHTML=`<h2 style="font-size:28px">Il mondo nel ${esc(Y>=NOW?'presente':fmtY(Y))}</h2><p class="note">Confini del ${esc(fmtY(DY))}. Classifiche calcolate dai dati del sito.</p>
  <div class="kv" style="margin-top:10px"><div><b>${esc(fmtN(worldPop(Y)))} mln</b><span>Popolazione mondiale stimata ${badge(Y<1800?'molto bassa':Y<1950?'media':'alta')}${confSum?`<br>Somma HYDE sulla mappa del ${esc(fmtY(DY))}: ${esc(fmtN(confSum))} mln`:''}</span></div><div><b>${esc(fmtN(Object.keys(dir).length))}</b><span>Stati e culture sulla mappa</span></div></div>
  <div class="sec"><h3>Primati dell'epoca</h3><ul class="l">
  ${top(emp)[0]?`<li>Stato più esteso (con colonie e soggetti): <b>${esc(nm(top(emp)[0][0]))}</b>, ${esc(fmtN(top(emp)[0][1]))} km²</li>`:''}
  ${cts[0]?`<li>Città più popolosa del catalogo: <b>${esc(cts[0][0][0])}</b>, circa ${esc(fmtN(Math.round(cts[0][1]/10)*10))} mila abitanti</li>`:''}
  ${cGdp[0]?`<li>Economia più grande: <b>${esc(nm(cGdp[0][0]))}</b> (${esc(fmtN(cGdp[0][1].pil_mld_2011))} mld $ 2011, Maddison)</li>`:''}
  ${cPc[0]?`<li>Reddito pro capite più alto (Stati con oltre 1 milione di abitanti): <b>${esc(nm(cPc[0][0]))}</b> (${esc(fmtN(cPc[0][1].pil_pc_2011))} $ 2011)</li>`:''}
  ${cPop[0]?`<li>Stato più popoloso: <b>${esc(nm(cPop[0][0]))}</b> (${esc(fmtN(cPop[0][1].pop_mln))} mln, HYDE)</li>`:''}
  ${!cGdp[0]&&eco[0]?`<li>Economia più grande tra le schede: <b>${esc(eco[0][0].n)}</b> (${esc(fmtN(eco[0][1].pil))} mld $ 1990, epoca ${esc(fmtY(eco[0][1].a))})</li>`:''}
  ${!cPc[0]&&pcs[0]?`<li>Reddito pro capite più alto tra le schede: <b>${esc(pcs[0][0].n)}</b> (${esc(fmtN(pcs[0][1].pc))} $)</li>`:''}
  ${[...new Set([...ENT.flatMap(e=>((e.pol&&e.pol.primati)||[]).filter(p=>p.anno!=null&&/record|invenzione|esercito/.test(p.tipo||'record')&&primActive(p,Y)).map(p=>`<li>${esc(nameAt(e,p.anno))}, ${esc(fmtY(p.anno))}: ${esc(p.testo)}</li>`)),...ENT.flatMap(e=>{const p=nearEpoch(e,Y,60);return p?(p.prim||[]).map(x=>`<li>${esc(e.n)}: ${esc(x)}</li>`):[]})])].slice(0,12).join('')}</ul></div>
  <div class="sec"><h3>Stati più estesi (controllo diretto)</h3><p class="note">Esclusi popoli e culture senza Stato.</p><table class="t2">${top(dir).map(fx).join('')}</table></div>
  <div class="sec"><h3>Città più popolose</h3><table class="t2">${cts.map(([c,p])=>`<tr><td>${esc(c[0])}</td><td class="n">≈ ${esc(fmtN(p>100?Math.round(p/10)*10:Math.round(p)))} mila</td></tr>`).join('')||'<tr><td class="note">Nessun dato</td></tr>'}</table></div>
  ${cPop.length?`<div class="sec"><h3>Stati più popolosi</h3><table class="t2">${cPop.map(([n,r])=>`<tr><td><button class="chip" data-sel="${esc(n)}">${esc(nm(n))}</button></td><td class="n">${esc(fmtPop(r.pop_mln))}</td></tr>`).join('')}</table><p class="note">Popolazione HYDE entro i confini del ${esc(fmtY(DY))}.</p></div>`:''}
  ${cGdp.length?`<div class="sec"><h3>Economie più grandi</h3><table class="t2">${cGdp.map(([n,r])=>`<tr><td><button class="chip" data-sel="${esc(n)}">${esc(nm(n))}</button></td><td class="n">${esc(fmtN(r.pil_mld_2011))} mld $</td></tr>`).join('')}</table><p class="note">PIL Maddison 2023 in dollari 2011, entro i confini del ${esc(fmtY(DY))}.</p></div>`:''}
  ${eco.length&&!cGdp.length?`<div class="sec"><h3>Economie più grandi (schede)</h3><table class="t2">${eco.map(([e,p])=>`<tr><td>${esc(e.n)}</td><td class="n">${esc(fmtN(p.pil))} mld $</td></tr>`).join('')}</table><p class="note">Dollari internazionali 1990, stile Maddison; solo Stati con scheda.</p></div>`:''}
  <div class="sec"><h3>Vie di commercio attive</h3>${routes.length?`<ul class="l">${routes.map(r=>`<li><span class="sw" style="background:${r[4]}"></span><b>${esc(r[0])}</b>: ${esc(r[3])}</li>`).join('')}</ul>`:'<p class="note">Nessuna via del catalogo attiva.</p>'}</div>
  ${wars.length?`<div class="sec"><h3>Guerre dell'epoca (schede)</h3><ul class="l">${wars.flatMap(([e,p])=>p.guerre.map(w=>`<li>${esc(e.n)}: ${esc(w)}</li>`)).slice(0,14).join('')}</ul></div>`:''}`;
  P.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>select(b.dataset.sel,true));
}

/* ---------- Claude (solo su claude.ai) ---------- */
let SAMPLE=null,DL=null;
(async()=>{try{if(window.claude&&claude.use){const [s,d]=await Promise.all([claude.use('sample').catch(()=>null),claude.use('downloads').catch(()=>null)]);SAMPLE=s;DL=d;if(sel&&!sel.ent)renderPanel();renderSlidesUI(true)}}catch(e){}})();
async function askJSON(prompt){if(!SAMPLE)throw new Error('Claude non disponibile');
  try{if(SAMPLE.json)return await SAMPLE.json(prompt,{modelTier:'default'})}catch(e){if(e&&(e.code==='not_granted'||e.code==='rate_limited'))throw e}
  const r=await SAMPLE(prompt,{modelTier:'default'});const t=r.text||'';const m=t.match(/\{[\s\S]*\}/);return JSON.parse(m?m[0]:t)}
async function aiCard(){
  const s=sel,msg=$('#aimsg'),btn=$('#aibtn');btn.disabled=true;msg.textContent='Claude sta scrivendo la scheda…';
  const sf=[...new Set(subFeats([s.name]).map(f=>f.properties.NAME))];
  const prompt=`Sei uno storico. Compila una scheda in italiano sullo Stato o cultura "${s.name}" (nome dal dataset historical-basemaps) nell'anno ${fmtY(Y)}. Superficie stimata dai confini: ${areaAt([s.name],DY)} km². Soggetti noti: ${sf.join(', ')||'nessuno'}.
Rispondi SOLO con un oggetto JSON con queste chiavi: "popolazione_milioni" (numero o null), "esercito" (stringa breve), "capi" (array di stringhe, capi di Stato di quel periodo), "persone" (array: generali e persone importanti), "economia" (stringa), "commercio" (array di vie o partner commerciali), "alleati" (array), "nemici" (array, con chi è in guerra), "tensioni" (array), "guerre" (array "anno – nome"), "primati" (array, primati mondiali dell'epoca se ce ne sono), "fonti" (array di opere di riferimento reali). Se un dato è ignoto usa null o array vuoto, non inventare.`;
  try{const r=await askJSON(prompt);if(sel!==s)return;s.ai=r;renderPanel()}catch(e){msg.textContent=e&&e.code==='rate_limited'?'Troppe richieste: riprova tra poco.':e&&e.code==='not_granted'?'Permesso non concesso.':'Non è riuscito: riprova.';btn.disabled=false}
}

/* ---------- testi e slide ---------- */
let DECK=null;
function renderSlidesUI(keep){
  const P=$('#p-slide');const prev=keep&&$('#sarg')?{t:$('#stipo').value,a:$('#sarg').value,n:$('#snum').value,f:$('#sfoc').checked}:null;
  P.innerHTML=`<h2 style="font-size:26px">Testi e slide di storia</h2><p class="note">Scegli un argomento: il sito crea una presentazione (scaricabile in PowerPoint o come immagini) e un testo.</p>
  <label class="f" for="stipo">Tipo di argomento</label><select class="inp" id="stipo"><option>Paese</option><option>Città</option><option>Regione</option><option>Guerra</option><option>Crisi economica</option><option>Altro</option></select>
  <label class="f" for="sarg">Argomento</label><input class="inp" id="sarg" list="slist" placeholder="Es. Impero romano, Venezia, Crisi del 1929…"><datalist id="slist">${[...ENT.map(e=>e.n),...CITIES.map(c=>c[0]),...TOPICS.map(t=>t.k)].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
  <div class="row"><label class="f" style="margin:0"><input type="checkbox" id="sfoc"> Concentrati sull'anno scelto sulla mappa</label><label class="f" style="margin:0">Slide <input class="inp" id="snum" type="number" min="4" max="14" value="8" style="width:5em;display:inline-block"></label></div>
  <div class="row"><button class="btn" id="sgen">Genera con i dati del sito</button><button class="btn alt" id="sai" ${SAMPLE?'':'disabled'}>Genera con Claude</button></div>
  <p class="msg" id="smsg">${SAMPLE?'Con Claude puoi scegliere qualsiasi argomento.':'Senza Claude: schede dei paesi, città e 8 argomenti già pronti (guerre mondiali, guerre puniche, crisi del 1929, peste nera…). Con la versione su claude.ai puoi chiedere qualsiasi argomento.'}</p>
  <div id="sout"></div>`;
  if(prev){$('#stipo').value=prev.t;$('#sarg').value=prev.a;$('#snum').value=prev.n;$('#sfoc').checked=prev.f}
  $('#sgen').onclick=genLocal;$('#sai').onclick=genAI;if(DECK)showDeck();
}
async function genWithModule(useAI){
  const tipo=$('#stipo').value,a=$('#sarg').value.trim(),n=Math.min(14,Math.max(4,+$('#snum').value||8)),foc=$('#sfoc').checked,msg=$('#smsg');if(!a){msg.textContent='Scrivi un argomento.';return true}
  const al=a.toLowerCase();const e=ENT.find(x=>x.n.toLowerCase()===al)||ENT.find(x=>x.al.some(n=>n.toLowerCase()===al||nm(n).toLowerCase()===al));const c=CITIES.find(x=>x[0].toLowerCase()===al);
  const dati=e?Object.assign({},e,{vm:vmOf({name:e.al.find(x=>areaAt([x],DY))||e.al[0],ent:e})}):c||null;
  const ai=useAI&&SAMPLE?(async p=>(await SAMPLE(p,{modelTier:'default'})).text):undefined;
  msg.textContent=useAI?'Claude sta preparando slide e testo…':'Preparo le slide…';
  try{const d=await AtlasSlides.genera({tipo,titolo:e?e.n:a,anno:Y,dati,focus:foc},{numeroSlide:n,ai,progresso:t=>{msg.textContent=String(t)}});
    DECK={title:d.titolo||a,slides:(d.slides||[]).map((x,i)=>({t:x.titolo,pts:x.punti||[],img:x.immagine,note:x.note,title:i===0})),text:d.testo||'',raw:d,ai:!!ai};showDeck();msg.textContent=(ai&&!d.erroreAI?'Fatto. Testo generato con Claude: verifica i dati.':'Fatto.')+(d.erroreAI?` Claude non ha risposto (${d.erroreAI}): slide fatte con i dati del sito.`:'')+(d.avviso?' '+d.avviso:'');return true}
  catch(err){console.warn(err);msg.textContent='Il generatore avanzato non è riuscito: uso quello semplice.';return false}
}
function genLocal(){if(window.AtlasSlides){genWithModule(false).then(ok=>{if(!ok)genLocalBase()});return}genLocalBase()}
function genLocalBase(){
  const a=$('#sarg').value.trim().toLowerCase(),foc=$('#sfoc').checked,msg=$('#smsg');if(!a){msg.textContent='Scrivi un argomento.';return}
  const e=ENT.find(x=>x.n.toLowerCase()===a)||ENT.find(x=>x.n.toLowerCase().includes(a)||x.al.some(n=>n.toLowerCase()===a));
  const c=CITIES.find(x=>x[0].toLowerCase()===a)||CITIES.find(x=>x[0].toLowerCase().includes(a));
  const t=TOPICS.find(x=>x.k.toLowerCase()===a)||TOPICS.find(x=>x.k.toLowerCase().includes(a)||a.includes(x.k.toLowerCase()));
  if(e)return deckEnt(e,foc);if(t)return deckTopic(t);if(c)return deckCity(c);
  msg.textContent='Questo argomento non è tra i dati del sito: '+(SAMPLE?'usa "Genera con Claude".':'apri la versione su claude.ai per usare Claude.');
}
async function deckEnt(e,foc){
  const eps=foc?[epochOf(e,Y)]:e.ep;const me=maxExp(e.al);const S=[];
  S.push({t:e.n,pts:[`Capitali: ${e.cap}`,`Fondazione: ${fmtY(e.da)}${e.a?` · fine: ${fmtY(e.a)}`:''}`],title:true,flag:e.fl});
  if(me){const g=await loadYear(me[0]);S.push({t:`Massima espansione: ${fmtY(me[0])}`,pts:[`Circa ${fmtN(me[1])} km² controllati direttamente`,`Presente nel dataset dei confini in ${yearsPresent(e.al).length} epoche`],map:[{f:subFeats(e.al,g),c:'#ffb4a3'},{f:curFeats(e.al,g),c:'#ff6b4a'}]})}
  for(const p of eps){const g=await loadYear(dsYear(p.a));const cf=curFeats(e.al,g);
    S.push({t:`${fmtY(p.a)} – ${p.t}`,pts:[p.pop?`Popolazione: ${fmtPop(p.pop)}`:null,p.pc?`PIL pro capite: ${fmtN(p.pc)} $ (1990)${p.pil?` · PIL ${fmtN(p.pil)} mld $`:''}`:null,`Esercito: ${p.es}`,`Capi: ${p.capi.join(', ')}`,`Economia: ${p.eco}`].filter(Boolean),map:cf.length?[{f:subFeats(e.al,g),c:'#ffb4a3'},{f:cf,c:'#ff6b4a'}]:null});
    if(p.guerre.length||p.prim.length)S.push({t:`${fmtY(p.a)}: guerre e primati`,pts:[...p.guerre.map(x=>'Guerra: '+x),...p.prim.map(x=>'Primato: '+x)].slice(0,6)})}
  const pers=[...new Set(eps.flatMap(p=>p.pers))];if(pers.length)S.push({t:'Persone importanti',pts:pers.slice(0,7)});
  S.push({t:'Fonti e affidabilità',pts:[...e.fonti,'Confini: historical-basemaps (A. Ourednik)',`Affidabilità: ${[...new Set(eps.map(p=>p.aff))].join(', ')}`]});
  const n=+$('#snum').value||8;const deck=S.length>n?[...S.slice(0,n-1),S[S.length-1]]:S;
  const text=`# ${e.n}\n\n${e.n} nasce intorno al ${fmtY(e.da)}${e.a?` e finisce nel ${fmtY(e.a)}`:''}; le sue capitali sono state ${e.cap}.${me?` Secondo i confini storici raggiunge la massima estensione nel ${fmtY(me[0])}, con circa ${fmtN(me[1])} km².`:''}\n\n`+eps.map(p=>`## ${fmtY(p.a)}: ${p.t}\n\n${p.pop?`La popolazione è stimata in circa ${fmtPop(p.pop)}${p.pc?` con un reddito medio di circa ${fmtN(p.pc)} dollari del 1990`:''}. `:''}L'economia si basa su ${p.eco}. L'esercito: ${p.es}. Al potere ${p.capi.join(', ')}${p.pers.length?`; tra le figure di spicco ${p.pers.join(', ')}`:''}. ${p.guerre.length?`Guerre principali: ${p.guerre.join('; ')}. `:''}${p.prim.length?`Primati: ${p.prim.join('; ')}.`:''}`).join('\n\n')+`\n\nFonti: ${e.fonti.join('; ')}. Dati con affidabilità indicata nel sito.`;
  DECK={title:e.n,slides:deck,text};showDeck();
}
function deckTopic(t){DECK={title:t.k,slides:t.slides.map((s,i)=>({t:s[0],pts:s[1],title:i===0})),text:`# ${t.k}\n\n`+t.slides.map(s=>`## ${s[0]}\n\n${s[1].join('. ')}.`).join('\n\n')};showDeck()}
function deckCity(c){const S=[{t:c[0],pts:[`Fondata intorno al ${fmtY(c[3])}`,`Età nel ${fmtY(Y)}: ${fmtN(Y-c[3])} anni`],title:true},{t:'Popolazione nelle epoche',pts:c[4].slice(-7).map(r=>`${fmtY(r[0])}: circa ${fmtN(r[1])} mila abitanti`)}];
  const top=c[4].reduce((a,b)=>b[1]>a[1]?b:a);S.push({t:'Momento di massima popolazione',pts:[`${fmtY(top[0])}: circa ${fmtN(top[1])} mila abitanti`]});
  S.push({t:'Fonti',pts:['Chandler, Four Thousand Years of Urban Growth','Modelski, World Cities','ONU, World Urbanization Prospects']});
  DECK={title:c[0],slides:S,text:`# ${c[0]}\n\n${c[0]} è stata fondata intorno al ${fmtY(c[3])}. `+c[4].map(r=>`Nel ${fmtY(r[0])} contava circa ${fmtN(r[1])} mila abitanti.`).join(' ')};showDeck()}
async function genAI(){
  if(window.AtlasSlides&&await genWithModule(true))return;
  const msg=$('#smsg'),a=$('#sarg').value.trim();if(!a){msg.textContent='Scrivi un argomento.';return}
  const tipo=$('#stipo').value,n=Math.min(14,Math.max(4,+$('#snum').value||8)),foc=$('#sfoc').checked;
  const e=ENT.find(x=>x.n.toLowerCase()===a.toLowerCase());const ctx=e?JSON.stringify({nome:e.n,epoche:e.ep.map(p=>({anno:p.a,titolo:p.t,pop_mln:p.pop,pil_pc_1990:p.pc,capi:p.capi,guerre:p.guerre}))}).slice(0,6000):'';
  $('#sai').disabled=true;msg.textContent='Claude sta preparando slide e testo…';
  const prompt=`Sei uno storico e un ottimo divulgatore. Prepara in italiano una presentazione di ${n} slide e un testo su: ${tipo} – "${a}"${foc?`, concentrandoti sul periodo intorno al ${fmtY(Y)}`:''}. ${ctx?'Dati del sito da usare se utili: '+ctx:''}
Rispondi SOLO con JSON: {"titolo":"...","slides":[{"titolo":"...","punti":["massimo 5 punti, ciascuno sotto le 18 parole"]}],"testo":"testo divulgativo di 500-700 parole in paragrafi separati da righe vuote, con titoletti che iniziano con ##","fonti":["opere di riferimento reali"]}. La prima slide è il titolo con 2 punti di sintesi, l'ultima le fonti. Segnala quando i numeri sono stime incerte.`;
  try{const r=await askJSON(prompt);DECK={title:r.titolo||a,slides:(r.slides||[]).map((s,i)=>({t:s.titolo,pts:s.punti||[],title:i===0})),text:`# ${r.titolo||a}\n\n${r.testo||''}\n\nFonti: ${(r.fonti||[]).join('; ')}\n\n(Testo generato con Claude: verifica i dati prima di usarlo.)`,ai:true};showDeck();msg.textContent='Fatto. Testo generato con Claude: verifica i dati.'}
  catch(err){msg.textContent=err&&err.code==='rate_limited'?'Troppe richieste: riprova tra poco.':err&&err.code==='not_granted'?'Permesso non concesso.':'Non è riuscito: riprova.'}
  $('#sai').disabled=false;
}
function drawSlide(cv,s,i,N){
  const x=cv.getContext('2d'),W=1280,H=720;cv.width=W;cv.height=H;
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0f4c55');g.addColorStop(1,'#0b3a41');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='#ff6b4a';x.fillRect(64,s.title?250:64,56,8);
  const hasMap=s.map&&s.map.some(l=>l.f.length);const tw=hasMap?620:1150;
  const wrap=(t,f,lh,y0,maxW,maxL=99,col='#fff')=>{x.font=f;x.fillStyle=col;const words=String(t).split(' ');let line='',y=y0,n=0;for(const w of words){const tt=line?line+' '+w:w;if(x.measureText(tt).width>maxW&&line){x.fillText(line,64,y);y+=lh;line=w;if(++n>=maxL)return y}else line=tt}if(line){x.fillText(line,64,y);y+=lh}return y};
  if(s.title){let y=wrap(s.t,'650 66px Newsreader, Georgia, serif',74,340,1100,3);y+=16;for(const p of s.pts)y=wrap(p,'400 30px Archivo, sans-serif',42,y,1100,2,'#cfe3e6')}
  else{let y=wrap(s.t,'650 46px Newsreader, Georgia, serif',54,130,hasMap?620:1150,2);y+=20;
    for(const p of s.pts.slice(0,7)){if(y>660)break;x.fillStyle='#ff6b4a';x.beginPath();x.arc(74,y-9,6,0,7);x.fill();const yy=(()=>{x.save();x.translate(28,0);const r=wrap(p,'400 26px Archivo, sans-serif',36,y,tw-40,3,'#ffffff');x.restore();return r})();y=yy+10}}
  if(hasMap){const all=s.map.flatMap(l=>l.f);let b=bboxOf(all);const pad=Math.max(b[2]-b[0],b[3]-b[1])*.12+1;b=[b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad];
    const X0=730,Y0=110,MW=500,MH=520;const sc=Math.min(MW/(b[2]-b[0]),MH/(b[3]-b[1]));const ox=X0+(MW-(b[2]-b[0])*sc)/2,oy=Y0+(MH-(b[3]-b[1])*sc)/2;
    const P=(lon,lat)=>[ox+(lon-b[0])*sc,oy+(b[3]-lat)*sc];x.save();x.beginPath();x.rect(X0,Y0,MW,MH);x.clip();x.fillStyle='#9cc7cf';x.fillRect(X0,Y0,MW,MH);
    const fillG=(geom,col,st)=>{x.beginPath();for(const pl of polys(geom))for(const r of pl){r.forEach(([lo,la],k)=>{const[px,py]=P(lo,la);k?x.lineTo(px,py):x.moveTo(px,py)});x.closePath()}x.fillStyle=col;x.fill('evenodd');if(st){x.strokeStyle=st;x.lineWidth=1;x.stroke()}};
    for(const f of LAND.features)fillG(f.geometry,'#efeee8');for(const l of s.map)for(const f of l.f)fillG(f.geometry,l.c,'#7d2418');x.restore();x.strokeStyle='rgba(255,255,255,.5)';x.strokeRect(X0,Y0,MW,MH)}
  if(s.img&&!hasMap){const im=new Image();im.onload=()=>{const r=Math.min(500/im.width,520/im.height);x.drawImage(im,730+(500-im.width*r)/2,110+(520-im.height*r)/2,im.width*r,im.height*r)};im.src=s.img}
  if(s.flag){const img=new Image();img.onload=()=>x.drawImage(img,1060,64,150,100);img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(flagSVG(s.flag).replace('<svg class="flag"','<svg xmlns="http://www.w3.org/2000/svg" width="150" height="100"'))}
  x.font='400 18px Archivo, sans-serif';x.fillStyle='rgba(255,255,255,.6)';x.fillText(`Atlante del tempo · ${DECK.title}`,64,690);x.textAlign='right';x.fillText(`${i+1} / ${N}`,1216,690);x.textAlign='left';
}
function showDeck(){
  const O=$('#sout');if(!O||!DECK)return;
  O.innerHTML=`<div class="sec"><h3>Slide (${DECK.slides.length}) ${DECK.ai?'<span class="badge b-ia">Generato da IA</span>':''}</h3><div class="deck" id="deck" tabindex="0"></div>
  <div class="row"><button class="btn alt" id="dprev">◀</button><button class="btn alt" id="dnext">▶</button><button class="btn" id="dpptx">Scarica PowerPoint (.pptx)</button><button class="btn alt" id="dpng">Scarica immagini (PNG)</button></div><p class="msg" id="dmsg"></p></div>
  <div class="sec"><h3>Testo</h3><textarea class="inp" id="dtext"></textarea><div class="row"><button class="btn alt" id="dcopy">Copia testo</button><button class="btn alt" id="dmd">Scarica testo (.md)</button></div></div>`;
  $('#dtext').value=DECK.text;const D=$('#deck');DECK.cv=DECK.slides.map((s,i)=>{const c=document.createElement('canvas');D.appendChild(c);drawSlide(c,s,i,DECK.slides.length);return c});
  DECK.mod=false;if(DECK.raw&&window.AtlasSlides&&AtlasSlides.anteprima){try{const keep=DECK.cv;D.innerHTML='';const r=AtlasSlides.anteprima(DECK.raw,D);const use=cv=>{if(Array.isArray(cv)&&cv.length){DECK.cv=cv;DECK.mod=true}else{D.innerHTML='';keep.forEach(c=>D.appendChild(c))}};if(r&&typeof r.then==='function')r.then(use,e=>{console.warn(e);use(null)});else use(r)}catch(e){console.warn(e)}}
  if(DECK.raw&&window.AtlasSlides&&AtlasSlides.docx){const b=document.createElement('button');b.className='btn alt';b.textContent='Scarica Word (.docx)';b.onclick=async()=>{try{await save(fname('docx'),await AtlasSlides.docx(DECK.raw))}catch(e){$('#dmsg').textContent='Word non disponibile.'}};$('#dpng').after(b)}
  if(document.fonts)document.fonts.ready.then(()=>{if(!DECK.mod)DECK.cv.forEach((c,i)=>drawSlide(c,DECK.slides[i],i,DECK.slides.length))});
  let cur=0;const go=d=>{cur=Math.max(0,Math.min(DECK.cv.length-1,cur+d));DECK.cv[cur].scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})};
  $('#dprev').onclick=()=>go(-1);$('#dnext').onclick=()=>go(1);D.onkeydown=e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)};
  $('#dcopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#dtext').value);$('#dmsg').textContent='Testo copiato.'}catch(e){$('#dtext').select();$('#dmsg').textContent='Seleziona e copia il testo a mano.'}};
  $('#dmd').onclick=()=>save(fname('md'),new Blob([$('#dtext').value],{type:'text/markdown'}));
  $('#dpng').onclick=async()=>{if(DECK.raw&&window.AtlasSlides){try{if(AtlasSlides.immaginiZip){await save(fname('zip'),await AtlasSlides.immaginiZip(DECK.raw));return}if(AtlasSlides.immagini){const bl=await AtlasSlides.immagini(DECK.raw);for(let i=0;i<bl.length;i++){if(!await save(fname('png',i+1),bl[i]))break}return}}catch(e){console.warn(e)}}for(let i=0;i<DECK.cv.length;i++){const b=await new Promise(r=>DECK.cv[i].toBlob(r,'image/png'));const ok=await save(fname('png',i+1),b);if(!ok)break}};
  $('#dpptx').onclick=pptx;
}
const fname=(ext,i)=>`${DECK.title.replace(/[^\p{L}\p{N}]+/gu,'_').slice(0,50)}${i?'_slide'+String(i).padStart(2,'0'):''}.${ext}`;
async function save(name,blob){const m=$('#dmsg');
  if(DL){try{await DL.save({filename:name,data:blob});m.textContent='Salvato: '+name;return true}catch(e){m.textContent=e&&e.code==='declined'?'Salvataggio annullato.':'Download non disponibile qui.';return false}}
  try{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);m.textContent='Scaricato: '+name;return true}catch(e){m.textContent='Download non disponibile.';return false}}
function loadPptx(){return new Promise((res,rej)=>{if(window.PptxGenJS)return res();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';s.onload=res;s.onerror=rej;document.body.appendChild(s)})}
async function pptx(){
  const m=$('#dmsg');m.textContent='Preparo il PowerPoint…';
  if(DECK.raw&&window.AtlasSlides&&AtlasSlides.pptx){try{await save(fname('pptx'),await AtlasSlides.pptx(DECK.raw));return}catch(e){console.warn(e);m.textContent='Uso il PowerPoint semplice…'}}
  try{await loadPptx();const p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.title=DECK.title;
    DECK.slides.forEach((s,i)=>{const sl=p.addSlide();sl.background={color:'0F4C55'};
      const hasMap=s.map&&s.map.some(l=>l.f.length);
      if(s.title){sl.addText(s.t,{x:.7,y:2.4,w:11.9,h:1.6,fontFace:'Georgia',fontSize:44,bold:true,color:'FFFFFF'});sl.addText(s.pts.join('\n'),{x:.7,y:4.1,w:11.9,h:1.6,fontFace:'Arial',fontSize:22,color:'CFE3E6'})}
      else{sl.addText(s.t,{x:.7,y:.5,w:hasMap?6.4:11.9,h:1.1,fontFace:'Georgia',fontSize:30,bold:true,color:'FFFFFF'});
        sl.addText(s.pts.map(t=>({text:t,options:{bullet:{code:'25CF'},paraSpaceAfter:8}})),{x:.7,y:1.8,w:hasMap?6.4:11.9,h:5,fontFace:'Arial',fontSize:18,color:'FFFFFF',valign:'top'});
        if(hasMap)sl.addImage({data:DECK.cv[i].toDataURL('image/png'),x:7.3,y:1.0,w:5.6,h:3.15,sizing:{type:'crop',x:0,y:0,w:5.6,h:3.15}})}
      sl.addText(`Atlante del tempo · ${i+1}/${DECK.slides.length}`,{x:.7,y:6.9,w:8,h:.4,fontSize:11,color:'9FBFC3'})});
    const blob=await p.write({outputType:'blob'});await save(fname('pptx'),blob)}catch(e){m.textContent='Non sono riuscito a creare il PowerPoint: '+(e&&e.message||'errore')}
}

/* ---------- fonti ---------- */
$('#p-fonti').innerHTML=`<h2 style="font-size:26px">Fonti e metodo</h2>
<div class="sec"><h3>Mappa e confini</h3><ul class="l"><li>Mappa di base: OpenStreetMap, stile standard (© contributori OpenStreetMap, ODbL); in alternativa lo stile chiaro di CARTO, senza nomi moderni. La mappa è mostrata con la libreria Leaflet.</li><li>Confini storici: <a href="https://github.com/aourednik/historical-basemaps" target="_blank" rel="noopener">historical-basemaps</a> di André Ourednik, licenza GPL-3.0: 55 istantanee dal 4000 a.C. al 2012, semplificate per il web. Per un anno qualsiasi il sito mostra l'istantanea più vicina precedente.</li><li>Il campo "soggetto a" del dataset distingue controllo diretto e Stati dipendenti (colonie, vassalli, fantoccio).</li></ul></div>
<div class="sec"><h3>Economia e popolazione</h3><ul class="l"><li>PIL e PIL pro capite: Maddison Project Database e A. Maddison, Contours of the World Economy, in dollari internazionali 1990 (Geary-Khamis). Prima del 1820 sono ricostruzioni.</li><li>Antichità: Scheidel, Friesen, McEvedy & Jones e storiografia indicata in ogni scheda.</li><li>Popolazione mondiale: McEvedy & Jones, HYDE e ONU.</li><li>Città: Chandler (1987), Modelski (2003), Reba et al. (2016), ONU World Urbanization Prospects dal 1950 (agglomerati urbani).</li><li>Territorio fisico: percentuali indicative dello Stato attuale (FAO, Banca Mondiale).</li></ul></div>
<div class="sec"><h3>Affidabilità</h3><p>${badge('alta')} statistiche ufficiali recenti</p><p>${badge('media')} ricostruzioni 1820–1950</p><p>${badge('bassa')} stime 1000–1820</p><p>${badge('molto bassa')} antichità: ordini di grandezza</p><p><span class="badge b-calc">calcolata</span> calcolata dal sito sui confini (superfici, massima espansione, età nel dataset)</p><p><span class="badge b-ia">Generato da IA</span> scritto da Claude su richiesta: da verificare</p></div>
<div class="sec"><h3>Limiti</h3><p class="note">Le schede complete sono ${ENT.length}; gli altri ${fmtN(Object.keys(NAMES).length)} Stati e culture del dataset hanno i dati calcolati dai confini. I nomi nel dataset dei confini sono in inglese. Le superfici sono calcolate su confini semplificati e possono differire di qualche punto percentuale.</p></div>`;

/* ---------- API pubblica (per moduli esterni e test) ---------- */
window.ATLAS={map,setYear,select,citySel,tab,loadYear,vm:()=>sel?vmOf(sel):null,get year(){return Y},get snapshot(){return DY},get selected(){return sel},get deck(){return DECK}};

/* ---------- avvio ---------- */
renderSlidesUI();
let startY=1500;try{const v=+localStorage.getItem('atl-y');if(v&&v>=-4000&&v<=NOW)startY=v}catch(e){}
setYear(startY);
}
