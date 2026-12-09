const fs=require('fs'),area=require('@turf/area').default;
const dir='/tmp/site';const out=dir+'/data';
const files=fs.readdirSync(dir).filter(f=>f.startsWith('tmp_'));
const yr=s=>s.startsWith('bc')?-parseInt(s.slice(2)):parseInt(s);
const years=files.map(f=>f.slice(4,-5)).map(s=>({s,y:yr(s)})).sort((a,b)=>a.y-b.y);
const idx={};const per={};
for(const {s,y} of years){
  const g=JSON.parse(fs.readFileSync(`${dir}/tmp_${s}.json`));
  const rows={};
  g.features=g.features.filter(f=>f.geometry);for(const f of g.features){const p=f.properties;const a=Math.round(area(f)/1e6);
    p.A=a; const n=p.NAME; rows[n]=rows[n]||{a:0,s:p.SUBJECTO,pp:p.PARTOF}; rows[n].a+=a;}
  for(const [n,r] of Object.entries(rows)){ (idx[n]=idx[n]||[]).push([y,r.a,r.s&&r.s!==n?r.s:0]); }
  fs.writeFileSync(`${out}/w_${y}.js`,`HB(${y},${JSON.stringify(g)});`);
}
fs.writeFileSync(out+'/index.js','HBI('+JSON.stringify({years:years.map(x=>x.y),names:idx})+');');
const lg=JSON.parse(fs.readFileSync(dir+'/land.json','utf8'));const fc=lg.type==='FeatureCollection'?lg:{type:'FeatureCollection',features:(lg.geometries||[lg]).map(g=>({type:'Feature',properties:{},geometry:g}))};fs.writeFileSync(out+'/land.js','HBL('+JSON.stringify(fc)+');');
console.log(years.map(x=>x.y).join(','),Object.keys(idx).length);
