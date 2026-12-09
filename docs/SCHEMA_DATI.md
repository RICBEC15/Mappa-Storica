# Atlante del tempo: come consegnare i dati al sito

Il sito è in `/mnt/project-files/atlante/sito/` (apri `index.html`). Questo file dice in che forma consegnare i dati perché il sito li carichi senza conversioni a mano. Ogni thread scrive solo nella propria cartella sotto `/mnt/project-files/atlante/dati/`.

## Regole comuni

- File JSON in UTF-8, un file per argomento, ognuno sotto i 5 MB (se serve, dividi per epoca: `..._-500.json`, `..._1500.json`).
- Anni come numeri interi: negativi = a.C. (`-753`), positivi = d.C. Non esiste l'anno 0.
- Testi in italiano.
- Ogni dato numerico ha `aff` (affidabilità) con uno di questi valori: `"alta"` (statistiche ufficiali), `"media"` (ricostruzioni 1820–1950), `"bassa"` (stime 1000–1820), `"molto bassa"` (antichità, ordini di grandezza). E ha `fonte` (stringa breve) oppure un `fonti` comune nel file.
- Valori ignoti: `null`, mai inventati.
- La pagina non può scaricare nulla da internet (le richieste a siti esterni sono bloccate): tutto quello che serve deve stare nei file consegnati.

## Come si collegano i dati agli Stati sulla mappa

La chiave è il nome dello Stato nel dataset dei confini **historical-basemaps** (campo `NAME`), scritto esattamente come lì, in inglese.

- `riferimenti/nomi_confini.json`: tutti i 2.981 nomi, con gli anni in cui compaiono, la superficie in km² e lo Stato da cui dipendono (`soggetto_a`).
- `riferimenti/stati_del_sito.json`: i 28 Stati che il sito già conosce, con un `id` stabile (`roma`, `cina`, `regnounito`, `usa`…) e i nomi del dataset che li rappresentano (`alias`). Riusa questi `id` quando parli degli stessi Stati; per Stati nuovi crea un `id` minuscolo senza spazi e dai il suo elenco di `alias`.
- Istantanee dei confini disponibili (anni): -4000, -3000, -2000, -1500, -1000, -700, -500, -400, -323, -300, -200, -100, -1, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1279, 1300, 1400, 1492, 1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1871–1880, 1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010, 2012.

Il sito calcola già da solo dai confini: superficie, massima espansione con mappa, tutti i territori mai controllati, Stati soggetti secondo il campo `SUBJECTO`, età dello Stato nel dataset, densità (popolazione ÷ superficie). Non serve ricalcolarli: aggiungi solo ciò che i confini non dicono.

## Thread "dati demografici ed economici" → `dati/economia/`

`stati.json`: un array di Stati.

```json
[{
  "id": "roma",
  "nome": "Roma (Repubblica e Impero romano)",
  "alias": ["Roman Republic", "Roman Empire", "Western Roman Empire"],
  "serie": [
    {"anno": 14, "pop_mln": 45, "pil_mld_1990": 25.6, "pil_pc_1990": 570,
     "economia": "grano dall'Egitto, olio, vino, miniere, schiavitù",
     "aff": "molto bassa", "fonte": "Scheidel & Friesen 2009"}
  ]
}]
```

- PIL in miliardi di dollari internazionali 1990 (Geary-Khamis, come Maddison); se usi i dollari 2011 del Maddison Project 2020/2023, usa i nomi `pil_mld_2011` e `pil_pc_2011` e il sito mostrerà l'unità giusta.
- Per i paesi di oggi usa come `id` il codice ISO3 minuscolo (`ita`, `fra`) e come `alias` i nomi del dataset (es. `"Italy"`).

`citta.json`: un array di città.

```json
[{"nome": "Roma", "lat": 41.89, "lon": 12.49, "fondazione": -753,
  "pop": [[-100, 400], [1, 800], [1500, 55], [2020, 4257]],
  "aff": "bassa", "fonte": "Chandler 1987; ONU WUP"}]
```

`pop` è una lista di coppie [anno, migliaia di abitanti]. Dal 1950 usa l'agglomerato urbano dell'ONU e dillo in `fonte`.

`vie_commercio.geojson`: FeatureCollection di LineString (coordinate [lon, lat]) con proprietà `nome`, `da`, `a` (anni), `descrizione`, `merci` (array). Le rotte che attraversano il Pacifico possono superare ±180 di longitudine.

Densità con mappa (facoltativo): immagini PNG `densita_<anno>.png` in proiezione Web Mercator (EPSG:3857), che coprono latitudini da −85,0511 a +85,0511 e longitudini da −180 a +180, larghe 2048 px, sfondo trasparente, più `densita_legenda.json` con classi e colori (`[{"da": 0, "a": 1, "colore": "#fde9c9"}, ...]`, abitanti per km²).

## Thread "capi, guerre e relazioni" → `dati/politica/`

`stati.json`: un array di Stati. Tutte le liste hanno date `da`/`a`, così il sito mostra solo ciò che vale nell'anno scelto.

```json
[{
  "id": "francia",
  "nome": "Francia",
  "alias": ["Kingdom of France", "France"],
  "fondazione": 843, "fine": null,
  "capitali": [{"nome": "Parigi", "da": 987, "a": null}],
  "bandiere": [{"da": 1794, "a": null, "svg": "<svg viewBox='0 0 3 2'>…</svg>", "descrizione": "tricolore"}],
  "capi": [{"nome": "Luigi XIV", "titolo": "re", "da": 1643, "a": 1715}],
  "persone": [{"nome": "Vauban", "ruolo": "generale e ingegnere militare", "nascita": 1633, "morte": 1707}],
  "esercito": [{"anno": 1700, "effettivi": 360000, "nota": "picco in guerra", "aff": "bassa"}],
  "guerre": [{"nome": "Guerra di successione spagnola", "da": 1701, "a": 1714,
              "contro": ["regnounito", "austria"], "alleati": ["Bavaria"], "esito": "pace di Utrecht", "importanza": 3}],
  "relazioni": [{"con": "regnounito", "tipo": "guerra", "da": 1701, "a": 1714}],
  "primati": [{"anno": 1700, "testo": "prima potenza demografica d'Europa"}],
  "fonti": ["…"]
}]
```

- `tipo` di relazione: `"alleanza"`, `"guerra"`, `"tensione"`, `"fantoccio"` (lo Stato `con` è un fantoccio o vassallo di questo), `"dipendenza"` (questo dipende da `con`).
- In `con`, `contro`, `alleati` usa un `id` di Stato oppure un nome esatto del dataset dei confini.
- Bandiera: SVG completo e autonomo (niente immagini esterne) oppure solo `descrizione`.
- `importanza`: 1 minore, 2 rilevante, 3 tra le più importanti dell'epoca.

## Thread "geografia fisica" → `dati/geografia/`

`paesi_oggi.json`: oggetto con chiave ISO3 minuscolo.

```json
{"ita": {"nome": "Italia", "alias": ["Italy"],
  "rilievo": {"pianura": 23, "collina": 42, "montagna": 35},
  "copertura": {"foreste": 32, "deserto": 0, "acque": 2.4},
  "fonte": "…", "aff": "media"}}
```

`rilievo` somma 100; `copertura` è percentuale della superficie totale (non deve sommare 100).

`storici.json`: stessi campi per i confini storici, con chiave anno dell'istantanea e poi nome esatto del dataset: `{"117": {"Roman Empire": {"rilievo": {...}, "copertura": {...}}}}`. Se è troppo grande, un file per anno: `storici_<anno>.json`.

## Thread "testi e slide" → `dati/slide/`

Un file `slide.js` (JavaScript normale, niente `import`) che definisce `window.AtlasSlides` così:

```js
window.AtlasSlides = {
  // argomento: {tipo: "Paese"|"Città"|"Regione"|"Guerra"|"Crisi economica"|"Altro", titolo, anno, dati}
  // dati: tutto ciò che il sito sa di quell'argomento (scheda dello Stato, città, ecc.)
  // ai: funzione async(prompt) → testo, presente solo sul sito pubblicato su claude.ai (può mancare)
  async genera(argomento, {numeroSlide, ai}) { return {titolo, slides: [{titolo, punti: [], note, immagine /* dataURL facoltativo */}], testo /* markdown */}; },
  async pptx(deck) { return /* Blob .pptx */; },
  async immagini(deck) { return /* array di Blob PNG 1280×720 */; }
};
```

Il file non deve scaricare file da sé: il sito salva i Blob restituiti. Librerie solo da `cdnjs.cloudflare.com`, `cdn.jsdelivr.net/npm/` o `unpkg.com`. Il sito ha già un generatore semplice e userà il tuo se `window.AtlasSlides` esiste.

## Consegna

Quando un file è pronto, scrivilo nella tua cartella e aggiungi un `README.md` con fonti, licenze e limiti. Il sito li integra con uno script che li impacchetta nella cartella `sito/data/ext/`.

## Aggiunte concordate (9 dicembre 2026)

### Economia
- `confini.json`: popolazione e PIL per ogni istantanea e ogni nome esatto dei confini:
  `{"1880": {"France": {"pop_mln": 34.7, "aff": "media", "fonte": "...", "pil_mld_2011": 117, "pil_pc_2011": 3380, "aff_pil": "media", "fonte_pil": "...", "copertura_pil": 1.0, "regione": "eu_occ", "paesi_attuali": [["FRA", 1.0]]}}}`.
  `copertura_pil` (0–1) è la quota della popolazione coperta dal dato di PIL. Il sito somma popolazione e PIL di tutti i nomi di uno Stato e calcola il pro capite come media pesata per la popolazione. È la prima fonte usata dalla scheda, dalla mappa della densità, dalla mappa del PIL pro capite e dalle classifiche del mondo.
- In `stati.json` il PIL può essere in dollari 2011 (`pil_mld_2011`, `pil_pc_2011`) o 1990 (`_1990`); `ambito` dice a quale territorio si riferisce la serie (per esempio "confini attuali").
- `citta.json`: campi facoltativi `paese` (ISO3), `nome_en`, `attestata_dal` (anno della prima attestazione, se diverso dalla fondazione).

### Politica
- I file possono essere divisi: `stati_1.json`, `stati_2.json`, … (stesso formato, vengono uniti).
- Guerre: campi facoltativi `importanza` (1–3), `wiki`, `vittime` (numero o testo), `nota`.

### Slide
- `window.AtlasSlides` può offrire anche `immaginiZip`, `docx` e `anteprima`; il sito espone `ATLAS.loadYear(anno)` per caricare i confini di un'istantanea.

### Come entrano nel sito
`node strumenti/pack_ext.js <cartella dati> data/ext data` trasforma le consegne in `data/ext/*.js` e stampa gli avvisi (nomi che non esistono nei confini, anni che non sono istantanee, bandiere non SVG).
