# Mappa storica · Atlante del tempo

Atlante storico interattivo del mondo su mappa OpenStreetMap, con un cursore temporale dal 4000 a.C. a oggi.

Sposti il cursore sull'epoca che ti interessa, clicchi un territorio e leggi la scheda del paese: confini, popolazione, PIL, PIL pro capite, esercito, capi di Stato, persone importanti, economia, vie di commercio, alleanze e guerre, primati, città con la loro età. Ogni dato riporta la fonte e il livello di affidabilità.

## Cosa fa

- **Mappa con cursore del tempo**: 55 istantanee dei confini dal 4000 a.C. al 2012, con riproduzione automatica e scorciatoie per le epoche principali.
- **Mappe tematiche**: confini politici, età dello Stato, densità di popolazione, PIL pro capite, alleanze e guerre del paese scelto, controllo diretto e Stati soggetti (colonie, vassalli, Stati fantoccio).
- **Scheda paese** con mappe sotto i dati: controllo diretto dei territori, massima espansione, tutti i territori mai controllati, densità, città ed età delle città.
- **Il mondo nell'anno**: Stati più estesi, città più popolose, economie più grandi, primati, vie di commercio attive, guerre dell'epoca.
- **Città** con popolazione nelle varie epoche (cerchi proporzionali) e colore per età.
- **Vie di commercio** per epoca: dalla rotta Indo-Mesopotamia alla Via della seta, alla Lega anseatica, al commercio atlantico, fino alle rotte dei container.
- **Testi e slide**: genera una presentazione su un paese, una città, una guerra o una crisi economica, scaricabile in PowerPoint (.pptx) o come immagini PNG, più un testo in Markdown.
- Ricerca di paesi, imperi e città; nomi degli Stati tradotti in italiano.

## Come aprirlo

Online, con GitHub Pages: **https://ricbec15.github.io/Mappa-Storica/** (si aggiorna da solo un minuto dopo ogni modifica al ramo `main`).

In locale: scarica il repository (**Code → Download ZIP**) e apri `index.html` nel browser. Non serve un server.

Se un giorno GitHub Pages risultasse spento: **Settings → Pages → Source: Deploy from a branch**, ramo `main`, cartella `/ (root)`, **Save**.

## Fonti e affidabilità

| Dato | Fonte | Licenza |
|---|---|---|
| Mappa di base | © contributori OpenStreetMap, stile CARTO | ODbL |
| Confini storici | [historical-basemaps](https://github.com/aourednik/historical-basemaps) di André Ourednik, semplificati per il web | GPL-3.0 (testo in `data/LICENSE-historical-basemaps-GPL-3.0.txt`) |
| Popolazione entro i confini di ogni epoca | HYDE 3.3 (griglia 5'), sommata dentro i confini storici | CC BY 4.0 |
| PIL e PIL pro capite | Maddison Project Database 2023 (dollari internazionali 2011, pesati sui paesi attuali compresi nei confini); A. Maddison, *Contours of the World Economy* (dollari 1990) per le schede | CC BY 4.0 |
| Popolazione antica | Scheidel, Friesen, McEvedy & Jones e la bibliografia di ogni scheda | — |
| Città | Chandler (1987), Modelski (2003), Reba et al. (2016), ONU World Urbanization Prospects | — |

Livelli di affidabilità mostrati nel sito: **alta** (statistiche ufficiali), **media** (ricostruzioni 1820–1950), **bassa** (stime 1000–1820), **molto bassa** (antichità, ordini di grandezza), **calcolata** (ricavata dai confini: superfici, massima espansione, età nel dataset).

## Struttura

```
index.html            pagina e stile
app.js                logica: mappa, cursore, schede, mappe tematiche, slide
data/w_<anno>.js      confini di ogni istantanea (GeoJSON semplificato)
data/index.js         indice di tutti i 2.981 Stati e culture: anni, superfici, Stato da cui dipendono
data/land.js          terre emerse, usate quando la mappa di base non si carica
data/entities.js      schede curate dei paesi (dati per epoca, fonti, affidabilità)
data/cities.js        città con popolazione per epoca, vie di commercio
data/topics.js        argomenti pronti per le slide (guerre e crisi)
data/it_names.js      traduzione italiana dei nomi degli Stati
data/ext/             dati aggiuntivi (popolazione e PIL per confini, capi, guerre, geografia, slide) generati da strumenti/pack_ext.js
docs/SCHEMA_DATI.md   formato per aggiungere nuovi dati
strumenti/            script usati per preparare i dati
```

## Limiti

- Le schede complete sono 28; per gli altri Stati la scheda mostra i dati calcolati dai confini.
- I confini dell'antichità sono approssimati, e il dataset si ferma al 2012 (per gli anni successivi mostra il 2012).
- PIL e popolazione prima del 1820 sono stime con margini di errore ampi: il sito lo indica accanto a ogni numero.
