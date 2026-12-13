# -*- coding: utf-8 -*-
"""Guerre, alleanze, rivalità ed eserciti dal 1816 (Correlates of War, ATOP, Thompson-Dreyer).
Input: file .pkl ricavati dai .rda di peacesciencer (vedi README). Output: JSON intermedio per entità."""
import sys, os, json
from collections import defaultdict
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entita import id_da_ccode
from guerre_cow import INTER, ESITO_INTER, INTRA, ESITO_INTRA

PS = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/ps'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/work/cow_entita.json'

E = defaultdict(lambda: {'guerre': [], 'relazioni': [], 'esercito': []})


def ok(x):
    return x is not None and x == x and x > 0



def split_by_id(cc, a, b):
    """Divide l'intervallo [a,b] se l'id del codice cambia nel tempo."""
    res = []
    cur = None
    for y in range(a, b + 1):
        i = id_da_ccode(cc, y)
        if cur and cur[0] == i:
            cur[2] = y
        else:
            cur = [i, y, y]
            res.append(cur)
    return res


# ---------------- guerre interstatali
w = pd.read_pickle(f'{PS}/cow_war_inter.pkl')
for wn, g in w.groupby('warnum'):
    nome, imp = INTER[int(wn)]
    tot = g.groupby('ccode1').batdeath1.max()
    tot = int(sum(v for v in tot if ok(v))) or None
    parts = g.groupby(['ccode1', 'sidea1']).agg(y0=('year', 'min'), y1=('year', 'max'),
                                                 out=('outcome1', 'first'), bd=('batdeath1', 'max'))
    doppi = {cc for cc, s in parts.index if (cc, 3 - s) in parts.index}
    for (cc, side), r in parts.iterrows():
        y0, y1 = int(r.y0), int(r.y1)
        eid = id_da_ccode(cc, y0)
        rows = g[(g.ccode1 == cc) & (g.sidea1 == side)]
        nem = defaultdict(list)
        for c2, y in rows[['ccode2', 'year']].values:
            i2 = id_da_ccode(c2, int(y))
            if i2 and i2 != eid:
                nem[i2].append(int(y))
        # alleati: stessa parte e periodi che si sovrappongono; chi è anche nemico resta solo tra i nemici
        alle = sorted({id_da_ccode(c, int(pr.y0)) for (c, s), pr in parts.iterrows()
                       if s == side and c != cc and pr.y0 <= y1 and pr.y1 >= y0} - {eid, None} - set(nem))
        n = nome + (f" ({y0}–{y1})" if cc in doppi else '')
        if int(wn) == 139 and int(cc) == 220 and side == 2:
            n = f"Seconda guerra mondiale: Francia di Vichy ({y0}–{y1})"
        E[eid]['guerre'].append({
            'nome': n, 'da': y0, 'a': y1, 'contro': sorted(nem), 'alleati': alle,
            'esito': ESITO_INTER.get(int(r.out)) if ok(r.out) else None, 'importanza': imp,
            'vittime': tot, 'vittime_stato': int(r.bd) if ok(r.bd) else None,
            'fonte': 'Correlates of War, Inter-State Wars v4.0'})
        for i2, ys in nem.items():
            E[eid]['relazioni'].append({'con': i2, 'tipo': 'guerra', 'da': min(ys), 'a': max(ys),
                                        'nota': nome, 'fonte': 'Correlates of War'})

# ---------------- guerre civili principali
wi = pd.read_pickle(f'{PS}/cow_war_intra.pkl')
for wn, g in wi.groupby('warnum'):
    if int(wn) not in INTRA:
        continue
    nome, avv, imp = INTRA[int(wn)]
    y0, y1 = int(g.year.min()), int(g.year.max())
    cc = g.ccodea.dropna().iloc[0] if g.ccodea.notna().any() else None
    eid = id_da_ccode(cc, y0)
    if not eid:
        continue
    da = g.sideadeaths.max(); db = g.sidebdeaths.max()
    tot = int((da if ok(da) else 0) + (db if ok(db) else 0)) or None
    o = g.outcome.dropna()
    E[eid]['guerre'].append({'nome': nome, 'da': y0, 'a': y1, 'contro': [], 'alleati': [],
                             'avversari': avv, 'esito': ESITO_INTRA.get(int(o.iloc[0])) if len(o) else None,
                             'importanza': imp, 'vittime': tot, 'tipo': 'guerra civile',
                             'fonte': 'Correlates of War, Intra-State Wars v4.1'})

# ---------------- alleanze ATOP (patti di difesa o offensivi)
al = pd.read_pickle(f'{PS}/atop_alliance.pkl')
al = al[(al.atop_defense == 1) | (al.atop_offense == 1)]
al = al[al.ccode1 < al.ccode2]
for (c1, c2), g in al.groupby(['ccode1', 'ccode2']):
    ys = sorted(set(g.year.astype(int)))
    off = set(g[g.atop_offense == 1].year.astype(int))
    rr = []
    for y in ys:
        if rr and y - rr[-1][1] <= 2:
            rr[-1][1] = y
        else:
            rr.append([y, y])
    for a, b in rr:
        for i1, a1, b1 in split_by_id(c1, a, b):
            for i2, a2, b2 in split_by_id(c2, a1, b1):
                if not i1 or not i2 or i1 == i2:
                    continue
                nota = 'patto di difesa' + (' e alleanza offensiva' if any(a2 <= y <= b2 for y in off) else '')
                for x, y_ in ((i1, i2), (i2, i1)):
                    E[x]['relazioni'].append({'con': y_, 'tipo': 'alleanza', 'da': a2, 'a': b2,
                                              'nota': nota, 'fonte': 'ATOP 5.1 (Leeds et al.)'})

# ---------------- rivalità strategiche (Thompson & Dreyer 1494-2010)
TIPI = {'spatial': 'territoriale', 'positional': 'di potenza', 'ideological': 'ideologica',
        'interventionary': 'interventista'}
rv = pd.read_pickle(f'{PS}/td_rivalries.pkl')
for _, r in rv.iterrows():
    tipi = [TIPI.get(t, t) for t in (r.type1, r.type2, r.type3) if isinstance(t, str)]
    a, b = int(r.styear), int(r.endyear)
    for i1, a1, b1 in split_by_id(r.ccode1, a, b):
        for i2, a2, b2 in split_by_id(r.ccode2, a1, b1):
            if not i1 or not i2 or i1 == i2:
                continue
            nota = 'rivalità strategica ' + ', '.join(tipi)
            if b2 == 2010:
                nota += ' (ancora in corso nel 2010, ultimo anno del dataset)'
            for x, y_ in ((i1, i2), (i2, i1)):
                E[x]['relazioni'].append({'con': y_, 'tipo': 'tensione', 'da': a2, 'a': b2, 'nota': nota,
                                          'fonte': 'Thompson & Dreyer, Handbook of International Rivalries (2011)'})

# ---------------- eserciti (COW National Material Capabilities 7.0, migliaia di militari)
nmc = pd.read_pickle(f'{PS}/cow_nmc.pkl')
nmc = nmc[nmc.milper >= 0]
serie = defaultdict(dict)
for cc, y, m in nmc[['ccode', 'year', 'milper']].values:
    i = id_da_ccode(cc, int(y))
    if i:
        serie[i][int(y)] = serie[i].get(int(y), 0) + int(m) * 1000
for i, s in serie.items():
    anni = sorted(s)
    picco = max(anni, key=lambda y: s[y])
    scelti = sorted({y for y in anni if y % 5 == 0} | {anni[0], anni[-1], picco})
    for y in scelti:
        if s[y] <= 0 and y != picco:
            continue
        E[i]['esercito'].append({'anno': y, 'effettivi': s[y],
                                 'nota': 'valore massimo della serie (1816-2022)' if y == picco else None,
                                 'aff': 'alta' if y >= 1946 else 'media',
                                 'fonte': 'Correlates of War, National Material Capabilities 7.0'})

json.dump(E, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
n_g = sum(len(v['guerre']) for v in E.values()); n_r = sum(len(v['relazioni']) for v in E.values())
n_e = sum(len(v['esercito']) for v in E.values())
print(f'entità {len(E)}, guerre {n_g}, relazioni {n_r}, eserciti {n_e}')
