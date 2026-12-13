# -*- coding: utf-8 -*-
"""Leader effettivi dei paesi dal 1875 al 2021: Archigos 4.1 (1875-1944) + REIGN (1945-2021).
I cognomi di Archigos sono completati con i nomi di Pantheon quando anno di nascita e cognome coincidono."""
import sys, os, json, re, unicodedata
from collections import defaultdict
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entita import id_da_ccode
from persone import nome_italiano

PS = '/home/claude/work/ps'
REIGN = '/home/claude/dl/reign/data_sets/leader_list_8_21.csv'
PANTHEON = '/home/claude/work/pantheon.pkl'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/capi_moderni.json'


def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z ]', ' ', s)


pan = pd.read_pickle(PANTHEON)
pan = pan[pan.birthyear.notna()]
by_year = defaultdict(list)
for r in pan.itertuples():
    by_year[int(r.birthyear)].append((norm(r.name), r.name, r.hpi))


def nome_completo(leader, born):
    if born is None or born != born:
        return leader
    toks = [t for t in norm(leader).split() if len(t) > 2]
    if not toks:
        return leader
    cand = []
    for y in (int(born), int(born) - 1, int(born) + 1):
        for n, orig, h in by_year.get(y, []):
            words = n.split()
            if all(t in words for t in toks):
                cand.append((h, orig))
    if not cand:
        return leader
    cand.sort(reverse=True)
    if len(cand) > 1 and cand[0][0] - cand[1][0] < 3:
        return leader
    return nome_italiano(cand[0][1])


E = defaultdict(list)
a = pd.read_pickle(f'{PS}/archigos.pkl')
for r in a.itertuples():
    y0 = int(str(r.startdate)[:4]); y1 = int(str(r.enddate)[:4])
    if y0 >= 1945:
        continue
    eid = id_da_ccode(r.gwcode, y0)
    if not eid:
        continue
    E[eid].append({'nome': nome_completo(r.leader, r.yrborn), 'titolo': 'leader effettivo', 'da': y0, 'a': y1,
                   'nascita': int(r.yrborn) if r.yrborn == r.yrborn else None,
                   'fonte': 'Archigos 4.1 (Goemans, Gleditsch, Chiozza)'})

rg = pd.read_csv(REIGN, encoding='utf-8', encoding_errors='replace')
for r in rg.itertuples():
    if r.syear != r.syear:
        continue
    y0 = int(r.syear)
    eid = id_da_ccode(r.ccode, y0)
    if not eid:
        continue
    fine = int(r.eyear) if r.eyear == r.eyear else 2021
    rec = {'nome': nome_completo(r.leader, r.birthyear), 'titolo': 'leader effettivo', 'da': y0, 'a': fine,
           'nascita': int(r.birthyear) if r.birthyear == r.birthyear else None,
           'fonte': 'REIGN (OEF Research), agosto 2021'}
    if r.eyear != r.eyear:
        rec['nota'] = "in carica ad agosto 2021 (ultimo aggiornamento della fonte)"
    if y0 >= 1945 or not any(x['da'] == y0 for x in E[eid]):
        E[eid].append(rec)

for k in E:
    E[k].sort(key=lambda x: (x['da'], x['a']))
json.dump(E, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('entità', len(E), 'capi', sum(len(v) for v in E.values()))
