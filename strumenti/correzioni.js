#!/usr/bin/env node
/* Correzioni a errori noti del dataset dei confini (historical-basemaps), applicate ai file di data/.
   Si può rilanciare: le correzioni già fatte vengono saltate.  Uso: node strumenti/correzioni.js data
   1) 1920: l'URSS compare due volte (un secondo poligono di 18,8 milioni di km² sovrapposto al primo):
      la superficie risultava di 40 milioni di km². Si toglie il doppione.
   2) 1400: la Cina dei Ming è etichettata "Great Khanate" (nome dello Stato mongolo/Yuan): diventa
      "Ming Chinese Empire", come nelle istantanee dal 1500. */
const fs=require('fs'),path=require('path');
const D=process.argv[2]||'data';
const rd=y=>{let g;global.HB=(_,x)=>{g=x};eval(fs.readFileSync(path.join(D,`w_${y}.js`),'utf8'));return g};
const wr=(y,g)=>fs.writeFileSync(path.join(D,`w_${y}.js`),`HB(${y},${JSON.stringify(g)});`);
let I;global.HBI=d=>{I=d};eval(fs.readFileSync(path.join(D,'index.js'),'utf8'));
const setIdx=(name,y,area,subj)=>{const a=(I.names[name]=I.names[name]||[]).filter(r=>r[0]!==y);if(area!=null)a.push([y,area,subj]);a.sort((p,q)=>p[0]-q[0]);if(a.length)I.names[name]=a;else delete I.names[name]};
const log=[];
// 1) URSS 1920
{const g=rd(1920);const n0=g.features.length;g.features=g.features.filter(f=>!(f.properties.NAME==='USSR'&&Math.round(f.properties.A)===18817319));
 if(g.features.length<n0){wr(1920,g);const a=g.features.filter(f=>f.properties.NAME==='USSR').reduce((t,f)=>t+f.properties.A,0);setIdx('USSR',1920,Math.round(a),0);log.push(`1920: tolto il doppione dell'URSS (ora ${Math.round(a).toLocaleString('it')} km²)`)}}
// 2) Cina dei Ming 1400
{const g=rd(1400);let a=0;for(const f of g.features){const p=f.properties;if(p.NAME==='Great Khanate'){p.NAME='Ming Chinese Empire';p.SUBJECTO='Ming Chinese Empire';p.PARTOF='Ming Chinese Empire';a+=p.A}}
 if(a){wr(1400,g);setIdx('Great Khanate',1400,null);setIdx('Ming Chinese Empire',1400,Math.round(a),0);log.push('1400: "Great Khanate" rinominato "Ming Chinese Empire"')}}
if(log.length)fs.writeFileSync(path.join(D,'index.js'),`HBI(${JSON.stringify(I)});`);
console.log(log.join('\n')||'nessuna correzione da fare (già applicate)');
