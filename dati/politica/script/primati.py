# -*- coding: utf-8 -*-
"""Primati mondiali per epoca calcolati dai dati del progetto.

Per ogni istantanea dei confini trova chi detiene il record del mondo:
Stato più esteso (con i territori soggetti), più popoloso, economia più grande,
PIL pro capite più alto (Stati con almeno 1 milione di abitanti), città più popolosa,
esercito più numeroso (COW NMC, dal 1816).
Scrive curati/primati_calcolati.json nel formato dei file curati ({id o nome dei confini: {"primati": [...]}}).
Uso: python3 -I primati.py
"""
import sys, os, json, re, time
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entita import tabella_entita, id_da_ccode
import pandas as pd
from shapely.geometry import shape, Point

ATL = '/mnt/project-files/atlante'
W = '/home/claude/work'
SITO = os.environ.get('SITO_DATA', f'{W}/sito_data')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'curati', 'primati_calcolati.json')
PRIORITARI = {'statopontificio', 'napoli', 'toscana', 'venezia', 'germaniaest'}


def leggi(*percorsi, js=False):
    """Legge il primo file disponibile (il disco di rete a volte dà errori: riprova)."""
    for p in percorsi:
        for k in range(6):
            try:
                t = open(p, encoding='utf-8').read()
                return t if js else json.loads(t)
            except FileNotFoundError:
                break
            except OSError:
                time.sleep(5)
    raise FileNotFoundError(percorsi)


ENT = tabella_entita()
alias2id = {}
for i, e in ENT.items():
    for a in e['alias']:
        if a not in alias2id or i in PRIORITARI:
            alias2id[a] = i
# Stati sovrani scritti in modo diverso nel campo SUBJECTO del dataset dei confini
SOVRANI = {'Spanish Habsburg': 'spagna', 'Persi': 'persia', 'Neterlands': 'olanda', 'UK': 'regnounito',
           'Great Britain': 'regnounito', 'USA': 'usa', 'United Kingdom of Netherlands': 'olanda',
           'Habsburg Austria': 'austria', 'Danemark': alias2id.get('Denmark', 'Denmark'),
           'Savoy-Piedmont': alias2id.get('Kingdom of Sardinia', 'Kingdom of Sardinia')}

app = leggi(f'{W}/app.js', f'{ATL}/sito/app.js', js=True)
m = re.search(r'const NONSTATE=/(.*?)/;\s*const isState', app, re.S)
NONSTATE = re.compile(m.group(1))
# aggregati di più entità o aree culturali che non sono un singolo Stato
AGGREGATI = re.compile(r'civilization|city-states|[a-z] states$|kingdoms$|principalities|duchies|khanates$|'
                       r'^Hunters|settlements|claim|^\?|^[0-9]+$|^Arabia$|[Tt]ribes|^Bantu|'
                       r'^Afanasevo|^Andronovo|^Sinic$|^Yamnaya|^Karasuk|Kipchak|^Tibeto-Burman|^Burmese$|'
                       r'^Celtiberians$|^Arameans$')
# errori noti del dataset dei confini: nomi fuori dal loro periodo o attribuiti allo Stato sbagliato
NON_PRIMA = {'Kushan Empire': 30}          # a -100 il poligono è dei Yuezhi
NON_DOPO = {'Chagatai Khanate': 1350}      # diviso dal 1347; nel 1400-1500 il poligono copre tutta la steppa
RIASSEGNA = {('Great Khanate', 1400): 'cina'}   # nel 1400 la Cina dei Ming è ancora etichettata come Yuan


def stato(n, y=None):
    if y is not None and (y < NON_PRIMA.get(n, -99999) or y > NON_DOPO.get(n, 99999)):
        return False
    return not AGGREGATI.search(n) and (n in alias2id or not NONSTATE.search(n))


def chiave(n, y=None):
    return RIASSEGNA.get((n, y)) or alias2id.get(n) or SOVRANI.get(n) or n


def valido(k, y):
    """Le entità del sito valgono solo tra la loro fondazione e la loro fine."""
    e = ENT.get(k) or {}
    a, b = e.get('fondazione_sito'), e.get('fine_sito')
    return (a is None or y >= a) and (b is None or y <= b)


def finestra(y):
    """Distanza entro cui il sito mostra un primato (app.js: max(50, tolOf(anno)/2))."""
    tol = 300 if y < 0 else 200 if y < 1000 else 100 if y < 1800 else 30 if y < 1950 else 15
    return max(50, tol / 2)


def fy(a):
    return f'{-a} a.C.' if a < 0 else str(a)


def num(v, dec=0):
    s = f'{v:,.{dec}f}'
    return s.replace(',', 'X').replace('.', ',').replace('X', '.')


def grande(v, unita=''):
    """v in unità semplici → testo italiano arrotondato."""
    if v >= 1e9:
        return f'{num(v / 1e9, 1)} miliardi{unita}'
    if v >= 1e6:
        return f'{num(v / 1e6, 1 if v < 1e8 else 0)} milioni{unita}'
    if v >= 10000:
        return num(round(v, -3)) + unita.replace(' di ', ' ')
    return num(round(v, -2)) + unita.replace(' di ', ' ')


R = leggi(f'{ATL}/riferimenti/nomi_confini.json')
ANNI = R['anni_disponibili']
per_anno = defaultdict(dict)
for n, l in R['nomi'].items():
    kms = sorted(x['km2'] for x in l if x.get('km2'))
    med = kms[len(kms) // 2] if len(kms) >= 3 else None
    for x in l:
        x = dict(x)
        # superfici anomale (poligoni che attraversano l'antimeridiano, es. URSS 1920): uso la mediana
        if med and x.get('km2') and x['km2'] > 1.6 * med:
            x['km2'] = med
        per_anno[x['anno']][n] = x
ECO = leggi(f'{W}/eco/confini.json', f'{ATL}/dati/economia/confini.json')
CITTA = leggi(f'{W}/eco/citta.json', f'{ATL}/dati/economia/citta.json')

serie = defaultdict(list)   # tipo -> [(anno, chiave, valore)]

# 1. Stato più esteso (territorio diretto + territori soggetti)
for y in ANNI:
    if y < -3000:
        continue
    tot = defaultdict(float)
    for n, x in per_anno[y].items():
        km = x.get('km2') or 0
        s = x.get('soggetto_a')
        if (n, y) in RIASSEGNA:
            tot[RIASSEGNA[(n, y)]] += km
        elif s and s != n:
            if stato(s, y) or chiave(s, y) in ENT:
                tot[chiave(s, y)] += km
        elif stato(n, y):
            tot[chiave(n, y)] += km
    tot = {k: v for k, v in tot.items() if valido(k, y)}
    if tot:
        k, v = max(tot.items(), key=lambda kv: kv[1])
        serie['esteso'].append((y, k, v))
        if os.environ.get('DEBUG'):
            print('esteso', y, sorted(tot.items(), key=lambda kv: -kv[1])[:4])

# 2-4. popolazione, PIL, PIL pro capite (territorio diretto, dati del thread economia)
for ys in sorted(ECO, key=int):
    y = int(ys)
    if y < -3000:
        continue
    pop, pil, popc = defaultdict(float), defaultdict(float), defaultdict(float)
    mondo, mondo_c = 0.0, 0.0
    for n, x in ECO[ys].items():
        p = x.get('pop_mln') or 0
        mondo += p
        if x.get('pil_mld_2011'):
            mondo_c += p * (x.get('copertura_pil') or 0)
        if not stato(n, y) or not valido(chiave(n, y), y):
            continue
        k = chiave(n, y)
        pop[k] += p
        if x.get('pil_mld_2011'):
            pil[k] += x['pil_mld_2011']
            popc[k] += p * (x.get('copertura_pil') or 0)
    if pop:
        k, v = max(pop.items(), key=lambda kv: kv[1])
        serie['popoloso'].append((y, k, v))
    # il confronto del PIL ha senso solo se i dati coprono gran parte della popolazione mondiale
    if mondo and mondo_c / mondo >= 0.6 and pil:
        k, v = max(pil.items(), key=lambda kv: kv[1])
        serie['pil'].append((y, k, v))
        pc = {k: pil[k] * 1e3 / pop[k] for k in pil if pop[k] >= 1 and popc[k] / pop[k] >= 0.8}
        if pc:
            k, v = max(pc.items(), key=lambda kv: kv[1])
            serie['pilpc'].append((y, k, v))


# 5. città più popolosa del mondo
def pop_citta(c, y):
    pts = sorted((a, v) for a, v in c.get('pop') or [] if v)
    if not pts:
        return None
    for (a0, v0), (a1, v1) in zip(pts, pts[1:]):
        if a0 <= y <= a1 and a1 - a0 <= (300 if y < 1500 else 100):
            return v0 + (v1 - v0) * (y - a0) / (a1 - a0) if a1 > a0 else v0
    best = min(pts, key=lambda p: abs(p[0] - y))
    return best[1] if abs(best[0] - y) <= 25 else None


def istantanea(y):
    t = leggi(f'{SITO}/w_{y}.js', js=True)
    g = json.loads(t[t.index('{'): t.rindex('}') + 1])
    return [(shape(f['geometry']), f['properties']) for f in g['features'] if f.get('geometry')]


for y in ANNI:
    if y < -3000:
        continue
    cand = [(pop_citta(c, y), c) for c in CITTA]
    cand = [(v, c) for v, c in cand if v]
    if not cand:
        continue
    v, c = max(cand, key=lambda t: t[0])
    try:
        feats = istantanea(y)
    except FileNotFoundError:
        continue
    pt = Point(c['lon'], c['lat'])
    dentro = [(g.area, p) for g, p in feats if g.contains(pt)]
    if not dentro:
        dentro = [(g.distance(pt), p) for g, p in feats if g.distance(pt) < 0.3]
    if not dentro:
        continue
    p = min(dentro, key=lambda t: t[0])[1]
    n = p.get('NAME')
    if not n or not stato(n, y) or not valido(chiave(n, y), y):
        continue
    serie['citta'].append((y, chiave(n, y), (c['nome'], v * 1000)))

# 6. esercito più numeroso (COW NMC, effettivi in migliaia)
nmc = pd.read_pickle(f'{W}/ps/cow_nmc.pkl')
nmc = nmc[nmc.milper.notna() & (nmc.milper > 0)]
ultimo = int(nmc.year.max())
anni_es = sorted({1816, ultimo} | set(range(1820, ultimo + 1, 10)) | {1914, 1918, 1943})
for y in anni_es:
    d = nmc[nmc.year == y]
    tot = defaultdict(float)
    for cc, mp in zip(d.ccode, d.milper):
        k = id_da_ccode(int(cc), y)
        if k:
            tot[k] += mp * 1000
    if tot:
        k, v = max(tot.items(), key=lambda kv: kv[1])
        serie['esercito'].append((y, k, v))

TESTI = {
    'esteso': (lambda v: f'Stato più esteso del mondo: circa {grande(v, " di km²")} sulla mappa, compresi i territori soggetti',
               "calcolato dai confini di historical-basemaps (superfici delle istantanee del sito)"),
    'popoloso': (lambda v: f'Stato più popoloso del mondo: circa {grande(v * 1e6, " di abitanti")}',
                 'calcolato dalle stime di popolazione del thread economia (HYDE nei confini storici)'),
    'pil': (lambda v: f'Economia più grande del mondo: PIL di circa {grande(v * 1e9, " di dollari")} (dollari 2011)',
            'calcolato dalle stime di PIL del thread economia (Maddison Project 2023)'),
    'pilpc': (lambda v: f'PIL pro capite più alto del mondo tra gli Stati con almeno 1 milione di abitanti: '
                        f'circa {num(round(v, -1))} dollari 2011 a testa',
              'calcolato dalle stime di PIL del thread economia (Maddison Project 2023)'),
    'citta': (lambda v: f'Qui si trova la città più popolosa del mondo: {v[0]} (circa {grande(v[1], " di abitanti")})',
              'calcolato dalle popolazioni urbane del thread economia (Chandler, Modelski, ONU)'),
    'esercito': (lambda v: f'Esercito più numeroso del mondo: circa {grande(v, " di effettivi")}',
                 'calcolato da Correlates of War, National Material Capabilities 7.0'),
}

uscita = defaultdict(lambda: {'primati': []})
for tipo, s in serie.items():
    s.sort(key=lambda t: t[0])
    runs = []
    for y, k, v in s:
        if runs and runs[-1][0] == k:
            runs[-1][1].append((y, v))
        else:
            runs.append((k, [(y, v)]))
    f, fonte = TESTI[tipo]
    for k, pts in runs:
        y0, y1 = pts[0][0], pts[-1][0]
        per = f' (record mantenuto dal {fy(y0)} al {fy(y1)})' if y1 > y0 else ''
        # il sito mostra un primato a circa ±finestra(anno) anni: tengo il minimo di voci che copre tutto il periodo
        scelti = [0]
        for j in range(1, len(pts)):
            L = pts[scelti[-1]][0]
            fuori = (pts[j + 1][0] - finestra(pts[j + 1][0]) > L + finestra(L)) if j + 1 < len(pts) \
                else pts[j][0] > L + finestra(L)
            if fuori:
                scelti.append(j)
        for j in scelti:
            y, v = pts[j]
            uscita[k]['primati'].append({'anno': y, 'testo': f(v) + per, 'tipo': tipo, 'fonte': fonte})

tmp = OUT + '.tmp'
json.dump(uscita, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
os.replace(tmp, OUT)
for tipo, s in serie.items():
    print(tipo, ' | '.join(f'{fy(y)}:{k}' for y, k, v in s))
print('voci:', sum(len(v['primati']) for v in uscita.values()), 'chiavi:', len(uscita))
