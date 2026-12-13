# -*- coding: utf-8 -*-
"""Tabella delle entità (Stati) usate nei dati politici e collegamento ai codici
Correlates of War (COW) / Gleditsch-Ward (GW).

- I 28 Stati del sito mantengono il loro id (riferimenti/stati_del_sito.json).
- Gli altri paesi di oggi usano il codice ISO3 minuscolo.
- Gli Stati scomparsi usano un id descrittivo.
Gli alias sono i NAME esatti del dataset historical-basemaps.
"""
import json, os

RIF = '/mnt/project-files/atlante/riferimenti'
SITE = json.load(open(os.path.join(RIF, 'stati_del_sito.json'), encoding='utf-8'))
NOMI = json.load(open(os.path.join(RIF, 'nomi_confini.json'), encoding='utf-8'))['nomi']

# nomi moderni del dataset dei confini -> ISO3 (controllati a mano)
ISO_DA_NOME = {
 "Afghanistan": "afg", "Albania": "alb", "Algeria": "dza", "Andorra": "and", "Angola": "ago",
 "Antigua and Barbuda": "atg", "Argentina": "arg", "Armenia": "arm", "Australia": "aus",
 "Azerbaijan": "aze", "Bahamas": "bhs", "Bangladesh": "bgd", "Barbados": "brb", "Belgium": "bel",
 "Belize": "blz", "Benin": "ben", "Bhutan": "btn", "Bolivia": "bol", "Bosnia and Herzegovina": "bih",
 "Bosnia-Herzegovina": "bih", "Botswana": "bwa", "Brunei": "brn", "Bulgaria": "bgr",
 "Burkina Faso": "bfa", "Burundi": "bdi", "Cameroon": "cmr", "Canada": "can",
 "Central African Republic": "caf", "Chad": "tcd", "Chile": "chl", "Colombia": "col", "Congo": "cog",
 "Costa Rica": "cri", "Croatia": "hrv", "Cuba": "cub", "Cyprus": "cyp", "Czech Republic": "cze",
 "Denmark": "dnk", "Djibouti": "dji", "Dominica": "dma", "Dominican Republic": "dom", "Ecuador": "ecu",
 "El Salvador": "slv", "Equatorial Guinea": "gnq", "Eritrea": "eri", "Estonia": "est",
 "Ethiopia": "eth", "Abyssinia": "eth", "Fiji": "fji", "Finland": "fin", "Gabon": "gab",
 "Gambia, The": "gmb", "Gambia": "gmb", "Georgia": "geo", "Ghana": "gha", "Grenada": "grd",
 "Guatemala": "gtm", "Guinea": "gin", "Guinea-Bissau": "gnb", "Guyana": "guy", "Haiti": "hti",
 "Honduras": "hnd", "Hungary": "hun", "Iceland": "isl", "Indonesia": "idn", "Iraq": "irq",
 "Ireland": "irl", "Israel": "isr", "Ivory Coast": "civ", "Jamaica": "jam", "Jordan": "jor",
 "Kazakhstan": "kaz", "Kenya": "ken", "Korea, Democratic People's Republic of": "prk",
 "Korea, Republic of": "kor", "Kuwait": "kwt", "Kyrgyzstan": "kgz", "Laos": "lao", "Latvia": "lva",
 "Lebanon": "lbn", "Lesotho": "lso", "Liberia": "lbr", "Libya": "lby", "Liechtenstein": "lie",
 "Lithuania": "ltu", "Luxembourg": "lux", "Macedonia": "mkd", "Madagascar": "mdg", "Malawi": "mwi",
 "Malaysia": "mys", "Malta": "mlt", "Mauritania": "mrt", "Mexico": "mex", "Moldova": "mda",
 "Montenegro": "mne", "Morocco": "mar", "Mozambique": "moz", "Namibia": "nam", "Nepal": "npl",
 "New Zealand": "nzl", "Nicaragua": "nic", "Niger": "ner", "Nigeria": "nga", "Norway": "nor",
 "Oman": "omn", "Pakistan": "pak", "Panama": "pan", "Papua New Guinea": "png", "Paraguay": "pry",
 "Peru": "per", "Philippines": "phl", "Poland": "pol", "Qatar": "qat", "Romania": "rou",
 "Rwanda": "rwa", "Saint Kitts and Nevis": "kna", "Saint Lucia": "lca",
 "Saint Vincent and the Grenadines": "vct", "Samoa": "wsm", "Saudi Arabia": "sau", "Senegal": "sen",
 "Serbia": "srb", "Sierra Leone": "sle", "Slovakia": "svk", "Slovenia": "svn", "Somalia": "som",
 "South Africa": "zaf", "Union of South Africa": "zaf", "South Sudan": "ssd", "Sri Lanka": "lka",
 "Ceylon": "lka", "Sudan": "sdn", "Suriname": "sur", "Swaziland": "swz", "Sweden": "swe",
 "Switzerland": "che", "Swiss Confederation": "che", "Syria": "syr", "Taiwan": "twn",
 "Tajikistan": "tjk", "Tanzania, United Republic of": "tza", "Thailand": "tha", "Siam": "tha",
 "Rattanakosin Kingdom": "tha", "Togo": "tgo", "Tonga": "ton", "Trinidad": "tto", "Tunisia": "tun",
 "Turkmenistan": "tkm", "Uganda": "uga", "Ukraine": "ukr", "United Arab Emirates": "are",
 "Uruguay": "ury", "Uzbekistan": "uzb", "Venezuela": "ven", "Vietnam": "vnm", "Yemen": "yem",
 "Zaire": "cod", "Zambia": "zmb", "Zimbabwe": "zwe", "Burma": "mmr", "Byelarus": "blr",
 "San Marino": "smr", "Liberia ": "lbr", "Arabia (Nejd)": "sau", "Nejd": "sau", "Hejaz": "hejaz",
 "Kingdom of Hawaii": "hawaii", "Albania ": "alb",
}

# Stati scomparsi del periodo COW: id -> (nome italiano, alias nel dataset dei confini)
STORICI = {
 "hannover": ("Regno di Hannover", ["Hanover"]),
 "baviera": ("Regno di Baviera", ["Bavaria"]),
 "baden": ("Granducato di Baden", ["Baden"]),
 "sassonia": ("Regno di Sassonia", ["Saxony"]),
 "wurttemberg": ("Regno di Württemberg", ["Württemberg"]),
 "assia_kassel": ("Assia-Kassel (Elettorato d'Assia)", ["Electoral Hesse"]),
 "assia_darmstadt": ("Granducato d'Assia", ["Grand Duchy of Hesse"]),
 "meclemburgo": ("Granducato di Meclemburgo-Schwerin", ["Mecklenburg-Schwerin"]),
 "statopontificio": ("Stato Pontificio", ["Papal States"]),
 "napoli": ("Regno di Napoli / delle Due Sicilie", ["Kingdom of the Two Sicilies", "Naples"]),
 "modena": ("Ducato di Modena e Reggio", ["Modena"]),
 "parma": ("Ducato di Parma e Piacenza", ["Parma"]),
 "toscana": ("Granducato di Toscana (e Repubblica di Firenze)", ["Tuscany", "Florence"]),
 "cecoslovacchia": ("Cecoslovacchia", ["Czechoslovakia"]),
 "jugoslavia": ("Jugoslavia", ["Yugoslavia"]),
 "germaniaest": ("Germania Est (Repubblica Democratica Tedesca)", ["East Germany"]),
 "zanzibar": ("Sultanato di Zanzibar", ["Sultanate of Zanzibar", "Sultinate of Zanzibar", "Zanzibar"]),
 "corea": ("Corea (regni storici, Joseon, Impero coreano)", ["Korea"]),
 "yemensud": ("Yemen del Sud", []),
 "vietnamsud": ("Vietnam del Sud", []),
 "hejaz": ("Regno dell'Hegiaz", ["Hejaz"]),
 "hawaii": ("Regno delle Hawaii", ["Kingdom of Hawaii"]),
 "granclombia": ("Grande Colombia", []),
 "centroamerica": ("Province Unite dell'America Centrale", []),
 "transvaal": ("Repubblica del Transvaal (Sudafricana)", ["Transvaal"]),
 "orange": ("Stato Libero dell'Orange", ["Orange Free State"]),
 "tibet": ("Tibet", ["Tibet"]),
}

SITE_IDS = {s['id'] for s in SITE}

# codice COW/GW -> lista di (dal, al, id)
CCODE = {
 2: "usa", 20: "can", 31: "bhs", 40: "cub", 41: "hti", 42: "dom", 51: "jam", 52: "tto", 53: "brb",
 54: "dma", 55: "grd", 56: "lca", 57: "vct", 58: "atg", 60: "kna", 70: "mex", 80: "blz", 89: "centroamerica",
 90: "gtm", 91: "hnd", 92: "slv", 93: "nic", 94: "cri", 95: "pan", 99: "granclombia", 100: "col",
 101: "ven", 110: "guy", 115: "sur", 130: "ecu", 135: "per", 140: "brasile", 145: "bol", 150: "pry",
 155: "chl", 160: "arg", 165: "ury", 200: "regnounito", 205: "irl", 210: "olanda", 211: "bel",
 212: "lux", 220: "francia", 221: "mco", 223: "lie", 225: "che", 230: "spagna", 232: "and",
 235: "portogallo", 240: "hannover", 245: "baviera", 255: "sacroimpero", 260: "sacroimpero",
 265: "germaniaest", 267: "baden", 269: "sassonia", 271: "wurttemberg", 273: "assia_kassel",
 275: "assia_darmstadt", 280: "meclemburgo", 290: "pol", 300: "austria", 305: "austria", 310: "hun",
 315: "cecoslovacchia", 316: "cze", 317: "svk", 324: "venezia", 325: "italia", 327: "statopontificio",
 329: "napoli", 331: "smr", 332: "modena", 335: "parma", 337: "toscana", 338: "mlt", 339: "alb",
 340: "srb", 341: "mne", 343: "mkd", 344: "hrv",
 345: [(None, 1918, "srb"), (1918, 2006, "jugoslavia"), (2006, None, "srb")],
 346: "bih", 347: "xkx", 349: "svn", 350: "grecia", 352: "cyp", 355: "bgr", 359: "mda", 360: "rou",
 365: "russia", 366: "est", 367: "lva", 368: "ltu", 369: "ukr", 370: "blr", 371: "arm", 372: "geo",
 373: "aze", 375: "fin", 380: "swe", 385: "nor", 390: "dnk", 395: "isl", 402: "cpv", 403: "stp",
 404: "gnb", 411: "gnq", 420: "gmb", 432: "mali", 433: "sen", 434: "ben", 435: "mrt", 436: "ner",
 437: "civ", 438: "gin", 439: "bfa", 450: "lbr", 451: "sle", 452: "gha", 461: "tgo", 471: "cmr",
 475: "nga", 481: "gab", 482: "caf", 483: "tcd", 484: "cog", 490: "cod", 500: "uga", 501: "ken",
 510: "tza", 511: "zanzibar", 516: "bdi", 517: "rwa", 520: "som", 522: "dji", 530: "eth", 531: "eri",
 540: "ago", 541: "moz", 551: "zmb", 552: "zwe", 553: "mwi", 560: "zaf", 563: "transvaal",
 564: "orange", 565: "nam", 570: "lso", 571: "bwa", 572: "swz", 580: "mdg", 581: "com", 590: "mus",
 591: "syc", 600: "mar", 615: "dza", 616: "tun", 620: "lby", 625: "sdn", 626: "ssd", 630: "persia",
 640: "ottomano", 645: "irq", 651: "egitto", 652: "syr", 660: "lbn", 663: "jor", 666: "isr",
 670: "sau", 678: "yem", 679: "yem", 680: "yemensud", 690: "kwt", 692: "bhr", 694: "qat", 696: "are",
 698: "omn", 700: "afg", 701: "tkm", 702: "tjk", 703: "kgz", 704: "uzb", 705: "kaz", 710: "cina",
 711: "tibet", 712: "mongoli", 713: "twn", 730: "corea", 731: "prk", 732: "kor", 740: "giappone",
 750: "india", 760: "btn", 770: "pak", 771: "bgd", 775: "mmr", 780: "lka", 781: "mdv", 790: "npl",
 800: "tha", 811: "khmer", 812: "lao", 815: "vnm", 816: "vnm", 817: "vietnamsud", 820: "mys",
 830: "sgp", 835: "brn", 840: "phl", 850: "idn", 860: "tls", 900: "aus", 910: "png", 920: "nzl",
 935: "vut", 940: "slb", 946: "kir", 947: "tuv", 950: "fji", 955: "ton", 970: "nru", 983: "mhl",
 986: "plw", 987: "fsm", 990: "wsm",
}


def id_da_ccode(cc, anno=None):
    """Restituisce l'id dell'entità per un codice COW/GW (eventualmente dipendente dall'anno)."""
    if cc is None:
        return None
    v = CCODE.get(int(cc))
    if v is None:
        return None
    if isinstance(v, str):
        return v
    for a, b, i in v:
        if (a is None or anno is None or anno >= a) and (b is None or anno is None or anno < b):
            return i
    return v[-1][2]


# Nomi italiani dei paesi di oggi (per l'id ISO3)
NOME_ISO = {
 "afg": "Afghanistan", "alb": "Albania", "dza": "Algeria", "and": "Andorra", "ago": "Angola",
 "atg": "Antigua e Barbuda", "arg": "Argentina", "arm": "Armenia", "aus": "Australia",
 "aze": "Azerbaigian", "bhs": "Bahamas", "bhr": "Bahrein", "bgd": "Bangladesh", "brb": "Barbados",
 "bel": "Belgio", "blz": "Belize", "ben": "Benin", "btn": "Bhutan", "blr": "Bielorussia",
 "bol": "Bolivia", "bih": "Bosnia ed Erzegovina", "bwa": "Botswana", "brn": "Brunei",
 "bgr": "Bulgaria", "bfa": "Burkina Faso", "bdi": "Burundi", "cmr": "Camerun", "can": "Canada",
 "cpv": "Capo Verde", "caf": "Repubblica Centrafricana", "tcd": "Ciad", "chl": "Cile",
 "cyp": "Cipro", "col": "Colombia", "com": "Comore", "cog": "Congo-Brazzaville",
 "cod": "Repubblica Democratica del Congo", "prk": "Corea del Nord", "kor": "Corea del Sud",
 "civ": "Costa d'Avorio", "cri": "Costa Rica", "hrv": "Croazia", "cub": "Cuba", "dnk": "Danimarca",
 "dma": "Dominica", "ecu": "Ecuador", "slv": "El Salvador", "are": "Emirati Arabi Uniti",
 "eri": "Eritrea", "est": "Estonia", "swz": "Eswatini (Swaziland)", "eth": "Etiopia",
 "fji": "Figi", "phl": "Filippine", "fin": "Finlandia", "gab": "Gabon", "gmb": "Gambia",
 "geo": "Georgia", "gha": "Ghana", "jam": "Giamaica", "dji": "Gibuti", "jor": "Giordania",
 "grd": "Grenada", "gtm": "Guatemala", "gin": "Guinea", "gnb": "Guinea-Bissau",
 "gnq": "Guinea Equatoriale", "guy": "Guyana", "hti": "Haiti", "hnd": "Honduras",
 "idn": "Indonesia", "irq": "Iraq", "irl": "Irlanda", "isl": "Islanda", "isr": "Israele",
 "kaz": "Kazakistan", "ken": "Kenya", "kgz": "Kirghizistan", "kir": "Kiribati", "xkx": "Kosovo",
 "kwt": "Kuwait", "lao": "Laos", "lso": "Lesotho", "lva": "Lettonia", "lbn": "Libano",
 "lbr": "Liberia", "lby": "Libia", "lie": "Liechtenstein", "ltu": "Lituania", "lux": "Lussemburgo",
 "mkd": "Macedonia del Nord", "mdg": "Madagascar", "mwi": "Malawi", "mys": "Malaysia",
 "mdv": "Maldive", "mlt": "Malta", "mar": "Marocco", "mhl": "Isole Marshall", "mrt": "Mauritania",
 "mus": "Mauritius", "mex": "Messico", "fsm": "Micronesia", "mda": "Moldavia", "mco": "Monaco",
 "mne": "Montenegro", "moz": "Mozambico", "mmr": "Myanmar (Birmania)", "nam": "Namibia",
 "nru": "Nauru", "npl": "Nepal", "nic": "Nicaragua", "ner": "Niger", "nga": "Nigeria",
 "nor": "Norvegia", "nzl": "Nuova Zelanda", "omn": "Oman", "pak": "Pakistan", "plw": "Palau",
 "pan": "Panama", "png": "Papua Nuova Guinea", "pry": "Paraguay", "per": "Perù", "pol": "Polonia",
 "qat": "Qatar", "cze": "Repubblica Ceca", "dom": "Repubblica Dominicana", "rou": "Romania",
 "rwa": "Ruanda", "kna": "Saint Kitts e Nevis", "lca": "Santa Lucia",
 "vct": "Saint Vincent e Grenadine", "wsm": "Samoa", "smr": "San Marino",
 "stp": "São Tomé e Príncipe", "sau": "Arabia Saudita", "sen": "Senegal", "srb": "Serbia",
 "syc": "Seychelles", "sle": "Sierra Leone", "sgp": "Singapore", "syr": "Siria", "svk": "Slovacchia",
 "svn": "Slovenia", "som": "Somalia", "lka": "Sri Lanka", "zaf": "Sudafrica", "sdn": "Sudan",
 "ssd": "Sudan del Sud", "sur": "Suriname", "swe": "Svezia", "che": "Svizzera", "tjk": "Tagikistan",
 "twn": "Taiwan", "tza": "Tanzania", "tha": "Thailandia", "tls": "Timor Est", "tgo": "Togo",
 "ton": "Tonga", "tto": "Trinidad e Tobago", "tun": "Tunisia", "tkm": "Turkmenistan",
 "tuv": "Tuvalu", "ukr": "Ucraina", "uga": "Uganda", "hun": "Ungheria", "ury": "Uruguay",
 "uzb": "Uzbekistan", "vut": "Vanuatu", "ven": "Venezuela", "vnm": "Vietnam", "yem": "Yemen",
 "zmb": "Zambia", "zwe": "Zimbabwe", "slb": "Isole Salomone",
}


def tabella_entita():
    """Dizionario id -> {id, nome, alias} per tutte le entità note in questo modulo."""
    ent = {}
    for s in SITE:
        ent[s['id']] = {'id': s['id'], 'nome': s['nome'], 'alias': list(s['alias']),
                        'fondazione_sito': s.get('fondazione'), 'fine_sito': s.get('fine')}
    for nome, iso in ISO_DA_NOME.items():
        nome = nome.strip()
        if iso in SITE_IDS:
            continue
        if iso in STORICI:
            continue
        e = ent.setdefault(iso, {'id': iso, 'nome': NOME_ISO.get(iso, nome), 'alias': []})
        if nome in NOMI and nome not in e['alias']:
            e['alias'].append(nome)
    for i, (nome, al) in STORICI.items():
        ent[i] = {'id': i, 'nome': nome, 'alias': [a for a in al if a in NOMI]}
    for iso, nome in NOME_ISO.items():
        ent.setdefault(iso, {'id': iso, 'nome': nome, 'alias': []})
    return ent
