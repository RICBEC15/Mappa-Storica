# Dati politici: capi, personaggi, guerre, relazioni, eserciti

Cartella del thread "capi, guerre e relazioni". Formato: quello di `atlante/SCHEMA_DATI.md`, sezione "capi, guerre e relazioni".

**Stato: consegna 1.2 (parziale), 14 dicembre 2026.** Contiene i dati automatici dal 1816, i personaggi di tutte le epoche e i primati mondiali per epoca. Seguono: capi di Stato prima del 1875, guerre prima del 1816, capitali, bandiere, Stati fantoccio ed eserciti antichi.

Novità della 1.1 e 1.2: primati mondiali (117 voci: 67 calcolati, una per ogni periodo in cui lo stesso Stato ha tenuto il record, con `fino` = ultimo anno, più 50 curati); 64 rapporti di dipendenza curati (Stati fantoccio, vassalli, protettorati e satelliti che il dataset dei confini non segna, nei due versi `fantoccio`/`dipendenza`: regni clienti di Roma, repubbliche sorelle napoleoniche, Manciukuò, Vichy, Repubblica Sociale, satelliti sovietici, protettorati britannici e statunitensi…); nelle guerre gli `alleati` sono solo gli Stati dalla stessa parte nello stesso periodo, e chi è anche tra i `contro` resta solo lì (es. Francia e Italia nel 1940); la Francia di Vichy, che COW conta dalla parte dell'Asse nel 1940–1941, ha una voce col suo nome; eserciti aggiornati alla versione 7.0 di COW (fino al 2022).

## File

- `stati.json`: array di Stati. Se un giorno supera i 5 MB verrà diviso in `stati_1.json`, `stati_2.json`… con gli stessi oggetti, da concatenare.
- `script/`: gli script Python che generano i dati (vedi "Rigenerare").

## Id degli Stati

- I 28 Stati del sito mantengono il loro `id` (`roma`, `francia`, `cina`…).
- Gli altri paesi di oggi usano il codice ISO3 minuscolo (`pol`, `arg`, `kor`…), come il thread economia.
- Gli Stati scomparsi del periodo 1816–oggi hanno id descrittivi (`statopontificio`, `napoli`, `toscana`, `baviera`, `jugoslavia`, `cecoslovacchia`, `germaniaest`, `corea`…).
- Gli altri Stati e popoli del dataset dei confini hanno come id il loro NAME in minuscolo con `_` (es. `kingdom_of_bohemia`) e come `nome` la traduzione di `it_names.js` se esiste.
- **Alias più specifici**: alcuni nomi stanno sia nella mia scheda dedicata sia negli alias di una scheda del sito (`Papal States`, `Kingdom of the Two Sicilies`, `Naples`, `Tuscany`, `Florence` in `italia`; `Venice`, `Venetia` in `italia` e `venezia`; `East Germany` in `sacroimpero`). Per questi nomi conviene mostrare la scheda con meno alias (quella dello Stato specifico).

## Campi in più rispetto allo schema (facoltativi)

- `capi[]`: `nascita`, `fonte`, `nota`. Il `titolo` "leader effettivo" indica chi governava davvero (capo del governo o dittatore), secondo Archigos/REIGN.
- `persone[]`: `importanza` (1–3, dall'indice di popolarità storica HPI di Pantheon: ≥80 → 3, ≥66 → 2) e `wd` (codice Wikidata).
- `guerre[]`: `vittime` (morti in battaglia di tutta la guerra), `vittime_stato` (dello Stato), `avversari` (testo, per le guerre civili contro gruppi non statali), `tipo` ("guerra civile"), `fonte`.
- `relazioni[]`: `nota` (es. "patto di difesa", "rivalità strategica territoriale"), `fonte`.
- `esercito[]`: `nota`, `fonte`; `effettivi` = militari in servizio (persone).
- `primati[]`: `fino` (ultimo anno del periodo in cui lo Stato ha tenuto il record; manca se il record vale in una sola istantanea), `tipo` e `fonte`. `tipo` vale `esteso` (Stato più esteso, con i territori soggetti), `popoloso`, `pil` (economia più grande), `pilpc` (PIL pro capite più alto tra gli Stati con almeno 1 milione di abitanti), `citta` (ospita la città più popolosa del mondo), `esercito` (esercito più numeroso), `invenzione` o `record` (primati curati a mano: prime scritture, carta, stampa, democrazia, ferrovia, voto alle donne, satellite…).

## Fonti e metodo

| Dato | Fonte | Periodo | Licenza / uso |
|---|---|---|---|
| Guerre interstatali (95), lati, esito, morti in battaglia | Correlates of War, Inter-State War Data v4.0 (Sarkees & Wayman 2010) | 1816–2007 | libera per ricerca, con citazione |
| Guerre civili principali (85) | COW Intra-State War Data v4.1 | 1818–2007 | idem |
| Alleanze (patti di difesa o offensivi) | ATOP 5.1 (Leeds et al.) | 1815–2018 | libera, con citazione |
| Tensioni (rivalità strategiche, 197) | Thompson & Dreyer, *Handbook of International Rivalries* (2011) | 1494–2010 | con citazione |
| Esercito (militari in servizio) | COW National Material Capabilities 7.0 (`milper`) | 1816–2022 | con citazione |
| Primati calcolati | superfici di historical-basemaps (`riferimenti/nomi_confini.json`), popolazione, PIL e città del thread economia (HYDE, Maddison 2023, Chandler/Modelski/ONU), COW NMC 7.0 | −3000–2022 | come le fonti |
| Primati curati (50) | sintesi da opere di consultazione | −3500–1969 | testo originale |
| Stati fantoccio, vassalli, protettorati (64) | sintesi da opere di consultazione (`script/fantocci.py`) | −201–1990 | testo originale |
| Leader effettivi | Archigos 4.1 (1875–1944) e REIGN (1945–ago 2021) | 1875–2021 | con citazione |
| Personaggi | Pantheon 2025 (Yu et al., MIT/Datawheel) | −3000–oggi | CC BY 4.0 |

I dati COW, ATOP, Archigos e rivalità sono stati presi dal pacchetto R `peacesciencer` (S. Miller), che li ridistribuisce dalle fonti originali; REIGN dal repository GitHub di OEF Research; Pantheon da storage.googleapis.com/pantheon-public-data.

- **Esercito**: un valore ogni 5 anni più l'anno di massimo; `aff` = "media" prima del 1946, "alta" dopo.
- **Guerre e relazioni "guerra"**: una voce per ogni Stato partecipante e per ogni lato (se uno Stato ha cambiato schieramento, come l'Italia nel 1943, ci sono due voci con gli anni).
- **Alleanze**: solo patti di difesa o offensivi (non i patti di non aggressione o consultazione), anni consecutivi uniti.
- **Tensioni**: rivalità strategiche; quelle ancora aperte nel 2010 finiscono al 2010 con una nota (la fonte non va oltre).
- **Personaggi**: ogni persona è assegnata allo Stato che conteneva il suo luogo di nascita nell'istantanea dei confini più vicina (precedente) ai suoi anni di attività. Per ogni Stato: i 10 più noti per secolo più fino a 3 militari, al massimo 260. Esclusi sportivi, attori e personaggi dello spettacolo. I nomi di sovrani, papi e personaggi antichi famosi sono tradotti in italiano con regole e un dizionario; gli altri restano nella forma internazionale (in arrivo i nomi italiani da Wikidata, tramite il codice `wd`).
- **Leader**: i cognomi di Archigos sono completati con il nome intero di Pantheon quando anno di nascita e cognome coincidono.
- **Primati calcolati**: per ogni istantanea dei confini si cerca chi detiene il record del mondo. Si escludono popoli, culture e aggregati di più Stati (stessa espressione `NONSTATE` di `app.js` più alcune aggiunte) e gli Stati del sito fuori dagli anni tra `fondazione` e `fine`. La superficie conta anche i territori con `SUBJECTO` uguale allo Stato; popolazione e PIL solo il territorio diretto. Il PIL si confronta solo negli anni in cui i dati coprono almeno il 60% della popolazione mondiale (dal 1600). Una voce per ogni periodo continuo in cui lo stesso Stato tiene il record: `anno` è la prima istantanea, `fino` l'ultima; il testo riporta il valore massimo del periodo e l'anno in cui è stato raggiunto. Le serie delle città sono ripulite dai valori isolati più di 3 volte sopra o sotto entrambi i vicini (es. Filadelfia 1914 = 17.600.000, refuso per 1.760.000).
- **Errori del dataset dei confini corretti per i primati**: superficie dell'URSS nel 1920 (40 milioni di km², probabilmente un poligono che attraversa l'antimeridiano: uso la mediana dello stesso nome); nel 1400 la Cina dei Ming è etichettata `Great Khanate` (la attribuisco a `cina`); `Kushan Empire` a −100 (prima della fondazione, verso il 30 d.C.) e `Chagatai Khanate` dopo il 1350 (poligono enorme dopo la divisione del khanato) sono esclusi.

## Limiti di questa consegna

- Capi di Stato solo dal 1875 (leader effettivi); mancano re e presidenti come capi formali quando non governavano davvero.
- Guerre e alleanze solo dal 1816 (le rivalità dal 1494).
- Leader aggiornati ad agosto 2021, guerre al 2007, rivalità al 2010, eserciti al 2022.
- Le superfici dei primati sono quelle dei poligoni della mappa, spesso più larghe dei confini reali (es. Impero mongolo 27 milioni di km² nel 1279 contro i circa 24 delle stime storiche). L'Impero britannico non risulta il più esteso perché nel dataset Canada, Australia e gli altri dominion sono Stati a sé: c'è un primato curato che lo ricorda.
- L'assegnazione dei personaggi per luogo di nascita può sbagliare per chi è nato in un territorio di confine o ha agito altrove (es. Brenno compare in Roma).

## Rigenerare

Dal container cloud, con i dati scaricati come descritto negli script:
`build_cow.py` → `persone.py` → `capi_moderni.py` → `primati.py` → `fantocci.py` → `assemble.py <cartella di destinazione>`.
Le aggiunte curate a mano stanno in `script/curati/*.json` (stesso formato dei campi di `stati.json`, con chiave l'id dello Stato oppure un NAME esatto dei confini). `primati.py` scrive `curati/primati_calcolati.json`.
