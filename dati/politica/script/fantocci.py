# -*- coding: utf-8 -*-
"""Stati fantoccio, vassalli, protettorati e satelliti che il dataset dei confini non segna con SUBJECTO.
Scrive curati/fantocci.json con la relazione nei due versi:
"fantoccio" nella scheda dello Stato dominante, "dipendenza" in quella dello Stato dipendente.
Uso: python3 -I fantocci.py
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entita import tabella_entita, NOMI

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'curati', 'fantocci.json')
FONTE = 'sintesi curata da opere di consultazione (voci su Stati fantoccio, vassalli e protettorati)'

# (dominante, dipendente, da, a, nota) — id di Stato o NAME esatto dei confini
L = [
    # Roma: regni clienti
    ('roma', 'Numidia', -201, -46, 'regno cliente di Roma'),
    ('roma', 'Mauretania', -25, 40, 'regno cliente di Roma (Giuba II e Tolomeo)'),
    ('roma', 'Nabatean Kingdom', -63, 106, 'regno cliente di Roma'),
    ('roma', 'Bosporan Kingdom', -63, 341, 'regno cliente di Roma'),
    ('roma', 'Cappadocia', -95, 17, 'regno cliente di Roma'),
    # Mongoli e Cina
    ('mongoli', 'russia', 1240, 1480, "principati russi tributari dell'Orda d'Oro (giogo tartaro)"),
    ('mongoli', 'corea', 1270, 1356, 'Goryeo vassallo della dinastia Yuan'),
    ('cina', 'corea', 1637, 1895, 'Joseon, Stato tributario della dinastia Qing'),
    ('cina', 'tibet', 1720, 1912, 'protettorato della dinastia Qing'),
    # Impero ottomano
    ('ottomano', 'Principality of Wallachia', 1417, 1859, 'principato vassallo, con interruzioni'),
    ('ottomano', 'rou', 1862, 1878, 'Principati Uniti di Romania, autonomi ma vassalli'),
    ('ottomano', 'srb', 1817, 1878, 'principato autonomo vassallo'),
    ('ottomano', 'bgr', 1878, 1908, 'principato autonomo, vassallo solo di nome'),
    # Francia rivoluzionaria e napoleonica
    ('francia', 'olanda', 1795, 1810, "Repubblica Batava (1795-1806) e Regno d'Olanda di Luigi Bonaparte (1806-1810)"),
    ('francia', 'Helvetic Republic', 1798, 1803, 'repubblica sorella imposta dalla Francia'),
    ('francia', 'italia', 1797, 1814, "Repubblica Cisalpina, Repubblica Italiana e Regno d'Italia napoleonico"),
    ('francia', 'napoli', 1806, 1815, 'Regno di Napoli di Giuseppe Bonaparte e Gioacchino Murat'),
    ('francia', 'spagna', 1808, 1813, 'Spagna di Giuseppe Bonaparte, contestata dalla guerra d\'indipendenza'),
    ('francia', 'baviera', 1806, 1813, 'Confederazione del Reno, sotto la protezione di Napoleone'),
    ('francia', 'wurttemberg', 1806, 1813, 'Confederazione del Reno, sotto la protezione di Napoleone'),
    ('francia', 'sassonia', 1806, 1813, 'Confederazione del Reno, sotto la protezione di Napoleone'),
    ('francia', 'baden', 1806, 1813, 'Confederazione del Reno, sotto la protezione di Napoleone'),
    ('francia', 'pol', 1807, 1815, 'Ducato di Varsavia, Stato satellite'),
    # Asburgo dopo il Congresso di Vienna
    ('austria', 'toscana', 1815, 1859, 'Granducato degli Asburgo-Lorena, satellite dell\'Austria'),
    ('austria', 'modena', 1815, 1859, 'Ducato degli Asburgo-Este, satellite dell\'Austria'),
    ('austria', 'parma', 1815, 1847, 'Ducato di Maria Luigia d\'Asburgo'),
    # Impero russo
    ('russia', 'Bokhara Khanate', 1873, 1920, 'protettorato russo'),
    ('russia', 'Khiva Khanate', 1873, 1920, 'protettorato russo'),
    # Regno Unito
    ('regnounito', 'afg', 1879, 1919, 'politica estera sotto controllo britannico'),
    ('regnounito', 'brn', 1888, 1984, 'protettorato britannico'),
    ('regnounito', 'kwt', 1899, 1961, 'protettorato britannico'),
    ('regnounito', 'ton', 1900, 1970, 'protettorato britannico'),
    ('regnounito', 'irq', 1920, 1932, 'mandato britannico'),
    ('regnounito', 'jor', 1921, 1946, 'Transgiordania, mandato britannico'),
    # Stati Uniti
    ('usa', 'cub', 1902, 1934, 'protettorato (emendamento Platt)'),
    ('usa', 'pan', 1903, 1939, 'protettorato statunitense'),
    ('usa', 'nic', 1912, 1933, 'occupazione militare statunitense'),
    ('usa', 'hti', 1915, 1934, 'occupazione militare statunitense'),
    ('usa', 'dom', 1916, 1924, 'occupazione militare statunitense'),
    # Giappone
    ('giappone', 'corea', 1905, 1910, 'protettorato giapponese, poi annessione'),
    ('giappone', 'Manchuria', 1932, 1945, 'Manciukuò, Stato fantoccio giapponese'),
    ('giappone', 'mmr', 1943, 1945, 'Stato di Birmania, fantoccio giapponese'),
    ('giappone', 'phl', 1943, 1945, 'Seconda Repubblica filippina, fantoccio giapponese'),
    # Germania e Italia nella Seconda guerra mondiale
    ('sacroimpero', 'cze', 1939, 1945, 'Protettorato di Boemia e Moravia'),
    ('sacroimpero', 'svk', 1939, 1945, 'Repubblica slovacca, Stato fantoccio tedesco'),
    ('sacroimpero', 'francia', 1940, 1944, 'Francia di Vichy, governo collaborazionista'),
    ('sacroimpero', 'hrv', 1941, 1945, 'Stato indipendente di Croazia (con l\'Italia fino al 1943)'),
    ('sacroimpero', 'srb', 1941, 1944, 'Serbia di Nedić, governo collaborazionista'),
    ('sacroimpero', 'grecia', 1941, 1944, 'Stato ellenico, governo collaborazionista'),
    ('sacroimpero', 'nor', 1942, 1945, 'governo collaborazionista di Quisling'),
    ('sacroimpero', 'italia', 1943, 1945, 'Repubblica Sociale Italiana'),
    ('sacroimpero', 'hun', 1944, 1945, 'governo delle Croci frecciate di Szálasi'),
    ('italia', 'alb', 1939, 1943, 'Albania unita alla corona italiana'),
    ('italia', 'hrv', 1941, 1943, 'Stato indipendente di Croazia (con la Germania)'),
    ('italia', 'mne', 1941, 1943, 'governatorato italiano del Montenegro'),
    # Unione Sovietica: Stati satellite
    ('russia', 'mongoli', 1924, 1990, 'Repubblica popolare mongola, satellite sovietico'),
    ('russia', 'pol', 1945, 1989, 'Stato satellite del blocco sovietico'),
    ('russia', 'bgr', 1946, 1989, 'Stato satellite del blocco sovietico'),
    ('russia', 'alb', 1946, 1961, 'Stato satellite del blocco sovietico fino alla rottura del 1961'),
    ('russia', 'rou', 1947, 1989, 'Stato satellite del blocco sovietico'),
    ('russia', 'cecoslovacchia', 1948, 1989, 'Stato satellite del blocco sovietico'),
    ('russia', 'hun', 1949, 1989, 'Stato satellite del blocco sovietico'),
    ('russia', 'germaniaest', 1949, 1990, 'Stato satellite del blocco sovietico'),
    ('russia', 'afg', 1979, 1989, "governo sostenuto dall'occupazione sovietica"),
]

ENT = tabella_entita()
out = {}
mancano = []
for dom, dip, da, a, nota in L:
    for k in (dom, dip):
        if k not in ENT and k not in NOMI:
            mancano.append(k)
    out.setdefault(dom, {'relazioni': []})['relazioni'].append(
        {'con': dip, 'tipo': 'fantoccio', 'da': da, 'a': a, 'nota': nota, 'fonte': FONTE})
    out.setdefault(dip, {'relazioni': []})['relazioni'].append(
        {'con': dom, 'tipo': 'dipendenza', 'da': da, 'a': a, 'nota': nota, 'fonte': FONTE})
if mancano:
    print('ATTENZIONE, id o nomi sconosciuti:', sorted(set(mancano)))
tmp = OUT + '.tmp'
json.dump(out, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
os.replace(tmp, OUT)
print('relazioni:', len(L), 'x2; Stati:', len(out))
