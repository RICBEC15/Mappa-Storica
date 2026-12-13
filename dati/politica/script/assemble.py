# -*- coding: utf-8 -*-
"""Unisce le fonti e scrive dati/politica/stati*.json nel formato di SCHEMA_DATI.md."""
import sys, os, json, re, unicodedata, glob
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entita import tabella_entita, NOMI, SITE_IDS

W = '/home/claude/work'
DEST = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/atlante/dati/politica'
CURATI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'curati')
MAXB = 4_700_000

IT_NAMES = {}
try:
    t = open('/home/claude/work/sito_data/it_names.js', encoding='utf-8').read()
    IT_NAMES = json.loads(t[t.index('{'): t.rindex('}') + 1])
except Exception:
    pass

# entità che sostituiscono, per i loro alias, l'id generico del sito (alias più specifico)
PRIORITARI = {'statopontificio', 'napoli', 'toscana', 'venezia', 'germaniaest'}


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', '_', s).strip('_')
    return s or 'x'


def load(p, default):
    try:
        return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError:
        return default


ENT = tabella_entita()
alias2id = {}
for i, e in ENT.items():
    for a in e['alias']:
        if a not in alias2id or i in PRIORITARI:
            alias2id[a] = i

persone = load(f'{W}/persone_per_nome.json', {})
# Stati del dataset dei confini senza entità: ne creo una per nome (solo se hanno dati)
for nome in persone:
    if nome not in alias2id and nome in NOMI:
        i = slug(nome)
        while i in ENT and nome not in ENT[i]['alias']:
            i += '_'
        ENT.setdefault(i, {'id': i, 'nome': IT_NAMES.get(nome, nome), 'alias': []})['alias'].append(nome)
        alias2id[nome] = i

cow = load(f'{W}/cow_entita.json', {})
capi = load(f'{W}/capi_moderni.json', {})
curati = {}
for f in sorted(glob.glob(os.path.join(CURATI, '*.json'))):
    for i, campi in json.load(open(f, encoding='utf-8')).items():
        c = curati.setdefault(i, {})
        for k, v in campi.items():
            if isinstance(v, list):
                c.setdefault(k, []).extend(v)
            else:
                c[k] = v


# chiavi dei file curati che sono nomi dei confini: le porto sull'id della loro entità
for k in list(curati):
    if k in ENT:
        continue
    if k in alias2id:
        tgt = alias2id[k]
    elif k in NOMI:
        tgt = slug(k)
        while tgt in ENT and k not in ENT[tgt]['alias']:
            tgt += '_'
        e = ENT.setdefault(tgt, {'id': tgt, 'nome': IT_NAMES.get(k, k), 'alias': []})
        if k not in e['alias']:
            e['alias'].append(k)
        alias2id[k] = tgt
    else:
        print('dato curato senza Stato, ignorato:', k)
        del curati[k]
        continue
    c = curati.setdefault(tgt, {})
    for campo, v in curati.pop(k).items():
        if isinstance(v, list):
            c.setdefault(campo, []).extend(v)
        else:
            c[campo] = v


def imp(h):
    return 3 if h >= 80 else 2 if h >= 66 else 1


def scegli_persone(lista):
    vis, out = set(), []
    per_sec = defaultdict(list)
    for p in sorted(lista, key=lambda x: -x['hpi']):
        k = p.get('wd') or p['nome']
        if k in vis:
            continue
        vis.add(k)
        sec = (p['nascita'] + 35) // 100
        per_sec[sec].append(p)
    for sec, ps in per_sec.items():
        top = ps[:10]
        mil = [p for p in ps[10:] if p['ruolo'] == 'militare'][:3]
        out.extend(top + mil)
    out.sort(key=lambda x: (x['nascita'], -x['hpi']))
    if len(out) > 260:
        keep = sorted(out, key=lambda x: -x['hpi'])[:260]
        out = sorted(keep, key=lambda x: x['nascita'])
    return [{'nome': p['nome'], 'ruolo': p['ruolo'], 'nascita': p['nascita'], 'morte': p['morte'],
             'importanza': imp(p['hpi']), 'wd': p.get('wd')} for p in out]


stati = []
usati = set()
for i, e in ENT.items():
    rec = {'id': i, 'nome': e['nome'], 'alias': e['alias'],
           'fondazione': e.get('fondazione_sito'), 'fine': e.get('fine_sito'),
           'capitali': [], 'bandiere': [], 'capi': [], 'persone': [], 'esercito': [],
           'guerre': [], 'relazioni': [], 'primati': [], 'fonti': []}
    pl = []
    for a in e['alias']:
        if alias2id.get(a) == i:
            pl.extend(persone.get(a, []))
    if pl:
        rec['persone'] = scegli_persone(pl)
        rec['fonti'].append('Pantheon 2025 (Yu et al., CC BY 4.0): personaggi assegnati in base al luogo di nascita')
    c = cow.get(i, {})
    for k in ('guerre', 'relazioni', 'esercito'):
        rec[k].extend(c.get(k, []))
    if c:
        rec['fonti'].append('Correlates of War (guerre 1816-2007, NMC 7.0, eserciti 1816-2022), ATOP 5.1, Thompson & Dreyer 2011')
    if i in capi:
        rec['capi'].extend(capi[i])
        rec['fonti'].append('Archigos 4.1 e REIGN 2021 (leader effettivi 1875-2021)')
    cu = curati.get(i, {})
    for k, v in cu.items():
        if isinstance(v, list):
            if k in ('capi', 'guerre') and v:
                # i dati curati sostituiscono quelli automatici per gli stessi anni
                rec[k] = [x for x in rec[k] if not any(
                    y.get('da') is not None and x.get('da') is not None and y['da'] <= x['da'] <= (y.get('a') or 9999)
                    and y.get('titolo', '') == x.get('titolo', '') for y in v)] + v
            else:
                rec[k].extend(v)
        else:
            rec[k] = v
    for r in rec['relazioni']:
        if r.get('con') not in ENT and r.get('con') in alias2id:
            r['con'] = alias2id[r['con']]
    for k in ('capi', 'guerre', 'relazioni', 'capitali', 'bandiere'):
        rec[k].sort(key=lambda x: (x.get('da') if x.get('da') is not None else -99999))
    rec['esercito'].sort(key=lambda x: x['anno'])
    rec['primati'].sort(key=lambda x: x['anno'] if x.get('anno') is not None else -99999)
    if any(p.get('tipo') in ('invenzione', 'record') for p in rec['primati']):
        rec['fonti'].append('Primati e invenzioni: sintesi curata da opere di consultazione')
    if any(p.get('tipo') not in ('invenzione', 'record') for p in rec['primati']):
        rec['fonti'].append('Primati mondiali calcolati dai dati del progetto (confini, popolazione, PIL, città, COW NMC)')
    vuoto = not any(rec[k] for k in ('capi', 'persone', 'esercito', 'guerre', 'relazioni', 'primati', 'capitali', 'bandiere'))
    if vuoto and i not in SITE_IDS:
        continue
    rec['fonti'] = sorted(set(rec['fonti']))
    stati.append(rec)
    usati.add(i)

# entità citate nelle relazioni ma senza record: aggiungo un record minimo
cit = {x for s in stati for r in s['relazioni'] for x in [r['con']]} | \
      {x for s in stati for g in s['guerre'] for x in g.get('contro', []) + g.get('alleati', [])}
for i in sorted(cit - usati):
    if i in ENT:
        e = ENT[i]
        stati.append({'id': i, 'nome': e['nome'], 'alias': e['alias'], 'fondazione': None, 'fine': None,
                      'capitali': [], 'bandiere': [], 'capi': [], 'persone': [], 'esercito': [], 'guerre': [],
                      'relazioni': [], 'primati': [], 'fonti': []})

stati.sort(key=lambda s: (s['id'] not in SITE_IDS, s['nome'].lower()))
for f in glob.glob(os.path.join(DEST, 'stati*.json')):
    os.remove(f)
parti, cur, size = [], [], 0
for s in stati:
    b = len(json.dumps(s, ensure_ascii=False).encode())
    if cur and size + b > MAXB:
        parti.append(cur); cur, size = [], 0
    cur.append(s); size += b
parti.append(cur)
nomi = ['stati.json'] if len(parti) == 1 else [f'stati_{k + 1}.json' for k in range(len(parti))]
for n, p in zip(nomi, parti):
    tmp = os.path.join(DEST, n + '.tmp')
    json.dump(p, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, os.path.join(DEST, n))
tot = {k: sum(len(s[k]) for s in stati) for k in ('capi', 'persone', 'esercito', 'guerre', 'relazioni', 'capitali', 'bandiere', 'primati')}
print('file:', nomi, '| Stati:', len(stati), '|', tot)
