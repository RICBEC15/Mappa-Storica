# -*- coding: utf-8 -*-
"""Personaggi importanti per Stato e epoca da Pantheon 2025 (Yu et al., MIT/Datawheel, CC BY 4.0).
Ogni persona è assegnata allo Stato (NAME di historical-basemaps) che conteneva il suo luogo di
nascita nell'istantanea dei confini più vicina (precedente) ai suoi anni di attività.
Output: JSON {NAME: [persone]} con nomi in italiano dove possibile."""
import json, re, glob, sys, os
import numpy as np, pandas as pd
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

SITO = os.environ.get('SITO_DATA', '/home/claude/work/sito_data')
PANTHEON = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/pantheon.pkl'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/work/persone_per_nome.json'

RUOLI = {
 'POLITICIAN': 'politico', 'MILITARY PERSONNEL': 'militare', 'RELIGIOUS FIGURE': 'figura religiosa',
 'WRITER': 'scrittore', 'PHILOSOPHER': 'filosofo', 'NOBLEMAN': 'nobile', 'COMPANION': 'consorte o compagno di un sovrano',
 'EXPLORER': 'esploratore', 'PHYSICIST': 'fisico', 'CHEMIST': 'chimico', 'BIOLOGIST': 'biologo',
 'MATHEMATICIAN': 'matematico', 'ASTRONOMER': 'astronomo', 'PHYSICIAN': 'medico', 'INVENTOR': 'inventore',
 'ENGINEER': 'ingegnere', 'COMPUTER SCIENTIST': 'informatico', 'ECONOMIST': 'economista',
 'PSYCHOLOGIST': 'psicologo', 'PAINTER': 'pittore', 'SCULPTOR': 'scultore', 'ARCHITECT': 'architetto',
 'COMPOSER': 'compositore', 'MUSICIAN': 'musicista', 'SINGER': 'cantante', 'SOCIAL ACTIVIST': 'attivista',
 'BUSINESSPERSON': 'imprenditore', 'HISTORIAN': 'storico', 'EXTREMIST': 'estremista o rivoluzionario',
 'JOURNALIST': 'giornalista', 'LAWYER': 'giurista', 'DIPLOMAT': 'diplomatico', 'JUDGE': 'giudice',
 'ASTRONAUT': 'astronauta', 'PILOT': 'aviatore', 'PIRATE': 'pirata', 'FILM DIRECTOR': 'regista',
 'LINGUIST': 'linguista', 'ARCHAEOLOGIST': 'archeologo', 'ANTHROPOLOGIST': 'antropologo',
 'GEOLOGIST': 'geologo', 'GEOGRAPHER': 'geografo', 'SOCIOLOGIST': 'sociologo', 'POLITICAL SCIENTIST': 'politologo',
 'ARTIST': 'artista', 'PHOTOGRAPHER': 'fotografo', 'CONDUCTOR': 'direttore d\'orchestra', 'STATISTICIAN': 'statistico',
 'PUBLIC WORKER': 'funzionario', 'MOUNTAINEER': 'alpinista', 'COMIC ARTIST': 'fumettista', 'DESIGNER': 'designer',
}

NOMI_IT = {'Louis': 'Luigi', 'Charles': 'Carlo', 'Henry': 'Enrico', 'Philip': 'Filippo', 'Frederick': 'Federico',
 'William': 'Guglielmo', 'John': 'Giovanni', 'James': 'Giacomo', 'George': 'Giorgio', 'Edward': 'Edoardo',
 'Francis': 'Francesco', 'Joseph': 'Giuseppe', 'Peter': 'Pietro', 'Paul': 'Paolo', 'Catherine': 'Caterina',
 'Elizabeth': 'Elisabetta', 'Mary': 'Maria', 'Anne': 'Anna', 'Victoria': 'Vittoria', 'Alexander': 'Alessandro',
 'Nicholas': 'Nicola', 'Ferdinand': 'Ferdinando', 'Leopold': 'Leopoldo', 'Otto': 'Ottone', 'Conrad': 'Corrado',
 'Rudolf': 'Rodolfo', 'Rudolph': 'Rodolfo', 'Maximilian': 'Massimiliano', 'Gustav': 'Gustavo', 'Gustavus': 'Gustavo',
 'Christian': 'Cristiano', 'Michael': 'Michele', 'Constantine': 'Costantino', 'Justinian': 'Giustiniano',
 'Theodosius': 'Teodosio', 'Basil': 'Basilio', 'Leo': 'Leone', 'Gregory': 'Gregorio', 'Innocent': 'Innocenzo',
 'Clement': 'Clemente', 'Pius': 'Pio', 'Urban': 'Urbano', 'Boniface': 'Bonifacio', 'Benedict': 'Benedetto',
 'Sixtus': 'Sisto', 'Julius': 'Giulio', 'Alexius': 'Alessio', 'Andronikos': 'Andronico', 'Manuel': 'Manuele',
 'Isaac': 'Isacco', 'Romanos': 'Romano', 'Stephen': 'Stefano', 'Matthias': 'Mattia', 'Sigismund': 'Sigismondo',
 'Wenceslaus': 'Venceslao', 'Casimir': 'Casimiro', 'Vladislaus': 'Ladislao', 'Ladislaus': 'Ladislao',
 'Albert': 'Alberto', 'Robert': 'Roberto', 'Richard': 'Riccardo', 'Hugh': 'Ugo', 'Lothair': 'Lotario',
 'Pepin': 'Pipino', 'Clovis': 'Clodoveo', 'Charlemagne': 'Carlo Magno', 'Margaret': 'Margherita',
 'Eleanor': 'Eleonora', 'Isabella': 'Isabella', 'Joan': 'Giovanna', 'Matilda': 'Matilde', 'Ivan': 'Ivan',
 'Alfonso': 'Alfonso', 'Sancho': 'Sancho', 'Afonso': 'Alfonso', 'Pedro': 'Pietro', 'Joanna': 'Giovanna',
 'Augustus': 'Augusto', 'Hadrian': 'Adriano', 'Trajan': 'Traiano', 'Mark': 'Marco', 'Anthony': 'Antonio',
 'Antony': 'Antonio', 'Cyrus': 'Ciro', 'Darius': 'Dario', 'Xerxes': 'Serse', 'Artaxerxes': 'Artaserse',
 'Ptolemy': 'Tolomeo', 'Cleopatra': 'Cleopatra', 'Seleucus': 'Seleuco', 'Antiochus': 'Antioco', 'Herod': 'Erode',
 'Simeon': 'Simeone', 'Boris': 'Boris', 'Valdemar': 'Valdemaro', 'Olaf': 'Olaf', 'Harald': 'Aroldo', 'Magnus': 'Magnus',
 'Eric': 'Erik', 'Haakon': 'Haakon', 'Canute': 'Canuto', 'Cnut': 'Canuto', 'Theodoric': 'Teodorico', 'Alaric': 'Alarico',
 'Attila': 'Attila', 'Gaiseric': 'Genserico', 'Odoacer': 'Odoacre', 'Frederick William': 'Federico Guglielmo',
 'Francis Joseph': 'Francesco Giuseppe', 'Franz Joseph': 'Francesco Giuseppe', 'Victor Emmanuel': 'Vittorio Emanuele',
 'Charles Albert': 'Carlo Alberto', 'Umberto': 'Umberto', 'Amadeus': 'Amedeo', 'Emmanuel Philibert': 'Emanuele Filiberto'}
LUOGHI_IT = {'France': 'Francia', 'England': 'Inghilterra', 'Spain': 'Spagna', 'Portugal': 'Portogallo',
 'Sweden': 'Svezia', 'Denmark': 'Danimarca', 'Norway': 'Norvegia', 'Scotland': 'Scozia', 'Russia': 'Russia',
 'Prussia': 'Prussia', 'Austria': 'Austria', 'Hungary': 'Ungheria', 'Bohemia': 'Boemia', 'Poland': 'Polonia',
 'Castile': 'Castiglia', 'Aragon': 'Aragona', 'Navarre': 'Navarra', 'Naples': 'Napoli', 'Sicily': 'Sicilia',
 'Sardinia': 'Sardegna', 'Savoy': 'Savoia', 'Bavaria': 'Baviera', 'Saxony': 'Sassonia', 'Brandenburg': 'Brandeburgo',
 'the Netherlands': 'Paesi Bassi', 'Belgium': 'Belgio', 'Greece': 'Grecia', 'Italy': 'Italia', 'Germany': 'Germania',
 'Jerusalem': 'Gerusalemme', 'Cyprus': 'Cipro', 'Croatia': 'Croazia', 'Wallachia': 'Valacchia', 'Lithuania': 'Lituania',
 'Moscow': 'Mosca', 'Burgundy': 'Borgogna', 'Brittany': 'Bretagna', 'Aquitaine': 'Aquitania', 'Normandy': 'Normandia',
 'Anjou': 'Angiò', 'Lorraine': 'Lorena', 'Flanders': 'Fiandre', 'Holland': 'Olanda', 'Milan': 'Milano',
 'Mantua': 'Mantova', 'Florence': 'Firenze', 'Tuscany': 'Toscana', 'Wales': 'Galles', 'Ireland': 'Irlanda',
 'the Franks': 'dei Franchi', 'the Lombards': 'dei Longobardi', 'the Visigoths': 'dei Visigoti',
 'the Ostrogoths': 'degli Ostrogoti', 'the Vandals': 'dei Vandali', 'the United Kingdom': 'del Regno Unito',
 'Great Britain': 'di Gran Bretagna', 'Egypt': 'Egitto', 'Macedon': 'Macedonia', 'Pontus': 'Ponto',
 'Judea': 'Giudea', 'Assyria': 'Assiria', 'Babylon': 'Babilonia', 'Mexico': 'Messico', 'Brazil': 'Brasile',
 'Montenegro': 'Montenegro', 'Serbia': 'Serbia', 'Bulgaria': 'Bulgaria', 'Romania': 'Romania', 'Georgia': 'Georgia',
 'Armenia': 'Armenia', 'Hanover': 'Hannover', 'Württemberg': 'Württemberg', 'Württemberg ': 'Württemberg',
 'Leinster': 'Leinster', 'Kiev': 'Kiev', 'Vladimir': 'Vladimir', 'Tver': 'Tver', 'Novgorod': 'Novgorod'}
EPITETI = {'the Great': 'il Grande', 'the Bold': "l'Ardito", 'the Fair': 'il Bello', 'the Pious': 'il Pio',
 'the Younger': 'il Giovane', 'the Elder': 'il Vecchio', 'the Conqueror': 'il Conquistatore',
 'the Magnificent': 'il Magnifico', 'the Wise': 'il Saggio', 'the Lionheart': 'Cuor di Leone', 'the Bald': 'il Calvo',
 'the Fat': 'il Grosso', 'the Simple': 'il Semplice', 'the Terrible': 'il Terribile', 'the Confessor': 'il Confessore',
 'the Short': 'il Breve', 'the Saint': 'il Santo', 'the Navigator': 'il Navigatore', 'the Catholic': 'il Cattolico',
 'the Hammer': 'Martello', 'the Unready': "l'Impreparato", 'the Lame': 'lo Zoppo', 'the Mad': 'il Folle',
 'the Well-Beloved': "il Beneamato", 'the Just': 'il Giusto', 'the Red': 'il Rosso', 'the Black': 'il Nero'}

SPECIALI = {'Saint Peter': 'San Pietro', 'Paul the Apostle': 'San Paolo', 'Andrew the Apostle': "Sant'Andrea",
 'Thomas Aquinas': "Tommaso d'Aquino", 'Francis of Assisi': "Francesco d'Assisi", 'Joan of Arc': "Giovanna d'Arco",
 'Raphael': 'Raffaello Sanzio', 'Titian': 'Tiziano', 'Petrarch': 'Francesco Petrarca', 'Boccaccio': 'Giovanni Boccaccio',
 'Pompey': 'Pompeo', 'Ovid': 'Ovidio', 'Virgil': 'Virgilio', 'Horace': 'Orazio', 'Livy': 'Tito Livio',
 'Cicero': 'Cicerone', 'Mark Antony': 'Marco Antonio', 'Augustus': 'Augusto', 'Tiberius': 'Tiberio',
 'Caligula': 'Caligola', 'Claudius': 'Claudio', 'Nero': 'Nerone', 'Vespasian': 'Vespasiano', 'Titus': 'Tito',
 'Domitian': 'Domiziano', 'Trajan': 'Traiano', 'Hadrian': 'Adriano', 'Antoninus Pius': 'Antonino Pio',
 'Marcus Aurelius': 'Marco Aurelio', 'Commodus': 'Commodo', 'Septimius Severus': 'Settimio Severo',
 'Diocletian': 'Diocleziano', 'Constantine the Great': 'Costantino il Grande', 'Julian (emperor)': "Giuliano l'Apostata",
 'Julius Caesar': 'Giulio Cesare', 'Brutus the Younger': 'Marco Giunio Bruto', 'Crassus': 'Marco Licinio Crasso',
 'Sulla': 'Silla', 'Gaius Marius': 'Gaio Mario', 'Cato the Elder': 'Catone il Censore', 'Seneca the Younger': 'Seneca',
 'Pliny the Elder': 'Plinio il Vecchio', 'Pliny the Younger': 'Plinio il Giovane', 'Tacitus': 'Tacito',
 'Suetonius': 'Svetonio', 'Lucretius': 'Lucrezio', 'Catullus': 'Catullo', 'Scipio Africanus': "Scipione l'Africano",
 'Hannibal': 'Annibale', 'Hamilcar Barca': 'Amilcare Barca', 'Spartacus': 'Spartaco', 'Vercingetorix': 'Vercingetorige',
 'Plato': 'Platone', 'Aristotle': 'Aristotele', 'Socrates': 'Socrate', 'Homer': 'Omero', 'Herodotus': 'Erodoto',
 'Thucydides': 'Tucidide', 'Pericles': 'Pericle', 'Alexander the Great': 'Alessandro Magno', 'Archimedes': 'Archimede',
 'Euclid': 'Euclide', 'Pythagoras': 'Pitagora', 'Hippocrates': 'Ippocrate', 'Sophocles': 'Sofocle',
 'Euripides': 'Euripide', 'Aeschylus': 'Eschilo', 'Aristophanes': 'Aristofane', 'Demosthenes': 'Demostene',
 'Leonidas I': 'Leonida I', 'Themistocles': 'Temistocle', 'Solon': 'Solone', 'Diogenes': 'Diogene di Sinope',
 'Epicurus': 'Epicuro', 'Heraclitus': 'Eraclito', 'Democritus': 'Democrito', 'Thales of Miletus': 'Talete',
 'Ptolemy': 'Claudio Tolomeo', 'Galen': 'Galeno', 'Xenophon': 'Senofonte', 'Plutarch': 'Plutarco',
 'Genghis Khan': 'Gengis Khan', 'Timur': 'Tamerlano', 'Saladin': 'Saladino', 'Muhammad': 'Maometto',
 'Jesus': 'Gesù', 'Moses': 'Mosè', 'Abraham': 'Abramo', 'David': 'Davide', 'Solomon': 'Salomone',
 'Confucius': 'Confucio', 'Gautama Buddha': 'Buddha (Siddharta Gautama)', 'Christopher Columbus': 'Cristoforo Colombo',
 'Ferdinand Magellan': 'Ferdinando Magellano', 'Martin Luther': 'Martin Lutero', 'John Calvin': 'Giovanni Calvino',
 'Nicolaus Copernicus': 'Niccolò Copernico', 'Napoleon': 'Napoleone Bonaparte', 'Napoleon III': 'Napoleone III',
 'Peter the Great': 'Pietro il Grande', 'Catherine the Great': 'Caterina la Grande', 'Frederick the Great': 'Federico il Grande',
 'Ivan the Terrible': 'Ivan il Terribile', 'Suleiman the Magnificent': 'Solimano il Magnifico',
 'Mehmed the Conqueror': 'Maometto II il Conquistatore', 'William the Conqueror': 'Guglielmo il Conquistatore',
 'Queen Victoria': 'Regina Vittoria', 'Mary, Queen of Scots': 'Maria Stuarda', 'Anne Boleyn': 'Anna Bolena',
 'Marie Antoinette': 'Maria Antonietta', 'Maria Theresa': "Maria Teresa d'Austria", 'Joseph Stalin': 'Iosif Stalin',
 'Leon Trotsky': 'Lev Trockij', 'Charlemagne': 'Carlo Magno', 'Pepin the Short': 'Pipino il Breve',
 'Charles Martel': 'Carlo Martello', 'Clovis I': 'Clodoveo I', 'Attila': 'Attila', 'Theodoric the Great': 'Teodorico il Grande',
 'Odoacer': 'Odoacre', 'Alaric I': 'Alarico I', 'Gaiseric': 'Genserico', 'Cleopatra': 'Cleopatra VII',
 'Nefertiti': 'Nefertiti', 'Tutankhamun': 'Tutankhamon', 'Ramesses II': 'Ramses II', 'Akhenaten': 'Akhenaton',
 'Cyrus the Great': 'Ciro il Grande', 'Darius the Great': 'Dario I il Grande', 'Xerxes I': 'Serse I',
 'Hammurabi': 'Hammurabi', 'Nebuchadnezzar II': 'Nabucodonosor II', 'Sargon of Akkad': 'Sargon di Akkad',
 'Ashurbanipal': 'Assurbanipal', 'Qin Shi Huang': 'Qin Shi Huang', 'Michelangelo': 'Michelangelo Buonarroti',
 'Leonardo da Vinci': 'Leonardo da Vinci', 'Lorenzo de\' Medici': 'Lorenzo de\' Medici',
 'Avicenna': 'Avicenna', 'Averroes': 'Averroè', 'Maimonides': 'Mosè Maimonide', 'Augustine of Hippo': "Sant'Agostino d'Ippona",
 'Ambrose': "Sant'Ambrogio", 'Jerome': 'San Girolamo', 'Benedict of Nursia': 'San Benedetto da Norcia',
 'Ignatius of Loyola': 'Ignazio di Loyola', 'Anthony of Padua': "Sant'Antonio di Padova", 'Saint Patrick': 'San Patrizio',
 'Saint Nicholas': 'San Nicola', 'John the Baptist': 'Giovanni Battista', 'Mary Magdalene': 'Maria Maddalena',
 'Virgin Mary': 'Maria (madre di Gesù)', 'Judas Iscariot': 'Giuda Iscariota', 'Pontius Pilate': 'Ponzio Pilato',
 'Herod the Great': 'Erode il Grande', 'Constantine XI Palaiologos': 'Costantino XI Paleologo',
 'Justinian I': 'Giustiniano I', 'Theodora (wife of Justinian I)': 'Teodora', 'Belisarius': 'Belisario',
 'Richard the Lionheart': 'Riccardo Cuor di Leone', 'Frederick Barbarossa': 'Federico Barbarossa',
 'Isaac Newton': 'Isaac Newton', 'Galileo Galilei': 'Galileo Galilei'}

ROMANI = r'(?:[IVXLC]+)'


def nome_italiano(n):
    if not isinstance(n, str):
        return n
    if n in SPECIALI:
        return SPECIALI[n]
    s = n
    s = re.sub(r', Holy Roman Emperor$', ', imperatore del Sacro Romano Impero', s)
    s = re.sub(r', Duke of (.+)$', r', duca di \1', s)
    s = re.sub(r', Prince of (.+)$', r', principe di \1', s)
    s = re.sub(r', Count of (.+)$', r', conte di \1', s)
    s = re.sub(r'^Queen (.+)$', r'Regina \1', s)
    s = re.sub(r'^King (.+)$', r'Re \1', s)
    m = re.match(r'^Pope (\w+(?: \w+)?) (' + ROMANI + r')$', s)
    if m:
        return f"Papa {NOMI_IT.get(m.group(1), m.group(1))} {m.group(2)}"
    m = re.match(r'^Saint (.+)$', s)
    if m:
        s = m.group(1); pref = 'San '
        if s.split(' ')[0] in NOMI_IT:
            s = NOMI_IT[s.split(' ')[0]] + s[len(s.split(' ')[0]):]
    else:
        pref = ''
    ep = False
    for en, it in sorted(EPITETI.items(), key=lambda x: -len(x[0])):
        if ' ' + en in s:
            s = s.replace(' ' + en, ' ' + it); ep = True
    m = re.match(r'^([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?: (' + ROMANI + r'))?(.*)$', s)
    if m and (m.group(2) or ' of ' in m.group(3) or ep or m.group(1) in ('Charlemagne',)):
        base = NOMI_IT.get(m.group(1), m.group(1))
        rest = m.group(3)
        mm = re.search(r' of (.+)$', rest)
        if mm:
            luogo = mm.group(1)
            it = LUOGHI_IT.get(luogo)
            if it:
                rest = rest[:mm.start()] + (' ' + it if it.startswith(('dei', 'degli', 'del', 'di ')) else
                                            (" d'" + it if it[0] in 'AEIOU' else ' di ' + it))
            else:
                rest = rest[:mm.start()] + (" d'" + luogo if luogo[0] in 'AEIOU' else ' di ' + luogo)
        s = base + (' ' + m.group(2) if m.group(2) else '') + rest
    return pref + s


def carica_istantanee():
    snap = {}
    for f in glob.glob(f'{SITO}/w_*.js'):
        y = int(re.search(r'w_(-?\d+)\.js$', f).group(1))
        t = open(f, encoding='utf-8').read()
        j = json.loads(t[t.index(',') + 1: t.rindex(')')])
        geoms, props = [], []
        for ft in j['features']:
            g = shape(ft['geometry'])
            if not g.is_valid:
                g = g.buffer(0)
            if g.is_empty:
                continue
            geoms.append(g); props.append(ft['properties'])
        snap[y] = (STRtree(geoms), geoms, props, np.array([g.area for g in geoms]))
    return snap


def main():
    p = pd.read_pickle(PANTHEON)
    p = p[p.occupation.isin(RUOLI) & p.birthyear.notna() & p.bplace_lat.notna() & (p.is_group != True)].copy()
    p['att'] = np.where(p.deathyear.notna() & ((p.deathyear - p.birthyear) < 60),
                        p.birthyear + (p.deathyear - p.birthyear) * 0.6, p.birthyear + 35)
    snap = carica_istantanee()
    anni = np.array(sorted(snap))
    idx = np.searchsorted(anni, p.att.values, side='right') - 1
    p['snap'] = anni[np.clip(idx, 0, len(anni) - 1)]
    p['NAME'] = None; p['SOGG'] = None
    for y, g in p.groupby('snap'):
        tree, geoms, props, area = snap[y]
        pts = [Point(lo, la) for lo, la in zip(g.bplace_lon, g.bplace_lat)]
        pi, gi = tree.query(pts, predicate='intersects')
        best = {}
        for a, b in zip(pi, gi):
            if a not in best or area[b] < area[best[a]]:
                best[a] = b
        miss = [i for i in range(len(pts)) if i not in best]
        if miss:
            near = tree.nearest([pts[i] for i in miss])
            for i, b in zip(miss, near):
                if geoms[b].distance(pts[i]) < 0.6:
                    best[i] = b
        names = [props[best[i]]['NAME'] if i in best else None for i in range(len(pts))]
        sogg = [props[best[i]].get('SUBJECTO') if i in best else None for i in range(len(pts))]
        p.loc[g.index, 'NAME'] = names; p.loc[g.index, 'SOGG'] = sogg
    p = p[p.NAME.notna()]
    out = {}
    for r in p.sort_values('hpi', ascending=False).itertuples():
        rec = {'nome': nome_italiano(r.name), 'ruolo': RUOLI[r.occupation], 'nascita': int(r.birthyear),
               'morte': int(r.deathyear) if r.deathyear == r.deathyear else None, 'hpi': round(float(r.hpi), 1),
               'wd': r.wd_id, 'nome_en': r.name}
        out.setdefault(r.NAME, []).append(rec)
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    print('persone assegnate', len(p), 'Stati', len(out))


if __name__ == '__main__':
    main()
