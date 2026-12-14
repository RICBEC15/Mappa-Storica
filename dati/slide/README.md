# Generatore di testi e slide storiche (`slide.js`)

`slide.js` è un unico file JavaScript per il browser, senza `import` e senza dipendenze da installare.
Aggiunge al sito "Atlante del tempo" l'oggetto `window.AtlasSlides`, che crea presentazioni e testi di storia
su un **paese**, una **città**, una **regione**, una **guerra**, una **crisi economica** o qualsiasi altro argomento.

Da una stessa presentazione si ottengono:

- **PowerPoint (.pptx)** modificabile: layout con titolo, sezioni, note del relatore, grafici nativi (modificabili in PowerPoint), tabelle vere, mappe come immagini;
- **immagini PNG 1280×720** (una per slide), anche tutte insieme in **un solo .zip**;
- un **testo** in Markdown e in **Word (.docx)**;
- un'**anteprima** disegnata direttamente nella pagina.

Versione: 1.0.0 (dicembre 2026).

## Come si aggancia al sito

Il sito carica il file con un normale `<script>` (oggi `data/ext/slide.js`, copiato da `strumenti/pack_ext.js`).
Il generatore legge da solo i dati già presenti nella pagina: `ENT`, `CITIES`, `TOPICS`, `IDX`, `LAND` e i confini
con `window.ATLAS.loadYear(anno)` (se manca, usa `HB`/`_hbw` come il sito).

```js
const deck = await AtlasSlides.genera(
  { tipo: 'Paese', titolo: 'Impero mongolo', anno: 1279, focus: true, dati },   // dati facoltativi
  { numeroSlide: 8, ai }                                                         // ai solo su claude.ai
);
const canvas = AtlasSlides.anteprima(deck, elemento);          // disegna le slide, restituisce i <canvas>
const pptx = await AtlasSlides.pptx(deck);                     // Blob .pptx
const zip  = await AtlasSlides.immaginiZip(deck);              // Blob .zip con le PNG e il testo .md
const word = await AtlasSlides.docx(deck);                     // Blob .docx
```

Il generatore **non scarica mai nulla da solo**: restituisce dei `Blob` e il sito li salva (con la capacità
`downloads` su claude.ai, altrimenti con un link). Così sul sito pubblicato c'è una sola conferma per file.

## Funzioni

| Funzione | Cosa fa |
|---|---|
| `genera(argomento, opzioni)` → `Promise<deck>` | Crea slide e testo. `argomento` può anche essere una stringa ("Peste nera"). |
| `pptx(deck)` → `Promise<Blob>` | PowerPoint 16:9. Carica PptxGenJS 4.0.1 al primo uso da cdn.jsdelivr.net (riserva: unpkg.com); se la pagina ha già `window.PptxGenJS` usa quello. |
| `immagini(deck, {larghezza})` → `Promise<Blob[]>` | Una PNG per slide, 1280×720 (o la larghezza indicata). |
| `immaginiZip(deck, {conTesto})` → `Promise<Blob>` | Tutte le PNG (e il testo .md, se `conTesto` non è `false`) in un solo .zip. |
| `docx(deck, {conScaletta})` → `Promise<Blob>` | Il testo in Word, con titoli, elenchi e tabelle; `conScaletta: true` aggiunge l'elenco delle slide. |
| `anteprima(deck, elemento, {larghezza})` → `canvas[]` | Disegna subito le slide dentro `elemento` (se c'è) e restituisce i canvas; li ridisegna quando i caratteri e le bandiere sono pronti. |
| `disegnaSlide(canvas, deck, i, {larghezza})` | Disegna una sola slide su un canvas. |
| `testoHtml(deck)` → stringa | Il testo in HTML semplice (titoli, paragrafi, elenchi, tabelle). |
| `nomeFile(deck, estensione, numero)` | Nome di file pulito, es. `Impero_mongolo.pptx` o `Impero_mongolo_slide03.png`. |
| `argomenti()` → `Promise<[{titolo, tipo}]>` | Gli argomenti pronti (paesi, città, argomenti del sito e della biblioteca), utile per i suggerimenti. |

Tutte le funzioni che ricevono un deck accettano anche un deck semplice `{titolo, slides:[{titolo, punti}]}`.

### `argomento`

| Campo | Valori |
|---|---|
| `tipo` | `"Paese"`, `"Città"`, `"Regione"`, `"Guerra"`, `"Crisi economica"`, `"Altro"` |
| `titolo` | il nome scritto dall'utente; serve anche per cercare i dati se `dati` manca |
| `anno` | l'anno scelto sulla mappa (numero, negativo = a.C.) |
| `focus` | `true` = "Concentrati sull'anno": numeri, mappa, persone, alleati e nemici di quell'anno, più "prima e dopo" |
| `dati` | facoltativo, vedi sotto |

`dati` può essere:

- la scheda di `ENT` (anche con i campi `eco`, `pol`, `geo` uniti dal sito) più `vm`, la vista dell'anno prodotta da `vmOf()`
  (`pop`, `popSrc`, `gdp {pil, pc, u}`, `es`, `capi.l`, `pers.l`, `eco.t`, `com`, `rel {all, gue, ten, fan, dip}`, `guerre.l`, `prim.l`, `cap`, `flag`, `ter`, `serie`, `fonti`).
  I valori della vista vengono usati solo se lo Stato esiste nell'anno scelto;
- una riga di `CITIES` (`[nome, lat, lon, fondazione, [[anno, migliaia]], {aff, fonte, att}]`) o una città nel formato di `SCHEMA_DATI.md`;
- una voce di `TOPICS` o della biblioteca;
- i formati di `SCHEMA_DATI.md` (serie economiche, scheda politica, geografia) o la scheda di Claude del pannello (`popolazione_milioni`, `capi`, `nemici`…).

Se `dati` manca, il generatore cerca da solo, con un confronto tollerante agli errori di battitura, tra
biblioteca, argomenti del sito, schede degli Stati, città e nomi dei confini storici.

### `opzioni`

| Opzione | Significato |
|---|---|
| `numeroSlide` | da 3 a 20 (predefinito 8); copertina e fonti sono comprese |
| `ai` | `async (prompt) => testo`: se c'è, Claude scrive le slide e il testo e il generatore aggiunge le slide di dati (mappe, grafici, numeri) |
| `tema` | `"atlante"` (predefinito: copertina scura e slide chiare), `"notte"` (tutto scuro), `"carta"` (tutto chiaro) |
| `lunghezzaTesto` | `"breve"`, `"media"` (predefinito), `"lunga"`: solo per il testo scritto da Claude |
| `progresso` | `(messaggio) => …` per mostrare a che punto è ("Carico i confini del 1279…") |
| `confini` | `async (anno) => GeoJSON` se si vuole un caricatore diverso da `ATLAS.loadYear` |
| `immaginiMappe` | `false` per non creare `slide.immagine` (vedi sotto) |

## Il deck

```js
{
  titolo, sottotitolo, periodo, tipo, tema, anno, focus,
  slides: [{ tipo, titolo, punti: [...], note, immagine /* solo slide con mappa */, ... }],
  testo,            // Markdown: # titolo, ## sezioni, elenchi, tabelle
  fonti: [...],
  ai, fonteContenuti, // "dati", "claude", "misto" o "minimo"
  avviso, erroreAI  // messaggio per l'utente quando Claude non risponde o mancano i dati
}
```

Ogni slide ha sempre `titolo`, `punti` e `note`, così anche un visore semplice la può mostrare.
`immagine` è un PNG (data URL, 500×520) con la sola mappa della slide.
Tipi di slide: `copertina`, `punti`, `numeri`, `grafico`, `mappa`, `cronologia`, `persone`, `confronto`, `citazione`, `terreno`, `tabella`, `fonti`.

## Con Claude e senza

- **Senza Claude** (sito su GitHub o file aperto dal computer) le slide nascono dai dati del sito:
  per un paese numeri, massima espansione con mappa, cronologia, epoche con mappa, popolazione e PIL nel tempo,
  protagonisti, alleati e nemici, economia, primati, territorio, tabella per epoca; per una città fondazione,
  popolazione nei secoli, "sotto quali Stati" (dalle mappe), mappa; per guerre e crisi gli argomenti pronti.
  Se non c'è nulla, una presentazione minima lo dice chiaramente.
- **Con Claude** (`ai`) si può chiedere qualsiasi argomento. La risposta viene letta in modo robusto
  (formato a marcatori `@`, oppure JSON, oppure testo semplice) e i luoghi citati diventano una mappa.
  Se Claude non risponde (`rate_limited`, `not_granted`, altri errori) il generatore usa i dati del sito
  e mette il motivo in `deck.avviso` e `deck.erroreAI.code`.

## Limiti

- Le mappe sono disegnate dai confini semplificati del sito (55 istantanee): per un anno qualsiasi si usa l'istantanea precedente più vicina, scritta sulla mappa.
- I numeri per l'antichità sono stime (ordini di grandezza); ogni slide riporta l'affidabilità quando è nota.
- Nel PowerPoint i caratteri sono Cambria (titoli) e Calibri (testo): il testo è dimensionato su quei caratteri, quindi le slide possono differire di poco dalle PNG, che usano Newsreader e Archivo come il sito.
- Il file PowerPoint richiede la libreria PptxGenJS dalla rete al primo uso; PNG, ZIP e Word funzionano anche offline.

## Fonti e licenze

- **PptxGenJS** 4.0.1, licenza MIT (caricata al primo uso, non inclusa nel file).
- **Confini storici**: historical-basemaps di André Ourednik, licenza GPL-3.0; le mappe delle slide sono disegnate da questi dati e citate nella didascalia e nella slide delle fonti.
- I dati (popolazione, PIL, politica, città, geografia) e le loro fonti sono quelli del sito, descritti in `SCHEMA_DATI.md`; ogni presentazione elenca le fonti usate.
- Il codice di `slide.js` è scritto per il progetto "Atlante del tempo".
