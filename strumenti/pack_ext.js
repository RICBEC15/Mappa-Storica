#!/usr/bin/env node
/* Impacchetta i dati consegnati (JSON) in file .js caricabili dal sito.
   Uso: node pack_ext.js <cartella dati> <cartella data/ext del sito> [cartella data del sito]
   Esempio: node pack_ext.js /mnt/project-files/atlante/dati ./data/ext ./data */
const fs=require('fs'),path=require('path');
const [IN,OUT,DATA_DIR]=process.argv.slice(2);
if(!IN||!OUT){console.error('uso: node pack_ext.js <dati> <data/ext> [data]');process.exit(1)}
fs.mkdirSync(OUT,{recursive:true});
for(const f of fs.readdirSync(OUT))fs.unlinkSync(path.join(OUT,f));
const warn=[],info=[];
const readJSON=p=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch(e){warn.push(`JSON non valido: ${p} (${e.message})`);return null}};
const ls=d=>fs.existsSync(d)?fs.readdirSync(d).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})):[];
const many=(dir,re)=>ls(dir).filter(f=>re.test(f)).flatMap(f=>{const j=readJSON(path.join(dir,f));if(j==null)return[];if(!Array.isArray(j)){warn.push(`${f}: atteso un array`);return[]}return j});
// nomi validi del dataset dei confini, per controllare gli alias
let NAMES=null,YEARS=null;if(DATA_DIR&&fs.existsSync(path.join(DATA_DIR,'index.js'))){global.HBI=d=>{NAMES=d.names;YEARS=d.years};eval(fs.readFileSync(path.join(DATA_DIR,'index.js'),'utf8'))}
const checkAlias=(who,arr)=>{if(!NAMES)return;const bad=(arr||[]).filter(a=>!NAMES[a]);if(bad.length)warn.push(`${who}: alias non presenti nei confini: ${bad.slice(0,8).join(', ')}${bad.length>8?' …':''}`)};
const X={},MAN={confini:[],geo:[],densita:[]};
// nomi corretti da strumenti/correzioni.js: i dati per confini vanno rinominati allo stesso modo
const RENAME={1400:{'Great Khanate':'Ming Chinese Empire'}};
const ren=(y,rows)=>{const m=RENAME[+y];if(!m||!rows)return rows;const o={};for(const[k,v]of Object.entries(rows))o[m[k]||k]=v;return o};
const isNum=v=>v==null||typeof v==='number';
// economia
const E=path.join(IN,'economia');
const eco=many(E,/^stati(_\d+)?\.json$/).filter(s=>s&&s.id&&Array.isArray(s.serie));
for(const s of eco){checkAlias('economia '+s.id,s.alias);s.serie=s.serie.filter(r=>r&&typeof r.anno==='number'&&isNum(r.pop_mln)&&isNum(r.pil_pc_1990)&&isNum(r.pil_pc_2011))}
if(eco.length){X.economia_stati=eco;info.push(`economia: ${eco.length} Stati, ${eco.reduce((t,s)=>t+s.serie.length,0)} punti di serie`)}
const citta=fs.existsSync(path.join(E,'citta.json'))?readJSON(path.join(E,'citta.json')):null;
if(Array.isArray(citta)){X.citta=citta.filter(c=>c&&c.nome&&typeof c.lat==='number'&&typeof c.lon==='number');info.push(`città: ${X.citta.length}`)}
const vie=fs.existsSync(path.join(E,'vie_commercio.geojson'))?readJSON(path.join(E,'vie_commercio.geojson')):null;
if(vie&&Array.isArray(vie.features)){X.vie=vie;info.push(`vie di commercio: ${vie.features.length}`)}
const conf=fs.existsSync(path.join(E,'confini.json'))?readJSON(path.join(E,'confini.json')):null;
if(conf&&typeof conf==='object'){for(let[y,rows]of Object.entries(conf)){const yy=+y;rows=ren(y,rows);if(YEARS&&!YEARS.includes(yy)){warn.push(`confini.json: anno ${y} non è un'istantanea`);continue}if(NAMES){const bad=Object.keys(rows).filter(n=>!NAMES[n]);if(bad.length)warn.push(`confini.json ${y}: ${bad.length} nomi sconosciuti (es. ${bad.slice(0,3).join(', ')})`)}
  fs.writeFileSync(path.join(OUT,`confini_${yy}.js`),`EXTYEAR("confini",${yy},${JSON.stringify(rows)});`);MAN.confini.push(yy)}info.push(`popolazione/PIL per confini: ${MAN.confini.length} istantanee`)}
for(const f of ls(E)){const m=f.match(/^densita_(-?\d+)\.png$/);if(m){fs.copyFileSync(path.join(E,f),path.join(OUT,f));MAN.densita.push(+m[1])}}
if(MAN.densita.length)info.push(`griglie di densità: ${MAN.densita.length}`);
const reg=fs.existsSync(path.join(E,'economia_regioni.json'))?readJSON(path.join(E,'economia_regioni.json')):null;
if(reg&&reg.regioni&&Array.isArray(reg.epoche)){X.economia_regioni={epoche:reg.epoche,regioni:reg.regioni};info.push(`economia per regione: ${Object.keys(reg.regioni).length} regioni × ${reg.epoche.length} epoche`)}
const leg=fs.existsSync(path.join(E,'densita_legenda.json'))?readJSON(path.join(E,'densita_legenda.json')):null;if(Array.isArray(leg))X.densita_legenda=leg;
// politica
const P=path.join(IN,'politica');
const pol=many(P,/^stati(_\d+)?\.json$/).filter(p=>p&&p.id);
for(const p of pol){checkAlias('politica '+p.id,p.alias);for(const b of p.bandiere||[])if(b.svg&&!/^\s*<svg[\s>]/i.test(b.svg)){warn.push(`politica ${p.id}: bandiera non SVG scartata`);b.svg=null}}
if(pol.length){X.politica_stati=pol;info.push(`politica: ${pol.length} Stati, ${pol.reduce((t,p)=>t+(p.capi||[]).length,0)} capi, ${pol.reduce((t,p)=>t+(p.guerre||[]).length,0)} guerre`)}
// geografia
const G=path.join(IN,'geografia');
const oggi=fs.existsSync(path.join(G,'paesi_oggi.json'))?readJSON(path.join(G,'paesi_oggi.json')):null;
if(oggi&&typeof oggi==='object'){X.geografia_oggi=oggi;info.push(`geografia di oggi: ${Object.keys(oggi).length} paesi`)}
const geoY={};const st=fs.existsSync(path.join(G,'storici.json'))?readJSON(path.join(G,'storici.json')):null;if(st)Object.assign(geoY,st);
for(const f of ls(G)){const m=f.match(/^storici_(-?\d+)\.json$/);if(m){const j=readJSON(path.join(G,f));if(j)geoY[m[1]]=j[m[1]]||j}}
for(let[y,rows]of Object.entries(geoY)){rows=ren(y,rows);fs.writeFileSync(path.join(OUT,`geo_${+y}.js`),`EXTYEAR("geo",${+y},${JSON.stringify(rows)});`);MAN.geo.push(+y)}
if(MAN.geo.length)info.push(`geografia storica: ${MAN.geo.length} istantanee`);
// slide
const S=path.join(IN,'slide','slide.js');
if(fs.existsSync(S)){fs.copyFileSync(S,path.join(OUT,'slide.js'));info.push('generatore di slide: presente')}else fs.writeFileSync(path.join(OUT,'slide.js'),'/* nessun generatore esterno: il sito usa quello interno */\n');
const SB=path.join(IN,'slide','slide_biblioteca.js');if(fs.existsSync(SB)){fs.copyFileSync(SB,path.join(OUT,'slide_biblioteca.js'));info.push('biblioteca di slide: presente')}
X.manifest=MAN;
fs.writeFileSync(path.join(OUT,'ext.js'),Object.entries(X).map(([k,v])=>`EXTDATA(${JSON.stringify(k)},${JSON.stringify(v)});`).join('\n')+'\n');
const size=fs.readdirSync(OUT).reduce((t,f)=>t+fs.statSync(path.join(OUT,f)).size,0);
console.log(info.join('\n')||'nessun dato esterno');console.log(`totale data/ext: ${(size/1e6).toFixed(1)} MB`);
if(warn.length){console.log(`\nAvvisi (${warn.length}):\n- `+warn.slice(0,60).join('\n- '))}
