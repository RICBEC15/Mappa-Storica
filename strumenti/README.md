# Strumenti

Script Node.js usati per preparare i dati in `data/`. I percorsi sono quelli della macchina dove sono stati eseguiti: adattali prima di rilanciarli.

1. Scarica `https://github.com/aourednik/historical-basemaps` e semplifica ogni `geojson/world_<anno>.geojson` con [mapshaper](https://github.com/mbloch/mapshaper):
   `mapshaper -i world_<anno>.geojson snap -filter 'NAME!=null && NAME!=""' -filter-fields NAME,SUBJECTO,PARTOF,BORDERPRECISION -simplify 6% keep-shapes -o tmp_<anno>.json format=geojson precision=0.01`
2. Terre emerse: `mapshaper -i world_2010.geojson snap -dissolve -simplify 12% keep-shapes -o land.json format=geojson precision=0.01`
3. `build.js`: calcola le superfici (con `@turf/area`), scrive `data/w_<anno>.js` e l'indice `data/index.js`.
4. `it_c.js` e `it_build.js`: creano `data/it_names.js` con i nomi in italiano (paesi da `Intl.DisplayNames`, nomi storici da `it_hist.json`).
5. `pack_ext.js`: impacchetta i dati consegnati in JSON (formato in `docs/SCHEMA_DATI.md`) nei file `data/ext/*.js`: `node strumenti/pack_ext.js <cartella dati> data/ext data`.
6. `correzioni.js`: corregge due errori noti del dataset dei confini (URSS doppia nel 1920, Cina dei Ming chiamata "Great Khanate" nel 1400): `node strumenti/correzioni.js data`. Va lanciato dopo `build.js`.
