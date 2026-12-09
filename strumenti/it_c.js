const fs=require("fs");let D;global.HBI=d=>D=d;eval(fs.readFileSync("/tmp/site/data/index.js","utf8"));
const en=new Intl.DisplayNames(["en"],{type:"region"}),it=new Intl.DisplayNames(["it"],{type:"region"});
const m={};const A="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
for(const a of A)for(const b of A){const c=a+b;try{const e=en.of(c),i=it.of(c);if(e&&e!==c&&i&&i!==c){m[e]=i;}}catch(x){}}
const extra={"United States":"US","United States of America":"US","Russia":"RU","Korea, Republic of":"KR","Korea, Democratic People's Republic of":"KP","Iran":"IR","Syria":"SY","Vietnam":"VN","Laos":"LA","Tanzania, United Republic of":"TZ","Bolivia":"BO","Venezuela":"VE","Czech Republic":"CZ","Macedonia":"MK","Moldova":"MD","Ivory Coast":"CI","Congo":"CG","Zaire":"CD","Burma":"MM","Myanmar":"MM","Swaziland":"SZ","East Timor":"TL","Brunei":"BN","Cape Verde":"CV","Libya":"LY","Taiwan":"TW","Palestine":"PS","Bosnia and Herzegovina":"BA","Turkey":"TR","Micronesia":"FM"};
for(const[k,c]of Object.entries(extra)){m[k]=it.of(c)}
const names=Object.keys(D.names);const hit={};for(const n of names)if(m[n])hit[n]=m[n];
fs.writeFileSync("/tmp/tools/it_countries.json",JSON.stringify(hit));
console.log(Object.keys(hit).length);
const y2012=names.filter(n=>D.names[n].some(r=>r[0]===2012));console.log("2012 names",y2012.length,"untranslated:",y2012.filter(n=>!hit[n]).join(" | "));
