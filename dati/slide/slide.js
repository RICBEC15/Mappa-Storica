/*!
 * AtlasSlides 1.0.0 – generatore di testi e slide storiche per "Atlante del tempo".
 * JavaScript normale per il browser: niente import, niente richieste a siti esterni.
 * PowerPoint con PptxGenJS 4.0.1 (licenza MIT), caricato al primo uso da cdn.jsdelivr.net o unpkg.com
 * (se la pagina ha già window.PptxGenJS usa quello). Istruzioni: README.md nella stessa cartella.
 */
(function (G) {
'use strict';
if (G.AtlasSlides && G.AtlasSlides.__atlante) return;

const VERSIONE = '1.0.0';
const SW = 13.333, SH = 7.5, PPI = 96;           // slide 16:9 "wide" = 13,333 × 7,5 pollici = 1280 × 720 px
const URL_PPTXGEN = [
  'https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js',
  'https://unpkg.com/pptxgenjs@4.0.1/dist/pptxgen.bundle.js'
];
const ORA = new Date().getFullYear();
const BASE_URL = (function () {
  try { const s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/?#]*([?#].*)?$/, '') : ''; }
  catch (e) { return ''; }
})();

/* ---------------------------------------------------------------- utilità */
const isNum = v => typeof v === 'number' && isFinite(v);
const num = v => {
  if (isNum(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && isFinite(+v.replace(',', '.'))) return +v.replace(',', '.');
  return null;
};
const arr = v => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
const str = v => v == null ? '' : String(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pulisci = s => str(s).replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
const escHtml = s => str(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escXml = s => str(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
  .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const chiave = s => str(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/['’`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const maiuscola = s => { s = str(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
const minuscolaIniziale = s => { s = str(s); return s && !/^[A-Z]{2}/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
function unici(a, f) {
  const visti = new Set(), out = [];
  for (const x of a) {
    if (x == null || x === '') continue;
    const k = chiave(f ? f(x) : (typeof x === 'string' ? x : JSON.stringify(x)));
    if (k && !visti.has(k)) { visti.add(k); out.push(x); }
  }
  return out;
}
function elenco(a, cong) {
  a = arr(a).filter(Boolean).map(str);
  if (a.length < 2) return a[0] || '';
  return a.slice(0, -1).join(', ') + ' ' + (cong || 'e') + ' ' + a[a.length - 1];
}
function accorcia(s, maxParole) {
  const p = pulisci(s).split(' ');
  if (p.length <= (maxParole || 18)) return p.join(' ');
  return p.slice(0, maxParole || 18).join(' ').replace(/[,;:.–-]+$/, '') + '…';
}
function frase(s) {
  s = pulisci(s);
  if (!s) return '';
  s = maiuscola(s);
  return /[.!?…»”"]$/.test(s) ? s : s + '.';
}
const senzaPunto = s => pulisci(s).replace(/[.;:,]+$/, '');
function conTimeout(p, ms, valore) {
  return new Promise(res => {
    let fatto = false;
    const t = setTimeout(() => { if (!fatto) { fatto = true; res(valore); } }, ms);
    Promise.resolve(p).then(v => { if (!fatto) { fatto = true; clearTimeout(t); res(v); } },
      () => { if (!fatto) { fatto = true; clearTimeout(t); res(valore); } });
  });
}
const attesa = ms => new Promise(r => setTimeout(r, ms));

/* ------------------------------------------------------- numeri e anni */
const NF = {};
function fmtN(n, dec) {
  if (!isNum(n)) return 'n.d.';
  const k = dec || 0;
  if (!NF[k]) {
    try { NF[k] = new Intl.NumberFormat('it-IT', { maximumFractionDigits: k, minimumFractionDigits: 0 }); }
    catch (e) { NF[k] = { format: v => v.toFixed(k).replace('.', ',') }; }
  }
  return NF[k].format(n);
}
function sig(n, cifre) {
  if (!isNum(n) || n === 0) return n;
  const p = Math.pow(10, Math.floor(Math.log10(Math.abs(n))) - (cifre || 3) + 1);
  return Math.round(n / p) * p;
}
/** popolazione in milioni → testo */
function abitanti(m) { const t = fmtPop(m); return /milion/.test(t) ? t + ' di abitanti' : t + ' abitanti'; }
function fmtPop(m) {
  if (!isNum(m)) return 'n.d.';
  if (m >= 0.95) {
    const v = m < 10 ? fmtN(m, 1) : fmtN(Math.round(m));
    return v + (v === '1' ? ' milione' : ' milioni');
  }
  if (m >= 0.001) return fmtN(sig(m * 1000, 2)) + ' mila';
  return fmtN(Math.round(m * 1e6)) + ' abitanti';
}
/** popolazione in milioni → testo breve per le schede numeriche */
function fmtPopBreve(m) {
  if (!isNum(m)) return 'n.d.';
  if (m >= 0.95) return (m < 10 ? fmtN(m, 1) : fmtN(Math.round(m))) + ' mln';
  if (m >= 0.001) return fmtN(sig(m * 1000, 2)) + ' mila';
  return fmtN(Math.round(m * 1e6));
}
/** città: migliaia di abitanti → testo */
function fmtMigliaia(k) {
  if (!isNum(k)) return 'n.d.';
  if (k >= 950) return fmtPop(k / 1000);
  if (k >= 1) return fmtN(Math.round(sig(k, 2))) + ' mila';
  return fmtN(Math.round(k * 1000)) + ' abitanti';
}
function fmtMigliaiaBreve(k) {
  if (!isNum(k)) return 'n.d.';
  if (k >= 950) return fmtPopBreve(k / 1000);
  if (k >= 1) return fmtN(Math.round(sig(k, 2))) + ' mila';
  return fmtN(Math.round(k * 1000));
}
function fmtKm2(a) {
  if (!isNum(a)) return 'n.d.';
  if (a >= 1e6) return fmtN(a / 1e6, 1) + ' milioni di km²';
  return fmtN(sig(a, 3)) + ' km²';
}
function fmtKm2Breve(a) {
  if (!isNum(a)) return 'n.d.';
  if (a >= 1e6) return fmtN(a / 1e6, 1) + ' mln km²';
  return fmtN(sig(a, 2)) + ' km²';
}
function fmtAnno(y) {
  y = num(y);
  if (y == null) return '';
  y = Math.round(y);
  if (y === 0) y = 1;
  if (y < 0) return (-y) + ' a.C.';
  if (y < 1000) return y + ' d.C.';
  return String(y);
}
/** preposizione articolata davanti a un anno: prep("nel", 1500) → "nel 1500", prep("nel", 800) → "nell'800 d.C." */
function prep(p, y) {
  const t = fmtAnno(y);
  if (!t) return '';
  const n = Math.abs(Math.round(y)) || 1;
  // si legge con la vocale iniziale: 8 (otto), 11 (undici), 80-89, 800-899, 8000-8999
  const vocale = n === 8 || n === 11 || (n >= 80 && n <= 89) || (n >= 800 && n <= 899) || (n >= 8000 && n <= 8999);
  return (vocale ? p.replace(/l$/, "ll'") : p + ' ') + t;
}
const nelAnno = y => prep('nel', y);
function fmtPeriodo(da, a) {
  da = num(da); a = num(a);
  if (da == null && a == null) return '';
  if (a == null) return 'dal ' + fmtAnno(da);
  if (da == null) return 'fino al ' + fmtAnno(a);
  if (da === a) return fmtAnno(da);
  if (da < 0 && a < 0) return (-da) + '–' + (-a) + ' a.C.';
  if (da < 0) return (-da) + ' a.C. – ' + fmtAnno(a);
  if (a < 1000) return da + '–' + a + ' d.C.';
  return da + '–' + a;
}
/** anni trascorsi tra due date storiche (l'anno 0 non esiste) */
function anniTra(da, a) {
  let d = a - da;
  if (da < 0 && a > 0) d -= 1;
  return d;
}
function romano(n) {
  const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, c] of t) while (n >= v) { s += c; n -= v; }
  return s;
}
function daRomano(s) {
  const v = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
  s = str(s).toLowerCase();
  let t = 0;
  for (let i = 0; i < s.length; i++) {
    const a = v[s[i]], b = v[s[i + 1]];
    if (!a) return null;
    t += b && b > a ? -a : a;
  }
  return t;
}
function secolo(y) {
  if (!isNum(y)) return '';
  if (y < 0) return romano(Math.ceil(-y / 100)) + ' secolo a.C.';
  return romano(Math.ceil(Math.max(1, y) / 100)) + ' secolo';
}
/** legge un anno da testo: "-264", "264 a.C.", "c. 2500 a.C.", "1914", "XV secolo" → numero */
function leggiAnno(s) {
  if (isNum(s)) return Math.round(s);
  s = str(s).toLowerCase().replace(/[−‒–—]/g, '-').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const ac = /(^|[^a-z])a\.? ?c\.?($|[^a-z])|avanti cristo|\bbce?\b/.test(s);
  const m = s.match(/(^|[^\d])(-)?\s?(\d{1,3}(?:\.\d{3})+|\d{1,5})(?!\d)/);
  if (m) {
    const n = parseInt(m[3].replace(/\./g, ''), 10);
    const negativo = m[2] === '-' && (m.index === 0 || /\s|\(|\[/.test(m[1]));
    if (n === 0) return 1;
    return ac || negativo ? -n : n;
  }
  const r = s.match(/\b([ivxlcdm]+)\s*(?:sec|secolo)/);
  if (r) {
    const c = daRomano(r[1]);
    if (c) return ac ? -(c * 100 - 50) : c * 100 - 50;
  }
  return null;
}

/* ------------------------------------------- linea del tempo del sito */
// stessa scala del cursore del sito: 4000 a.C. → oggi, più spazio alle epoche recenti
const SCALA_TEMPO = [[0, -4000], [250, -1000], [500, 1000], [750, 1800], [1000, ORA]];
function posTempo(y) {
  if (!isNum(y)) return null;
  if (y <= SCALA_TEMPO[0][1]) return 0;
  for (let i = 1; i < SCALA_TEMPO.length; i++) {
    if (y <= SCALA_TEMPO[i][1]) {
      const [a, ya] = SCALA_TEMPO[i - 1], [b, yb] = SCALA_TEMPO[i];
      return (a + (y - ya) / (yb - ya) * (b - a)) / 1000;
    }
  }
  return 1;
}

/* ------------------------------------------------------------- colori */
function tinta(s) { let h = 0; for (const c of str(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }
function hslHex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function rgba(hex, a) {
  hex = str(hex).replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a == null ? 1 : a})`;
}
function mescola(h1, h2, t) {
  const a = parseInt(h1, 16), b = parseInt(h2, 16);
  const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return c.map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/* --------------------------------------------------------------- temi */
const TEMI = {
  atlante: {
    nome: 'Atlante', copertinaScura: true, contenutoScuro: false,
    scuro: '0F4C55', scuro2: '0B3A41', chiaro: 'F7F8F6', bianco: 'FFFFFF',
    inchiostro: '13262B', muto: '5B6D71', linea: 'D5DEDD', chip: 'E9EFEE',
    accento: 'FF6B4A', accentoTesto: 'D9472A', accentoTenue: 'FFB4A3', secondario: '0F4C55',
    verde: '2A9D6F', oro: 'E9A23B', bruno: '8A6E5A', blu: '3B7EA1',
    suScuro: 'FFFFFF', mutoSuScuro: 'B9D2D5', chipSuScuro: '1C5C66', lineaSuScuro: '2F6A73',
    mare: '9CC7CF', terra: 'EFEEE8', terraStati: 'E3E0D5', confini: 'B3AE9F'
  },
  notte: {
    nome: 'Notte', copertinaScura: true, contenutoScuro: true,
    scuro: '0F4C55', scuro2: '0B3A41', chiaro: '0F4C55', bianco: '0F4C55',
    inchiostro: 'FFFFFF', muto: 'B9D2D5', linea: '2F6A73', chip: '1C5C66',
    accento: 'FF6B4A', accentoTesto: 'FF8A6E', accentoTenue: 'FFB4A3', secondario: 'FFB4A3',
    verde: '43C08A', oro: 'F2B84B', bruno: 'C9A68A', blu: '7FB8D6',
    suScuro: 'FFFFFF', mutoSuScuro: 'B9D2D5', chipSuScuro: '1C5C66', lineaSuScuro: '2F6A73',
    mare: '9CC7CF', terra: 'EFEEE8', terraStati: 'E3E0D5', confini: 'B3AE9F'
  },
  carta: {
    nome: 'Carta', copertinaScura: false, contenutoScuro: false,
    scuro: '0B5D63', scuro2: '084A4F', chiaro: 'FFFFFF', bianco: 'FFFFFF',
    inchiostro: '1B1F22', muto: '5E6468', linea: 'D9DDDF', chip: 'EEF2F3',
    accento: '0B5D63', accentoTesto: '0B5D63', accentoTenue: '9FCFD2', secondario: '1B1F22',
    verde: '2A8C5F', oro: 'C98A1B', bruno: '7D6352', blu: '2F6E9A',
    suScuro: 'FFFFFF', mutoSuScuro: 'C9DFE0', chipSuScuro: '0E6B72', lineaSuScuro: '2B7A80',
    mare: 'B9D7DC', terra: 'F2F1EC', terraStati: 'E4E2DA', confini: 'A9A599'
  }
};
const FONT = {
  titolo: "Newsreader, Cambria, Georgia, 'Times New Roman', serif",
  corpo: "Archivo, Calibri, 'Segoe UI', Arial, sans-serif",
  pesoTitolo: 650, pesoCorpo: 400, pesoForte: 600,
  titoloPptx: 'Cambria', corpoPptx: 'Calibri'
};

/* ============================================================ NOMI ITALIANI
   Nomi del dataset dei confini (historical-basemaps, in inglese) → italiano, per mappe ed elenchi. */
const NOMI_IT = {
  'Abbasid Caliphate': 'Califfato abbaside', 'Achaemenid Empire': 'Impero achemenide', 'Almohad Caliphate': 'Califfato almohade',
  'Almoravid dynasty': 'Almoravidi', 'Angevin Empire': 'Impero angioino', 'Arabs': 'Arabi', 'Arabia': 'Arabia', 'Armenia': 'Armenia',
  'Assyria': 'Assiria', 'Austria': 'Austria', 'Austria Hungary': 'Austria-Ungheria', 'Austro-Hungarian Empire': 'Impero austro-ungarico',
  'Austrian Empire': 'Impero austriaco', 'Austrian Netherlands': 'Paesi Bassi austriaci', 'Avars': 'Avari', 'Axum': 'Regno di Axum',
  'Aztec Empire': 'Impero azteco', 'Babylonia': 'Babilonia', 'Bavaria': 'Baviera', 'Batavian Republic': 'Repubblica batava',
  'Bosporan Kingdom': 'Regno del Bosforo', 'Bulgar Khanate': 'Khanato bulgaro', 'Bulgaria': 'Bulgaria', 'Burgundians': 'Burgundi',
  'Byzantine Empire': 'Impero bizantino', 'Caliphate of Córdoba': 'Califfato di Cordova', 'Carolingian Empire': 'Impero carolingio',
  'Carthage': 'Cartagine', 'Carthaginian Empire': 'Impero cartaginese', 'Castile': 'Castiglia', 'Castilla': 'Castiglia', 'Castille': 'Castiglia',
  'Celts': 'Celti', 'Chagatai Khanate': 'Khanato Chagatai', 'China': 'Cina', 'Crimean Khanate': 'Khanato di Crimea',
  'Czechoslovakia': 'Cecoslovacchia', 'Czech Republic': 'Repubblica Ceca', 'Denmark': 'Danimarca', 'Denmark-Norway': 'Danimarca-Norvegia',
  'Duchy of Benevento': 'Ducato di Benevento', 'Dutch East Indies': 'Indie orientali olandesi', 'Dutch Republic': 'Repubblica delle Sette Province Unite',
  'East Germany': 'Germania Est', 'Eastern Roman Empire': "Impero romano d'Oriente", 'Egypt': 'Egitto', 'Emirate of Córdoba': 'Emirato di Cordova',
  'Emirate of Sicily': 'Emirato di Sicilia', 'Empire of Alexander': 'Impero di Alessandro Magno', 'Empire of Ghana': 'Impero del Ghana',
  'Empire of Japan': 'Impero giapponese', 'England': 'Inghilterra', 'England and Ireland': 'Inghilterra e Irlanda', 'Ethiopia': 'Etiopia',
  'Fatimid Caliphate': 'Califfato fatimide', 'Finland': 'Finlandia', 'Florence': 'Firenze', 'France': 'Francia', 'Frankish Kingdom': 'Regno dei Franchi',
  'Franks': 'Franchi', 'Genoa': 'Repubblica di Genova', 'Georgia': 'Georgia', 'German Empire': 'Impero tedesco', 'Germanic tribes': 'Tribù germaniche',
  'Germany': 'Germania', 'Golden Horde': 'Orda d\'Oro', 'Goths': 'Goti', 'Grand Duchy of Moscow': 'Granducato di Mosca', 'Great Khanate': 'Gran Khanato (Yuan)',
  'Greece': 'Grecia', 'Greek city-states': 'Città-stato greche', 'Greek colonies': 'Colonie greche', 'Gupta Empire': 'Impero Gupta',
  'Habsburg Netherlands': 'Paesi Bassi asburgici', 'Hafsid Caliphate': 'Califfato hafside', 'Han': 'Cina Han', 'Han Empire': 'Impero Han',
  'Hittites': 'Ittiti', 'Holy Roman Empire': 'Sacro Romano Impero', 'Hungary': 'Ungheria', 'Hunnic Empire': 'Impero unno', 'Huns': 'Unni',
  'Hurrian Kingdoms': 'Regni hurriti', 'Ilkhanate': 'Ilkhanato', 'Illyrians': 'Illiri', 'Inca Empire': 'Impero inca', 'India': 'India',
  'Indus valley civilization': "Civiltà della valle dell'Indo", 'Iran': 'Iran', 'Iraq': 'Iraq', 'Ireland': 'Irlanda', 'Israel': 'Israele',
  'Italy': 'Italia', 'Japan': 'Giappone', 'Jin Empire': 'Impero Jin', 'Kazan Khanate': 'Khanato di Kazan', 'Khanate of the Golden Horde': "Orda d'Oro",
  'Khmer Empire': 'Impero khmer', 'Kievan Rus': 'Rus\' di Kiev', 'Kyivan Rus': 'Rus\' di Kiev', 'Kingdom of David and Solomon': 'Regno di Davide e Salomone',
  'Kingdom of France': 'Regno di Francia', 'Kingdom of Georgia': 'Regno di Georgia', 'Kingdom of Hungary': "Regno d'Ungheria", 'Kingdom of Ireland': "Regno d'Irlanda",
  'Kingdom of Italy': "Regno d'Italia", 'Kingdom of Kassander': 'Regno di Cassandro', 'Kingdom of Lysimachus': 'Regno di Lisimaco',
  'Kingdom of Antigonus': 'Regno di Antigono', 'Kingdom of Norway': 'Regno di Norvegia', 'Kingdom of Sardinia': 'Regno di Sardegna',
  'Kingdom of the Two Sicilies': 'Regno delle Due Sicilie', 'Korea': 'Corea', 'Kush': 'Regno di Kush', 'Kushan Empire': 'Impero kushan',
  'Lithuania': 'Lituania', 'Lombard duchies': 'Ducati longobardi', 'Lombard principalities': 'Principati longobardi', 'Lombardy': 'Lombardia',
  'Macedon and Hellenic League': 'Macedonia e Lega ellenica', 'Macedonia': 'Macedonia', 'Magyars': 'Magiari', 'Mali': 'Mali',
  'Mamluke Sultanate': 'Sultanato mamelucco', 'Manchu Empire': 'Impero Qing (mancese)', 'Mauryan Empire': 'Impero Maurya', 'Maya city-states': 'Città-stato maya',
  'Mesopotamia (GB)': 'Mesopotamia (Regno Unito)', 'Mexico': 'Messico', 'Milan': 'Ducato di Milano', 'Ming Chinese Empire': 'Impero Ming',
  'Ming Empire': 'Impero Ming', 'Mongol Empire': 'Impero mongolo', 'Mongolia': 'Mongolia', 'Mongols': 'Mongoli', 'Morocco': 'Marocco',
  'Mughal Empire': 'Impero Moghul', 'Nabatean Kingdom': 'Regno nabateo', 'Naples': 'Regno di Napoli', 'Navarre': 'Navarra', 'Netherlands': 'Paesi Bassi',
  'New France': 'Nuova Francia', 'North German Confederation': 'Confederazione della Germania del Nord', 'Norway': 'Norvegia', 'Novgorod': 'Repubblica di Novgorod',
  'Odrysian Kingdom': 'Regno odrisio', 'Ostrogoths': 'Ostrogoti', 'Ottoman Empire': 'Impero ottomano', 'Ottoman Sultanate': 'Sultanato ottomano',
  'Papal States': 'Stato Pontificio', 'Parthia': 'Partia', 'Parthian Empire': 'Impero partico', 'Persia': 'Persia', 'Poland': 'Polonia',
  'Poland-Lithuania': 'Polonia-Lituania', 'Polish–Lithuanian Commonwealth': 'Confederazione polacco-lituana', 'Portugal': 'Portogallo',
  'Principality of Kyiv': 'Principato di Kiev', 'Principality of Wallachia': 'Principato di Valacchia', 'Prussia': 'Prussia',
  'Ptolemaic Kingdom': 'Regno tolemaico', 'Qing Empire': 'Impero Qing', 'Republic of Turkey': 'Repubblica di Turchia', 'Roman Empire': 'Impero romano',
  'Roman Republic': 'Repubblica romana', 'Romania': 'Romania', 'Rome': 'Roma', 'Rome (Constantinus)': 'Impero romano (Costantino)',
  'Rome (Diocletianus)': 'Impero romano (Diocleziano)', 'Rome (Galerius)': 'Impero romano (Galerio)', 'Rome (Maximian)': 'Impero romano (Massimiano)',
  'Russia': 'Russia', 'Russian Empire': 'Impero russo', 'Safavid Empire': 'Impero safavide', 'Samanid Empire': 'Impero samanide', 'Sardinia': 'Sardegna',
  'Sardinia-Piedmont': 'Regno di Sardegna (Piemonte)', 'Sasanian Empire': 'Impero sasanide', 'Savoy': 'Savoia', 'Saxony': 'Sassonia',
  'Scotland': 'Scozia', 'Scythians': 'Sciti', 'Seleucid Kingdom': 'Regno seleucide', 'Seljuk Caliphate': 'Sultanato selgiuchide',
  'Seljuk Empire': 'Impero selgiuchide', 'Serbia': 'Serbia', 'Sicily': 'Regno di Sicilia', 'Song Empire': 'Impero Song', 'Songhai': 'Impero songhai',
  'Spain': 'Spagna', 'Sui Empire': 'Impero Sui', 'Sultanate of Delhi': 'Sultanato di Delhi', 'Sweden': 'Svezia', 'Sweden–Norway': 'Svezia-Norvegia',
  'Swiss Confederation': 'Confederazione svizzera', 'Switzerland': 'Svizzera', 'Syria': 'Siria', 'Tang Empire': 'Impero Tang', 'Teutonic Knights': 'Ordine teutonico',
  'Tibet': 'Tibet', 'Tibetan Empire': 'Impero tibetano', 'Timurid Empire': 'Impero timuride', 'Tsardom of Muscovy': 'Zarato di Russia',
  'Turkey': 'Turchia', 'Tuscany': 'Granducato di Toscana', 'USSR': 'Unione Sovietica', 'Umayyad Caliphate': 'Califfato omayyade',
  'United Kingdom': 'Regno Unito', 'United Kingdom of Great Britain and Ireland': 'Regno Unito di Gran Bretagna e Irlanda', 'United States': 'Stati Uniti',
  'United States of America': "Stati Uniti d'America", 'Vandals': 'Vandali', 'Venice': 'Repubblica di Venezia', 'Viceroyalty of New Spain': 'Vicereame della Nuova Spagna',
  'Viceroyalty of Peru': 'Vicereame del Perù', 'Viceroyalty of Brazil': 'Vicereame del Brasile', 'Viceroyalty of New Granada': 'Vicereame della Nuova Granada',
  'Viceroyalty of the Río de la Plata': 'Vicereame del Río de la Plata', 'Visigothic Kingdom': 'Regno visigoto', 'Visigoths': 'Visigoti',
  'West Germany': 'Germania Ovest', 'Western Roman Empire': "Impero romano d'Occidente", 'Xiongnu': 'Xiongnu', 'Yugoslavia': 'Jugoslavia',
  'Zhou states': 'Stati Zhou', 'Ur': 'Ur', 'Elam': 'Elam', 'Mitanni': 'Mitanni', 'Urartu': 'Urartu', 'Phoenicia': 'Fenicia', 'Etruscans': 'Etruschi',
  'British Raj': 'India britannica', 'British East India Company': 'Compagnia britannica delle Indie orientali', 'Belgium': 'Belgio',
  'Brazil': 'Brasile', 'Kingdom of Brazil': 'Regno del Brasile', 'Canada': 'Canada', 'Argentina': 'Argentina', 'Chile': 'Cile', 'Peru': 'Perù',
  'Algeria': 'Algeria', 'Libya': 'Libia', 'Tunisia': 'Tunisia', 'Saudi Arabia': 'Arabia Saudita', 'Afghanistan': 'Afghanistan', 'Pakistan': 'Pakistan',
  'Indonesia': 'Indonesia', 'Philippines': 'Filippine', 'Thailand': 'Thailandia', 'Vietnam': 'Vietnam', 'Korea, Republic of': 'Corea del Sud',
  "Korea, Democratic People's Republic of": 'Corea del Nord', 'Ukraine': 'Ucraina', 'Byelarus': 'Bielorussia', 'Kazakhstan': 'Kazakistan',
  'Australia': 'Australia', 'New Zealand': 'Nuova Zelanda', 'South Africa': 'Sudafrica', 'Nigeria': 'Nigeria', 'Kenya': 'Kenya',
  'Italian Somaliland': 'Somalia italiana', 'Libya (IT)': 'Libia italiana', 'Eritrea (Italy)': 'Eritrea italiana', 'Ethiopia (Italy)': 'Etiopia italiana',
  'Kingdom of Hawaii': 'Regno delle Hawaii', 'Japan (Warring States)': 'Giappone (periodo Sengoku)', 'Tokugawa shogunate': 'Shogunato Tokugawa',
  'Imperial Japan': 'Giappone imperiale', 'Shogun Japan (Kamakura)': 'Giappone (shogunato Kamakura)', 'Toltec Empire': 'Impero tolteco',
  'Zapotec Empire': 'Impero zapoteco', 'Mixtec Empire': 'Impero mixteco', 'Chimú Empire': 'Impero Chimú', 'Huari Empire': 'Impero Huari',
  'Tiahuanaco Empire': 'Impero di Tiahuanaco', 'Srivijaya Empire': 'Impero di Srivijaya', 'Chola Empire': 'Impero Chola',
  'Timurid Emirates': 'Emirati timuridi', 'Hejaz': 'Hegiaz', 'Nejd': 'Neged', 'Oman': 'Oman', 'Yemen': 'Yemen', 'Kalmar Union': 'Unione di Kalmar',
  'Kingdom of Syphax': 'Regno di Siface', 'Himyarite Kingdom': 'Regno himyarita', 'Meroe': 'Regno di Meroe', 'Saba': 'Regno di Saba',
  'Khoisan': 'Khoisan', 'Bantu': 'Bantu', 'Semites': 'Semiti'
};
const ID_IT = { cartagine: 'Cartagine', seleucidi: 'Impero seleucide', ittiti: 'Ittiti', prussia: 'Prussia', urss: 'URSS', arabia: 'Arabia Saudita',
  papato: 'Stato Pontificio', ue: 'Unione europea', nato: 'NATO' };
function etichettaBreve(n) { return str(n).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
/** nome leggibile in italiano per un id di Stato del sito o un NAME del dataset dei confini */
function nomeIt(n, ctx) {
  if (n == null) return '';
  const s = str(n).trim();
  if (!s) return '';
  if (NOMI_IT[s]) return NOMI_IT[s];
  const ent = ctx && ctx.ent;
  if (ent && ent.length) {
    const e = ent.find(x => x.id === s);
    if (e) return etichettaBreve(e.n);
  }
  if (ID_IT[s]) return ID_IT[s];
  if (/^[a-z]+$/.test(s)) return maiuscola(s);
  return s;
}

/* ================================================================ BANDIERE
   Stesso disegno delle bandiere del sito (campo fl delle schede), in SVG autonomo. */
const coloreSicuro = c => /^#?[0-9a-fA-F]{3,8}$/.test(str(c)) ? (str(c)[0] === '#' ? c : '#' + c) : (/^[a-z]{3,20}$/i.test(str(c)) ? c : '#999');
function svgBandiera(f) {
  if (!f || typeof f !== 'object') return '';
  const W = 90, H = 60;
  const c = (arr(f.c).length ? arr(f.c) : ['#999']).map(coloreSicuro);
  const sc = coloreSicuro(f.sc || '#fff');
  let s = '';
  const sym = (t, col) => t === 'circle' ? `<circle cx="45" cy="30" r="12" fill="${col}"/>`
    : t === 'star' ? `<polygon points="18,10 21,19 30,19 23,24 26,33 18,27 10,33 13,24 6,19 15,19" fill="${col}"/>`
    : t === 'star8' ? `<g fill="${col}" transform="translate(45 30)"><polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4"/><polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4" transform="rotate(45)"/></g>`
    : t === 'crescent' ? `<circle cx="42" cy="30" r="13" fill="${col}"/><circle cx="46" cy="30" r="10.5" fill="${c[0]}"/><polygon points="58,30 53,32 54,27 51,31 56,33" fill="${col}"/>`
    : t === 'eagle' ? `<path d="M45 16 L50 24 L64 20 L55 31 L60 42 L45 36 L30 42 L35 31 L26 20 L40 24 Z" fill="${col}"/>`
    : t === 'wheel' ? `<circle cx="45" cy="30" r="7" fill="none" stroke="${col}" stroke-width="1.5"/>`
    : t === 'lion' ? `<path d="M30 40 Q32 22 45 20 Q58 18 60 30 L56 40 L52 34 L46 40 L40 34 Z" fill="${col}"/>`
    : t === 'temple' ? `<path d="M28 42 H62 V38 H58 V28 L54 24 V18 L50 24 L45 12 L40 24 L36 18 V24 L32 28 V38 H28 Z" fill="${col}"/>`
    : t === 'cross' ? `<rect x="0" y="0" width="34" height="34" fill="#0d5eaf"/><rect x="13" y="0" width="8" height="34" fill="${col}"/><rect x="0" y="13" width="34" height="8" fill="${col}"/>` : '';
  if (f.k === 'h' || f.k === 'h3w') {
    const hs = f.k === 'h3w' ? [15, 30, 15] : c.map(() => H / c.length);
    let y = 0; c.forEach((col, i) => { s += `<rect x="0" y="${y}" width="${W}" height="${(hs[i] || 0) + 0.3}" fill="${col}"/>`; y += hs[i] || 0; });
  } else if (f.k === 'v') {
    c.forEach((col, i) => { s += `<rect x="${i * W / c.length}" y="0" width="${W / c.length + 0.5}" height="${H}" fill="${col}"/>`; });
  } else if (f.k === 'v2') {
    s = `<rect width="36" height="60" fill="${c[0]}"/><rect x="36" width="54" height="60" fill="${c[1] || c[0]}"/><circle cx="36" cy="30" r="11" fill="${sc}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" width="90" height="60">${s}</svg>`;
  } else if (f.k === 'stripes') {
    for (let i = 0; i < 9; i++) s += `<rect y="${i * H / 9}" width="${W}" height="${H / 9 + 0.3}" fill="${c[i % 2] || c[0]}"/>`;
  } else if (f.k === 'union') {
    s = '<rect width="90" height="60" fill="#012169"/><path d="M0 0L90 60M90 0L0 60" stroke="#fff" stroke-width="12"/><path d="M0 0L90 60M90 0L0 60" stroke="#c8102e" stroke-width="4"/><path d="M45 0V60M0 30H90" stroke="#fff" stroke-width="18"/><path d="M45 0V60M0 30H90" stroke="#c8102e" stroke-width="10"/>';
  } else if (f.k === 'usa') {
    for (let i = 0; i < 13; i++) s += `<rect y="${i * H / 13}" width="${W}" height="${H / 13 + 0.3}" fill="${i % 2 ? '#fff' : '#b22234'}"/>`;
    s += `<rect width="38" height="${H * 7 / 13}" fill="#3c3b6e"/>`;
    for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) s += `<circle cx="${4 + k * 6}" cy="${4 + r * 6}" r="1.2" fill="#fff"/>`;
  } else if (f.k === 'brasil') {
    s = '<rect width="90" height="60" fill="#009c3b"/><polygon points="45,6 84,30 45,54 6,30" fill="#ffdf00"/><circle cx="45" cy="30" r="12" fill="#002776"/>';
  } else if (f.k === 'rainbow') {
    ['#e50000', '#ff8d00', '#ffee00', '#028121', '#004cff', '#760088', '#9cf'].forEach((col, i) => { s += `<rect y="${i * H / 7}" width="${W}" height="${H / 7 + 0.3}" fill="${col}"/>`; });
  } else s = `<rect width="${W}" height="${H}" fill="${c[0]}"/>`;
  if (f.sym) s += sym(f.sym, sc);
  if (f.txt) s += `<text x="45" y="36" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="${sc}">${escXml(f.txt)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" width="90" height="60">${s}</svg>`;
}
/** rende autonomo un SVG di bandiera arrivato dai dati (aggiunge xmlns, toglie script e riferimenti esterni) */
function svgAutonomo(svg) {
  let s = str(svg).trim();
  if (!/^<svg[\s>]/i.test(s)) return '';
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/(href\s*=\s*["'])(?!#)[^"']*["']/gi, '$1#"').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  if (!/xmlns=/.test(s.slice(0, 200))) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
}

/* ============================================================ CONTESTO SITO */
function globaliSito() {
  const g = {};
  /* global ENT, CITIES, TOPICS, IDX, LAND, DATA */
  try { g.ent = typeof ENT !== 'undefined' ? ENT : null; } catch (e) { g.ent = null; }
  try { g.citta = typeof CITIES !== 'undefined' ? CITIES : null; } catch (e) { g.citta = null; }
  try { g.topics = typeof TOPICS !== 'undefined' ? TOPICS : null; } catch (e) { g.topics = null; }
  try { g.idx = typeof IDX !== 'undefined' ? IDX : (G.IDX || null); } catch (e) { g.idx = null; }
  try { g.land = typeof LAND !== 'undefined' ? LAND : (G.LAND || null); } catch (e) { g.land = null; }
  try { g.data = typeof DATA !== 'undefined' ? DATA : (G.DATA || null); } catch (e) { g.data = null; }
  g.atlas = G.ATLAS || null;
  return g;
}
function caricatoreConfini(opz, s) {
  let f = null;
  if (typeof opz.confini === 'function') f = opz.confini;
  else if (s.atlas && typeof s.atlas.loadYear === 'function') f = y => s.atlas.loadYear(y);
  else if (s.data && typeof G.HB === 'function' && G._hbw && typeof document !== 'undefined') {
    // riserva: stesso protocollo di caricamento del sito (data/w_<anno>.js chiama HB(anno, geojson))
    f = y => new Promise(res => {
      if (s.data[y]) return res(s.data[y]);
      const w = G._hbw; (w[y] = w[y] || []).push(res);
      if (w[y].length > 1) return;
      const el = document.createElement('script'); el.src = 'data/w_' + y + '.js';
      el.onerror = () => res({ features: [] }); document.body.appendChild(el);
    });
  }
  if (!f) return null;
  const cache = new Map();
  return y => {
    if (!cache.has(y)) cache.set(y, conTimeout(Promise.resolve().then(() => f(y)), 20000, null).then(g => (g && g.features) ? g : null));
    return cache.get(y);
  };
}
function creaContesto(opz) {
  opz = opz || {};
  const s = globaliSito();
  const terra = opz.terra ? (opz.terra.features || opz.terra) : (s.land && s.land.features) || null;
  return {
    ent: opz.stati || s.ent || [],
    citta: opz.citta || s.citta || [],
    topics: opz.argomentiSito || s.topics || [],
    idx: opz.indice || s.idx || null,
    terra: Array.isArray(terra) ? terra : null,
    confini: caricatoreConfini(opz, s),
    anni: (opz.indice && opz.indice.years) || (s.idx && s.idx.years) || opz.anniConfini || null,
    progresso: typeof opz.progresso === 'function' ? opz.progresso : function () {},
    tema: TEMI[opz.tema] ? opz.tema : 'atlante',
    lunghezza: ['breve', 'media', 'lunga'].includes(opz.lunghezzaTesto) ? opz.lunghezzaTesto : 'media'
  };
}
/** anno dell'istantanea dei confini da usare per un anno qualsiasi (la più vicina precedente) */
function istantanea(ctx, y) {
  if (!isNum(y)) return null;
  const a = ctx.anni;
  if (!a || !a.length) return Math.round(y);
  let r = a[0];
  for (const v of a) if (v <= y) r = v;
  return r;
}

/* ===================================================================== TIPI */
const TIPI = { paese: 'Paese', citta: 'Città', regione: 'Regione', guerra: 'Guerra', crisi: 'Crisi economica', altro: 'Altro' };
function codiceTipo(t) {
  const k = chiave(t);
  if (!k) return 'altro';
  if (/^(paese|paesi|stato|stati|nazione|impero|regno|civilta|country|state|empire|kingdom)/.test(k)) return 'paese';
  if (/^(citta|city|centro|capitale)/.test(k)) return 'citta';
  if (/^(regione|region|area|territorio|zona)/.test(k)) return 'regione';
  if (/^(guerra|guerre|battaglia|conflitto|war|battle|assedio)/.test(k)) return 'guerra';
  if (/^(crisi|crisis|depressione|bolla|recessione|crollo)/.test(k)) return 'crisi';
  return 'altro';
}

/* ========================================================== MODELLO INTERNO */
function nuovoModello(argomento, opz) {
  const a = argomento || {};
  return {
    tipo: codiceTipo(a.tipo), tipoDichiarato: !!a.tipo,
    titolo: pulisci(a.titolo || a.nome || a.argomento || ''),
    anno: num(a.anno != null ? a.anno : opz.anno),
    focus: !!(a.focus != null ? a.focus : opz.focus),
    nome: '', id: null, alias: [], da: null, a: null, capitali: '', bandieraSvg: '',
    epoche: [], capi: [], persone: [], guerre: [], relazioni: [], primati: [], esercito: [],
    terreno: null, citta: null, luogo: null, argomento: null, mappeSito: [], fonti: [], vista: null,
    presenze: [], massimaEspansione: null, haDati: false, origine: []
  };
}
const listaStr = v => arr(v).map(x => typeof x === 'string' ? pulisci(x) : (x && (x.nome || x.testo || x.name)) ? pulisci(x.nome || x.testo || x.name) : '').filter(Boolean);
function epocaVuota(anno) {
  return { anno, titolo: '', pop: null, pil: null, pc: null, unitaPil: '1990', esercito: '', capi: [], persone: [], economia: '', commercio: [],
    alleati: [], nemici: [], tensioni: [], guerre: [], primati: [], aff: '', fonte: '', ia: false };
}
function epocaDa(M, anno) {
  let p = M.epoche.find(e => e.anno === anno);
  if (!p) { p = epocaVuota(anno); M.epoche.push(p); M.epoche.sort((x, y) => x.anno - y.anno); }
  return p;
}
/** epoca valida in un anno: l'ultima iniziata prima (come fa il sito) */
function epocaIn(M, y) {
  if (!M.epoche.length) return null;
  if (!isNum(y)) return M.epoche[M.epoche.length - 1];
  let r = null;
  for (const p of M.epoche) if (p.anno <= y) r = p;
  return r || M.epoche[0];
}

/* scheda di ENT: {id, n, al, da, a, cap, fl, ter, terNote, ep:[{a,t,pop,pil,pc,es,capi,pers,eco,com,all,gue,ten,guerre,prim,aff}], fonti} */
function applicaEnt(M, e, ctx) {
  M.id = e.id || M.id;
  M.nome = M.nome || pulisci(e.n || e.nome || '');
  M.alias = unici([...M.alias, ...arr(e.al || e.alias)]);
  if (num(e.da) != null) M.da = num(e.da);
  if (num(e.a) != null) M.a = num(e.a);
  if (e.cap) M.capitali = pulisci(e.cap);
  if (e.fl && !M.bandieraSvg) M.bandieraSvg = svgBandiera(e.fl);
  if (e.ter) applicaTerreno(M, e.ter, e.terNote);
  for (const p of arr(e.ep)) {
    const y = num(p.a != null ? p.a : p.anno);
    if (y == null) continue;
    const q = epocaDa(M, y);
    q.titolo = pulisci(p.t || p.titolo || q.titolo);
    if (num(p.pop) != null) q.pop = num(p.pop);
    if (num(p.pil) != null) q.pil = num(p.pil);
    if (num(p.pc) != null) q.pc = num(p.pc);
    q.esercito = pulisci(p.es || p.esercito || q.esercito);
    q.capi = unici([...q.capi, ...listaStr(p.capi)]);
    q.persone = unici([...q.persone, ...listaStr(p.pers || p.persone)]);
    q.economia = pulisci(p.eco || p.economia || q.economia);
    q.commercio = unici([...q.commercio, ...listaStr(p.com || p.commercio)]);
    q.alleati = unici([...q.alleati, ...listaStr(p.all || p.alleati).map(x => nomeIt(x, ctx))]);
    q.nemici = unici([...q.nemici, ...listaStr(p.gue || p.nemici).map(x => nomeIt(x, ctx))]);
    q.tensioni = unici([...q.tensioni, ...listaStr(p.ten || p.tensioni).map(x => nomeIt(x, ctx))]);
    q.guerre = unici([...q.guerre, ...listaStr(p.guerre)]);
    q.primati = unici([...q.primati, ...listaStr(p.prim || p.primati)]);
    q.aff = p.aff || q.aff;
    if (p.fonte) q.fonte = pulisci(p.fonte);
  }
  if (Array.isArray(e.eco) && e.eco.length) applicaSerie(M, e.eco);           // serie del thread economia unite dal sito
  if (e.pol && typeof e.pol === 'object') applicaPolitica(M, e.pol, ctx);   // scheda del thread politica
  if (e.geo && typeof e.geo === 'object') applicaTerreno(M, e.geo, 'territorio attuale' + (e.geo.nome ? ' di ' + e.geo.nome : ''));
  if (e.daCalc) M.daStimato = true;
  M.fonti = unici([...M.fonti, ...listaStr(e.fonti)]);
  M.haDati = true; M.origine.push('scheda');
}
function applicaTerreno(M, t, nota) {
  if (!t) return;
  const T = M.terreno || { rilievo: {}, copertura: {}, nota: '' };
  const r = t.rilievo || t, c = t.copertura || t;
  const v = (o, ...k) => { for (const x of k) if (num(o[x]) != null) return num(o[x]); return null; };
  const pianura = v(r, 'pianura', 'p'), collina = v(r, 'collina', 'c'), montagna = v(r, 'montagna', 'm');
  if (pianura != null) T.rilievo.pianura = pianura;
  if (collina != null) T.rilievo.collina = collina;
  if (montagna != null) T.rilievo.montagna = montagna;
  const deserto = v(c, 'deserto', 'd'), foreste = v(c, 'foreste', 'foresta', 'f'), acque = v(c, 'acque', 'laghi_fiumi', 'laghi', 'a');
  if (deserto != null) T.copertura.deserto = deserto;
  if (foreste != null) T.copertura.foreste = foreste;
  if (acque != null) T.copertura.acque = acque;
  T.nota = pulisci(nota || t.nota || t.terNote || T.nota || '');
  if (t.fonte) T.fonte = pulisci(t.fonte);
  if (t.aff) T.aff = t.aff;
  if (Object.keys(T.rilievo).length || Object.keys(T.copertura).length) M.terreno = T;
}
/* serie del thread economia: [{anno, pop_mln, pil_mld_1990|2011, pil_pc_1990|2011, economia, aff, fonte}] */
function applicaSerie(M, serie) {
  for (const s of arr(serie)) {
    const y = num(s.anno);
    if (y == null) continue;
    const q = epocaDa(M, y);
    if (num(s.pop_mln) != null) q.pop = num(s.pop_mln);
    const u = num(s.pil_pc_2011) != null || num(s.pil_mld_2011) != null ? '2011' : '1990';
    const pil = num(s['pil_mld_' + u]), pc = num(s['pil_pc_' + u]);
    if (pil != null) q.pil = pil;
    if (pc != null) q.pc = pc;
    if (pil != null || pc != null) q.unitaPil = u;
    if (s.economia) q.economia = pulisci(String(s.economia).replace(/^\[[^\]]*\]\s*/, ''));
    if (s.aff) q.aff = s.aff;
    if (s.fonte) q.fonte = pulisci(s.fonte);
    if (!q.titolo && s.titolo) q.titolo = pulisci(s.titolo);
  }
  if (arr(serie).length) { M.haDati = true; M.origine.push('serie'); }
}
/* scheda del thread politica (vedi SCHEMA_DATI.md) */
function applicaPolitica(M, p, ctx) {
  if (!p) return;
  M.nome = M.nome || pulisci(p.nome || '');
  M.alias = unici([...M.alias, ...arr(p.alias)]);
  if (num(p.fondazione) != null && M.da == null) M.da = num(p.fondazione);
  if (num(p.fine) != null && M.a == null) M.a = num(p.fine);
  if (Array.isArray(p.capitali) && !M.capitali) M.capitali = elenco(p.capitali.map(c => pulisci(c.nome || c)).filter(Boolean));
  if (Array.isArray(p.bandiere) && p.bandiere.length) {
    const b = p.bandiere.find(x => x.svg && (M.anno == null || ((x.da == null || x.da <= M.anno) && (x.a == null || x.a >= M.anno)))) || p.bandiere.find(x => x.svg);
    if (b) M.bandieraSvg = svgAutonomo(b.svg) || M.bandieraSvg;
  }
  for (const c of arr(p.capi)) if (c && (c.nome || typeof c === 'string')) M.capi.push(typeof c === 'string' ? { nome: pulisci(c) } : { nome: pulisci(c.nome), titolo: pulisci(c.titolo || ''), da: num(c.da), a: num(c.a) });
  for (const c of arr(p.persone)) if (c && (c.nome || typeof c === 'string')) M.persone.push(typeof c === 'string' ? { nome: pulisci(c) } : { nome: pulisci(c.nome), ruolo: pulisci(c.ruolo || ''), nascita: num(c.nascita), morte: num(c.morte) });
  for (const g of arr(p.guerre)) if (g && (g.nome || typeof g === 'string')) M.guerre.push(typeof g === 'string' ? { nome: pulisci(g), da: leggiAnno(g) } : {
    nome: pulisci(g.nome), da: num(g.da), a: num(g.a), contro: listaStr(g.contro).map(x => nomeIt(x, ctx)), alleati: listaStr(g.alleati).map(x => nomeIt(x, ctx)),
    esito: pulisci(g.esito || ''), importanza: num(g.importanza) || 1 });
  for (const r of arr(p.relazioni)) if (r && r.con) M.relazioni.push({ con: nomeIt(r.con, ctx), tipo: chiave(r.tipo), da: num(r.da), a: num(r.a) });
  for (const r of arr(p.primati)) if (r) M.primati.push(typeof r === 'string' ? { testo: pulisci(r) } : { anno: num(r.anno), testo: pulisci(r.testo) });
  for (const r of arr(p.esercito)) if (r && num(r.effettivi) != null) M.esercito.push({ anno: num(r.anno), effettivi: num(r.effettivi), nota: pulisci(r.nota || ''), aff: r.aff || '' });
  M.fonti = unici([...M.fonti, ...listaStr(p.fonti)]);
  M.haDati = true; M.origine.push('politica');
}
/* scheda IA del sito (Claude): {popolazione_milioni, esercito, capi, persone, economia, commercio, alleati, nemici, tensioni, guerre, primati, fonti} */
function applicaSchedaIA(M, c, ctx) {
  if (!c || typeof c !== 'object') return;
  const y = isNum(M.anno) ? M.anno : (M.epoche.length ? M.epoche[M.epoche.length - 1].anno : null);
  if (y == null) return;
  const q = epocaDa(M, y);
  if (num(c.popolazione_milioni) != null && q.pop == null) q.pop = num(c.popolazione_milioni);
  q.esercito = q.esercito || pulisci(c.esercito || '');
  q.capi = unici([...q.capi, ...listaStr(c.capi)]);
  q.persone = unici([...q.persone, ...listaStr(c.persone)]);
  q.economia = q.economia || pulisci(c.economia || '');
  q.commercio = unici([...q.commercio, ...listaStr(c.commercio)]);
  q.alleati = unici([...q.alleati, ...listaStr(c.alleati).map(x => nomeIt(x, ctx))]);
  q.nemici = unici([...q.nemici, ...listaStr(c.nemici).map(x => nomeIt(x, ctx))]);
  q.tensioni = unici([...q.tensioni, ...listaStr(c.tensioni).map(x => nomeIt(x, ctx))]);
  q.guerre = unici([...q.guerre, ...listaStr(c.guerre)]);
  q.primati = unici([...q.primati, ...listaStr(c.primati)]);
  q.ia = true; q.aff = q.aff || 'IA';
  M.fonti = unici([...M.fonti, ...listaStr(c.fonti)]);
  M.haDati = true; M.origine.push('schedaIA');
}
/* vista unita dell'anno preparata dal sito (dati.vm): accetta i nomi di campo più probabili */
function applicaVista(M, vm, ctx) {
  if (!vm || typeof vm !== 'object') return;
  if (vm.gdp || vm.popSrc || vm.rel || vm.serie || (vm.capi && Array.isArray(vm.capi.l))) return applicaVistaSito(M, vm, ctx);
  M.vista = vm;
  const y = num(vm.anno != null ? vm.anno : vm.year) != null ? num(vm.anno != null ? vm.anno : vm.year) : M.anno;
  if (y == null) return;
  const q = epocaDa(M, y);
  const v = (...k) => { for (const x of k) { const o = vm[x]; if (o == null) continue; if (typeof o === 'object' && !Array.isArray(o) && 'valore' in o) return o.valore; if (typeof o === 'object' && !Array.isArray(o) && 'v' in o) return o.v; return o; } return null; };
  const pop = num(v('pop_mln', 'pop', 'popolazione', 'popolazione_milioni'));
  if (pop != null) q.pop = pop;
  const u = vm.pil_pc_2011 != null || vm.pil_mld_2011 != null || vm.unitaPil === '2011' ? '2011' : '1990';
  const pc = num(v('pil_pc_' + u, 'pc', 'pil_pc', 'pilPc'));
  const pil = num(v('pil_mld_' + u, 'pil', 'pil_mld'));
  if (pc != null) { q.pc = pc; q.unitaPil = u; }
  if (pil != null) { q.pil = pil; q.unitaPil = u; }
  const t = v('titolo', 't', 'fase');
  if (t && typeof t === 'string') q.titolo = pulisci(t);
  const es = v('esercito', 'es');
  if (es != null) q.esercito = typeof es === 'object' ? pulisci(es.nota || (num(es.effettivi) != null ? fmtN(num(es.effettivi)) + ' effettivi' : '')) : (isNum(es) ? fmtN(es) + ' effettivi' : pulisci(es));
  const eco = v('economia', 'eco');
  if (eco) q.economia = pulisci(typeof eco === 'object' ? (eco.testo || eco.descrizione || '') : eco);
  q.capi = unici([...q.capi, ...listaStr(v('capi'))]);
  q.persone = unici([...q.persone, ...listaStr(v('persone', 'pers'))]);
  q.commercio = unici([...q.commercio, ...listaStr(v('commercio', 'com', 'vie_commercio'))]);
  q.guerre = unici([...q.guerre, ...arr(v('guerre')).map(g => typeof g === 'string' ? pulisci(g) : g && g.nome ? `${fmtPeriodo(num(g.da), num(g.a))} – ${pulisci(g.nome)}`.replace(/^ – /, '') : '').filter(Boolean)]);
  q.primati = unici([...q.primati, ...arr(v('primati', 'prim')).map(p => typeof p === 'string' ? pulisci(p) : pulisci(p && p.testo)).filter(Boolean)]);
  for (const r of arr(v('relazioni'))) {
    if (!r || !r.con) continue;
    const n = nomeIt(r.con, ctx), tp = chiave(r.tipo);
    if (tp.startsWith('allean')) q.alleati = unici([...q.alleati, n]);
    else if (tp.startsWith('guerr')) q.nemici = unici([...q.nemici, n]);
    else if (tp.startsWith('tension')) q.tensioni = unici([...q.tensioni, n]);
    M.relazioni.push({ con: n, tipo: tp, da: num(r.da), a: num(r.a) });
  }
  q.alleati = unici([...q.alleati, ...listaStr(v('alleati', 'all')).map(x => nomeIt(x, ctx))]);
  q.nemici = unici([...q.nemici, ...listaStr(v('nemici', 'gue')).map(x => nomeIt(x, ctx))]);
  q.tensioni = unici([...q.tensioni, ...listaStr(v('tensioni', 'ten')).map(x => nomeIt(x, ctx))]);
  const aff = v('aff', 'affidabilita');
  if (typeof aff === 'string') q.aff = aff;
  const fonte = v('fonte');
  if (typeof fonte === 'string') q.fonte = pulisci(fonte);
  const ter = v('terreno', 'ter', 'geografia');
  if (ter && typeof ter === 'object') applicaTerreno(M, ter, ter.nota);
  if (vm.rilievo || vm.copertura) applicaTerreno(M, { rilievo: vm.rilievo || {}, copertura: vm.copertura || {} }, vm.terNote);
  const cit = v('citta', 'città', 'cities');
  if (Array.isArray(cit)) q.cittaVista = cit;
  const sup = num(v('superficie', 'km2', 'area'));
  if (sup != null) q.superficie = sup;
  if (Array.isArray(vm.fonti)) M.fonti = unici([...M.fonti, ...listaStr(vm.fonti)]);
  M.haDati = true; M.origine.push('vista');
}
/* vista dell'anno nel formato di vmOf() del sito: {pop, popSrc, gdp{pil,pc,u}, es{t}, capi{l}, pers{l}, eco{t}, com, rel{all,gue,ten,fan,dip}, guerre{l}, prim{l}, cap, flag, ter, serie, fonti} */
function applicaVistaSito(M, vm, ctx) {
  M.vista = vm;
  const lst = o => o && Array.isArray(o.l) ? o.l.map(pulisci).filter(Boolean) : [];
  if (Array.isArray(vm.serie) && !M.epoche.length) for (const r of vm.serie) {
    const yy = num(r.anno); if (yy == null) continue;
    const q = epocaDa(M, yy);
    if (num(r.pop) != null) q.pop = num(r.pop);
    if (num(r.pc) != null) { q.pc = num(r.pc); q.unitaPil = r.u || '1990'; }
    if (r.t && !q.titolo) q.titolo = pulisci(r.t);
    if (r.aff) q.aff = r.aff;
  }
  if (vm.ter && typeof vm.ter === 'object') applicaTerreno(M, vm.ter.legacy || vm.ter, vm.ter.src);
  if (vm.flag && vm.flag.svg) M.bandieraSvg = svgAutonomo(vm.flag.svg) || M.bandieraSvg;
  else if (vm.flag && vm.flag.spec && !M.bandieraSvg) M.bandieraSvg = svgBandiera(vm.flag.spec);
  if (Array.isArray(vm.fonti)) M.fonti = unici([...M.fonti, ...listaStr(vm.fonti)]);
  const y = M.anno;
  if (!isNum(y)) return;
  if ((M.da != null && y < M.da - 25) || (M.a != null && y > M.a + 25)) return;   // lo Stato non esiste nell'anno scelto
  const q = epocaDa(M, y);
  if (num(vm.pop) != null) { q.pop = num(vm.pop); const s = vm.popSrc || {}; if (s.ia) q.ia = true; if (s.aff) q.aff = s.aff; if (s.fonte && !q.fonte) q.fonte = pulisci(s.fonte); }
  if (vm.gdp) { const g = vm.gdp; if (num(g.pil) != null) q.pil = num(g.pil); if (num(g.pc) != null) q.pc = num(g.pc); if (num(g.pil) != null || num(g.pc) != null) q.unitaPil = g.u || q.unitaPil || '1990'; if (g.aff && !q.aff) q.aff = g.aff; }
  if (vm.es && vm.es.t) q.esercito = pulisci(vm.es.t);
  q.capi = unici([...q.capi, ...lst(vm.capi)]);
  q.persone = unici([...q.persone, ...lst(vm.pers)]);
  if (vm.eco && vm.eco.t) q.economia = pulisci(vm.eco.t);
  q.commercio = unici([...q.commercio, ...listaStr(vm.com)]);
  const rel = vm.rel || {}, nomi = a => arr(a).map(r => nomeIt(typeof r === 'string' ? r : r && r.k, ctx)).filter(Boolean);
  q.alleati = unici([...q.alleati, ...nomi(rel.all)]);
  q.nemici = unici([...q.nemici, ...nomi(rel.gue)]);
  q.tensioni = unici([...q.tensioni, ...nomi(rel.ten)]);
  if (arr(rel.fan).length) q.fantocci = unici(nomi(rel.fan));
  if (arr(rel.dip).length) q.dipendenze = unici(nomi(rel.dip));
  q.guerre = unici([...q.guerre, ...lst(vm.guerre)]);
  q.primati = unici([...q.primati, ...lst(vm.prim)]);
  if (vm.cap) q.capitale = pulisci(vm.cap);
  M.haDati = true; M.origine.push('vista');
}
/* città: array di CITIES [nome, lat, lon, fondazione, [[anno, migliaia]]] oppure oggetto {nome, lat, lon, fondazione, pop, aff, fonte} */
function applicaCitta(M, c) {
  let o;
  if (Array.isArray(c)) { const m = c[5] && typeof c[5] === 'object' ? c[5] : {}; o = { nome: c[0], lat: c[1], lon: c[2], fondazione: c[3], pop: c[4], aff: m.aff, fonte: m.fonte, attestata: m.att }; }
  else o = { nome: c.nome || c.name, lat: c.lat, lon: c.lon != null ? c.lon : c.lng, fondazione: c.fondazione != null ? c.fondazione : c.fondata, pop: c.pop || c.popolazione, aff: c.aff, fonte: c.fonte, attestata: c.attestata_dal };
  const pop = arr(o.pop).filter(r => Array.isArray(r) && num(r[0]) != null && num(r[1]) != null).map(r => [num(r[0]), num(r[1])]).sort((a, b) => a[0] - b[0]);
  M.citta = { nome: pulisci(o.nome), lat: num(o.lat), lon: num(o.lon), fondazione: num(o.fondazione != null ? o.fondazione : o.attestata), attestata: o.fondazione == null && o.attestata != null || o.attestata === true, pop, aff: o.aff || 'bassa', fonte: pulisci(o.fonte || '') };
  M.nome = M.nome || M.citta.nome;
  if (M.citta.fondazione != null) M.da = M.citta.fondazione;
  if (M.citta.lat != null && M.citta.lon != null) M.luogo = { lat: M.citta.lat, lon: M.citta.lon };
  if (M.citta.fonte) M.fonti = unici([...M.fonti, M.citta.fonte]);
  if (!M.tipoDichiarato || M.tipo === 'altro') M.tipo = 'citta';
  M.haDati = true; M.origine.push('citta');
}
/* argomento pronto: TOPICS del sito {k, tipo, anno, slides:[[titolo,[punti]]]} oppure voce della biblioteca */
function applicaArgomento(M, t) {
  M.argomento = t;
  M.nome = M.nome || pulisci(t.k || t.titolo || '');
  if (num(t.da) != null) M.da = num(t.da);
  if (num(t.a) != null) M.a = num(t.a);
  if (M.da == null && num(t.anno) != null) M.da = num(t.anno);
  if (!M.tipoDichiarato || M.tipo === 'altro') M.tipo = codiceTipo(t.tipo) || M.tipo;
  M.fonti = unici([...M.fonti, ...listaStr(t.fonti)]);
  if (t.luogo && num(t.luogo[0]) != null) M.luogo = { lat: num(t.luogo[0]), lon: num(t.luogo[1]) };
  M.haDati = true; M.origine.push(t.slides ? 'argomentoSito' : 'biblioteca');
}
function applicaDati(M, d, ctx) {
  if (d == null) return;
  if (Array.isArray(d)) {
    if (typeof d[0] === 'string' && num(d[1]) != null && num(d[2]) != null) return applicaCitta(M, d);
    for (const x of d) applicaDati(M, x, ctx);
    return;
  }
  if (typeof d !== 'object') return;
  if (d.ent && typeof d.ent === 'object') applicaEnt(M, d.ent, ctx);          // oggetto "selezione" del sito {name, ent, ai}
  if (d.name && !d.n && typeof d.name === 'string') { M.alias = unici([...M.alias, d.name]); M.nome = M.nome || nomeIt(d.name, ctx); }
  if (Array.isArray(d.ep) || (d.n && Array.isArray(d.al))) applicaEnt(M, d, ctx);
  if (Array.isArray(d.serie)) { M.nome = M.nome || pulisci(d.nome || ''); M.alias = unici([...M.alias, ...arr(d.alias)]); applicaSerie(M, d.serie); }
  if (d.economia && typeof d.economia === 'object' && !Array.isArray(d.economia)) applicaDati(M, d.economia, ctx);
  if (d.politica && typeof d.politica === 'object') applicaPolitica(M, d.politica, ctx);
  if (Array.isArray(d.capi) && d.capi.some(c => c && typeof c === 'object') || Array.isArray(d.relazioni) || Array.isArray(d.capitali) || Array.isArray(d.bandiere)) applicaPolitica(M, d, ctx);
  if (d.geografia && typeof d.geografia === 'object') applicaTerreno(M, d.geografia, d.geografia.nota);
  if ((d.rilievo || d.copertura) && !d.ep) applicaTerreno(M, d, d.nota);
  if (d.ai && typeof d.ai === 'object') applicaSchedaIA(M, d.ai, ctx);
  if (d.popolazione_milioni !== undefined && !d.ep) applicaSchedaIA(M, d, ctx);
  if (d.vm && typeof d.vm === 'object') applicaVista(M, d.vm, ctx);
  if (Array.isArray(d.slides) || Array.isArray(d.sezioni) || Array.isArray(d.cronologia)) applicaArgomento(M, d);
  if ((d.pop && Array.isArray(d.pop) && num(d.lat) != null) || (num(d.lat) != null && d.fondazione != null && !d.ep)) applicaCitta(M, d);
  if (num(d.lat) != null && num(d.lon) != null && !M.luogo) M.luogo = { lat: num(d.lat), lon: num(d.lon) };
  if (Array.isArray(d.mappe)) M.mappeSito = d.mappe;
  if (d.descrizione && !M.descrizione) M.descrizione = pulisci(d.descrizione);
  if (d.nome && !M.nome) M.nome = pulisci(d.nome);
  if (Array.isArray(d.fonti) && !d.ep) M.fonti = unici([...M.fonti, ...listaStr(d.fonti)]);
}

/* ========================================================== RICERCA */
function punteggio(q, nomi) {
  q = chiave(q);
  if (!q) return 0;
  let best = 0;
  for (const n of nomi) {
    const k = chiave(n);
    if (!k) continue;
    let s = 0;
    if (k === q) s = 100;
    else if ((k.startsWith(q) || q.startsWith(k)) && Math.min(k.length, q.length) >= 4) s = 80;
    else if ((k.includes(q) || q.includes(k)) && Math.min(k.length, q.length) >= 5) s = 65;
    else {
      const pq = q.split(' ').filter(w => w.length > 2 && !/^(del|della|dei|degli|delle|dello|nel|nella|the|and|di|da)$/.test(w));
      if (pq.length && pq.every(w => k.split(' ').some(x => x === w || (x.length > 4 && w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))))) s = 55;
    }
    if (s > best) best = s;
  }
  return best;
}
function trova(q, items, nomi) {
  let best = null, bs = 0;
  for (const it of items || []) {
    const s = punteggio(q, nomi(it));
    if (s > bs) { bs = s; best = it; }
  }
  return bs >= 55 ? { voce: best, punteggio: bs } : null;
}
let PROMESSA_BIBLIOTECA = null;
function caricaBiblioteca() {
  if (Array.isArray(G.AtlasSlidesBiblioteca)) return Promise.resolve(G.AtlasSlidesBiblioteca);
  if (PROMESSA_BIBLIOTECA) return PROMESSA_BIBLIOTECA;
  if (!BASE_URL || typeof document === 'undefined') return Promise.resolve([]);
  PROMESSA_BIBLIOTECA = conTimeout(new Promise(res => {
    const el = document.createElement('script');
    el.src = BASE_URL + 'slide_biblioteca.js';
    el.onload = () => res(Array.isArray(G.AtlasSlidesBiblioteca) ? G.AtlasSlidesBiblioteca : []);
    el.onerror = () => res([]);
    document.head.appendChild(el);
  }), 10000, []);
  return PROMESSA_BIBLIOTECA;
}
async function cercaDati(M, ctx) {
  const q = M.titolo || M.nome;
  if (!q) return;
  const bib = await caricaBiblioteca();
  const prove = [];
  const voceBib = trova(q, bib, t => [t.k, ...(t.al || [])]);
  const voceTop = trova(q, ctx.topics, t => [t.k]);
  const voceEnt = trova(q, ctx.ent, e => [e.n, etichettaBreve(e.n), ...String(e.n).split(/\s*\/\s*|\s*\(|\)/), ...(e.al || []), ...(e.al || []).map(x => NOMI_IT[x] || '')]);
  const voceCit = trova(q, ctx.citta, c => [c[0], ...String(c[0]).split(/\s*\(|\)/)]);
  const nomiIdx = ctx.idx && ctx.idx.names ? Object.keys(ctx.idx.names) : [];
  const voceIdx = trova(q, nomiIdx, n => [n, NOMI_IT[n] || '']);
  const ordine = {
    paese: [voceEnt, voceIdx, voceBib, voceTop, voceCit], regione: [voceEnt, voceIdx, voceCit, voceBib, voceTop],
    citta: [voceCit, voceEnt, voceBib, voceTop], guerra: [voceBib, voceTop, voceEnt], crisi: [voceBib, voceTop, voceEnt],
    altro: [voceBib, voceTop, voceEnt, voceCit, voceIdx]
  }[M.tipo];
  for (const v of ordine) if (v) prove.push(v);
  if (!prove.length) return;
  // a parità di ordine vince il punteggio più alto, con un piccolo vantaggio a chi viene prima
  prove.forEach((v, i) => { v.peso = v.punteggio - i * 3; });
  prove.sort((a, b) => b.peso - a.peso);
  const v = prove[0].voce;
  if (v === (voceBib && voceBib.voce)) applicaArgomento(M, v);
  else if (v === (voceTop && voceTop.voce)) applicaArgomento(M, v);
  else if (v === (voceEnt && voceEnt.voce)) applicaEnt(M, v, ctx);
  else if (v === (voceCit && voceCit.voce)) applicaCitta(M, v);
  else if (v === (voceIdx && voceIdx.voce)) { M.alias = [v]; M.nome = nomeIt(v, ctx); M.haDati = true; M.origine.push('confini'); }
}
/** superfici e massima espansione dall'indice dei confini del sito */
function arricchisci(M, ctx) {
  if (M.alias.length && ctx.idx && ctx.idx.names) {
    const per = {};
    for (const n of M.alias) for (const r of ctx.idx.names[n] || []) per[r[0]] = (per[r[0]] || 0) + (num(r[1]) || 0);
    M.presenze = Object.keys(per).map(y => ({ anno: +y, km2: per[y] })).sort((a, b) => a.anno - b.anno);
    if (M.presenze.length) {
      M.massimaEspansione = M.presenze.reduce((a, b) => b.km2 > a.km2 ? b : a);
      if (M.da == null) { M.da = M.presenze[0].anno; M.daStimato = true; }
      if (M.a == null && M.presenze[M.presenze.length - 1].anno < (ctx.anni ? ctx.anni[ctx.anni.length - 1] : ORA)) M.aStimato = M.presenze[M.presenze.length - 1].anno;
    }
  }
  if (!M.nome) M.nome = M.titolo || 'Argomento';
  if (!M.titolo) M.titolo = M.nome;
  M.epoche.sort((x, y) => x.anno - y.anno);
  let prec = null;
  for (const p of M.epoche) {
    if (!p.titolo) { p.titolo = secolo(p.anno); p.titoloAuto = true; }
    // "Come sopra, più …": il testo dell'epoca precedente più l'aggiunta
    const m = p.economia && /^(come sopra|idem|come prima)[,;:.]?\s*/i.exec(p.economia);
    if (m) { const resto = p.economia.slice(m[0].length); p.economia = prec && prec.economia ? senzaPunto(prec.economia) + (resto ? '; ' + resto : '') : maiuscola(resto); }
    p.capi = uniciPersone(p.capi);
    if (p.economia) prec = p;
  }
}
function superficieIn(M, ctx, y) {
  const s = istantanea(ctx, y);
  const r = M.presenze.find(p => p.anno === s);
  return r ? r.km2 : null;
}
/** popolazione di una città (migliaia) nell'anno y: interpolazione lineare tra i dati vicini */
function popCittaIn(pop, y) {
  if (!pop || !pop.length || !isNum(y)) return null;
  if (y < pop[0][0]) return null;
  for (let i = pop.length - 1; i >= 0; i--) {
    if (pop[i][0] <= y) {
      const a = pop[i], b = pop[i + 1];
      if (!b) return y - a[0] <= 150 ? a[1] : null;
      if (b[0] - a[0] > 600) return y - a[0] <= 150 ? a[1] : null;
      return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
    }
  }
  return null;
}

/* ================================================================ GEOMETRIA */
const poligoni = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const BB = new WeakMap();
function bboxAnello(r) {
  let b = BB.get(r);
  if (b) return b;
  b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of r) { if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; }
  BB.set(r, b);
  return b;
}
function bboxFeature(f) {
  let b = BB.get(f);
  if (b) return b;
  b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pl of poligoni(f && f.geometry)) if (pl[0] && pl[0].length) {
    const r = bboxAnello(pl[0]);
    b = [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])];
  }
  BB.set(f, b);
  return b;
}
function areaAnello(r) {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
  const lat = (bboxAnello(r)[1] + bboxAnello(r)[3]) / 2;
  return Math.abs(a / 2) * Math.cos(lat * Math.PI / 180);
}
function inAnello(p, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if (((yi > p[1]) !== (yj > p[1])) && (p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi)) c = !c;
  }
  return c;
}
function inGeom(p, g) { return poligoni(g).some(pl => pl[0] && inAnello(p, pl[0]) && !pl.slice(1).some(h => inAnello(p, h))); }
function featureInPunto(features, lon, lat) {
  let migliore = null, area = Infinity;
  for (const f of features || []) {
    const b = bboxFeature(f);
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    if (inGeom([lon, lat], f.geometry)) {
      const a = (b[2] - b[0]) * (b[3] - b[1]);
      if (a < area) { area = a; migliore = f; }
    }
  }
  return migliore;
}
/** riquadro [lon0, lat0, lon1, lat1] della parte principale (92% della superficie) di un insieme di territori;
    gestisce gli Stati a cavallo dell'antimeridiano (Russia, Stati Uniti con l'Alaska…) con longitudini oltre 180 */
function riquadroPrincipale(features, punti) {
  const anelli = [];
  for (const f of features || []) for (const pl of poligoni(f && f.geometry)) if (pl[0] && pl[0].length > 2) anelli.push({ b: bboxAnello(pl[0]), a: areaAnello(pl[0]) });
  for (const p of punti || []) anelli.push({ b: [p.lon, p.lat, p.lon, p.lat], a: 0, punto: true });
  if (!anelli.length) return null;
  const tot = anelli.reduce((s, x) => s + x.a, 0);
  anelli.sort((x, y) => y.a - x.a);
  const scelti = [];
  let acc = 0;
  for (const x of anelli) {
    if (x.punto) { scelti.push(x); continue; }
    if (tot > 0 && acc >= tot * 0.92 && scelti.some(s => !s.punto)) continue;
    scelti.push(x); acc += x.a;
  }
  const calcola = sposta => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { b: r } of scelti) {
      const dx = sposta && (r[0] + r[2]) / 2 < 0 ? 360 : 0;
      b[0] = Math.min(b[0], r[0] + dx); b[2] = Math.max(b[2], r[2] + dx);
      b[1] = Math.min(b[1], r[1]); b[3] = Math.max(b[3], r[3]);
    }
    return b;
  };
  const a = calcola(false), b = calcola(true);
  return (b[2] - b[0]) < (a[2] - a[0]) - 20 ? b : a;
}
/** vista della mappa adattata al riquadro di disegno (proiezione equirettangolare con parallelo standard al centro) */
function vistaMappa(m, W, H) {
  let r = m.vista ? m.vista.slice() : riquadroPrincipale(m.fuoco || m.livelli.flatMap(l => l.features || []), m.punti);
  if (!r) r = [-20, -38, 150, 72];
  let [x0, y0, x1, y1] = r;
  const minimo = m.spanMinimo || 7;
  if (x1 - x0 < minimo) { const c = (x0 + x1) / 2; x0 = c - minimo / 2; x1 = c + minimo / 2; }
  if (y1 - y0 < minimo * 0.6) { const c = (y0 + y1) / 2; y0 = c - minimo * 0.3; y1 = c + minimo * 0.3; }
  const px = (x1 - x0) * (m.margine == null ? 0.14 : m.margine), py = (y1 - y0) * (m.margine == null ? 0.16 : m.margine);
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  if (x1 - x0 > 340) { x0 = -170; x1 = 190; }
  y0 = Math.max(y0, -72); y1 = Math.min(y1, 82);
  const lat0 = clamp((y0 + y1) / 2, -60, 60);
  const k = Math.cos(lat0 * Math.PI / 180);
  let pw = (x1 - x0) * k, ph = y1 - y0;
  const ar = W / H;
  if (pw / ph > ar) { const n = pw / ar, c = (y0 + y1) / 2; y0 = c - n / 2; y1 = c + n / 2; ph = n; }
  else { const n = ph * ar, c = (x0 + x1) / 2; x0 = c - n / k / 2; x1 = c + n / k / 2; pw = n; }
  const s = W / pw;
  const centro = (x0 + x1) / 2, taglio = centro - 180;
  return { x0, y0, x1, y1, k, s, taglio };
}
/** spostamento (±360) da applicare a un anello perché cada nella vista */
function spostaAnello(r, v) {
  const b = bboxAnello(r), c = (b[0] + b[2]) / 2;
  return c < v.taglio ? 360 : c > v.taglio + 360 ? -360 : 0;
}
const spostaLon = (lon, v) => lon < v.taglio ? lon + 360 : lon > v.taglio + 360 ? lon - 360 : lon;

/* =========================================================== COSTRUZIONE MAPPE */
const CHIAVI_COLORE = ['accento', 'accentoTenue', 'secondario', 'inchiostro', 'muto', 'verde', 'oro', 'blu', 'bruno', 'scuro'];
async function mappaStato(M, ctx, anno) {
  if (!ctx.confini || !M.alias.length || !isNum(anno)) return null;
  const y = istantanea(ctx, anno);
  ctx.progresso('Carico i confini del ' + fmtAnno(y) + '…');
  const g = await ctx.confini(y);
  if (!g) return null;
  const al = new Set(M.alias), dir = [], sog = [];
  for (const f of g.features) {
    const p = f.properties || {};
    if (al.has(p.NAME)) dir.push(f);
    else if (al.has(p.SUBJECTO) || al.has(p.PARTOF)) sog.push(f);
  }
  if (!dir.length && !sog.length) return null;
  const legenda = [];
  if (dir.length) legenda.push({ colore: 'accento', testo: 'Controllo diretto' });
  if (sog.length) legenda.push({ colore: 'accentoTenue', testo: 'Stati soggetti: vassalli, colonie, fantoccio' });
  return {
    anno: y, sfondo: g.features, fuoco: dir.length ? dir : sog,
    livelli: [{ features: sog, colore: 'accentoTenue', bordo: 'accento', opacita: 0.9 }, { features: dir, colore: 'accento', bordo: 'bordoForte', opacita: 0.95 }],
    punti: cittaDentro(dir, ctx, y), legenda,
    didascalia: 'Confini ' + nelAnno(y) + ' · historical-basemaps (A. Ourednik)'
  };
}
/** le città più popolose dentro un territorio in un anno (dalle città del sito) */
function cittaDentro(features, ctx, y, max) {
  if (!features.length || !ctx.citta || !ctx.citta.length) return [];
  const out = [];
  for (const c of ctx.citta) {
    const lat = num(c[1]), lon = num(c[2]), fond = num(c[3]);
    if (lat == null || lon == null || (fond != null && fond > y)) continue;
    if (!features.some(f => { const b = bboxFeature(f); return lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3] && inGeom([lon, lat], f.geometry); })) continue;
    const pop = popCittaIn(arr(c[4]).filter(r => Array.isArray(r)).map(r => [num(r[0]), num(r[1])]).sort((a, b) => a[0] - b[0]), y);
    out.push({ lat, lon, nome: c[0], pop: pop == null ? -1 : pop });
  }
  out.sort((a, b) => b.pop - a.pop);
  return out.slice(0, max || 5).map((p, i) => ({ lat: p.lat, lon: p.lon, nome: p.nome, principale: i === 0 }));
}
async function mappaLuogo(lat, lon, ctx, anno, nome) {
  const m = { anno: null, livelli: [], sfondo: null, punti: [{ lat, lon, nome, principale: true }], legenda: [], didascalia: '', spanMinimo: 16, margine: 0.05 };
  if (ctx.confini && isNum(anno)) {
    const y = istantanea(ctx, anno);
    ctx.progresso('Carico i confini del ' + fmtAnno(y) + '…');
    const g = await ctx.confini(y);
    if (g) {
      const f = featureInPunto(g.features, lon, lat);
      m.sfondo = g.features; m.anno = y;
      if (f) {
        m.livelli.push({ features: [f], colore: 'accentoTenue', bordo: 'accento', opacita: 0.92 });
        m.ospite = f.properties.NAME;
        m.legenda.push({ colore: 'accentoTenue', testo: nomeIt(f.properties.NAME, ctx) + ' ' + nelAnno(y) });
        const b = riquadroPrincipale([f]);
        if (b && (b[2] - b[0]) < 40 && (b[3] - b[1]) < 30) m.vista = [Math.min(b[0], lon - 4), Math.min(b[1], lat - 3), Math.max(b[2], lon + 4), Math.max(b[3], lat + 3)];
      }
      m.didascalia = 'Confini ' + nelAnno(y) + ' · historical-basemaps (A. Ourednik)';
    }
  }
  if (!m.vista) m.vista = [lon - 9, lat - 6, lon + 9, lat + 6];
  return m;
}
/** mappa con i luoghi di una guerra o di un evento, sopra i confini dell'epoca colorati per Stato */
async function mappaPunti(punti, ctx, anno) {
  const pp = punti.filter(p => isNum(p.lat) && isNum(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180);
  if (!pp.length) return null;
  const m = { anno: null, livelli: [], sfondo: null, coloraStati: true, punti: pp.map((p, i) => ({ lat: p.lat, lon: p.lon, nome: p.nome, principale: i === 0 })),
    legenda: [], didascalia: '', spanMinimo: 8, margine: 0.22 };
  if (ctx.confini && isNum(anno)) {
    const y = istantanea(ctx, anno);
    const g = await ctx.confini(y);
    if (g) { m.sfondo = g.features; m.anno = y; m.didascalia = 'Stati ' + nelAnno(y) + ' · historical-basemaps (A. Ourednik)'; }
  }
  return m;
}
/** sotto quali Stati è stato un luogo nel tempo, dalle istantanee dei confini */
async function dominazioni(lat, lon, ctx, da, a) {
  if (!ctx.confini || !ctx.anni || !ctx.anni.length) return [];
  let anni = ctx.anni.filter(y => (da == null || y >= da) && (a == null || y <= a));
  if (!anni.length) return [];
  if (anni.length > 18) {
    const scelti = new Set([anni[0], anni[anni.length - 1]]);
    for (let i = 1; i < 17; i++) scelti.add(anni[Math.round(i * (anni.length - 1) / 17)]);
    anni = [...scelti].sort((x, y) => x - y);
  }
  const righe = [];
  let i = 0;
  for (const y of anni) {
    ctx.progresso(`Cerco chi governava il luogo: epoca ${++i} di ${anni.length}…`);
    const g = await ctx.confini(y);
    if (!g) continue;
    const f = featureInPunto(g.features, lon, lat);
    const p = f ? f.properties : null;
    righe.push({ anno: y, nome: p ? p.NAME : null, sopra: p && p.SUBJECTO && p.SUBJECTO !== p.NAME ? p.SUBJECTO : null });
  }
  const out = [];
  for (const r of righe) {
    const prec = out[out.length - 1];
    if (prec && prec.nome === r.nome && prec.sopra === r.sopra) continue;
    out.push(r);
  }
  return out.filter(r => r.nome);
}

/* ================================================================ ARTICOLI
   Un po' di grammatica italiana per scrivere frasi con i nomi di Stati e città. */
const SENZA_ARTICOLO = new Set(['roma', 'venezia', 'cartagine', 'atene', 'sparta', 'genova', 'firenze', 'milano', 'napoli', 'bisanzio', 'costantinopoli',
  'israele', 'cuba', 'malta', 'cipro', 'taiwan', 'singapore', 'monaco', 'san marino', 'andorra', 'gerusalemme', 'babilonia', 'ur', 'uruk', 'tebe', 'menfi',
  'alessandria', 'parigi', 'londra', 'madrid', 'vienna', 'berlino', 'mosca', 'pechino', 'tokyo', 'haiti', 'cartagine', 'troia', 'micene', 'ninive', 'akkad']);
const MASCHILI_IN_A = new Set(['canada', 'ghana', 'kenya', 'venezuela', 'guatemala', 'nicaragua', 'panama', 'ruanda', 'rwanda', 'botswana', 'uganda',
  'sudafrica', 'congo', 'regno', 'sistema', 'clima', 'tema', 'papa', 'patriarca']);
const PLURALI = /^(stati|paesi|califfati|regni|emirati|principati|ducati|territori|popoli|imperi|khanati|sultanati|regni)\b/;
const PLURALI_FEM = /^(isole|province|repubbliche|colonie|citta stato|citta-stato)\b/;
function articolo(nome) {
  const n = etichettaBreve(str(nome).split(/\s*\/\s*/)[0]);
  const k = chiave(n);
  if (!k || SENZA_ARTICOLO.has(k) || SENZA_ARTICOLO.has(k.split(' ')[0]) && k.split(' ').length === 1) return '';
  const p = k.split(' ')[0];
  const vocale = /^[aeiouh]/.test(p) && !/^(iu|ia|ie|io)/.test(p);
  const sImpura = /^(s[bcdfgklmnpqrtvwz]|z|gn|ps|pn|x|y)/.test(p);
  if (PLURALI_FEM.test(k)) return vocale ? "l'" : 'le';
  if (PLURALI.test(k)) return vocale || sImpura ? 'gli' : 'i';
  const femminile = (/a$/.test(p) && !MASCHILI_IN_A.has(p)) || /(zione|sione|ione|ta|ice)$/.test(p) || p === 'repubblica';
  if (femminile) return vocale ? "l'" : 'la';
  if (vocale) return "l'";
  if (sImpura) return 'lo';
  return 'il';
}
/** "l'Egitto", "la Francia", "Roma", "gli Stati Uniti d'America" */
function conArticolo(nome, maiusc) {
  const a = articolo(nome), n = etichettaBreve(str(nome).split(/\s*\/\s*/)[0]);
  const t = !a ? n : a.endsWith("'") ? a + n : a + ' ' + n;
  return maiusc ? maiuscola(t) : t;
}
const PREP_ART = {
  di: { il: 'del', lo: 'dello', la: 'della', "l'": "dell'", i: 'dei', gli: 'degli', le: 'delle', '': 'di ' },
  a: { il: 'al', lo: 'allo', la: 'alla', "l'": "all'", i: 'ai', gli: 'agli', le: 'alle', '': 'a ' },
  da: { il: 'dal', lo: 'dallo', la: 'dalla', "l'": "dall'", i: 'dai', gli: 'dagli', le: 'dalle', '': 'da ' },
  in: { il: 'nel', lo: 'nello', la: 'nella', "l'": "nell'", i: 'nei', gli: 'negli', le: 'nelle', '': 'in ' },
  su: { il: 'sul', lo: 'sullo', la: 'sulla', "l'": "sull'", i: 'sui', gli: 'sugli', le: 'sulle', '': 'su ' }
};
/** preposizione articolata: conPrep('di', 'Egitto') → "dell'Egitto"; conPrep('di', 'Roma') → "di Roma" */
function conPrep(p, nome) {
  const a = articolo(nome), n = etichettaBreve(str(nome).split(/\s*\/\s*/)[0]);
  const pa = PREP_ART[p][a];
  return pa.endsWith("'") || pa.endsWith(' ') ? pa + n : pa + ' ' + n;
}
const delAnno = y => prep('del', y);
const alAnno = y => prep('al', y);
const dalAnno = y => prep('dal', y);
const unitaPil = p => p && p.unitaPil === '2011' ? 'dollari internazionali del 2011' : 'dollari internazionali del 1990';

/* ======================================================== DIVIDERE I DATI */
/** "264–241 a.C. – Prima guerra punica" → {anno:-264, testo:"Prima guerra punica", periodo:"264–241 a.C."} */
function leggiGuerra(s) {
  s = pulisci(s);
  const m = s.split(/\s+[–—-]\s+/);
  if (m.length >= 2 && /\d/.test(m[0])) return { anno: leggiAnno(m[0]), testo: m.slice(1).join(' – '), periodo: m[0] };
  const y = leggiAnno(s);
  return { anno: y, testo: s, periodo: '' };
}
/** "Imhotep, architetto della piramide" → {nome:"Imhotep", ruolo:"architetto della piramide"}; "Romolo Augustolo (476)" → {nome, date:"476"} */
function leggiPersona(s) {
  s = pulisci(s);
  let nome = s, ruolo = '', date = '';
  const par = s.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
  if (par) {
    const dentro = par[2];
    if (/\d/.test(dentro)) { nome = par[1] + (par[3] ? ' ' + par[3] : ''); date = dentro; }
    else if (/^[a-zà-ù]/.test(dentro)) { nome = par[1] + (par[3] ? ' ' + par[3] : ''); ruolo = dentro; }
  }
  const v = nome.indexOf(',');
  if (v > 0) { ruolo = (ruolo ? ruolo + ', ' : '') + nome.slice(v + 1).trim(); nome = nome.slice(0, v).trim(); }
  const tr = nome.match(/^(.*?)\s+[–—-]\s+(.*)$/);
  if (tr && !/\d/.test(tr[1])) { nome = tr[1]; ruolo = ruolo || tr[2]; }
  return { nome: nome.trim(), ruolo: ruolo.trim(), date: date.trim() };
}
const nomeProprio = n => /^[A-ZÀ-ÖØ-Þ]/.test(str(n).trim()) && !/^(Consoli|Re |Faraoni|Imperatori|Senato|Popolo|Varie|Diversi|Capi|Sultani|Califfi)\b/.test(n);
function iniziali(n) {
  const p = str(n).replace(/\([^)]*\)/g, '').split(/[\s'’-]+/).filter(w => /^[A-ZÀ-ÖØ-Þ]/.test(w) && !/^(Il|Lo|La|I|Gli|Le|De|Di|Da|Del|Della|Von|Van|Le|Of)$/.test(w));
  return (p.length ? (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')) : str(n).slice(0, 2)).toUpperCase();
}
function nomeDeck(M) { return M.titolo || M.nome; }

/* ============================================================== TESTO: STATO */
function testoStato(M, ctx, eps) {
  const L = ctx.lunghezza, breve = L === 'breve', lungo = L === 'lunga';
  const nome = M.nome || M.titolo;
  const N = conArticolo(nome, true);
  const P = {};       // paragrafi per chiave, riusati come note delle slide
  const md = ['# ' + nomeDeck(M), ''];
  const intro = [];
  if (M.da != null) {
    const durata = anniTra(M.da, M.a != null ? M.a : ORA);
    if (M.daStimato) intro.push(`${N} compare nelle mappe storiche dell'Atlante ${nelAnno(M.da)}`);
    else intro.push(`${N} nasce intorno ${alAnno(M.da)}`);
    if (M.a != null) intro[0] += ` e finisce ${nelAnno(M.a)}, dopo circa ${fmtN(sig(durata, 3))} anni di storia.`;
    else intro[0] += `: oggi ha alle spalle circa ${fmtN(sig(durata, 3))} anni di storia.`;
  } else intro.push(`${N} è uno degli Stati raccontati dall'Atlante del tempo.`);
  if (M.capitali) intro.push(/,| e | poi /.test(M.capitali) ? `Le sue capitali sono state ${M.capitali}.` : `La sua capitale è ${M.capitali}.`);
  if (M.massimaEspansione) intro.push(`Secondo le mappe storiche raggiunge la massima estensione ${nelAnno(M.massimaEspansione.anno)}, con circa ${fmtKm2(M.massimaEspansione.km2)} sotto il suo controllo diretto.`);
  if (M.focus && isNum(M.anno)) intro.push(`Questo racconto si concentra sul periodo intorno ${alAnno(M.anno)}.`);
  else if (eps.length > 1 && !breve) intro.push(`La sua storia è raccontata qui in ${eps.length} tappe: ${elenco(eps.map(p => fmtAnno(p.anno)))}.`);
  P.intro = intro.join(' ');
  md.push(P.intro, '');
  let prec = null;
  for (const p of eps) {
    const f = [];
    if (p.pop != null) {
      let s = `La popolazione è stimata in circa ${fmtPop(p.pop)}`;
      if (p.pc != null) s += `, con un PIL pro capite di circa ${fmtN(p.pc)} ${unitaPil(p)}`;
      if (p.pil != null) s += `${p.pc != null ? ' e' : ','} un PIL complessivo di circa ${fmtN(p.pil, p.pil < 10 ? 1 : 0)} miliardi`;
      f.push(s + '.');
      const pp = prec && prec.pop;
      if (pp && !breve) {
        const v = Math.round((p.pop - pp) / pp * 100);
        if (Math.abs(v) >= 10) f.push(`Rispetto ${alAnno(prec.anno)} la popolazione è ${v > 0 ? 'cresciuta' : 'calata'} di circa il ${fmtN(Math.abs(v))}%.`);
      }
    } else if (p.pc != null) f.push(`Il PIL pro capite è stimato in circa ${fmtN(p.pc)} ${unitaPil(p)}.`);
    if (p.economia) f.push(`L'economia si basa su ${minuscolaIniziale(senzaPunto(p.economia))}.`);
    if (p.commercio.length && !breve) f.push(`Vie e partner commerciali: ${elenco(p.commercio)}.`);
    if (p.esercito && !breve) f.push(`Quanto all'esercito, le stime parlano di ${minuscolaIniziale(senzaPunto(p.esercito))}.`);
    if (p.capi.length) f.push(`Tra chi guida lo Stato in questo periodo: ${elenco(p.capi.slice(0, breve ? 3 : 6))}.`);
    if (p.persone.length && !breve) f.push(`Tra le figure di spicco: ${elenco(p.persone.slice(0, 5))}.`);
    if (p.guerre.length) f.push(`${p.guerre.length > 1 ? 'Le guerre principali' : 'La guerra principale'}: ${p.guerre.map(senzaPunto).join('; ')}.`);
    const rel = [];
    if (p.alleati.length) rel.push(`alleati: ${elenco(p.alleati)}`);
    if (p.nemici.length) rel.push(`in guerra con: ${elenco(p.nemici)}`);
    if (p.tensioni.length) rel.push(`rapporti tesi con: ${elenco(p.tensioni)}`);
    if (rel.length && !breve) f.push(maiuscola(rel.join('; ')) + '.');
    if (p.primati.length && (lungo || !breve)) f.push(`Primati dell'epoca: ${p.primati.map(senzaPunto).join('; ')}.`);
    let par = f.join(' ');
    if (p.aff && !breve) par += ` _Affidabilità dei numeri: ${p.aff === 'IA' ? 'stima scritta da Claude, da verificare' : p.aff}._`;
    P['ep' + p.anno] = f.join(' ');
    md.push(`## ${fmtAnno(p.anno)}: ${p.titolo}`, '', par || 'Per questa epoca l\'Atlante non ha ancora dati dettagliati.', '');
    prec = p;
  }
  if (M.terreno && !breve) {
    const T = M.terreno, r = T.rilievo, c = T.copertura, f = [];
    if (T.nota) f.push(`Dati riferiti a: ${minuscolaIniziale(senzaPunto(T.nota))}.`);
    const rr = [];
    if (r.pianura != null) rr.push(`per il ${fmtN(r.pianura)}% pianura`);
    if (r.collina != null) rr.push(`per il ${fmtN(r.collina)}% collina`);
    if (r.montagna != null) rr.push(`per il ${fmtN(r.montagna)}% montagna`);
    if (rr.length) f.push(`Il territorio è ${elenco(rr)}.`);
    const cc = [];
    if (c.deserto != null) cc.push(`i deserti coprono il ${fmtN(c.deserto, 1)}%`);
    if (c.foreste != null) cc.push(`le foreste il ${fmtN(c.foreste, 1)}%`);
    if (c.acque != null) cc.push(`laghi e fiumi il ${fmtN(c.acque, 1)}%`);
    if (cc.length) f.push(maiuscola(elenco(cc)) + ' della superficie.');
    P.terreno = f.join(' ');
    md.push('## Il territorio', '', P.terreno, '');
  }
  const conP = eps.filter(p => p.pop != null);
  const sint = [];
  if (conP.length >= 2) {
    const a = conP[0], b = conP[conP.length - 1], mx = conP.reduce((x, y) => y.pop > x.pop ? y : x);
    sint.push(`Nelle epoche considerate la popolazione passa da circa ${fmtPop(a.pop)} ${nelAnno(a.anno)} a circa ${fmtPop(b.pop)} ${nelAnno(b.anno)}` +
      (mx !== b && mx !== a ? `, con un massimo di circa ${fmtPop(mx.pop)} ${nelAnno(mx.anno)}.` : '.'));
  }
  const conPc = eps.filter(p => p.pc != null);
  if (conPc.length >= 2) sint.push(`Il PIL pro capite, un indicatore del tenore di vita medio, va da circa ${fmtN(conPc[0].pc)} a circa ${fmtN(conPc[conPc.length - 1].pc)} dollari.`);
  if (M.massimaEspansione && !M.focus) sint.push(`Il momento di massima estensione territoriale è ${nelAnno(M.massimaEspansione.anno)}.`);
  if (M.a != null) sint.push(`La sua storia come Stato si chiude ${nelAnno(M.a)}.`);
  else if (M.da != null) sint.push('La sua storia continua ancora oggi.');
  if (sint.length) { P.sintesi = sint.join(' '); md.push('## In sintesi', '', P.sintesi, ''); }
  md.push(...blocoFonti(M, true));
  return { md: md.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', P };
}
function blocoFonti(M, confini) {
  const f = unici([...M.fonti, ...(confini && M.alias.length ? ['Confini: historical-basemaps di André Ourednik (GPL-3.0)'] : [])]);
  const out = ['## Fonti', ''];
  if (f.length) out.push(...f.map(x => '- ' + x));
  else out.push("- Dati dell'Atlante del tempo");
  out.push('', "_Testo generato dall'Atlante del tempo a partire dai suoi dati. Le cifre per le epoche antiche sono stime: indicano ordini di grandezza, non valori esatti._", '');
  return out;
}

/* ============================================================== TESTO: CITTÀ */
function testoCitta(M, ctx, dom) {
  const C = M.citta, P = {}, md = ['# ' + nomeDeck(M), ''];
  const breve = ctx.lunghezza === 'breve';
  const nome = C.nome || M.nome;
  const f = [];
  if (C.fondazione != null) {
    const rif = M.focus && isNum(M.anno) ? M.anno : ORA;
    const eta = anniTra(C.fondazione, rif);
    f.push(`${conArticolo(nome, true)} ${C.attestata ? 'è attestata almeno dal ' + fmtAnno(C.fondazione) : 'viene fondata intorno ' + alAnno(C.fondazione)}` + (eta > 0 ? (rif === ORA ? `: oggi ha circa ${fmtN(sig(eta, 3))} anni di storia.` : ` e ${nelAnno(rif)} ha circa ${fmtN(sig(eta, 3))} anni.`) : '.'));
  }
  if (dom && dom.length) {
    const ora = dom.find(r => isNum(M.anno) && r.anno <= M.anno && (!dom[dom.indexOf(r) + 1] || dom[dom.indexOf(r) + 1].anno > M.anno));
    if (ora) f.push(`${maiuscola(nelAnno(M.anno))} fa parte di: ${nomeIt(ora.nome, ctx)}${ora.sopra ? ` (che dipende da: ${nomeIt(ora.sopra, ctx)})` : ''}.`);
  }
  P.intro = f.join(' ');
  if (P.intro) md.push(P.intro, '');
  const pop = C.pop;
  if (pop.length) {
    const g = [];
    const a = pop[0], z = pop[pop.length - 1], mx = pop.reduce((x, y) => y[1] > x[1] ? y : x);
    g.push(`Le stime disponibili partono ${dalAnno(a[0])}, quando conta circa ${fmtMigliaia(a[1])} abitanti.`.replace('milioni abitanti', 'milioni di abitanti').replace('milione abitanti', 'milione di abitanti'));
    if (mx !== z && mx !== a) g.push(`Raggiunge un massimo di circa ${fmtMigliaia(mx[1])} ${nelAnno(mx[0])}.`);
    let calo = null;
    for (let i = 1; i < pop.length; i++) {
      const d = (pop[i][1] - pop[i - 1][1]) / pop[i - 1][1];
      if (d <= -0.3 && (!calo || d < calo.d)) calo = { d, da: pop[i - 1], a: pop[i] };
    }
    if (calo && !breve) g.push(`Il calo più forte avviene tra il ${fmtAnno(calo.da[0])} e il ${fmtAnno(calo.a[0])}: da circa ${fmtMigliaia(calo.da[1])} a circa ${fmtMigliaia(calo.a[1])} abitanti, un segno di crisi, guerre o epidemie.`.replace(/(milion[ei]) abitanti/g, '$1 di abitanti'));
    g.push(`L'ultimo dato, ${delAnno(z[0])}, indica circa ${fmtMigliaia(z[1])} abitanti${z[0] >= 1950 ? " (agglomerato urbano secondo l'ONU)" : ''}.`.replace(/(milion[ei]) abitanti/g, '$1 di abitanti'));
    P.popolazione = g.join(' ');
    md.push('## La popolazione nei secoli', '', P.popolazione, '');
  }
  if (dom && dom.length) {
    P.dominazioni = `Secondo le mappe storiche dell'Atlante, nei secoli ${conArticolo(nome)} è stata parte di: ` + elenco(dom.map(r => `${nomeIt(r.nome, ctx)} (${dalAnno(r.anno)})`)) + '.';
    md.push('## Sotto quali Stati', '', ...dom.map(r => `- ${maiuscola(dalAnno(r.anno))}: ${nomeIt(r.nome, ctx)}${r.sopra ? ` (dipende da: ${nomeIt(r.sopra, ctx)})` : ''}`), '',
      "_Ricostruzione dalle istantanee dei confini di historical-basemaps: tra un'istantanea e l'altra possono esserci stati altri cambi._", '');
  }
  md.push(...blocoFonti(M, dom && dom.length));
  return { md: md.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', P };
}

/* ========================================================== TESTO: ARGOMENTO */
function testoArgomento(M, ctx) {
  const t = M.argomento || {}, P = {}, md = ['# ' + nomeDeck(M), ''];
  const breve = ctx.lunghezza === 'breve';
  if (t.sottotitolo) md.push('_' + pulisci(t.sottotitolo) + '_', '');
  if (t.intro) { P.intro = pulisci(t.intro); md.push(P.intro, ''); }
  if (Array.isArray(t.slides)) {           // argomenti del sito: [[titolo, [punti]]]
    t.slides.forEach((s, i) => {
      const testo = arr(s[1]).map(frase).join(' ');
      P['s' + i] = testo;
      if (i === 0 && !t.intro) { md.push(testo, ''); P.intro = testo; }
      else md.push('## ' + pulisci(s[0]), '', testo, '');
    });
  }
  if (t.cause && t.cause.length) { P.cause = t.cause.map(frase).join(' '); md.push('## Le cause', '', ...t.cause.map(c => '- ' + frase(c)), ''); }
  if (t.cronologia && t.cronologia.length && !breve) md.push('## Cronologia', '', ...t.cronologia.map(e => `- **${fmtAnno(num(e[0]) != null ? num(e[0]) : leggiAnno(e[0]))}**: ${senzaPunto(e[1])}`), '');
  for (const [i, s] of arr(t.sezioni).entries()) {
    const testo = s.testo ? pulisci(s.testo) : arr(s.punti || s[1]).map(frase).join(' ');
    P['sez' + i] = testo;
    md.push('## ' + pulisci(s.titolo || s[0]), '', testo, '');
  }
  if (t.persone && t.persone.length && !breve) md.push('## Protagonisti', '', ...t.persone.map(p => `- **${pulisci(p[0])}**: ${senzaPunto(p[1])}`), '');
  if (t.conseguenze && t.conseguenze.length) { P.conseguenze = t.conseguenze.map(frase).join(' '); md.push('## Le conseguenze', '', ...t.conseguenze.map(c => '- ' + frase(c)), ''); }
  if (t.numeri && t.numeri.length && !breve) md.push('## In numeri', '', ...t.numeri.map(n => `- **${pulisci(n[0])}** ${senzaPunto(n[1])}`), '');
  if (t.citazione && t.citazione[0]) md.push(`> «${pulisci(t.citazione[0])}» — ${pulisci(t.citazione[1] || '')}`, '');
  if (t.chiusura) { P.chiusura = pulisci(t.chiusura); md.push('## In sintesi', '', P.chiusura, ''); }
  md.push(...blocoFonti(M, false));
  return { md: md.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', P };
}

/* ==================================================================== DECK */
function nuovoDeck(M, ctx) {
  return {
    __atlante: VERSIONE, titolo: nomeDeck(M), sottotitolo: '', periodo: '', tipo: TIPI[M.tipo] || 'Altro', tipoCodice: M.tipo,
    tema: ctx.tema, anno: M.anno, focus: M.focus, slides: [], testo: '', fonti: [], ai: false, fonteContenuti: 'dati',
    avviso: null, creato: new Date().toISOString(), da: M.da, a: M.a
  };
}
function slide(tipo, titolo, extra) {
  return Object.assign({ tipo, titolo: pulisci(titolo), punti: [], note: '', ord: 50, pri: 5 }, extra || {});
}
/** tiene le slide fisse (copertina, fonti) e le più importanti fino a n, nell'ordine logico */
function scegliSlide(cand, n) {
  const fissi = cand.filter(s => s.fisso), altri = cand.filter(s => !s.fisso);
  const posti = Math.max(0, n - fissi.length);
  const scelti = altri.slice().sort((a, b) => (a.pri - b.pri) || (a.ord - b.ord)).slice(0, posti);
  return [...fissi, ...scelti].sort((a, b) => a.ord - b.ord);
}
/** al massimo `max` eventi ben distribuiti nel tempo, tenendo il primo e l'ultimo */
function scegliEventi(ev, max) {
  ev = ev.filter(e => isNum(e.anno) && e.testo).sort((a, b) => a.anno - b.anno);
  const fusi = [];
  for (const e of ev) {
    const p = fusi[fusi.length - 1];
    if (p && p.anno === e.anno) { if (!chiave(p.testo).includes(chiave(e.testo))) p.testo = p.testo + ' · ' + e.testo; p.peso = Math.max(p.peso || 0, e.peso || 0); }
    else fusi.push(Object.assign({}, e));
  }
  if (fusi.length <= max) return fusi;
  const scelti = [fusi[0], fusi[fusi.length - 1]];
  const resto = fusi.slice(1, -1);
  while (scelti.length < max && resto.length) {
    let best = -1, bv = -Infinity;
    resto.forEach((e, i) => {
      const d = Math.min(...scelti.map(s => Math.abs(posTempo(s.anno) - posTempo(e.anno))));
      const v = d + (e.peso || 0) * 0.04;
      if (v > bv) { bv = v; best = i; }
    });
    scelti.push(resto.splice(best, 1)[0]);
  }
  return scelti.sort((a, b) => a.anno - b.anno);
}
const notaAff = a => !a ? 'stima' : a === 'IA' ? 'stima di Claude, da verificare' : 'stima · affidabilità ' + a;
function campiona(righe, max, tieni) {
  if (righe.length <= max) return righe.slice();
  const idx = new Set([0, righe.length - 1, ...(tieni || []).map(r => righe.indexOf(r)).filter(i => i >= 0)]);
  for (let i = 1; idx.size < max && i < max * 3; i++) idx.add(Math.round(i * (righe.length - 1) / (max - 1)));
  return [...idx].sort((a, b) => a - b).slice(0, max).map(i => righe[i]);
}

/* ------------------------------------------------------------- STATO */
function eventiStato(M, eps) {
  const ev = [];
  if (M.da != null && !M.daStimato) ev.push({ anno: M.da, testo: M.tipo === 'citta' ? 'Fondazione' : 'Nascita dello Stato', peso: 3 });
  for (const p of eps) if (!p.titoloAuto) ev.push({ anno: p.anno, testo: p.titolo, peso: 2 });
  for (const p of eps) for (const g of p.guerre) { const x = leggiGuerra(g); if (isNum(x.anno)) ev.push({ anno: x.anno, testo: x.testo, peso: 1 }); }
  for (const g of M.guerre) if (isNum(g.da) && (g.importanza || 1) >= 2) ev.push({ anno: g.da, testo: g.nome, peso: g.importanza });
  if (M.a != null) ev.push({ anno: M.a, testo: 'Fine dello Stato', peso: 3 });
  return scegliEventi(ev, 8);
}
function personeStato(M, eps, anno) {
  const out = [];
  const tol = !isNum(anno) ? 0 : anno < 0 ? 100 : anno < 1500 ? 50 : 25;
  const capiM = M.capi.filter(c => !isNum(anno) || ((c.da == null || c.da <= anno + tol) && (c.a != null ? c.a >= anno - tol : (c.da != null && anno - c.da <= 60))))
    .slice().sort((x, y) => ((y.importanza || 1) - (x.importanza || 1)) || ((x.da == null ? 1e9 : x.da) - (y.da == null ? 1e9 : y.da)));
  const persone = M.persone.filter(p => !isNum(anno) || (p.nascita != null && p.nascita <= anno + 10 && (p.morte != null ? p.morte : p.nascita + 75) >= anno - tol / 2))
    .slice().sort((x, y) => (y.importanza || 1) - (x.importanza || 1));
  for (const c of capiM) out.push({ nome: c.nome, ruolo: c.titolo ? maiuscola(c.titolo) : 'Capo di Stato', date: fmtPeriodo(c.da, c.a) });
  for (const p of eps) for (const c of p.capi) {
    const x = leggiPersona(c);
    if (!nomeProprio(x.nome)) continue;
    out.push({ nome: x.nome, ruolo: x.ruolo ? maiuscola(x.ruolo) : 'Al potere', date: x.date || ('intorno ' + alAnno(p.anno)) });
  }
  for (const p of eps) for (const c of p.persone) {
    const x = leggiPersona(c);
    if (!nomeProprio(x.nome)) continue;
    out.push({ nome: x.nome, ruolo: x.ruolo ? maiuscola(x.ruolo) : 'Figura di spicco', date: x.date || secolo(p.anno) });
  }
  for (const c of persone) out.push({ nome: c.nome, ruolo: maiuscola(c.ruolo || 'Figura di spicco'), date: fmtPeriodo(c.nascita, c.morte) });
  // alterna capi e altre figure perché la slide non mostri solo i primi capi
  const capi = out.filter(x => /^(Al potere|Capo|Re|Imperat|Faraon|Sultan|Califf|Presidente|Zar)/i.test(x.ruolo)), altri = out.filter(x => !capi.includes(x));
  const mix = [];
  while (capi.length || altri.length) { if (capi.length) mix.push(capi.shift()); if (altri.length) mix.push(altri.shift()); }
  return unici(mix, x => x.nome).slice(0, 6);
}
/** le epoche vicine a quella scelta (n prima e n dopo) */
function vicine(ep, p, n) { const i = ep.indexOf(p); return i < 0 ? [p] : ep.slice(Math.max(0, i - n), i + n + 1); }
/** toglie i doppioni di persone scritte in modi diversi ("Traiano" e "Traiano, imperatore (98–117)"), tenendo la versione più completa */
function uniciPersone(l) {
  const m = new Map();
  for (const x of l) { const k = chiave(leggiPersona(x).nome || x); const v = m.get(k); if (!v || String(x).length > String(v).length) m.set(k, x); }
  return [...m.values()];
}
function puntiEpoca(p) {
  return [
    p.pop != null && `Popolazione: circa ${fmtPop(p.pop)}`,
    p.pc != null && `PIL pro capite: circa ${fmtN(p.pc)} $${p.pil != null ? ` · PIL ${fmtN(p.pil, p.pil < 10 ? 1 : 0)} miliardi` : ''}`,
    p.economia && `Economia: ${senzaPunto(p.economia)}`,
    p.esercito && `Esercito: ${senzaPunto(p.esercito)}`,
    p.capi.length && `Al potere: ${elenco(uniciPersone(p.capi).slice(0, 4))}`,
    p.guerre.length ? `Guerre: ${p.guerre.slice(0, 2).map(g => leggiGuerra(g).testo + (leggiGuerra(g).periodo ? ` (${leggiGuerra(g).periodo})` : '')).join('; ')}` : (p.primati.length && `Primato: ${senzaPunto(p.primati[0])}`)
  ].filter(Boolean);
}
async function deckStato(M, ctx, n) {
  const focus = M.focus && isNum(M.anno);
  const epF = focus ? epocaIn(M, M.anno) : null;
  const eps = focus ? (epF ? [epF] : []) : M.epoche;
  const T = testoStato(M, ctx, eps);
  const D = nuovoDeck(M, ctx);
  const nome = etichettaBreve(nomeDeck(M));
  const S = [];
  const periodo = M.da != null ? (M.a == null ? fmtAnno(M.da) + ' – oggi' : fmtPeriodo(M.da, M.a)) : '';
  const ultimo = eps.length ? eps[eps.length - 1].anno : (M.presenze.length ? M.presenze[M.presenze.length - 1].anno : M.anno);
  const annoCop = focus ? M.anno : (isNum(M.anno) ? M.anno : ultimo);
  const mCop = await mappaStato(M, ctx, annoCop);
  const sotto = focus && epF ? `${fmtAnno(M.anno)} · ${epF.titolo}` : (M.capitali ? (/,| e | poi /.test(M.capitali) ? 'Capitali: ' : 'Capitale: ') + M.capitali : '');
  D.sottotitolo = sotto; D.periodo = periodo;
  S.push(slide('copertina', nomeDeck(M), {
    kicker: focus ? 'Paese · ' + nelAnno(M.anno) : 'Paese · storia e dati', sottotitolo: sotto, periodo, bandieraSvg: M.bandieraSvg, mappa: mCop,
    da: M.da, a: M.a, annoEvidenza: focus ? M.anno : null, ord: 0, fisso: true, note: T.P.intro
  }));
  // numeri chiave
  const nums = [];
  if (focus && epF) {
    if (epF.pop != null) nums.push({ valore: fmtPopBreve(epF.pop), etichetta: 'abitanti ' + nelAnno(epF.anno), nota: notaAff(epF.aff) });
    const sup = superficieIn(M, ctx, M.anno);
    if (sup) nums.push({ valore: fmtKm2Breve(sup), etichetta: 'di territorio ' + nelAnno(istantanea(ctx, M.anno)), nota: 'controllo diretto, dalle mappe' });
    if (epF.pc != null) nums.push({ valore: fmtN(epF.pc) + ' $', etichetta: 'PIL pro capite', nota: unitaPil(epF) });
    if (epF.pil != null) nums.push({ valore: fmtN(epF.pil, epF.pil < 10 ? 1 : 0) + ' mld $', etichetta: 'PIL complessivo', nota: unitaPil(epF) });
    if (nums.length < 4 && epF.pop != null && sup) nums.push({ valore: fmtN(epF.pop * 1e6 / sup, epF.pop * 1e6 / sup < 10 ? 1 : 0), etichetta: 'abitanti per km²', nota: 'densità calcolata' });
  } else {
    if (M.da != null) nums.push({ valore: fmtN(sig(anniTra(M.da, M.a != null ? M.a : ORA), 3)) + ' anni', etichetta: M.a != null ? 'di storia, ' + fmtPeriodo(M.da, M.a) : 'di storia, ' + dalAnno(M.da) + ' a oggi', nota: M.daStimato ? 'presenza nelle mappe' : 'date indicative' });
    if (M.massimaEspansione) nums.push({ valore: fmtKm2Breve(M.massimaEspansione.km2), etichetta: 'massima espansione ' + nelAnno(M.massimaEspansione.anno), nota: 'controllo diretto, dalle mappe' });
    const conPop = eps.filter(p => p.pop != null);
    if (conPop.length) { const m = conPop.reduce((x, y) => y.pop > x.pop ? y : x); nums.push({ valore: fmtPopBreve(m.pop), etichetta: 'abitanti ' + nelAnno(m.anno), nota: 'massimo stimato · ' + (m.aff || 'stima') }); }
    const conPc = eps.filter(p => p.pc != null);
    if (conPc.length) { const u = conPc[conPc.length - 1]; nums.push({ valore: fmtN(u.pc) + ' $', etichetta: 'PIL pro capite ' + nelAnno(u.anno), nota: unitaPil(u) }); }
  }
  if (nums.length >= 2) S.push(slide('numeri', focus ? `${nome} ${nelAnno(M.anno)} in numeri` : `${nome} in numeri`, {
    numeri: nums.slice(0, 4), ord: 10, pri: 1, note: T.P.sintesi || T.P.intro,
    commento: M.capitali && !focus ? (/,| e | poi /.test(M.capitali) ? 'Capitali: ' : 'Capitale: ') + M.capitali : ''
  }));
  // massima espansione
  if (M.massimaEspansione && (!focus || istantanea(ctx, M.anno) !== M.massimaEspansione.anno)) {
    const mm = await mappaStato(M, ctx, M.massimaEspansione.anno);
    if (mm) {
      const nSog = mm.livelli[0].features.length;
      const pt = [`Circa ${fmtKm2(M.massimaEspansione.km2)} sotto controllo diretto`];
      if (nSog) pt.push(`${nSog} ${nSog === 1 ? 'territorio dipendente' : 'territori dipendenti'} (vassalli, colonie, Stati fantoccio)`);
      if (M.presenze.length > 1) pt.push(`Presente nelle mappe di ${M.presenze.length} epoche, ${dalAnno(M.presenze[0].anno)} ${alAnno(M.presenze[M.presenze.length - 1].anno)}`);
      if (mm.punti.length) pt.push(`Città principali: ${elenco(mm.punti.map(p => p.nome))}`);
      S.push(slide('mappa', 'Massima espansione: ' + fmtAnno(M.massimaEspansione.anno), { mappa: mm, punti: pt, ord: focus ? 45 : 20, pri: focus ? 3 : 1.5,
        note: `${conArticolo(M.nome, true)} raggiunge la massima estensione ${nelAnno(M.massimaEspansione.anno)}, con circa ${fmtKm2(M.massimaEspansione.km2)}. In rosso il territorio controllato direttamente, in rosa gli Stati che ne dipendono.` }));
    }
  }
  // cronologia
  const ev = eventiStato(M, focus ? M.epoche : eps);
  if (ev.length >= 3) S.push(slide('cronologia', 'Le tappe principali', { eventi: ev, ord: 30, pri: focus ? 2.6 : 2.2,
    note: 'Le tappe principali: ' + ev.map(e => `${fmtAnno(e.anno)}, ${minuscolaIniziale(e.testo)}`).join('; ') + '.' }));
  // epoche
  const conPop = eps.filter(p => p.pop != null);
  const mxPop = conPop.length ? conPop.reduce((x, y) => y.pop > x.pop ? y : x) : null;
  // in una storia completa: solo epoche con un nome vero (non i secoli aggiunti dalle serie economiche), al massimo 6
  const vere = eps.filter(p => !p.titoloAuto);
  const epCand = focus ? eps : campiona(vere.length >= 2 ? vere : eps, Math.min(6, Math.max(2, n - 3)), mxPop ? [mxPop] : []);
  for (const [i, p] of epCand.entries()) {
    const mp = await mappaStato(M, ctx, focus ? M.anno : p.anno);
    const pri = focus ? 0.9 : p === mxPop ? 2.3 : i === 0 ? 2.4 : i === epCand.length - 1 ? 2.5 : 3.5 + i * 0.01;
    S.push(slide('punti', `${fmtAnno(focus ? M.anno : p.anno)} · ${p.titolo}`, {
      punti: puntiEpoca(p), mappa: mp, anno: p.anno, ord: 40 + i, pri, note: T.P['ep' + p.anno] || '',
      didascalia: p.aff ? 'Numeri: ' + notaAff(p.aff) : ''
    }));
  }
  // prima e dopo (solo con il fuoco su un anno)
  if (focus && epF) {
    const i = M.epoche.indexOf(epF), a = M.epoche[i - 1], b = M.epoche[i + 1];
    const pt = [];
    if (a) pt.push(`Prima, ${nelAnno(a.anno)}: ${a.titoloAuto ? '' : a.titolo}${a.pop != null ? `, circa ${abitanti(a.pop)}` : ''}`);
    pt.push(`Ora, ${nelAnno(epF.anno)}: ${epF.titoloAuto ? '' : epF.titolo}${epF.pop != null ? `, circa ${abitanti(epF.pop)}` : ''}`);
    if (b) pt.push(`Dopo, ${nelAnno(b.anno)}: ${b.titoloAuto ? '' : b.titolo}${b.pop != null ? `, circa ${abitanti(b.pop)}` : ''}`);
    if (pt.length > 1) S.push(slide('punti', 'Prima e dopo', { punti: pt.map(x => x.replace(/: , /g, ': ')), anno: M.anno, ord: 50, pri: 2.5 }));
  }
  // grafici
  const serie = (focus ? M.epoche : eps);
  const gp = serie.filter(p => p.pop != null), gc = serie.filter(p => p.pc != null);
  const grafici = [];
  if (gp.length >= 2) grafici.push({ tipo: 'colonne', titolo: 'Popolazione (milioni)', etichette: gp.map(p => fmtAnno(p.anno)), valori: gp.map(p => p.pop), decimali: Math.max(...gp.map(p => p.pop)) < 10 ? 1 : 0, colore: 'accento', evidenzia: focus ? gp.indexOf(epF) : -1 });
  if (gc.length >= 2) grafici.push({ tipo: 'colonne', titolo: 'PIL pro capite (' + unitaPil(gc[0]).replace('dollari internazionali', 'dollari') + ')', etichette: gc.map(p => fmtAnno(p.anno)), valori: gc.map(p => p.pc), decimali: 0, colore: 'secondario', evidenzia: focus ? gc.indexOf(epF) : -1 });
  if (grafici.length) {
    const pt = [];
    if (gp.length >= 2) { const m = gp.reduce((x, y) => y.pop > x.pop ? y : x); pt.push(`Popolazione massima stimata: ${fmtPop(m.pop)} ${nelAnno(m.anno)}`); }
    if (gc.length >= 2) { const m = gc.reduce((x, y) => y.pc > x.pc ? y : x); pt.push(`PIL pro capite più alto: ${fmtN(m.pc)} $ ${nelAnno(m.anno)}`); }
    S.push(slide('grafico', 'Popolazione e ricchezza nel tempo', { grafici, punti: pt, ord: 60, pri: focus ? 2.8 : 2,
      didascalia: 'Stime: per le epoche antiche indicano solo ordini di grandezza.', note: T.P.sintesi || pt.join('. ') + '.' }));
  }
  // persone
  const pers = personeStato(M, focus ? [epF].filter(Boolean) : eps, focus ? M.anno : null);
  if (pers.length >= 2) S.push(slide('persone', focus ? 'Chi conta ' + nelAnno(M.anno) : 'Protagonisti', { persone: pers, ord: 70, pri: focus ? 1.8 : 3,
    note: 'Tra i protagonisti: ' + pers.map(p => p.nome + (p.ruolo ? ', ' + minuscolaIniziale(p.ruolo) : '')).join('; ') + '.' }));
  // alleanze e guerre
  const all = unici(eps.flatMap(p => p.alleati)), nem = unici(eps.flatMap(p => p.nemici)), ten = unici(eps.flatMap(p => p.tensioni)).filter(x => !nem.includes(x));
  if (all.length + nem.length + ten.length >= 2) S.push(slide('confronto', focus ? 'Alleati e nemici ' + nelAnno(M.anno) : 'Alleati e nemici', {
    colonne: [{ titolo: 'Alleati', punti: all.length ? all.slice(0, 6) : ['Nessuna alleanza nei dati'], colore: 'verde' },
      { titolo: 'Guerre e rivalità', punti: [...nem, ...ten.map(t => t + ' (tensioni)')].slice(0, 6), colore: 'accento' }],
    ord: 75, pri: focus ? 2 : 3.4, note: [all.length && `Alleati: ${elenco(all)}.`, nem.length && `In guerra con: ${elenco(nem)}.`, ten.length && `Rapporti tesi con: ${elenco(ten)}.`].filter(Boolean).join(' ') }));
  // economia
  const conEco = (focus && epF ? vicine(M.epoche, epF, 2) : eps).filter(p => p.economia);
  if (conEco.length >= 2) S.push(slide('tabella', 'Su cosa si basa l\'economia', {
    tabella: { intestazioni: ['Epoca', 'Economia', 'Commerci'], larghezze: [0.2, 0.47, 0.33], righe: conEco.slice(0, 6).map(p => [fmtAnno(p.anno), maiuscola(senzaPunto(p.economia)), elenco(p.commercio.slice(0, 4)) || '—']) },
    ord: 80, pri: focus ? 2.2 : 4.2, note: conEco.map(p => `${maiuscola(nelAnno(p.anno))} l'economia si basa su ${minuscolaIniziale(senzaPunto(p.economia))}.`).join(' ') }));
  // primati
  const prim = eps.flatMap(p => p.primati.map(x => ({ anno: p.anno, testo: senzaPunto(x) }))).concat(M.primati.map(x => ({ anno: x.anno, testo: x.testo })));
  if (prim.length) S.push(slide('punti', 'Primati nel mondo', { punti: prim.slice(prim.length >= 2 ? 1 : 0, 6).map(x => (isNum(x.anno) ? fmtAnno(x.anno) + ': ' : '') + x.testo), evidenza: prim.length >= 2 ? prim[0].testo : null,
    ord: 85, pri: prim.length >= 2 ? (focus ? 2.4 : 4) : 4.6, note: 'Primati: ' + prim.map(x => x.testo).join('; ') + '.' }));
  // territorio
  if (M.terreno) S.push(slide('terreno', 'Il territorio', { terreno: M.terreno, ord: 90, pri: 3.2, note: T.P.terreno || '' }));
  // tabella riassuntiva
  if (eps.length >= 3) S.push(slide('tabella', 'I numeri per epoca', {
    tabella: { intestazioni: ['Anno', 'Fase', 'Popolazione', 'PIL pro capite', 'Affidabilità'], larghezze: [0.12, 0.38, 0.17, 0.16, 0.17], numeriche: [false, false, true, true, false],
      righe: eps.slice(0, 9).map(p => [fmtAnno(p.anno), p.titolo, p.pop != null ? fmtPop(p.pop) : '—', p.pc != null ? fmtN(p.pc) + ' $' : '—', p.aff || '—']) },
    ord: 95, pri: 4.4, note: 'La tabella riassume le stime dell\'Atlante per ogni epoca. Più si va indietro nel tempo, più le cifre sono incerte.' }));
  S.push(slideFonti(M, D, true));
  D.slides = scegliSlide(S, n);
  D.testo = T.md;
  D.fonti = M.fonti;
  return D;
}
function slideFonti(M, D, confini) {
  const f = unici([...M.fonti, ...(confini && (M.alias.length || D.ai) ? ['Confini: historical-basemaps di André Ourednik (GPL-3.0)'] : []), "Dati e testi: Atlante del tempo"]);
  return slide('fonti', 'Fonti e affidabilità', { punti: f.slice(0, 12), ord: 1000, fisso: true,
    avvertenza: D.ai ? 'Testi scritti con Claude a partire dai dati dell\'Atlante: verifica date e numeri prima di usarli.' : 'Le cifre per l\'antichità sono stime: indicano ordini di grandezza. Affidabilità: alta (statistiche ufficiali), media (ricostruzioni 1820–1950), bassa (1000–1820), molto bassa (antichità).',
    note: 'Le fonti principali sono elencate qui. ' + (D.ai ? 'Parte dei contenuti è stata scritta con l\'intelligenza artificiale.' : 'I dati vengono dall\'Atlante del tempo.') });
}

/* ------------------------------------------------------------- CITTÀ */
async function deckCitta(M, ctx, n) {
  const C = M.citta, nome = C.nome || M.nome;
  const focus = M.focus && isNum(M.anno);
  const D = nuovoDeck(M, ctx);
  const dom = (C.lat != null && C.lon != null) ? await dominazioni(C.lat, C.lon, ctx, C.fondazione, null) : [];
  const T = testoCitta(M, ctx, dom);
  const S = [];
  const annoMappa = isNum(M.anno) ? M.anno : (ctx.anni && ctx.anni.length ? ctx.anni[ctx.anni.length - 1] : null);
  const mCop = C.lat != null ? await mappaLuogo(C.lat, C.lon, ctx, annoMappa, nome) : null;
  const periodo = C.fondazione != null ? fmtAnno(C.fondazione) + ' – oggi' : '';
  const sotto = [C.fondazione != null ? (C.attestata ? 'Attestata almeno dal ' + fmtAnno(C.fondazione) : 'Fondata intorno ' + alAnno(C.fondazione)) : '', mCop && mCop.ospite ? `${maiuscola(nelAnno(mCop.anno))} fa parte di: ${nomeIt(mCop.ospite, ctx)}` : ''].filter(Boolean).join(' · ');
  D.sottotitolo = sotto; D.periodo = periodo;
  S.push(slide('copertina', nomeDeck(M), { kicker: 'Città', sottotitolo: sotto, periodo, mappa: mCop, da: C.fondazione, a: null, annoEvidenza: focus ? M.anno : null, ord: 0, fisso: true, note: T.P.intro }));
  const pop = C.pop;
  const nums = [];
  const rif = focus ? M.anno : ORA;
  if (C.fondazione != null) nums.push({ valore: fmtAnno(C.fondazione), etichetta: C.attestata ? 'prima attestazione' : 'anno di fondazione', nota: 'data indicativa' });
  if (C.fondazione != null && anniTra(C.fondazione, rif) > 0) nums.push({ valore: fmtN(sig(anniTra(C.fondazione, rif), 3)) + ' anni', etichetta: focus ? 'di storia ' + nelAnno(M.anno) : 'di storia fino a oggi', nota: '' });
  const mx = pop.length ? pop.reduce((x, y) => y[1] > x[1] ? y : x) : null;
  if (mx) nums.push({ valore: fmtMigliaiaBreve(mx[1]), etichetta: 'abitanti ' + nelAnno(mx[0]), nota: 'massimo stimato' });
  if (focus) { const v = popCittaIn(pop, M.anno); if (v != null) nums.push({ valore: fmtMigliaiaBreve(v), etichetta: 'abitanti ' + nelAnno(M.anno), nota: 'stima interpolata' }); }
  else if (pop.length && pop[pop.length - 1] !== mx) { const z = pop[pop.length - 1]; nums.push({ valore: fmtMigliaiaBreve(z[1]), etichetta: 'abitanti ' + nelAnno(z[0]), nota: z[0] >= 1950 ? 'agglomerato urbano (ONU)' : 'ultimo dato' }); }
  if (nums.length >= 2) S.push(slide('numeri', nome + ' in numeri', { numeri: nums.slice(0, 4), ord: 10, pri: 1, note: T.P.popolazione || T.P.intro }));
  if (pop.length >= 3) {
    const righe = campiona(pop, 12, [mx]);
    S.push(slide('grafico', 'La popolazione nei secoli', {
      grafici: [{ tipo: 'colonne', titolo: 'Abitanti (migliaia)', etichette: righe.map(r => fmtAnno(r[0])), valori: righe.map(r => r[1]), decimali: 0, colore: 'accento',
        evidenzia: focus ? righe.findIndex((r, i) => r[0] <= M.anno && (!righe[i + 1] || righe[i + 1][0] > M.anno)) : righe.indexOf(mx) }],
      punti: [mx && `Massimo: circa ${fmtMigliaia(mx[1])} abitanti ${nelAnno(mx[0])}`, `Prima stima: ${fmtMigliaia(pop[0][1])} ${nelAnno(pop[0][0])}`, `Ultimo dato: ${fmtMigliaia(pop[pop.length - 1][1])} ${nelAnno(pop[pop.length - 1][0])}`].filter(Boolean).map(s => s.replace(/(milion[ei]) abitanti/, '$1 di abitanti')),
      didascalia: 'Fonti: ' + (C.fonte || 'Chandler, Modelski, ONU') + '. Prima del 1800 le cifre sono stime.', ord: 30, pri: 1.5, note: T.P.popolazione || '' }));
  }
  if (dom.length >= 2) S.push(slide('cronologia', 'Sotto quali Stati', { eventi: scegliEventi(dom.map(r => ({ anno: r.anno, testo: nomeIt(r.nome, ctx) + (r.sopra ? ` (dipende da: ${nomeIt(r.sopra, ctx)})` : '') })), 8),
    ord: 40, pri: 1.8, note: T.P.dominazioni || '', didascalia: 'Dalle istantanee dei confini: tra due istantanee possono esserci stati altri cambi.' }));
  if (mx && C.lat != null && (!mCop || istantanea(ctx, mx[0]) !== mCop.anno)) {
    const m2 = await mappaLuogo(C.lat, C.lon, ctx, mx[0], nome);
    if (m2 && m2.anno != null) S.push(slide('mappa', `${nome} ${nelAnno(mx[0])}`, { mappa: m2, punti: [`Il momento di massima popolazione: circa ${fmtMigliaia(mx[1])} abitanti`.replace(/(milion[ei]) abitanti/, '$1 di abitanti'),
      m2.ospite ? `Fa parte di: ${nomeIt(m2.ospite, ctx)}` : null].filter(Boolean), ord: 50, pri: 2.5 }));
  }
  const momenti = [];
  if (C.fondazione != null) momenti.push(`${fmtAnno(C.fondazione)}: ${C.attestata ? 'prima attestazione' : 'fondazione'}`);
  for (let i = 1; i < pop.length; i++) {
    const d = (pop[i][1] - pop[i - 1][1]) / pop[i - 1][1];
    if (d <= -0.35) momenti.push(`${fmtAnno(pop[i - 1][0])}–${fmtAnno(pop[i][0])}: crollo da ${fmtMigliaia(pop[i - 1][1])} a ${fmtMigliaia(pop[i][1])}`);
    else if (d >= 1.5 && pop[i][0] - pop[i - 1][0] <= 300) momenti.push(`${fmtAnno(pop[i - 1][0])}–${fmtAnno(pop[i][0])}: forte crescita, da ${fmtMigliaia(pop[i - 1][1])} a ${fmtMigliaia(pop[i][1])}`);
  }
  if (momenti.length >= 3) S.push(slide('punti', 'Crescite e crisi', { punti: momenti.slice(0, 6), anno: mx ? mx[0] : null, ord: 60, pri: 3, note: 'I cambiamenti più forti della popolazione indicano periodi di crescita o di crisi (guerre, epidemie, spostamento dei commerci).' }));
  S.push(slideFonti(M, D, dom.length > 0));
  D.dominazioni = dom;
  D.slides = scegliSlide(S, n);
  D.testo = T.md;
  D.fonti = M.fonti;
  return D;
}

/* ------------------------------------------------------- ARGOMENTI PRONTI */
async function deckArgomento(M, ctx, n) {
  const t = M.argomento, D = nuovoDeck(M, ctx), T = testoArgomento(M, ctx), S = [];
  const da = num(t.da) != null ? num(t.da) : num(t.anno), a = num(t.a);
  const luoghi = arr(t.luoghi).map(l => ({ nome: pulisci(l[0]), lat: num(l[1]), lon: num(l[2]), testo: pulisci(l[3] || '') })).filter(l => l.lat != null && l.lon != null);
  const mL = luoghi.length ? await mappaPunti(luoghi, ctx, isNum(da) ? da : M.anno) : null;
  const periodo = isNum(da) ? fmtPeriodo(da, a != null ? a : da) : '';
  if (Array.isArray(t.slides)) {
    const [p0, ...resto] = t.slides;
    const sotto = arr(p0 && p0[1]).join(' · ');
    D.sottotitolo = sotto; D.periodo = periodo;
    S.push(slide('copertina', pulisci(p0 ? p0[0] : M.nome), { kicker: D.tipo, sottotitolo: sotto, periodo, mappa: mL, da, a: a != null ? a : da, ord: 0, fisso: true, note: T.P.s0 || T.P.intro }));
    resto.forEach((s, i) => S.push(slide('punti', s[0], { punti: arr(s[1]).map(pulisci), anno: leggiAnno(s[0]), ord: 10 + i, pri: 1 + i * 0.1, note: T.P['s' + (i + 1)] || '' })));
  } else {
    D.sottotitolo = pulisci(t.sottotitolo || ''); D.periodo = periodo;
    S.push(slide('copertina', pulisci(t.k || M.nome), { kicker: D.tipo, sottotitolo: D.sottotitolo, periodo, mappa: mL, da, a: a != null ? a : da, ord: 0, fisso: true, note: T.P.intro || '' }));
    if (t.contesto && t.contesto.length) S.push(slide('punti', t.titoloContesto || 'Il contesto', { punti: t.contesto.map(pulisci), anno: da, ord: 10, pri: 1.1, note: T.P.intro || '' }));
    if (t.numeri && t.numeri.length >= 2) S.push(slide('numeri', 'In numeri', { numeri: t.numeri.slice(0, 4).map(x => ({ valore: pulisci(x[0]), etichetta: pulisci(x[1]), nota: pulisci(x[2] || '') })), ord: 15, pri: 1.3,
      note: t.numeri.map(x => `${x[0]} ${x[1]}`).join('; ') + '.' }));
    if (t.cronologia && t.cronologia.length >= 3) S.push(slide('cronologia', 'Cronologia', { eventi: scegliEventi(t.cronologia.map(e => ({ anno: num(e[0]) != null ? num(e[0]) : leggiAnno(e[0]), testo: pulisci(e[1]) })), 8), ord: 20, pri: 1,
      note: t.cronologia.map(e => `${fmtAnno(num(e[0]) != null ? num(e[0]) : leggiAnno(e[0]))}: ${senzaPunto(e[1])}`).join('; ') + '.' }));
    if (t.cause && t.cause.length) S.push(slide('confronto', t.titoloConfronto || 'Cause e conseguenze', { colonne: [{ titolo: 'Cause', punti: t.cause.map(pulisci), colore: 'secondario' }, { titolo: 'Conseguenze', punti: arr(t.conseguenze).map(pulisci), colore: 'accento' }],
      ord: 60, pri: 1.5, note: [T.P.cause, T.P.conseguenze].filter(Boolean).join(' ') }));
    if (mL) S.push(slide('mappa', 'I luoghi', { mappa: mL, punti: luoghi.slice(0, 6).map(l => l.nome + (l.testo ? ': ' + l.testo : '')), ord: 25, pri: 1.8,
      note: 'I luoghi principali: ' + luoghi.map(l => l.nome + (l.testo ? ' (' + l.testo + ')' : '')).join('; ') + '.' }));
    if (t.persone && t.persone.length >= 2) S.push(slide('persone', 'Protagonisti', { persone: t.persone.slice(0, 6).map(p => { const x = leggiPersona(p[0]); return { nome: x.nome, ruolo: maiuscola(pulisci(p[1] || x.ruolo)), date: pulisci(p[2] || x.date) }; }), ord: 40, pri: 2,
      note: 'Protagonisti: ' + t.persone.map(p => `${p[0]}, ${p[1] || ''}`).join('; ') + '.' }));
    arr(t.sezioni).forEach((s, i) => S.push(slide('punti', pulisci(s.titolo || s[0]), { punti: arr(s.punti || s[1]).map(pulisci), anno: leggiAnno(s.anno || s[2] || ''), ord: 30 + i, pri: 2.5 + i * 0.1, note: T.P['sez' + i] || '' })));
    if (t.citazione && t.citazione[0]) S.push(slide('citazione', 'Una frase celebre', { citazione: { testo: pulisci(t.citazione[0]), autore: pulisci(t.citazione[1] || '') }, ord: 70, pri: 3, note: pulisci(t.citazione[2] || '') }));
    if (t.chiusura) S.push(slide('punti', 'Perché è importante', { punti: arr(t.eredita || []).length ? t.eredita.map(pulisci) : [pulisci(t.chiusura)], ord: 90, pri: 2.8, note: T.P.chiusura || '' }));
  }
  S.push(slideFonti(M, D, !!mL));
  D.slides = scegliSlide(S, n);
  D.testo = T.md;
  D.fonti = M.fonti;
  D.fonteContenuti = M.origine.includes('biblioteca') ? 'biblioteca' : 'dati';
  return D;
}

/* ------------------------------------------------------- REGIONE / LUOGO */
async function deckLuogo(M, ctx, n) {
  const D = nuovoDeck(M, ctx), S = [];
  const { lat, lon } = M.luogo;
  const dom = await dominazioni(lat, lon, ctx, null, null);
  const annoMappa = isNum(M.anno) ? M.anno : (ctx.anni && ctx.anni.length ? ctx.anni[ctx.anni.length - 1] : null);
  const m = await mappaLuogo(lat, lon, ctx, annoMappa, M.nome);
  S.push(slide('copertina', nomeDeck(M), { kicker: TIPI[M.tipo], sottotitolo: m && m.ospite ? `${maiuscola(nelAnno(m.anno))} fa parte di: ${nomeIt(m.ospite, ctx)}` : '', mappa: m, ord: 0, fisso: true }));
  if (dom.length >= 2) S.push(slide('cronologia', 'Chi ha governato questi luoghi', { eventi: scegliEventi(dom.map(r => ({ anno: r.anno, testo: nomeIt(r.nome, ctx) })), 8), ord: 20, pri: 1,
    note: 'Nei secoli il territorio è stato parte di: ' + dom.map(r => `${nomeIt(r.nome, ctx)} (${dalAnno(r.anno)})`).join(', ') + '.' }));
  D.testo = ['# ' + nomeDeck(M), '', dom.length ? 'Secondo le mappe storiche dell\'Atlante, nei secoli questi luoghi sono stati parte di:' : '', '', ...dom.map(r => `- ${maiuscola(dalAnno(r.anno))}: ${nomeIt(r.nome, ctx)}`), '',
    ...blocoFonti(M, true)].join('\n').replace(/\n{3,}/g, '\n\n');
  S.push(slideFonti(M, D, true));
  D.slides = scegliSlide(S, n);
  return D;
}

/* ------------------------------------------------------------- SENZA DATI */
function deckMinimo(M, ctx) {
  const D = nuovoDeck(M, ctx);
  D.fonteContenuti = 'minimo';
  D.avviso = "L'Atlante non ha ancora dati su questo argomento: con Claude (sul sito pubblicato su claude.ai) puoi generare slide e testo su qualsiasi argomento.";
  D.slides = [
    slide('copertina', nomeDeck(M), { kicker: D.tipo, sottotitolo: '', ord: 0, fisso: true, da: isNum(M.anno) ? M.anno : null, a: isNum(M.anno) ? M.anno : null }),
    slide('punti', 'Mancano i dati', { punti: ["L'Atlante non ha ancora una scheda su questo argomento",
      'Prova con un paese, una città o un argomento pronto (guerre mondiali, crisi del 1929, peste nera…)',
      'Sul sito pubblicato su claude.ai il pulsante «Genera con Claude» scrive slide e testo su qualsiasi argomento'], ord: 10 })
  ];
  D.testo = `# ${nomeDeck(M)}\n\n${D.avviso}\n`;
  D.vuoto = true;
  return D;
}

/* ---------------------------------------------------- RIFINITURE DEL DECK */
/** ogni slide ha sempre titolo, punti e note, così anche un visore semplice la può mostrare */
function completaSlide(D) {
  for (const s of D.slides) {
    if (!s.punti || !s.punti.length) {
      if (s.tipo === 'numeri') s.punti = (s.numeri || []).map(x => `${x.valore}: ${x.etichetta}`);
      else if (s.tipo === 'cronologia') s.punti = (s.eventi || []).map(e => `${fmtAnno(e.anno)}: ${e.testo}`);
      else if (s.tipo === 'persone') s.punti = (s.persone || []).map(p => p.nome + (p.ruolo ? ', ' + minuscolaIniziale(p.ruolo) : '') + (p.date ? ` (${p.date})` : ''));
      else if (s.tipo === 'confronto') s.punti = (s.colonne || []).map(c => `${c.titolo}: ${elenco(c.punti)}`);
      else if (s.tipo === 'citazione' && s.citazione) s.punti = [`«${s.citazione.testo}»${s.citazione.autore ? ' (' + s.citazione.autore + ')' : ''}`];
      else if (s.tipo === 'tabella' && s.tabella) s.punti = s.tabella.righe.map(r => r.filter(c => c && c !== '—').join(' · '));
      else if (s.tipo === 'terreno' && s.terreno) {
        const r = s.terreno.rilievo, c = s.terreno.copertura;
        s.punti = [Object.keys(r).length && 'Rilievo: ' + Object.entries(r).map(([k, v]) => `${k} ${fmtN(v)}%`).join(', '),
          Object.keys(c).length && 'Copertura: ' + Object.entries(c).map(([k, v]) => `${k === 'acque' ? 'laghi e fiumi' : k} ${fmtN(v, 1)}%`).join(', ')].filter(Boolean);
      } else if (s.tipo === 'copertina') s.punti = [s.sottotitolo, s.periodo].filter(Boolean);
    }
    s.punti = arr(s.punti).map(pulisci).filter(Boolean);
    if (!s.note) s.note = s.punti.map(frase).join(' ');
  }
  return D;
}

/* ====================================================================== IA
   Percorso con Claude: il sito passa ai(prompt) → testo (solo sulla versione pubblicata su claude.ai).
   Il formato di risposta è a righe con marcatori @: regge anche se la risposta viene troncata. */
const STRUTTURE_AI = {
  paese: "origini, fasi principali, apogeo, economia e società, guerre e rapporti con gli altri popoli, declino o età contemporanea, eredità",
  regione: "geografia e risorse, popoli e Stati che l'hanno governata nei secoli, momenti chiave, economia e cultura, la regione oggi",
  citta: 'fondazione e origini, crescita, dominazioni, monumenti e cultura, economia, popolazione nei secoli, la città oggi',
  guerra: 'contesto e cause, schieramenti, fasi e battaglie principali, protagonisti, esito, conseguenze, numeri (durata, forze in campo, perdite stimate)',
  crisi: 'contesto, cause, scoppio e propagazione, effetti su economia e società, risposte dei governi, conseguenze di lungo periodo, che cosa ha insegnato',
  altro: 'contesto, fatti principali, protagonisti, conseguenze, eredità'
};
const PAROLE_TESTO = { breve: 350, media: 700, lunga: 1300 };
function compatta(o) {
  if (Array.isArray(o)) { const a = o.map(compatta).filter(v => v != null && v !== '' && !(Array.isArray(v) && !v.length)); return a.length ? a : null; }
  if (o && typeof o === 'object') {
    const r = {};
    for (const [k, v] of Object.entries(o)) { const c = compatta(v); if (c != null && c !== '' && !(Array.isArray(c) && !c.length) && !(typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length)) r[k] = c; }
    return r;
  }
  return o;
}
function datiPerAI(M, ctx, extra) {
  const o = { nome: M.nome, inizio: M.da, fine: M.a, capitali: M.capitali };
  if (M.massimaEspansione) o.massima_espansione = { anno: M.massimaEspansione.anno, km2: Math.round(M.massimaEspansione.km2) };
  if (M.epoche.length) o.epoche = M.epoche.map(p => ({ anno: p.anno, fase: p.titolo, popolazione_milioni: p.pop, pil_pro_capite: p.pc, pil_miliardi: p.pil,
    unita_pil: (p.pc != null || p.pil != null) ? unitaPil(p) : null, esercito: p.esercito, capi: p.capi, persone: p.persone, economia: p.economia,
    commercio: p.commercio, alleati: p.alleati, nemici: p.nemici, tensioni: p.tensioni, guerre: p.guerre, primati: p.primati, affidabilita: p.aff }));
  if (M.terreno) o.territorio_percentuali = { rilievo: M.terreno.rilievo, copertura: M.terreno.copertura, riferito_a: M.terreno.nota };
  if (M.citta) o.citta = { fondazione: M.citta.fondazione, lat: M.citta.lat, lon: M.citta.lon, abitanti_migliaia_per_anno: M.citta.pop };
  if (M.capi.length) o.capi = M.capi.slice(0, 20);
  if (M.guerre.length) o.guerre = M.guerre.slice(0, 20);
  if (M.argomento) { const t = M.argomento; o.scheda = { sottotitolo: t.sottotitolo, cronologia: t.cronologia, persone: t.persone, numeri: t.numeri, cause: t.cause, conseguenze: t.conseguenze, slide: t.slides }; }
  if (extra && extra.dominazioni && extra.dominazioni.length) o.stati_nel_tempo = extra.dominazioni.map(r => ({ dal: r.anno, stato: nomeIt(r.nome, ctx) }));
  if (M.fonti.length) o.fonti_del_sito = M.fonti;
  let c = compatta(o) || {};
  let s = JSON.stringify(c);
  const togli = [['epoche', 'persone'], ['epoche', 'commercio'], ['epoche', 'primati'], ['epoche', 'tensioni'], ['epoche', 'esercito'], ['capi'], ['guerre'], ['fonti_del_sito']];
  for (const t of togli) {
    if (s.length <= 6500) break;
    if (t.length === 2 && Array.isArray(c[t[0]])) c[t[0]].forEach(x => { delete x[t[1]]; });
    else delete c[t[0]];
    s = JSON.stringify(c);
  }
  if (s.length > 6500 && Array.isArray(c.epoche)) { c.epoche = campiona(c.epoche, 6); s = JSON.stringify(c); }
  return s.length > 2 ? s.slice(0, 8000) : '';
}
function promptAI(M, ctx, K, riservate, extra) {
  const tipo = TIPI[M.tipo].toLowerCase();
  const dati = M.haDati ? datiPerAI(M, ctx, extra) : '';
  const parole = PAROLE_TESTO[ctx.lunghezza] || 700;
  const geo = M.tipo === 'guerra' || M.tipo === 'regione' || M.tipo === 'citta' || M.tipo === 'paese';
  const righe = [
    `Sei uno storico e un ottimo divulgatore. Scrivi in italiano, per studenti delle scuole superiori, una presentazione e un testo su: ${tipo} «${M.titolo || M.nome}».`,
    M.focus && isNum(M.anno) ? `Concentrati sul periodo intorno ${alAnno(M.anno)}.` : (isNum(M.anno) ? `Sulla mappa del sito è scelto l'anno ${fmtAnno(M.anno)}: usalo come riferimento solo se è utile.` : ''),
    dati ? `Questi sono i dati dell'Atlante del tempo su questo argomento. Usali e non contraddirli; sono stime, quindi segnala le incertezze.\n<dati>\n${dati}\n</dati>` : '',
    '',
    `Prepara ${K} slide di contenuto (la copertina${riservate ? ', ' + riservate : ''} e le fonti le aggiunge il sito).`,
    `Struttura consigliata: ${STRUTTURE_AI[M.tipo] || STRUTTURE_AI.altro}.`,
    'Tipi di slide disponibili (variali):',
    '- punti: da 3 a 5 punti elenco',
    '- numeri: da 2 a 4 numeri chiave, una riga per numero: "- valore | spiegazione breve"',
    '- cronologia: da 4 a 8 eventi in ordine di tempo, una riga per evento: "- anno | evento" (anno come numero intero, negativo per gli anni a.C.)',
    '- persone: da 3 a 6 protagonisti, una riga per persona: "- nome | ruolo | date"',
    '- confronto: due colonne (per esempio cause e conseguenze): una riga "@A titolo della prima colonna" seguita dai suoi punti, poi "@B titolo della seconda colonna" seguita dai suoi punti',
    '- luoghi: da 3 a 6 luoghi importanti con coordinate decimali: "- nome | latitudine | longitudine | perché è importante"',
    '- citazione: solo una frase celebre autentica e ben attestata: "- testo | autore"',
    `Includi almeno una cronologia${M.tipo === 'guerra' || M.tipo === 'crisi' ? ' e un confronto tra cause e conseguenze' : ''}${geo && !riservate.includes('mappa') ? ', e una slide luoghi' : ''}.`,
    '',
    "Rispondi SOLO in questo formato, senza nient'altro prima o dopo:",
    '@TITOLO titolo della presentazione',
    '@SOTTOTITOLO una frase di sintesi, al massimo 15 parole',
    '@PERIODO anno di inizio | anno di fine',
    '@SLIDE titolo della slide | tipo | anno di riferimento (facoltativo)',
    '- punto',
    '- punto',
    '@NOTE da 2 a 4 frasi discorsive che chi presenta dice a voce',
    '(ripeti @SLIDE per ogni slide)',
    '@TESTO',
    `testo divulgativo di circa ${parole} parole, in paragrafi separati da una riga vuota, con titoletti che iniziano con "## "`,
    '@FONTI',
    '- opera di riferimento reale (autore, titolo, anno)',
    '',
    'Regole: punti di al massimo 15 parole, senza punto finale; date e numeri verificabili; scrivi "circa" per le stime; non inventare fonti né citazioni; niente markdown nei titoli.'
  ];
  return righe.filter((r, i) => r !== '' || righe[i - 1] !== '').join('\n').trim();
}

const pulisciAI = s => pulisci(str(s).replace(/^#+\s*/, '').replace(/^["«“]+|["»”]+$/g, '')).replace(/[.:]$/, '');
function rigaElenco(r) {
  const m = str(r).trim().match(/^(?:[-•*–—]|\d{1,2}[.)])\s*(.*)$/);
  return m ? pulisci(m[1]) : '';
}
function tipoAI(v) {
  const k = chiave(v);
  if (/^(numer|dat|cifr|statist)/.test(k)) return 'numeri';
  if (/^(cronolog|timeline|linea|date|tappe)/.test(k)) return 'cronologia';
  if (/^(person|protagon|personagg)/.test(k)) return 'persone';
  if (/^(confront|caus|due colonne|colonne|prima e dopo)/.test(k)) return 'confronto';
  if (/^(luog|mapp|geograf)/.test(k)) return 'luoghi';
  if (/^(citaz|frase|quote)/.test(k)) return 'citazione';
  return 'punti';
}
function tentaJSON(t) {
  const m = t.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}
/** legge la risposta di Claude (formato @, oppure JSON, oppure markdown) */
function analizzaRispostaAI(testo) {
  const R = { titolo: '', sottotitolo: '', periodo: null, slides: [], testo: '', fonti: [] };
  let t = str(testo).replace(/\r/g, '').replace(/^```[a-z]*\s*$/gim, '');
  if (!t.trim()) return R;
  if (!/^\s*@\s*(SLIDE|TITOLO|TESTO)/im.test(t)) {
    const j = tentaJSON(t);
    if (j && (j.slides || j.titolo)) {
      R.titolo = pulisciAI(j.titolo || ''); R.sottotitolo = pulisciAI(j.sottotitolo || '');
      R.slides = arr(j.slides).map(s => ({ titolo: pulisciAI(s.titolo || s.title || ''), tipo: tipoAI(s.tipo || 'punti'), anno: null, righe: arr(s.punti || s.points).map(pulisci), note: pulisci(s.note || ''), colonne: null }));
      R.testo = str(j.testo || j.text || ''); R.fonti = arr(j.fonti).map(pulisci);
      R.slides = R.slides.map(convertiSlideAI).filter(Boolean);
      return R;
    }
    // markdown semplice: i titoletti ## diventano slide
    let cur = null;
    for (const r of t.split('\n')) {
      const h = r.match(/^#{1,3}\s+(.*)$/);
      if (h) { if (/^#\s/.test(r) && !R.titolo) { R.titolo = pulisciAI(h[1]); continue; } cur = { titolo: pulisciAI(h[1]), tipo: 'punti', righe: [], note: '' }; R.slides.push(cur); continue; }
      const x = rigaElenco(r);
      if (cur && x) cur.righe.push(x);
      else if (cur && r.trim()) cur.note += (cur.note ? ' ' : '') + pulisci(r);
    }
    R.slides.forEach(s => { if (!s.righe.length && s.note) s.righe = s.note.split(/(?<=[.!?])\s+/).slice(0, 4).map(senzaPunto); });
    R.testo = t;
    R.slides = R.slides.map(convertiSlideAI).filter(Boolean);
    return R;
  }
  let modo = null, cur = null, col = null;
  const testoRighe = [];
  for (const raw of t.split('\n')) {
    const r = raw.trim();
    const m = r.match(/^@\s*([A-Za-zÀ-ú]+)\s*:?\s*(.*)$/);
    if (m && /^(titolo|sottotitolo|periodo|slide|note|testo|fonti|a|b)$/i.test(m[1])) {
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === 'titolo') { R.titolo = pulisciAI(v); modo = null; }
      else if (k === 'sottotitolo') { R.sottotitolo = pulisciAI(v); modo = null; }
      else if (k === 'periodo') { const p = v.split('|'); R.periodo = [leggiAnno(p[0]), leggiAnno(p[1] || '')]; modo = null; }
      else if (k === 'slide') {
        const p = v.split('|').map(x => x.trim());
        cur = { titolo: pulisciAI(p[0]), tipo: tipoAI(p[1] || ''), anno: p[2] ? leggiAnno(p[2]) : null, righe: [], note: '', colonne: null };
        R.slides.push(cur); col = null; modo = 'slide';
      } else if (k === 'note') { if (cur) cur.note = pulisci(v); modo = 'note'; }
      else if (k === 'testo') { modo = 'testo'; if (v) testoRighe.push(v); }
      else if (k === 'fonti') { modo = 'fonti'; if (v && rigaElenco('- ' + v)) R.fonti.push(pulisci(v)); }
      else if (cur) { cur.colonne = cur.colonne || []; col = { titolo: pulisciAI(v), punti: [] }; cur.colonne.push(col); modo = 'slide'; }
      continue;
    }
    if (modo === 'testo') { testoRighe.push(raw); continue; }
    if (modo === 'fonti') { const x = rigaElenco(r) || pulisci(r); if (x) R.fonti.push(x); continue; }
    if (modo === 'note' && cur) {
      if (!r) continue;
      if (!rigaElenco(r)) { cur.note += ' ' + pulisci(r); continue; }
      modo = 'slide';
    }
    if (modo === 'slide' && cur) { const x = rigaElenco(r); if (x) (col ? col.punti : cur.righe).push(x); }
  }
  R.testo = testoRighe.join('\n').trim();
  R.slides = R.slides.map(convertiSlideAI).filter(Boolean);
  return R;
}
function convertiSlideAI(s) {
  if (!s || !s.titolo) return null;
  const base = { titolo: s.titolo, note: pulisci(s.note || ''), anno: s.anno, daAI: true };
  const campi = r => r.split('|').map(x => pulisci(x));
  const punti = () => s.righe.map(r => accorcia(r.replace(/\s*\|\s*/g, ': '), 24));
  if (s.tipo === 'numeri') {
    const n = s.righe.map(campi).filter(c => c[0] && c[1]).map(c => ({ valore: accorcia(c[0], 4), etichetta: accorcia(c[1], 14), nota: c[2] || '' }));
    if (n.length >= 2) return Object.assign(base, { tipo: 'numeri', numeri: n.slice(0, 4) });
  } else if (s.tipo === 'cronologia') {
    const ev = s.righe.map(campi).map(c => ({ anno: leggiAnno(c[0]), testo: accorcia(c.slice(1).join(' ') || '', 16) })).filter(e => isNum(e.anno) && e.testo);
    if (ev.length >= 3) return Object.assign(base, { tipo: 'cronologia', eventi: scegliEventi(ev, 8) });
  } else if (s.tipo === 'persone') {
    const p = s.righe.map(campi).filter(c => c[0]).map(c => { const x = leggiPersona(c[0]); return { nome: x.nome, ruolo: maiuscola(accorcia(c[1] || x.ruolo, 10)), date: c[2] || x.date }; });
    if (p.length >= 2) return Object.assign(base, { tipo: 'persone', persone: p.slice(0, 6) });
  } else if (s.tipo === 'confronto') {
    const c = (s.colonne || []).filter(x => x.titolo && x.punti.length);
    if (c.length >= 2) return Object.assign(base, { tipo: 'confronto', colonne: [{ titolo: c[0].titolo, punti: c[0].punti.slice(0, 6).map(x => accorcia(x, 18)), colore: 'secondario' }, { titolo: c[1].titolo, punti: c[1].punti.slice(0, 6).map(x => accorcia(x, 18)), colore: 'accento' }] });
    if (c.length === 1) s.righe = c[0].punti;
  } else if (s.tipo === 'luoghi') {
    const l = s.righe.map(campi).map(c => ({ nome: c[0], lat: num(c[1]), lon: num(c[2]), testo: c.slice(3).join(' ') })).filter(x => x.nome && x.lat != null && x.lon != null && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180);
    if (l.length >= 1) return Object.assign(base, { tipo: 'luoghi', luoghi: l.slice(0, 7), punti: l.slice(0, 6).map(x => accorcia(x.nome + (x.testo ? ': ' + x.testo : ''), 18)) });
  } else if (s.tipo === 'citazione') {
    const c = s.righe.map(campi).find(c => c[0]);
    if (c) return Object.assign(base, { tipo: 'citazione', citazione: { testo: pulisci(c[0]).replace(/^[«"“]|[»"”]$/g, ''), autore: c[1] || '' } });
  }
  const pt = punti();
  if (!pt.length && !base.note) return null;
  return Object.assign(base, { tipo: 'punti', punti: pt.length ? pt.slice(0, 6) : base.note.split(/(?<=[.!?])\s+/).slice(0, 4).map(senzaPunto) });
}

async function deckConAI(M, ctx, n, ai, opz) {
  // slide costruite dai dati del sito, da affiancare a quelle scritte da Claude
  let base = null, extra = {};
  if (M.haDati) {
    try { base = await deckDati(M, ctx, 40); } catch (e) { base = null; }
    if (base && base.dominazioni) extra.dominazioni = base.dominazioni;
  }
  const visive = base ? base.slides.filter(s => !s.fisso && ['mappa', 'grafico', 'numeri', 'terreno'].includes(s.tipo)) : [];
  const ordineV = { mappa: 1, grafico: 2, numeri: 3, terreno: 4 };
  visive.sort((a, b) => ordineV[a.tipo] - ordineV[b.tipo]);
  const k = Math.min(visive.length, n >= 9 ? 3 : n >= 6 ? 2 : n >= 5 ? 1 : 0);
  const dati = visive.slice(0, k);
  const K = clamp(n - 2 - k, 2, 16);
  const nomiRis = { mappa: 'una mappa', grafico: 'un grafico con i numeri', numeri: 'i numeri chiave', terreno: 'il territorio' };
  const riservate = dati.map(s => nomiRis[s.tipo]).join(', ');
  const prompt = promptAI(M, ctx, K, riservate, extra);
  ctx.progresso('Claude sta scrivendo slide e testo…');
  let risposta;
  try { risposta = await ai(prompt); }
  catch (e) {
    const D = base ? base : (M.argomento ? await deckArgomento(M, ctx, n) : deckMinimo(M, ctx));
    D.slides = scegliSlide(D.slides, n);
    D.erroreAI = { code: e && e.code || 'errore', message: e && e.message || String(e) };
    D.avviso = e && e.code === 'rate_limited' ? 'Claude ha ricevuto troppe richieste: ho usato i dati del sito. Riprova tra poco.'
      : e && e.code === 'not_granted' ? 'Permesso per Claude non concesso: ho usato i dati del sito.' : 'Claude non ha risposto: ho usato i dati del sito.';
    return D;
  }
  const testo = typeof risposta === 'string' ? risposta : (risposta && (risposta.text || risposta.testo)) || '';
  const R = analizzaRispostaAI(testo);
  if (!R.slides.length && !R.testo) {
    const D = base ? base : deckMinimo(M, ctx);
    D.slides = scegliSlide(D.slides, n);
    D.avviso = 'La risposta di Claude non era leggibile: ho usato i dati del sito.';
    return D;
  }
  const D = nuovoDeck(M, ctx);
  D.ai = true; D.fonteContenuti = base ? 'misto' : 'claude';
  D.titolo = R.titolo || M.titolo || M.nome;
  const da = R.periodo && isNum(R.periodo[0]) ? R.periodo[0] : M.da, a = R.periodo && isNum(R.periodo[1]) ? R.periodo[1] : M.a;
  D.periodo = isNum(da) ? (a == null && M.tipo !== 'guerra' && M.tipo !== 'crisi' ? fmtAnno(da) + ' – oggi' : fmtPeriodo(da, a != null ? a : da)) : '';
  D.sottotitolo = R.sottotitolo || (base && base.sottotitolo) || '';
  const copBase = base && base.slides.find(s => s.tipo === 'copertina');
  const S = [slide('copertina', D.titolo, { kicker: D.tipo + (M.focus && isNum(M.anno) ? ' · ' + nelAnno(M.anno) : ''), sottotitolo: D.sottotitolo, periodo: D.periodo,
    bandieraSvg: M.bandieraSvg, mappa: copBase ? copBase.mappa : null, da, a: a != null ? a : (M.tipo === 'guerra' || M.tipo === 'crisi' ? da : null), annoEvidenza: M.focus ? M.anno : null,
    ord: 0, fisso: true, note: (R.slides[0] && R.slides[0].note) || (copBase && copBase.note) || '' })];
  const annoMappa = isNum(da) ? da : M.anno;
  for (const [i, s] of R.slides.entries()) {
    const o = Object.assign({}, s, { ord: 10 + i * 10, pri: 1 + i * 0.01 });
    if (s.tipo === 'luoghi') {
      const m = await mappaPunti(s.luoghi, ctx, isNum(s.anno) ? s.anno : annoMappa);
      if (m) { o.tipo = 'mappa'; o.mappa = m; }
      else { o.tipo = 'punti'; }
      delete o.luoghi;
    }
    S.push(slide(o.tipo, o.titolo, o));
  }
  const L = R.slides.length * 10;
  const posti = [15, 25, 10 + Math.floor(R.slides.length / 2) * 10 + 5, L + 5];
  dati.forEach((s, i) => S.push(Object.assign({}, s, { ord: posti[i] || L + 6 + i, pri: 1.5 + i * 0.01 })));
  M.fonti = unici([...R.fonti, ...(dati.length ? M.fonti.slice(0, 3) : [])]);
  S.push(slideFonti(M, D, dati.some(s => s.tipo === 'mappa') || S.some(s => s.mappa)));
  D.slides = scegliSlide(S, n);
  // testo
  let md = R.testo ? R.testo.replace(/^\s*#\s+.*\n/, '') : D.slides.filter(s => !s.fisso).map(s => `## ${s.titolo}\n\n${s.note || s.punti.map(frase).join(' ')}`).join('\n\n');
  md = `# ${D.titolo}\n\n${D.sottotitolo ? '_' + D.sottotitolo + '_\n\n' : ''}${md.trim()}\n`;
  if (base && M.epoche.length >= 2) {
    md += '\n## I numeri dell\'Atlante\n\n| Anno | Fase | Popolazione | PIL pro capite | Affidabilità |\n|---|---|---|---|---|\n' +
      M.epoche.map(p => `| ${fmtAnno(p.anno)} | ${p.titolo} | ${p.pop != null ? fmtPop(p.pop) : '—'} | ${p.pc != null ? fmtN(p.pc) + ' $' : '—'} | ${p.aff || '—'} |`).join('\n') + '\n';
  }
  md += '\n## Fonti\n\n' + (M.fonti.length ? M.fonti.map(f => '- ' + f).join('\n') : '- Atlante del tempo') +
    "\n\n_Testo scritto con Claude a partire dai dati dell'Atlante del tempo: verifica date e numeri prima di usarlo._\n";
  D.testo = md;
  D.fonti = M.fonti;
  if (base && base.dominazioni) D.dominazioni = base.dominazioni;
  return D;
}

/* ================================================================= IMPAGINAZIONE
   Ogni slide diventa una lista di "primitive" (testi, rettangoli, mappe, grafici…) in pollici su 13,333 × 7,5.
   Le stesse primitive vengono disegnate su canvas (PNG) e scritte in PowerPoint, così i due risultati coincidono. */
let CTX_MISURA = null;
function ctxMisura() {
  if (!CTX_MISURA) { const c = document.createElement('canvas'); c.width = c.height = 8; CTX_MISURA = c.getContext('2d'); }
  return CTX_MISURA;
}
/* famiglie di caratteri usate per misurare: quelle dello schermo (PNG) o quelle di PowerPoint (Cambria, Calibri) */
const FAM_SCHERMO = { titolo: FONT.titolo, corpo: FONT.corpo };
const FAM_PPTX = { titolo: "Cambria, Georgia, 'Times New Roman', serif", corpo: "Calibri, Carlito, Arial, sans-serif" };
let FAM = FAM_SCHERMO;
function fontCss(stile, pt, peso, corsivo, scala) {
  const px = pt * 4 / 3 * (scala || 1);
  return `${corsivo ? 'italic ' : ''}${peso || (stile === 'titolo' ? FONT.pesoTitolo : FONT.pesoCorpo)} ${px.toFixed(2)}px ${stile === 'titolo' ? FAM.titolo : FAM.corpo}`;
}
const CACHE_MISURE = new Map();
function larghezzaTesto(t, font) {
  const k = font + '\u0001' + t;
  let v = CACHE_MISURE.get(k);
  if (v == null) { const c = ctxMisura(); c.font = font; v = c.measureText(t).width; if (CACHE_MISURE.size > 20000) CACHE_MISURE.clear(); CACHE_MISURE.set(k, v); }
  return v;
}
function avvolgi(testo, font, maxPx) {
  const parole = str(testo).split(/\s+/).filter(Boolean), righe = [];
  let riga = '';
  for (let p of parole) {
    const prova = riga ? riga + ' ' + p : p;
    if (larghezzaTesto(prova, font) <= maxPx) { riga = prova; continue; }
    if (riga) { righe.push(riga); riga = ''; }
    while (larghezzaTesto(p, font) > maxPx && p.length > 3) {     // parola più lunga della riga: si spezza
      let i = p.length - 1;
      while (i > 1 && larghezzaTesto(p.slice(0, i) + '-', font) > maxPx) i--;
      righe.push(p.slice(0, i) + '-'); p = p.slice(i);
    }
    riga = p;
  }
  if (riga) righe.push(riga);
  return righe;
}
function ellissi(riga, font, maxPx) {
  let r = riga.replace(/[\s,;:.–-]+$/, '');
  while (r.length > 1 && larghezzaTesto(r + '…', font) > maxPx) r = r.replace(/\s*\S+$/, '') || r.slice(0, -1);
  return r + '…';
}
/** sceglie la dimensione del carattere (pt) perché i paragrafi stiano nel riquadro w × h (pollici) */
function adatta(paragrafi, o) {
  paragrafi = arr(paragrafi).map(pulisci).filter(Boolean);
  const W = Math.max(0.3, o.w - (o.rientro || 0)) * PPI * (o.margine || 0.95);
  const il = o.interlinea || 1.2, sp = o.spazio || 0;
  const misura = (pt) => {
    const font = fontCss(o.stile, pt, o.peso, o.corsivo);
    const blocchi = paragrafi.map(p => avvolgi(p, font, W));
    const lh = pt * il / 72, s = pt * sp / 72;
    const h = blocchi.reduce((t, b) => t + b.length * lh, 0) + Math.max(0, blocchi.length - 1) * s;
    return { pt, font, blocchi, lh, sp: s, altezza: h };
  };
  const passo = o.passo || 1;
  for (let pt = o.max; pt >= o.min - 1e-6; pt -= passo) {
    const r = misura(pt);
    if (r.altezza <= o.h + 1e-6 && (!o.maxRighe || r.blocchi.every(b => b.length <= o.maxRighe))) return r;
  }
  const r = misura(o.min);
  r.tagliato = true;
  if (o.maxRighe) r.blocchi = r.blocchi.map(b => b.length > o.maxRighe ? [...b.slice(0, o.maxRighe - 1), ellissi(b[o.maxRighe - 1] + ' …', r.font, W)] : b);
  const alt = () => r.blocchi.reduce((t, b) => t + b.length * r.lh, 0) + Math.max(0, r.blocchi.length - 1) * r.sp;
  while (r.blocchi.length > 1 && alt() > o.h + 1e-6) r.blocchi.pop();
  if (alt() > o.h + 1e-6 && r.blocchi.length) {
    const b = r.blocchi[0], max = Math.max(1, Math.floor((o.h + 1e-6) / r.lh));
    if (b.length > max) r.blocchi[0] = [...b.slice(0, max - 1), ellissi(b[max - 1] + ' …', r.font, W)];
  }
  r.altezza = alt();
  return r;
}
function colori(tema, scuro) {
  const T = TEMI[tema] || TEMI.atlante;
  return scuro
    ? Object.assign({}, T, { fondo: T.scuro, testo: T.suScuro, muto: T.mutoSuScuro, chip: T.chipSuScuro, linea: T.lineaSuScuro, accentoTesto: T.accentoTenue, evid: T.accentoTenue, bordoForte: '7D2418', scuroSlide: true })
    : Object.assign({}, T, { fondo: T.chiaro, testo: T.inchiostro, muto: T.muto, chip: T.chip, linea: T.linea, evid: T.accentoTesto, bordoForte: '7D2418', scuroSlide: false });
}
const XS = 0.65, XD = SW - 0.65, LARG = XD - XS;          // margini e larghezza utile
const Y_CONT = 1.72, Y_FINE = 6.72;                        // area dei contenuti sotto il titolo

/** crea una primitiva di testo adattata */
function blocco(P, paragrafi, o) {
  const r = adatta(paragrafi, o);
  const p = Object.assign({ k: 'testo', x: o.x, y: o.y, w: o.w, h: o.h, stile: o.stile || 'corpo', peso: o.peso, corsivo: !!o.corsivo, colore: o.colore,
    allinea: o.allinea || 'left', vallinea: o.vallinea || 'top', elenco: !!o.elenco, coloreSegno: o.coloreSegno, rientro: o.rientro || 0, ruolo: o.ruolo || '',
    interlinea: o.interlinea || 1.2 }, { pt: r.pt, font: r.font, lh: r.lh, sp: r.sp, blocchi: r.blocchi, altezza: r.altezza, tagliato: !!r.tagliato,
    paragrafi: r.tagliato ? r.blocchi.map(b => b.join(' ')) : arr(paragrafi).map(pulisci).filter(Boolean) });
  if (p.blocchi.length) P.push(p);
  return p;
}
function titoloSlide(P, s, C, w) {
  return blocco(P, [s.titolo], { x: XS, y: 0.5, w: w || LARG, h: 1.0, stile: 'titolo', max: 34, min: 24, interlinea: 1.08, maxRighe: 2, colore: C.testo, vallinea: 'top', ruolo: 'titolo' });
}
function pieDiPagina(P, D, i, N, C) {
  const t = 'Atlante del tempo · ' + D.titolo;
  blocco(P, [t], { x: XS, y: 6.98, w: 8.6, h: 0.26, max: 10, min: 9, colore: C.muto, maxRighe: 1, ruolo: 'piede' });
  P.push({ k: 'testo', ruolo: 'numero', x: XD - 1.2, y: 6.98, w: 1.2, h: 0.26, stile: 'corpo', colore: C.muto, allinea: 'right', vallinea: 'top', pt: 10, lh: 10 * 1.2 / 72, sp: 0,
    blocchi: [[`${i + 1} / ${N}`]], paragrafi: [`${i + 1} / ${N}`], altezza: 10 * 1.2 / 72, interlinea: 1.2 });
}
function didascalia(P, testo, x, y, w, C, h) {
  if (!testo) return 0;
  const b = blocco(P, [testo], { x, y, w, h: h || 0.42, max: 10.5, min: 9, colore: C.muto, maxRighe: 2, interlinea: 1.15 });
  return b.altezza;
}
function elencoPunti(P, punti, x, y, w, h, C, max, min) {
  return blocco(P, punti, { x, y, w, h, max: max || 22, min: min || 14, elenco: true, rientro: 0.34, spazio: 0.55, interlinea: 1.18, colore: C.testo, coloreSegno: C.accento });
}

/* --------------------------------------------------------------- layout */
function impagina(D, i, modo) {
  const prima = FAM;
  FAM = modo === 'pptx' ? FAM_PPTX : FAM_SCHERMO;
  try { return impaginaCon(D, i, modo); } finally { FAM = prima; }
}
function impaginaCon(D, i, modo) {
  const s = D.slides[i], N = D.slides.length;
  const T = TEMI[D.tema] || TEMI.atlante;
  const scuro = s.tipo === 'copertina' ? T.copertinaScura : s.tipo === 'citazione' ? true : T.contenutoScuro;
  const C = colori(D.tema, scuro);
  const P = [{ k: 'sfondo', colore: C.fondo }];
  const L = LAYOUT[s.tipo] || LAYOUT.punti;
  L(P, s, C, D);
  if (s.tipo !== 'copertina') pieDiPagina(P, D, i, N, C);
  return { prim: P, scuro, C, slide: s, modo: modo || 'png', master: s.tipo === 'copertina' ? 'copertina' : scuro ? 'scuro' : 'chiaro' };
}
const LAYOUT = {
  copertina(P, s, C, D) {
    const conMappa = !!s.mappa;
    const wSx = conMappa ? 6.0 : 10.4;
    if (conMappa) P.push({ k: 'mappa', x: 6.95, y: 0, w: SW - 6.95, h: SH, m: s.mappa, alVivo: true });
    let y = 0.62;
    if (s.bandieraSvg) { P.push({ k: 'bandiera', x: XS, y, w: 0.96, h: 0.64, svg: s.bandieraSvg, bordo: C.linea }); y += 0.92; }
    else y = 1.0;
    const kicker = s.kicker ? String(s.kicker).replace(/^Altro\b/, 'Storia') : '';
    if (kicker) { const k = blocco(P, [kicker], { x: XS, y, w: wSx, h: 0.36, max: 14, min: 11, peso: FONT.pesoForte, colore: C.scuroSlide ? C.accentoTenue : C.accentoTesto, maxRighe: 1 }); y += k.altezza + 0.16; }
    const t = blocco(P, [s.titolo], { x: XS, y, w: wSx, h: 2.75, stile: 'titolo', max: conMappa ? 48 : 56, min: 28, interlinea: 1.04, maxRighe: 3, colore: C.testo, ruolo: 'titolo' });
    y += t.altezza + 0.28;
    if (s.periodo) { const p = blocco(P, [s.periodo], { x: XS, y, w: wSx, h: 0.5, max: 22, min: 16, peso: FONT.pesoForte, colore: C.scuroSlide ? C.accentoTenue : C.accentoTesto, maxRighe: 1 }); y += p.altezza + 0.16; }
    if (s.sottotitolo) blocco(P, [s.sottotitolo], { x: XS, y, w: wSx, h: Math.max(0.4, 5.95 - y), max: 18, min: 13, colore: C.muto, maxRighe: 4, interlinea: 1.25 });
    if (isNum(s.da) || isNum(s.annoEvidenza)) P.push({ k: 'fascia', x: XS, y: 6.3, w: conMappa ? 5.9 : LARG, h: 0.62, da: s.da, a: s.a, anno: s.annoEvidenza, C });
    else blocco(P, ['Atlante del tempo'], { x: XS, y: 6.55, w: wSx, h: 0.3, max: 11, min: 10, colore: C.muto });
  },
  punti(P, s, C) {
    if (s.mappa) {
      titoloSlide(P, s, C);
      const xm = 7.0, wm = XD - xm;
      P.push({ k: 'mappa', x: xm, y: Y_CONT - 0.08, w: wm, h: 4.72, m: s.mappa });
      const leg = legendaMappa(P, s.mappa, xm, Y_CONT - 0.08 + 4.8, wm, C, true);
      if (!leg) didascalia(P, s.mappa.didascalia, xm, Y_CONT - 0.08 + 4.8, wm, C);
      elencoPunti(P, s.punti, XS, Y_CONT + 0.05, xm - XS - 0.4, Y_FINE - Y_CONT - (s.didascalia ? 0.4 : 0.05), C, 20, 13);
      if (s.didascalia) didascalia(P, s.didascalia, XS, Y_FINE - 0.3, xm - XS - 0.4, C, 0.3);
      return;
    }
    if (s.evidenza) {
      titoloSlide(P, s, C);
      const xe = 8.45, we = XD - xe;
      P.push({ k: 'rett', x: xe, y: Y_CONT, w: we, h: Y_FINE - Y_CONT - 0.1, colore: C.chip, raggio: 0.14 });
      blocco(P, ['Da ricordare'], { x: xe + 0.32, y: Y_CONT + 0.3, w: we - 0.64, h: 0.34, max: 12, min: 11, peso: FONT.pesoForte, colore: C.evid, maxRighe: 1 });
      blocco(P, [s.evidenza], { x: xe + 0.32, y: Y_CONT + 0.78, w: we - 0.64, h: Y_FINE - Y_CONT - 1.2, stile: 'titolo', corsivo: true, peso: 500, max: 28, min: 16, interlinea: 1.18, colore: C.testo });
      elencoPunti(P, s.punti, XS, Y_CONT + 0.05, xe - XS - 0.45, Y_FINE - Y_CONT - 0.1, C, 22, 14);
      return;
    }
    if (isNum(s.anno)) {
      titoloSlide(P, s, C);
      const xa = 9.05, wa = XD - xa;
      P.push({ k: 'rett', x: xa, y: Y_CONT, w: wa, h: Y_FINE - Y_CONT - 0.1, colore: C.chip, raggio: 0.14 });
      blocco(P, [fmtAnno(s.anno)], { x: xa + 0.3, y: Y_CONT + 0.55, w: wa - 0.6, h: 1.25, stile: 'titolo', max: 60, min: 30, maxRighe: 1, colore: C.evid, allinea: 'left' });
      blocco(P, [secolo(s.anno)], { x: xa + 0.3, y: Y_CONT + 1.85, w: wa - 0.6, h: 0.4, max: 15, min: 12, colore: C.muto, maxRighe: 1 });
      P.push({ k: 'fascia', x: xa + 0.3, y: Y_FINE - 1.25, w: wa - 0.6, h: 0.62, da: s.anno, a: s.anno, anno: s.anno, C, compatta: true });
      elencoPunti(P, s.punti, XS, Y_CONT + 0.05, xa - XS - 0.45, Y_FINE - Y_CONT - 0.1, C, 22, 14);
      return;
    }
    titoloSlide(P, s, C);
    if (s.punti.length >= 5) {
      const met = Math.ceil(s.punti.length / 2), wc = (LARG - 0.5) / 2;
      const a = adatta(s.punti.slice(0, met), { w: wc - 0.34, h: Y_FINE - Y_CONT, max: 21, min: 14, spazio: 0.55, interlinea: 1.18 });
      const b = adatta(s.punti.slice(met), { w: wc - 0.34, h: Y_FINE - Y_CONT, max: 21, min: 14, spazio: 0.55, interlinea: 1.18 });
      const pt = Math.min(a.pt, b.pt);
      elencoPunti(P, s.punti.slice(0, met), XS, Y_CONT + 0.05, wc, Y_FINE - Y_CONT, C, pt, Math.min(14, pt));
      elencoPunti(P, s.punti.slice(met), XS + wc + 0.5, Y_CONT + 0.05, wc, Y_FINE - Y_CONT, C, pt, Math.min(14, pt));
    } else elencoPunti(P, s.punti, XS, Y_CONT + 0.05, Math.min(LARG, 10.6), Y_FINE - Y_CONT, C, 24, 15);
  },
  numeri(P, s, C) {
    titoloSlide(P, s, C);
    const nn = (s.numeri || []).slice(0, 4), n = Math.max(1, nn.length), g = 0.3;
    const w = (LARG - g * (n - 1)) / n, y = Y_CONT + 0.15, h = s.commento || (s.punti && s.punti.length && !s.numeri) ? 3.0 : 3.55;
    const valori = adatta(nn.map(x => x.valore), { w: w - 0.5, h: 2 * 54 * 1.05 / 72, stile: 'titolo', max: n <= 2 ? 60 : n === 3 ? 52 : 44, min: 24, maxRighe: 1, interlinea: 1.05 });
    nn.forEach((x, i) => {
      const xx = XS + i * (w + g);
      P.push({ k: 'rett', x: xx, y, w, h, colore: C.chip, raggio: 0.14 });
      const v = blocco(P, [x.valore], { x: xx + 0.25, y: y + 0.3, w: w - 0.5, h: 1.1, stile: 'titolo', max: valori.pt, min: Math.min(24, valori.pt), maxRighe: 1, interlinea: 1.05, colore: C.evid });
      const e = blocco(P, [maiuscola(x.etichetta)], { x: xx + 0.25, y: y + 0.32 + Math.max(v.altezza, 0.6) + 0.12, w: w - 0.5, h: 1.05, max: 17, min: 12, maxRighe: 3, colore: C.testo, interlinea: 1.18 });
      if (x.nota) blocco(P, [x.nota], { x: xx + 0.25, y: y + h - 0.62, w: w - 0.5, h: 0.46, max: 11, min: 9, maxRighe: 2, colore: C.muto, interlinea: 1.15 });
      return e;
    });
    if (s.commento) blocco(P, [s.commento], { x: XS, y: y + h + 0.35, w: LARG, h: Y_FINE - (y + h + 0.35), max: 18, min: 13, colore: C.testo, maxRighe: 2 });
  },
  grafico(P, s, C) {
    titoloSlide(P, s, C);
    const g = s.grafici || (s.grafico ? [s.grafico] : []);
    if (g.length >= 2) {
      const w = (LARG - 0.4) / 2, h = 4.25;
      g.slice(0, 2).forEach((x, i) => P.push({ k: 'grafico', x: XS + i * (w + 0.4), y: Y_CONT, w, h, g: x, C }));
      const riga = [...arr(s.punti), s.didascalia].filter(Boolean).join(' · ');
      blocco(P, [riga], { x: XS, y: Y_CONT + h + 0.22, w: LARG, h: Y_FINE - (Y_CONT + h + 0.22), max: 14, min: 10, colore: C.muto, maxRighe: 2, interlinea: 1.2 });
    } else if (g.length === 1) {
      const wg = 7.95;
      P.push({ k: 'grafico', x: XS, y: Y_CONT, w: wg, h: Y_FINE - Y_CONT - 0.05, g: g[0], C });
      const xd = XS + wg + 0.45, wd = XD - xd;
      const b = elencoPunti(P, s.punti, xd, Y_CONT + 0.3, wd, Y_FINE - Y_CONT - 1.1, C, 18, 13);
      if (s.didascalia) didascalia(P, s.didascalia, xd, Math.max(Y_CONT + 0.3 + b.altezza + 0.3, Y_FINE - 0.7), wd, C, 0.62);
    }
  },
  mappa(P, s, C) {
    titoloSlide(P, s, C);
    const wm = 7.95;
    P.push({ k: 'mappa', x: XS, y: Y_CONT - 0.08, w: wm, h: Y_FINE - Y_CONT + 0.08, m: s.mappa });
    const xd = XS + wm + 0.45, wd = XD - xd;
    let y = Y_CONT;
    y += legendaMappa(P, s.mappa, xd, y, wd, C) + (s.mappa && s.mappa.legenda && s.mappa.legenda.length ? 0.25 : 0);
    const b = elencoPunti(P, s.punti, xd, y, wd, Y_FINE - y - 0.62, C, 17, 12);
    didascalia(P, s.mappa && s.mappa.didascalia, xd, Math.max(y + b.altezza + 0.2, Y_FINE - 0.5), wd, C, 0.5);
  },
  cronologia(P, s, C) {
    titoloSlide(P, s, C);
    const ev = (s.eventi || []).slice(0, 8), n = ev.length;
    if (!n) return;
    const x0 = XS + 0.2, x1 = XD - 0.2, yA = 4.12, passo = (x1 - x0) / n;
    const sopraTutti = n <= 4;
    P.push({ k: 'linea', x1: x0 - 0.15, y1: yA, x2: x1 + 0.15, y2: yA, colore: C.linea, spessore: 2.25 });
    const wBox = sopraTutti ? passo * 0.9 : Math.min(3.05, passo * 1.82);
    // dimensione comune del testo per tutti gli eventi
    const hBox = sopraTutti ? 2.05 : 1.45;
    const fit = ev.map(e => adatta([e.testo], { w: wBox, h: hBox, max: 15, min: 11, maxRighe: 5, interlinea: 1.16 }));
    const pt = Math.min(...fit.map(f => f.pt));
    ev.forEach((e, i) => {
      const cx = x0 + passo * (i + 0.5), sopra = sopraTutti || i % 2 === 0;
      P.push({ k: 'linea', x1: cx, y1: sopra ? yA - 0.5 : yA, x2: cx, y2: sopra ? yA : yA + 0.5, colore: C.linea, spessore: 1 });
      P.push({ k: 'ellisse', x: cx - 0.1, y: yA - 0.1, w: 0.2, h: 0.2, colore: C.accento, bordo: C.fondo, spessore: 2 });
      const xb = clamp(cx - wBox / 2, XS - 0.05, XD + 0.05 - wBox);
      if (sopra) {
        const yAnno = sopraTutti ? 1.55 + 0.05 : 1.82;
        const t = adatta([e.testo], { w: wBox, h: hBox, max: pt, min: Math.min(11, pt), maxRighe: 5, interlinea: 1.16 });
        const yT = yA - 0.62 - t.altezza;
        blocco(P, [fmtAnno(e.anno)], { x: xb, y: Math.max(yAnno, yT - 0.46), w: wBox, h: 0.42, stile: 'titolo', max: 20, min: 14, maxRighe: 1, colore: C.evid, allinea: 'center' });
        blocco(P, [e.testo], { x: xb, y: yT, w: wBox, h: t.altezza + 0.02, max: pt, min: Math.min(11, pt), maxRighe: 5, interlinea: 1.16, colore: C.testo, allinea: 'center' });
      } else {
        blocco(P, [fmtAnno(e.anno)], { x: xb, y: yA + 0.6, w: wBox, h: 0.42, stile: 'titolo', max: 20, min: 14, maxRighe: 1, colore: C.evid, allinea: 'center' });
        blocco(P, [e.testo], { x: xb, y: yA + 1.06, w: wBox, h: hBox, max: pt, min: Math.min(11, pt), maxRighe: 5, interlinea: 1.16, colore: C.testo, allinea: 'center' });
      }
    });
    if (s.didascalia) didascalia(P, s.didascalia, XS, Y_FINE - 0.08, LARG, C, 0.3);
  },
  persone(P, s, C) {
    titoloSlide(P, s, C);
    const pp = (s.persone || []).slice(0, 6), n = pp.length;
    if (!n) return;
    const col = n <= 3 ? n : n === 4 ? 2 : 3, righe = Math.ceil(n / col), g = 0.3;
    const w = (LARG - g * (col - 1)) / col, hTot = Y_FINE - Y_CONT - 0.05, h = Math.min(2.4, (hTot - g * (righe - 1)) / righe);
    const y0 = Y_CONT + (righe === 1 ? 0.35 : 0.05);
    pp.forEach((p, i) => {
      const x = XS + (i % col) * (w + g), y = y0 + Math.floor(i / col) * (h + g);
      P.push({ k: 'rett', x, y, w, h, colore: C.chip, raggio: 0.14 });
      const d = Math.min(0.9, h - 0.6);
      P.push({ k: 'ellisse', x: x + 0.25, y: y + 0.28, w: d, h: d, colore: i % 2 ? C.secondario : C.accento });
      P.push({ k: 'testo', x: x + 0.25, y: y + 0.28 + d / 2 - 0.2, w: d, h: 0.4, stile: 'titolo', pt: d > 0.8 ? 20 : 16, lh: 0.32, sp: 0, colore: 'FFFFFF', allinea: 'center', vallinea: 'top',
        blocchi: [[iniziali(p.nome)]], paragrafi: [iniziali(p.nome)], altezza: 0.3, interlinea: 1.1, decorativo: true });
      const xt = x + 0.25 + d + 0.22, wt = w - (xt - x) - 0.22;
      const nm = blocco(P, [p.nome], { x: xt, y: y + 0.26, w: wt, h: 0.82, stile: 'titolo', max: 20, min: 14, maxRighe: 2, interlinea: 1.08, colore: C.testo });
      let yy = y + 0.26 + nm.altezza + 0.08;
      const r = blocco(P, [p.ruolo || ''], { x: xt, y: yy, w: wt, h: Math.max(0.3, y + h - 0.45 - yy), max: 14, min: 11, maxRighe: 3, interlinea: 1.15, colore: C.testo });
      if (p.date) blocco(P, [p.date], { x: xt, y: y + h - 0.42, w: wt, h: 0.3, max: 11.5, min: 9.5, maxRighe: 1, colore: C.muto });
      return r;
    });
  },
  confronto(P, s, C) {
    titoloSlide(P, s, C);
    const cc = (s.colonne || []).slice(0, 2), g = 0.4, w = (LARG - g) / 2;
    const fitT = cc.map(c => adatta(c.punti, { w: w - 0.34, h: Y_FINE - Y_CONT - 0.95, max: 19, min: 13, spazio: 0.55, interlinea: 1.18 }));
    const pt = Math.min(...fitT.map(f => f.pt));
    cc.forEach((c, i) => {
      const x = XS + i * (w + g);
      P.push({ k: 'rett', x, y: Y_CONT, w, h: 0.62, colore: C[c.colore] || C.accento, raggio: 0.1 });
      blocco(P, [c.titolo], { x: x + 0.22, y: Y_CONT + 0.12, w: w - 0.44, h: 0.4, max: 19, min: 13, peso: FONT.pesoForte, maxRighe: 1, colore: 'FFFFFF' });
      elencoPunti(P, c.punti, x + 0.05, Y_CONT + 0.9, w - 0.1, Y_FINE - Y_CONT - 0.95, C, pt, Math.min(13, pt));
    });
  },
  citazione(P, s, C) {
    const c = s.citazione || { testo: s.punti[0] || '', autore: '' };
    const conTitolo = s.titolo && s.titolo !== 'Una frase celebre';
    const q = adatta([c.testo], { stile: 'titolo', corsivo: true, peso: 500, w: 9.9, h: 3.5, max: 38, min: 22, interlinea: 1.2 });
    const hAut = c.autore ? 0.85 : 0;
    const y0 = Math.max(1.55, (SH - q.altezza - hAut) / 2 - 0.15);
    blocco(P, ['“'], { x: 0.75, y: y0 - 1.05, w: 1.4, h: 1.6, stile: 'titolo', max: 130, min: 100, colore: C.accento, maxRighe: 1, interlinea: 1 });
    blocco(P, [c.testo], { x: 1.75, y: y0, w: 9.9, h: 3.5, stile: 'titolo', corsivo: true, peso: 500, max: q.pt, min: q.pt, interlinea: 1.2, colore: C.testo });
    if (c.autore) blocco(P, ['— ' + c.autore], { x: 1.75, y: y0 + q.altezza + 0.35, w: 9.9, h: 0.5, max: 19, min: 13, maxRighe: 1, colore: C.accentoTenue, peso: FONT.pesoForte });
    if (conTitolo) blocco(P, [s.titolo], { x: 1.75, y: 0.7, w: 9.9, h: 0.5, max: 16, min: 12, maxRighe: 1, colore: C.muto, ruolo: 'titolo' });
  },
  terreno(P, s, C) {
    titoloSlide(P, s, C);
    const T = s.terreno || { rilievo: {}, copertura: {} }, r = T.rilievo || {}, c = T.copertura || {};
    const gR = Object.keys(r).length ? { tipo: 'ciambella', titolo: 'Rilievo', etichette: ['Pianura', 'Collina', 'Montagna'].filter((x, i) => r[['pianura', 'collina', 'montagna'][i]] != null),
      valori: ['pianura', 'collina', 'montagna'].filter(k => r[k] != null).map(k => r[k]), colori: ['verde', 'oro', 'bruno'].filter((x, i) => r[['pianura', 'collina', 'montagna'][i]] != null), suffisso: '%' } : null;
    const gC = Object.keys(c).length ? { tipo: 'barre', titolo: 'Copertura del suolo (% della superficie)', etichette: ['Deserto', 'Foreste', 'Laghi e fiumi'].filter((x, i) => c[['deserto', 'foreste', 'acque'][i]] != null),
      valori: ['deserto', 'foreste', 'acque'].filter(k => c[k] != null).map(k => c[k]), colori: ['oro', 'verde', 'blu'].filter((x, i) => c[['deserto', 'foreste', 'acque'][i]] != null), max: 100, suffisso: '%', decimali: 1 } : null;
    const gg = [gR, gC].filter(Boolean);
    const h = 4.45;
    if (gg.length === 2) { P.push({ k: 'grafico', x: XS, y: Y_CONT, w: 5.4, h, g: gR, C }); P.push({ k: 'grafico', x: XS + 5.85, y: Y_CONT, w: LARG - 5.85, h, g: gC, C }); }
    else if (gg.length) P.push({ k: 'grafico', x: XS, y: Y_CONT, w: LARG, h, g: gg[0], C });
    const nota = [T.nota ? 'Riferito a: ' + minuscolaIniziale(T.nota) : '', T.fonte ? 'Fonte: ' + T.fonte : 'Percentuali indicative (FAO, Banca Mondiale)'].filter(Boolean).join(' · ');
    didascalia(P, nota, XS, Y_CONT + h + 0.2, LARG, C, 0.5);
  },
  tabella(P, s, C) {
    titoloSlide(P, s, C);
    const t = s.tabella;
    if (!t) return;
    P.push(tabellaAdattata(t, XS, Y_CONT, LARG, Y_FINE - Y_CONT, C));
  },
  fonti(P, s, C) {
    titoloSlide(P, s, C);
    const f = s.punti || [];
    const hAvv = s.avvertenza ? 1.05 : 0;
    const hF = Y_FINE - Y_CONT - hAvv - 0.2;
    if (f.length > 6) {
      const met = Math.ceil(f.length / 2), w = (LARG - 0.5) / 2;
      const a = adatta(f.slice(0, met), { w: w - 0.3, h: hF, max: 15, min: 10, spazio: 0.4 }), b = adatta(f.slice(met), { w: w - 0.3, h: hF, max: 15, min: 10, spazio: 0.4 });
      const pt = Math.min(a.pt, b.pt);
      blocco(P, f.slice(0, met), { x: XS, y: Y_CONT, w, h: hF, max: pt, min: Math.min(10, pt), elenco: true, rientro: 0.3, spazio: 0.4, colore: C.testo, coloreSegno: C.accento });
      blocco(P, f.slice(met), { x: XS + w + 0.5, y: Y_CONT, w, h: hF, max: pt, min: Math.min(10, pt), elenco: true, rientro: 0.3, spazio: 0.4, colore: C.testo, coloreSegno: C.accento });
    } else blocco(P, f, { x: XS, y: Y_CONT, w: 10.6, h: hF, max: 17, min: 11, elenco: true, rientro: 0.32, spazio: 0.45, colore: C.testo, coloreSegno: C.accento });
    if (s.avvertenza) {
      P.push({ k: 'rett', x: XS, y: Y_FINE - hAvv, w: LARG, h: hAvv - 0.05, colore: C.chip, raggio: 0.12 });
      blocco(P, [s.avvertenza], { x: XS + 0.3, y: Y_FINE - hAvv + 0.17, w: LARG - 0.6, h: hAvv - 0.38, max: 13, min: 10, colore: C.testo, interlinea: 1.2, maxRighe: 3 });
    }
  }
};
LAYOUT.luoghi = LAYOUT.mappa;
/** legenda della mappa (riquadri colorati + testo); restituisce l'altezza occupata */
function legendaMappa(P, m, x, y, w, C, compatta) {
  if (!m || !m.legenda || !m.legenda.length) return 0;
  let yy = y;
  for (const l of m.legenda.slice(0, 3)) {
    P.push({ k: 'rett', x, y: yy + 0.05, w: 0.24, h: 0.18, colore: C[l.colore] || l.colore, raggio: 0.03 });
    const b = blocco(P, [l.testo], { x: x + 0.34, y: yy, w: w - 0.34, h: compatta ? 0.26 : 0.5, max: compatta ? 11 : 13, min: 9, maxRighe: compatta ? 1 : 2, colore: C.muto, interlinea: 1.15 });
    yy += Math.max(0.28, b.altezza) + 0.08;
    if (compatta && yy - y > 0.62) break;
  }
  return yy - y;
}
/** tabella con testo adattato: righe e colonne in pollici */
function tabellaAdattata(t, x, y, w, hMax, C) {
  const fr = t.larghezze && t.larghezze.length === t.intestazioni.length ? t.larghezze : t.intestazioni.map(() => 1 / t.intestazioni.length);
  const tot = fr.reduce((a, b) => a + b, 0), colW = fr.map(f => f / tot * w);
  const pad = 0.1;
  let righe = t.righe.slice();
  for (let pt = 14; pt >= 10; pt -= 0.5) {
    const font = fontCss('corpo', pt), fontB = fontCss('corpo', pt, FONT.pesoForte), lh = pt * 1.18 / 72;
    const hdr = t.intestazioni.map((c, j) => avvolgi(c, fontB, (colW[j] - 2 * pad) * PPI * 0.95));
    const hH = Math.max(...hdr.map(r => r.length)) * lh + 2 * pad;
    const corpo = righe.map(r => r.map((c, j) => avvolgi(str(c), font, (colW[j] - 2 * pad) * PPI * 0.95)));
    const hR = corpo.map(r => Math.max(...r.map(c => c.length)) * lh + 2 * pad * 0.8);
    const tot2 = hH + hR.reduce((a, b) => a + b, 0);
    if (tot2 <= hMax || pt <= 10) {
      // se non basta neanche a 10 pt, toglie righe dal fondo
      while (righe.length > 1 && hH + hR.slice(0, righe.length).reduce((a, b) => a + b, 0) > hMax) { righe = righe.slice(0, -1); }
      return { k: 'tabella', x, y, w, colW, pt, lh, pad, intestazioni: t.intestazioni, hdr, hH, righe: righe.map(r => r.map(str)), corpo: corpo.slice(0, righe.length), hR: hR.slice(0, righe.length),
        numeriche: arr(t.numeriche).map((v, j) => v === true ? j : v).filter(v => typeof v === 'number'), C };
    }
  }
  return null;
}

/* ================================================================= DISEGNO SU CANVAS (PNG e anteprima) */
const PX = PPI;                                   // 96 px per pollice: la slide è 1280 × 720 a scala 1
const hex = c => '#' + String(c || '000000').replace('#', '');
const colore = (C, k) => (C && C[k]) || k;
let TERRA = null;                                 // terre emerse per le mappe (dal sito)
let CTX_ULTIMO = null;                            // ultimo contesto usato (per i nomi italiani sulle mappe)
function terraMappe() {
  if (TERRA) return TERRA;
  const s = globaliSito();
  return (s.land && s.land.features) || [];
}

/* ------------------------------------------------------------ immagini e caratteri */
const CACHE_IMG = new Map();
function svgDimensionato(svg, w, h) {
  return String(svg).replace(/<svg\b([^>]*)>/i, (m, a) => '<svg' + a.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '') + ` width="${Math.round(w)}" height="${Math.round(h)}">`);
}
const srcBandiera = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgDimensionato(svg, 300, 200));
function immagineDa(src) {
  let e = CACHE_IMG.get(src);
  if (!e) {
    const img = new Image();
    e = { img, ok: false };
    e.promessa = new Promise(res => { img.onload = () => { e.ok = true; res(e); }; img.onerror = () => res(e); });
    img.src = src;
    if (CACHE_IMG.size > 80) CACHE_IMG.clear();
    CACHE_IMG.set(src, e);
  }
  return e;
}
/** aspetta che le bandiere del deck siano pronte da disegnare */
async function precaricaImmagini(D) {
  const pp = [];
  for (const s of D.slides || []) if (s.bandieraSvg) pp.push(immagineDa(srcBandiera(s.bandieraSvg)).promessa);
  if (pp.length) await conTimeout(Promise.all(pp), 4000, null);
}
let PROMESSA_FONT = null;
function caricaFont() {
  if (PROMESSA_FONT) return PROMESSA_FONT;
  PROMESSA_FONT = (async () => {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
    const prove = [`${FONT.pesoTitolo} 40px Newsreader`, '500 40px Newsreader', 'italic 500 40px Newsreader', '400 20px Archivo', '600 20px Archivo'];
    await conTimeout(Promise.all(prove.map(f => document.fonts.load(f).catch(() => null))), 3500, null);
    CACHE_MISURE.clear();
  })();
  return PROMESSA_FONT;
}

/* ------------------------------------------------------------ forme di base */
function percorsoRett(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  c.beginPath();
  if (!r) { c.rect(x, y, w, h); return; }
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function testoConAlone(c, t, x, y, alone, lw) {
  c.save(); c.lineJoin = 'round'; c.miterLimit = 2; c.strokeStyle = alone; c.lineWidth = lw || 3.5; c.strokeText(t, x, y); c.restore();
  c.fillText(t, x, y);
}

/* ------------------------------------------------------------ testo */
function disegnaTesto(c, p) {
  c.font = p.font || fontCss(p.stile, p.pt, p.peso, p.corsivo);
  c.fillStyle = hex(p.colore);
  c.textBaseline = 'middle';
  const lh = p.lh * PX, sp = (p.sp || 0) * PX, x0 = p.x * PX, w = p.w * PX, ind = (p.rientro || 0) * PX;
  let y = p.y * PX;
  const alt = (p.altezza || 0) * PX, h = p.h * PX;
  if (p.vallinea === 'middle') y += Math.max(0, (h - alt) / 2);
  else if (p.vallinea === 'bottom') y += Math.max(0, h - alt);
  for (const righe of p.blocchi) {
    if (p.elenco && righe.length) {
      const r = Math.max(2.4, p.pt * 4 / 3 * 0.15);
      c.save(); c.fillStyle = hex(p.coloreSegno || p.colore); c.beginPath(); c.arc(x0 + r + 1, y + lh / 2, r, 0, Math.PI * 2); c.fill(); c.restore();
    }
    for (const riga of righe) {
      const xl = x0 + ind, wl = w - ind;
      if (p.allinea === 'center') { c.textAlign = 'center'; c.fillText(riga, xl + wl / 2, y + lh / 2); }
      else if (p.allinea === 'right') { c.textAlign = 'right'; c.fillText(riga, xl + wl, y + lh / 2); }
      else { c.textAlign = 'left'; c.fillText(riga, xl, y + lh / 2); }
      y += lh;
    }
    y += sp;
  }
}

/* ------------------------------------------------------------ mappe */
const PALETTE_STATI = ['E9D8B9', 'CFE1C4', 'F1CDBC', 'D8D1E8', 'F4E3A6', 'C9DDE7', 'E8CADA', 'DAE7C9', 'EFD5AE', 'CED8E2', 'E3E8B8', 'D9C9B6'];
function coloreStato(n) { let h = 7; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return PALETTE_STATI[h % PALETTE_STATI.length]; }
function centroAnello(r) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; }
  if (Math.abs(a) < 1e-9) { const b = bboxAnello(r); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  return [cx / (3 * a), cy / (3 * a)];
}
/** disegna la mappa m nel riquadro (pixel) X, Y, W, H */
function disegnaMappa(c, m, X, Y, W, H, C, o) {
  o = o || {};
  if (!m) return;
  const v = vistaMappa(m, W, H);
  const pr = (lon, lat) => [X + (lon - v.x0) * v.k * v.s, Y + (v.y1 - lat) * v.s];
  const raggio = o.alVivo ? 0 : 10;
  c.save();
  percorsoRett(c, X, Y, W, H, raggio); c.clip();
  c.fillStyle = hex(C.mare); c.fillRect(X, Y, W, H);
  // reticolo di meridiani e paralleli
  const span = v.x1 - v.x0, passo = span > 150 ? 30 : span > 60 ? 15 : span > 25 ? 5 : 2;
  c.strokeStyle = 'rgba(255,255,255,0.42)'; c.lineWidth = 0.8; c.beginPath();
  for (let lon = Math.ceil(v.x0 / passo) * passo; lon <= v.x1; lon += passo) { const px = pr(lon, 0)[0]; c.moveTo(px, Y); c.lineTo(px, Y + H); }
  for (let lat = Math.ceil(v.y0 / passo) * passo; lat <= v.y1; lat += passo) { const py = pr(0, lat)[1]; c.moveTo(X, py); c.lineTo(X + W, py); }
  c.stroke();
  const percorso = f => {
    c.beginPath();
    let n = 0;
    for (const pl of poligoni(f && f.geometry)) for (const r of pl) {
      if (!r || r.length < 3) continue;
      const b = bboxAnello(r), d = spostaAnello(r, v);
      if (b[2] + d < v.x0 || b[0] + d > v.x1 || b[3] < v.y0 || b[1] > v.y1) continue;
      for (let i = 0; i < r.length; i++) { const q = pr(r[i][0] + d, r[i][1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }
      c.closePath(); n++;
    }
    return n;
  };
  const strato = (features, fill, stroke, lw, alpha) => {
    for (const f of features || []) {
      if (!percorso(f)) continue;
      const fc = typeof fill === 'function' ? fill(f) : fill;
      if (fc) { c.globalAlpha = alpha == null ? 1 : alpha; c.fillStyle = hex(fc); c.fill('evenodd'); c.globalAlpha = 1; }
      if (stroke) { c.strokeStyle = hex(stroke); c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
    }
  };
  strato(terraMappe(), C.terra, null);
  if (m.sfondo) strato(m.sfondo, m.coloraStati ? (f => coloreStato((f.properties || {}).NAME)) : C.terraStati, C.confini, 0.6);
  for (const l of m.livelli || []) strato(l.features, colore(C, l.colore), colore(C, l.bordo || l.colore), 1.2, l.opacita);
  const occupati = [];
  const libero = (b) => b[0] >= X + 2 && b[1] >= Y + 2 && b[2] <= X + W - 2 && b[3] <= Y + H - 2 && !occupati.some(q => !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]));
  // nomi degli Stati (mappe con gli Stati colorati)
  if (m.coloraStati && m.sfondo) {
    const cand = [];
    for (const f of m.sfondo) {
      const p = f.properties || {};
      let best = null, ba = 0;
      for (const pl of poligoni(f.geometry)) { const r = pl[0]; if (!r) continue; const a = Math.abs(areaAnello(r)); if (a > ba) { ba = a; best = r; } }
      if (!best) continue;
      const b = bboxAnello(best), d = spostaAnello(best, v);
      const q0 = pr(b[0] + d, b[3]), q1 = pr(b[2] + d, b[1]);
      const wpx = q1[0] - q0[0], hpx = q1[1] - q0[1];
      if (wpx < 40 || hpx < 14) continue;
      const ce = centroAnello(best);
      cand.push({ nome: nomeIt(p.NAME, CTX_ULTIMO || {}), q: pr(ce[0] + d, ce[1]), wpx, a: wpx * hpx });
    }
    cand.sort((a, b) => b.a - a.a);
    c.font = fontCss('corpo', 10, FONT.pesoForte); c.textAlign = 'center'; c.textBaseline = 'middle';
    let k = 0;
    for (const s of cand) {
      if (k >= 7) break;
      const t = s.nome.toUpperCase(), tw = c.measureText(t).width;
      if (tw > s.wpx * 1.25) continue;
      const b = [s.q[0] - tw / 2 - 2, s.q[1] - 8, s.q[0] + tw / 2 + 2, s.q[1] + 8];
      if (!libero(b)) continue;
      occupati.push(b); k++;
      c.fillStyle = 'rgba(19,38,43,0.72)'; testoConAlone(c, t, s.q[0], s.q[1], 'rgba(255,255,255,0.75)', 3);
    }
  }
  // luoghi
  const punti = (m.punti || []).map(p => ({ p, q: pr(spostaLon(p.lon, v), p.lat) })).filter(x => x.q[0] >= X && x.q[0] <= X + W && x.q[1] >= Y && x.q[1] <= Y + H);
  for (const { p, q } of punti) {
    const r = p.principale ? 6.5 : 4.5;
    c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2);
    c.fillStyle = hex(p.principale ? C.accento : '13262B'); c.fill();
    c.lineWidth = p.principale ? 2.2 : 1.6; c.strokeStyle = '#FFFFFF'; c.stroke();
    occupati.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]);
  }
  for (const { p, q } of punti) {
    if (!p.nome) continue;
    const r = p.principale ? 6.5 : 4.5;
    c.font = fontCss('corpo', p.principale ? 11.5 : 10.5, FONT.pesoForte);
    const t = accorcia(p.nome, 28), tw = c.measureText(t).width, th = p.principale ? 16 : 14;
    const pos = [[q[0] + r + 4, q[1], 'left'], [q[0] - r - 4, q[1], 'right'], [q[0], q[1] - r - th / 2 - 2, 'center'], [q[0], q[1] + r + th / 2 + 2, 'center']];
    for (const [lx, ly, al] of pos) {
      const x0 = al === 'left' ? lx : al === 'right' ? lx - tw : lx - tw / 2;
      const b = [x0 - 2, ly - th / 2, x0 + tw + 2, ly + th / 2];
      if (!libero(b)) continue;
      occupati.push(b);
      c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = '#13262B';
      testoConAlone(c, t, lx, ly, 'rgba(255,255,255,0.9)', 3.5);
      break;
    }
  }
  // anno della mappa
  if (isNum(m.anno) && !o.senzaAnno) {
    c.font = fontCss('corpo', 11, FONT.pesoForte);
    const t = fmtAnno(m.anno), tw = c.measureText(t).width;
    const bx = X + 10, by = Y + H - 32;
    c.fillStyle = 'rgba(255,255,255,0.88)'; percorsoRett(c, bx, by, tw + 18, 22, 11); c.fill();
    c.fillStyle = '#13262B'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + 9, by + 11.5);
  }
  c.restore();
  if (!o.alVivo) { c.save(); percorsoRett(c, X + 0.5, Y + 0.5, W - 1, H - 1, raggio); c.strokeStyle = hex(C.linea); c.lineWidth = 1; c.stroke(); c.restore(); }
}

/* ------------------------------------------------------------ grafici */
const PAL_GRAFICI = ['accento', 'secondario', 'oro', 'verde', 'blu', 'bruno'];
function fmtValore(v, g) {
  if (!isNum(v)) return 'n.d.';
  const d = g.decimali != null ? g.decimali : (Math.abs(v) < 10 && v % 1 ? 1 : 0);
  return fmtN(v, d) + (g.suffisso || '');
}
/** coppie etichetta/valore valide (i valori mancanti non vengono disegnati) */
function datiGrafico(g) {
  const out = [];
  arr(g.valori).forEach((v, i) => { const x = num(v); if (x != null) out.push({ e: str(arr(g.etichette)[i]), v: x, i, col: arr(g.colori)[i] }); });
  return out;
}
function disegnaGrafico(c, g, X, Y, W, H, C) {
  let top = Y;
  if (g.titolo) {
    c.font = fontCss('corpo', 14, FONT.pesoForte); c.fillStyle = hex(C.testo); c.textBaseline = 'top'; c.textAlign = 'left';
    const righe = avvolgi(g.titolo, c.font, W).slice(0, 2);
    righe.forEach((r, i) => c.fillText(r, X, Y + i * 20));
    top = Y + righe.length * 20 + 14;
  }
  const h = Y + H - top, d = datiGrafico(g);
  if (!d.length || h < 40) return;
  if (g.tipo === 'ciambella') ciambella(c, g, d, X, top, W, h, C);
  else if (g.tipo === 'barre') barre(c, g, d, X, top, W, h, C);
  else colonne(c, g, d, X, top, W, h, C);
}
function colonne(c, g, d, X, Y, W, H, C) {
  const n = d.length, max = Math.max(...d.map(x => x.v), 0) || 1;
  const fs = n > 12 ? 9.5 : n > 8 ? 10.5 : 11.5;
  const labFont = fontCss('corpo', fs), valFont = fontCss('corpo', fs + 0.5, FONT.pesoForte);
  const passo = W / n, bw = passo * 0.66;
  const lab = d.map(x => avvolgi(x.e, labFont, passo - 4).slice(0, 2));
  const hLab = Math.max(...lab.map(l => l.length)) * (fs * 4 / 3 + 3) + 8;
  const base = Y + H - hLab, hMax = Math.max(10, H - hLab - 24);
  c.strokeStyle = hex(C.linea); c.lineWidth = 1; c.beginPath(); c.moveTo(X, base + 0.5); c.lineTo(X + W, base + 0.5); c.stroke();
  d.forEach((x, k) => {
    const bx = X + k * passo + (passo - bw) / 2, bh = Math.max(1.5, Math.max(0, x.v) / max * hMax);
    c.fillStyle = hex(x.i === g.evidenzia ? C.accento : colore(C, g.colore || 'secondario'));
    if (x.i !== g.evidenzia && g.evidenzia != null && g.evidenzia >= 0) c.globalAlpha = 0.55;
    percorsoRett(c, bx, base - bh, bw, bh, Math.min(4, bw / 5)); c.fill(); c.globalAlpha = 1;
    c.font = valFont; c.fillStyle = hex(C.testo); c.textAlign = 'center'; c.textBaseline = 'bottom';
    c.fillText(fmtValore(x.v, g), bx + bw / 2, base - bh - 4);
    c.font = labFont; c.fillStyle = hex(C.muto); c.textBaseline = 'top';
    lab[k].forEach((r, j) => c.fillText(r, bx + bw / 2, base + 6 + j * (fs * 4 / 3 + 3)));
  });
}
function ciambella(c, g, d, X, Y, W, H, C) {
  const tot = d.reduce((t, x) => t + Math.max(0, x.v), 0) || 1;
  const R = Math.max(20, Math.min(H, W * 0.48) / 2 - 4), cx = X + R + 4, cy = Y + H / 2, r0 = R * 0.58;
  const col = (x, k) => hex(colore(C, x.col || PAL_GRAFICI[k % PAL_GRAFICI.length]));
  let a = -Math.PI / 2;
  d.forEach((x, k) => {
    const da = Math.max(0, x.v) / tot * Math.PI * 2;
    if (da <= 0) return;
    c.beginPath(); c.arc(cx, cy, R, a, a + da); c.arc(cx, cy, r0, a + da, a, true); c.closePath();
    c.fillStyle = col(x, k); c.fill(); c.strokeStyle = hex(C.fondo); c.lineWidth = 2; c.stroke();
    a += da;
  });
  const lx = cx + R + 30, rh = 36;
  let ly = cy - d.length * rh / 2;
  c.font = fontCss('corpo', 15);
  const lw = Math.max(...d.map(x => c.measureText(x.e).width));
  d.forEach((x, k) => {
    c.fillStyle = col(x, k); percorsoRett(c, lx, ly + rh / 2 - 8, 16, 16, 3); c.fill();
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = fontCss('corpo', 15); c.fillStyle = hex(C.testo); c.fillText(x.e, lx + 26, ly + rh / 2);
    c.font = fontCss('corpo', 15, FONT.pesoForte); c.fillText(fmtValore(x.v, g), lx + 26 + lw + 12, ly + rh / 2);
    ly += rh;
  });
}
function barre(c, g, d, X, Y, W, H, C) {
  const n = d.length, max = g.max || Math.max(...d.map(x => x.v), 0) || 1;
  const labFont = fontCss('corpo', 14), valFont = fontCss('corpo', 14, FONT.pesoForte);
  c.font = labFont;
  const lw = Math.min(W * 0.36, Math.max(...d.map(x => c.measureText(x.e).width)) + 16);
  const rowH = Math.min(58, H / n), bh = Math.min(22, rowH * 0.5), valW = 74;
  const y0 = Y + (H - n * rowH) / 2;
  d.forEach((x, k) => {
    const y = y0 + k * rowH + rowH / 2, bx = X + lw, bwMax = Math.max(10, W - lw - valW);
    c.font = labFont; c.fillStyle = hex(C.testo); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(x.e, X, y);
    c.fillStyle = hex(C.chip); percorsoRett(c, bx, y - bh / 2, bwMax, bh, bh / 2); c.fill();
    const bw = Math.max(x.v > 0 ? bh : 0, Math.min(1, x.v / max) * bwMax);
    c.fillStyle = hex(colore(C, x.col || PAL_GRAFICI[k % PAL_GRAFICI.length])); percorsoRett(c, bx, y - bh / 2, bw, bh, bh / 2); c.fill();
    c.font = valFont; c.fillStyle = hex(C.testo); c.fillText(fmtValore(x.v, g), bx + bwMax + 12, y);
  });
}

/* ------------------------------------------------------------ fascia del tempo e tabelle */
const TACCHE_TEMPO = [[-4000, '4000 a.C.'], [-1000, '1000 a.C.'], [1000, '1000'], [1800, '1800'], [ORA, 'oggi']];
function tacche(p) { return p.compatta ? [TACCHE_TEMPO[0], TACCHE_TEMPO[TACCHE_TEMPO.length - 1]] : TACCHE_TEMPO; }
function disegnaFascia(c, p, C) {
  const X = p.x * PX, W = p.w * PX, yT = p.y * PX + 10;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = hex(C.linea); c.lineWidth = 4; c.beginPath(); c.moveTo(X, yT); c.lineTo(X + W, yT); c.stroke();
  if (isNum(p.da)) {
    let x1 = X + posTempo(p.da) * W, x2 = X + posTempo(isNum(p.a) ? p.a : ORA) * W;
    if (x2 - x1 < 4) { x1 -= 2; x2 += 2; }
    c.strokeStyle = hex(C.accento); c.lineWidth = 8; c.beginPath(); c.moveTo(x1, yT); c.lineTo(x2, yT); c.stroke();
  }
  if (isNum(p.anno)) {
    const xa = X + posTempo(p.anno) * W;
    c.beginPath(); c.arc(xa, yT, 7, 0, Math.PI * 2); c.fillStyle = hex(C.accento); c.fill(); c.lineWidth = 2.5; c.strokeStyle = hex(C.fondo); c.stroke();
  }
  c.font = fontCss('corpo', 10.5); c.fillStyle = hex(C.muto); c.textBaseline = 'top';
  const tt = tacche(p);
  tt.forEach(([y, t], i) => {
    const x = X + posTempo(y) * W;
    c.textAlign = i === 0 ? 'left' : i === tt.length - 1 ? 'right' : 'center';
    c.fillText(t, x, yT + 12);
  });
  c.restore();
}
function disegnaTabella(c, t, C) {
  const X = t.x * PX, W = t.w * PX, lh = t.lh * PX, pad = t.pad * PX;
  const colX = []; let acc = X;
  for (const w of t.colW) { colX.push(acc); acc += w * PX; }
  const hdrFill = C.scuroSlide ? C.chip : C.secondario, hdrTxt = C.scuroSlide ? C.testo : 'FFFFFF';
  let y = t.y * PX;
  const hH = t.hH * PX;
  c.fillStyle = hex(hdrFill); percorsoRett(c, X, y, W, hH, 6); c.fill();
  c.font = fontCss('corpo', t.pt, FONT.pesoForte); c.fillStyle = hex(hdrTxt); c.textBaseline = 'middle';
  const cella = (righe, j, y0, hCella) => {
    const num_ = t.numeriche.includes(j), x = num_ ? colX[j] + t.colW[j] * PX - pad : colX[j] + pad;
    c.textAlign = num_ ? 'right' : 'left';
    const yStart = y0 + (hCella - righe.length * lh) / 2;
    righe.forEach((r, k) => c.fillText(r, x, yStart + k * lh + lh / 2));
  };
  t.hdr.forEach((r, j) => cella(r, j, y, hH));
  y += hH;
  t.corpo.forEach((riga, i) => {
    const h = t.hR[i] * PX;
    if (i % 2 === 1) { c.fillStyle = hex(C.chip); c.fillRect(X, y, W, h); }
    c.font = fontCss('corpo', t.pt); c.fillStyle = hex(C.testo); c.textBaseline = 'middle';
    riga.forEach((r, j) => cella(r, j, y, h));
    y += h;
  });
  c.strokeStyle = hex(C.linea); c.lineWidth = 1; c.beginPath(); c.moveTo(X, y + 0.5); c.lineTo(X + W, y + 0.5); c.stroke();
}

/* ------------------------------------------------------------ slide intera */
const DISEGNA = {
  sfondo(c, p) { c.fillStyle = hex(p.colore); c.fillRect(0, 0, SW * PX, SH * PX); },
  rett(c, p) {
    c.fillStyle = hex(p.colore); percorsoRett(c, p.x * PX, p.y * PX, p.w * PX, p.h * PX, (p.raggio || 0) * PX); c.fill();
    if (p.bordo) { c.strokeStyle = hex(p.bordo); c.lineWidth = (p.spessore || 0.75) * 4 / 3; c.stroke(); }
  },
  ellisse(c, p) {
    c.beginPath(); c.ellipse((p.x + p.w / 2) * PX, (p.y + p.h / 2) * PX, p.w / 2 * PX, p.h / 2 * PX, 0, 0, Math.PI * 2);
    c.fillStyle = hex(p.colore); c.fill();
    if (p.bordo) { c.strokeStyle = hex(p.bordo); c.lineWidth = (p.spessore || 1) * 4 / 3; c.stroke(); }
  },
  linea(c, p) { c.beginPath(); c.moveTo(p.x1 * PX, p.y1 * PX); c.lineTo(p.x2 * PX, p.y2 * PX); c.strokeStyle = hex(p.colore); c.lineWidth = (p.spessore || 1) * 4 / 3; c.lineCap = 'round'; c.stroke(); },
  testo(c, p) { disegnaTesto(c, p); },
  bandiera(c, p) {
    const x = p.x * PX, y = p.y * PX, w = p.w * PX, h = p.h * PX, e = immagineDa(srcBandiera(p.svg));
    if (e.ok) c.drawImage(e.img, x, y, w, h); else { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, y, w, h); }
    if (p.bordo) { c.strokeStyle = hex(p.bordo); c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  },
  mappa(c, p, L) { disegnaMappa(c, p.m, p.x * PX, p.y * PX, p.w * PX, p.h * PX, colori(L.tema, false), { alVivo: p.alVivo }); },
  grafico(c, p, L) { disegnaGrafico(c, p.g, p.x * PX, p.y * PX, p.w * PX, p.h * PX, p.C || L.C); },
  fascia(c, p, L) { disegnaFascia(c, p, p.C || L.C); },
  tabella(c, p, L) { disegnaTabella(c, p, p.C || L.C); }
};
/** disegna la slide i del deck D su un canvas (che viene portato alla scala giusta) */
function disegnaSlide(canvas, D, i, opz) {
  opz = opz || {};
  const larg = opz.larghezza || canvas.width || 1280;
  const scala = larg / (SW * PX);
  canvas.width = Math.round(SW * PX * scala); canvas.height = Math.round(SH * PX * scala);
  const L = impagina(D, i, 'png');
  L.tema = D.tema;
  const c = canvas.getContext('2d');
  c.setTransform(scala, 0, 0, scala, 0, 0);
  c.clearRect(0, 0, SW * PX, SH * PX);
  for (const p of L.prim) {
    const f = DISEGNA[p.k];
    if (!f) continue;
    c.save();
    try { f(c, p, L); } catch (e) { console.warn('AtlasSlides: errore nel disegno di', p.k, e); }
    c.restore();
  }
  return canvas;
}
/** solo la mappa, come immagine PNG (data URL) */
function immagineMappa(m, tema, w, h, scala) {
  const cv = document.createElement('canvas');
  scala = scala || 1;
  cv.width = Math.round(w * scala); cv.height = Math.round(h * scala);
  const c = cv.getContext('2d');
  c.setTransform(scala, 0, 0, scala, 0, 0);
  disegnaMappa(c, m, 0, 0, w, h, colori(tema, false), { alVivo: true });
  return cv;
}
const versoBlob = (cv, tipo, q) => new Promise((res, rej) => {
  try { cv.toBlob(b => b ? res(b) : rej(new Error('Immagine non creata')), tipo || 'image/png', q); } catch (e) { rej(e); }
});

/* ================================================================= POWERPOINT (PptxGenJS) */
function caricaScript(src, ms) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    const t = setTimeout(() => { s.remove(); rej(new Error('tempo scaduto')); }, ms || 20000);
    s.onload = () => { clearTimeout(t); res(); };
    s.onerror = () => { clearTimeout(t); s.remove(); rej(new Error('errore di rete')); };
    (document.head || document.body).appendChild(s);
  });
}
let PROMESSA_PPTX = null;
function caricaPptxGen() {
  if (G.PptxGenJS) return Promise.resolve(G.PptxGenJS);
  if (PROMESSA_PPTX) return PROMESSA_PPTX;
  PROMESSA_PPTX = (async () => {
    for (const u of URL_PPTXGEN) {
      try { await caricaScript(u, 30000); if (G.PptxGenJS) return G.PptxGenJS; } catch (e) { /* prova il prossimo indirizzo */ }
    }
    PROMESSA_PPTX = null;
    throw new Error('Non riesco a caricare la libreria per PowerPoint (PptxGenJS): controlla la connessione e riprova.');
  })();
  return PROMESSA_PPTX;
}
const ptTesto = p => +(p.pt).toFixed(1);
const grassetto = p => (p.peso || (p.stile === 'titolo' ? FONT.pesoTitolo : FONT.pesoCorpo)) >= 600;
const valignPptx = v => v === 'middle' ? 'middle' : v === 'bottom' ? 'bottom' : 'top';

const PPTX = {
  testo(pr, s, p, L) {
    if (p.ruolo === 'piede' || p.ruolo === 'numero') return;                // sono nel layout
    const titoloLayout = p.ruolo === 'titolo' && L.master !== 'copertina' && Math.abs(p.x - XS) < 0.01 && Math.abs(p.y - 0.5) < 0.01;
    const paras = p.paragrafi && p.paragrafi.length ? p.paragrafi : p.blocchi.map(b => b.join(' '));
    const lineSpacing = +(p.pt * (p.interlinea || 1.2)).toFixed(2);
    const runs = paras.map((t, i) => {
      const o = { lineSpacing };
      if (p.elenco) { o.bullet = { indent: +((p.rientro || 0.3) * 72).toFixed(1) }; }
      if (p.sp) o.paraSpaceAfter = +(p.sp * 72).toFixed(1);
      if (i < paras.length - 1) o.breakLine = true;
      return { text: t, options: o };
    });
    const opz = { fontSize: ptTesto(p), color: p.colore, bold: grassetto(p), italic: !!p.corsivo, align: p.allinea || 'left', valign: valignPptx(p.vallinea) };
    if (titoloLayout) { s.addText(runs, Object.assign({ placeholder: 'title' }, opz)); return; }
    s.addText(runs, Object.assign(opz, {
      x: p.x, y: p.y, w: p.w, h: Math.max(p.h, (p.altezza || 0) + 0.02), margin: 0, isTextBox: true, fit: 'none', wrap: true,
      fontFace: p.stile === 'titolo' ? FONT.titoloPptx : FONT.corpoPptx, objectName: p.ruolo === 'titolo' ? 'Titolo' : undefined
    }));
  },
  rett(pr, s, p) {
    const o = { x: p.x, y: p.y, w: p.w, h: p.h, fill: { color: p.colore }, line: p.bordo ? { color: p.bordo, width: p.spessore || 0.75 } : { type: 'none' } };
    if (p.raggio) o.rectRadius = p.raggio;
    s.addShape(p.raggio ? pr.ShapeType.roundRect : pr.ShapeType.rect, o);
  },
  ellisse(pr, s, p) {
    s.addShape(pr.ShapeType.ellipse, { x: p.x, y: p.y, w: p.w, h: p.h, fill: { color: p.colore }, line: p.bordo ? { color: p.bordo, width: p.spessore || 1 } : { type: 'none' } });
  },
  linea(pr, s, p) {
    s.addShape(pr.ShapeType.line, { x: Math.min(p.x1, p.x2), y: Math.min(p.y1, p.y2), w: Math.max(0.001, Math.abs(p.x2 - p.x1)), h: Math.max(0.001, Math.abs(p.y2 - p.y1)),
      line: { color: p.colore, width: p.spessore || 1 }, flipV: (p.x2 - p.x1) * (p.y2 - p.y1) < 0 });
  },
  bandiera(pr, s, p, L, R) {
    const e = immagineDa(srcBandiera(p.svg));
    if (!e.ok) return;
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
    cv.getContext('2d').drawImage(e.img, 0, 0, 300, 200);
    s.addImage({ data: cv.toDataURL('image/png'), x: p.x, y: p.y, w: p.w, h: p.h, altText: 'Bandiera', objectName: 'Bandiera' });
    if (p.bordo) s.addShape(pr.ShapeType.rect, { x: p.x, y: p.y, w: p.w, h: p.h, fill: { type: 'none' }, line: { color: p.bordo, width: 0.75 } });
  },
  mappa(pr, s, p, L) {
    const cv = immagineMappa(p.m, L.tema, p.w * PX, p.h * PX, 2);
    const alt = [p.m.didascalia, ...arr(p.m.legenda).map(l => l.testo)].filter(Boolean).join(' · ') || 'Mappa';
    s.addImage({ data: cv.toDataURL('image/png'), x: p.x, y: p.y, w: p.w, h: p.h, altText: alt, objectName: 'Mappa' });
    if (!p.alVivo) s.addShape(pr.ShapeType.roundRect, { x: p.x, y: p.y, w: p.w, h: p.h, rectRadius: 0.1, fill: { type: 'none' }, line: { color: L.C.linea, width: 0.75 } });
  },
  grafico(pr, s, p, L) { graficoPptx(pr, s, p.g, p.x, p.y, p.w, p.h, p.C || L.C); },
  fascia(pr, s, p, L) {
    const C = p.C || L.C, yT = p.y + 10 / PX;
    s.addShape(pr.ShapeType.roundRect, { x: p.x, y: yT - 0.02, w: p.w, h: 0.04, rectRadius: 0.02, fill: { color: C.linea }, line: { type: 'none' } });
    if (isNum(p.da)) {
      let x1 = p.x + posTempo(p.da) * p.w, x2 = p.x + posTempo(isNum(p.a) ? p.a : ORA) * p.w;
      if (x2 - x1 < 0.05) { x1 -= 0.025; x2 += 0.025; }
      s.addShape(pr.ShapeType.roundRect, { x: x1, y: yT - 0.04, w: x2 - x1, h: 0.08, rectRadius: 0.04, fill: { color: C.accento }, line: { type: 'none' } });
    }
    if (isNum(p.anno)) {
      const xa = p.x + posTempo(p.anno) * p.w;
      s.addShape(pr.ShapeType.ellipse, { x: xa - 0.075, y: yT - 0.075, w: 0.15, h: 0.15, fill: { color: C.accento }, line: { color: C.fondo, width: 1.75 } });
    }
    const tt = tacche(p);
    tt.forEach(([y, t], i) => {
      const x = p.x + posTempo(y) * p.w, al = i === 0 ? 'left' : i === tt.length - 1 ? 'right' : 'center', w = 1.2;
      const xb = al === 'left' ? x : al === 'right' ? x - w : x - w / 2;
      s.addText(t, { x: xb, y: yT + 0.12, w, h: 0.22, margin: 0, fontFace: FONT.corpoPptx, fontSize: 10, color: C.muto, align: al, valign: 'top', isTextBox: true });
    });
  },
  tabella(pr, s, t, L) {
    const C = t.C || L.C;
    const hdrFill = C.scuroSlide ? C.chip : C.secondario, hdrTxt = C.scuroSlide ? C.testo : 'FFFFFF';
    const m = [t.pad * 0.8, t.pad, t.pad * 0.8, t.pad].map(v => +Math.min(0.99, v).toFixed(3));
    const al = j => t.numeriche.includes(j) ? 'right' : 'left';
    const rows = [t.intestazioni.map((h, j) => ({ text: str(h), options: { bold: true, color: hdrTxt, fill: { color: hdrFill }, align: al(j) } }))];
    t.righe.forEach((r, i) => rows.push(r.map((v, j) => ({ text: str(v), options: { color: C.testo, fill: { color: i % 2 ? C.chip : C.fondo }, align: al(j) } }))));
    s.addTable(rows, { x: t.x, y: t.y, w: t.w, colW: t.colW.map(v => +v.toFixed(3)), rowH: [t.hH, ...t.hR].map(v => +v.toFixed(3)), fontFace: FONT.corpoPptx, fontSize: t.pt,
      valign: 'middle', margin: m, border: { type: 'solid', pt: 0.5, color: C.linea }, autoPage: false });
  }
};
function formatoNumeri(g) {
  const d = g.decimali != null ? g.decimali : 0;
  return '#,##0' + (d > 0 ? '.' + '0'.repeat(d) : '') + (g.suffisso ? `"${g.suffisso.replace(/"/g, '')}"` : '');
}
function graficoPptx(pr, s, g, x, y, w, h, C) {
  const d = datiGrafico(g);
  if (!d.length) return;
  const etichette = d.map(v => v.e), valori = d.map(v => v.v);
  const base = {
    x, y, w, h, showTitle: !!g.titolo, title: g.titolo || '', titleFontFace: FONT.corpoPptx, titleFontSize: 14, titleColor: C.testo, titleBold: true,
    showLegend: false, dataLabelColor: C.testo, dataLabelFontFace: FONT.corpoPptx, dataLabelFontSize: 11, dataLabelFormatCode: formatoNumeri(g),
    catAxisLabelColor: C.muto, catAxisLabelFontFace: FONT.corpoPptx, catAxisLabelFontSize: d.length > 10 ? 9 : 11,
    valAxisLabelColor: C.muto, valAxisLabelFontFace: FONT.corpoPptx, valAxisLabelFontSize: 10, plotArea: { fill: { color: C.fondo } }
  };
  const serie = [{ name: g.titolo || 'Valori', labels: etichette, values: valori }];
  if (g.tipo === 'ciambella') {
    const cols = d.map((v, k) => colore(C, v.col || PAL_GRAFICI[k % PAL_GRAFICI.length]));
    s.addChart(pr.ChartType.doughnut, serie, Object.assign(base, {
      holeSize: 58, chartColors: cols, showValue: true, showPercent: false, dataLabelColor: 'FFFFFF', dataLabelFontSize: 12, dataLabelFontBold: true,
      showLegend: true, legendPos: 'r', legendFontFace: FONT.corpoPptx, legendFontSize: 14, legendColor: C.testo
    }));
    return;
  }
  const orizz = g.tipo === 'barre';
  const cols = d.map((v, k) => orizz ? colore(C, v.col || PAL_GRAFICI[k % PAL_GRAFICI.length])
    : (v.i === g.evidenzia ? C.accento : (g.evidenzia != null && g.evidenzia >= 0 ? mescola(colore(C, g.colore || 'secondario'), C.fondo, 0.42) : colore(C, g.colore || 'secondario'))));
  const o = Object.assign(base, {
    barDir: orizz ? 'bar' : 'col', barGapWidthPct: orizz ? 70 : 50, chartColors: cols.length > 1 ? cols : [cols[0], cols[0]],
    showValue: true, dataLabelPosition: 'outEnd', valAxisHidden: true, valAxisMinVal: 0,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: true, catAxisLineColor: C.linea, valAxisLineShow: false
  });
  if (orizz) { o.catAxisOrientation = 'maxMin'; o.catAxisLabelFontSize = 13; o.catAxisLabelColor = C.testo; if (g.max) o.valAxisMaxVal = g.max; }
  s.addChart(pr.ChartType.bar, serie, o);
}
function schemaColori(T) {
  const c = (n, v) => `<a:${n}><a:srgbClr val="${v}"/></a:${n}>`;
  const dk1 = T.contenutoScuro ? '13262B' : T.inchiostro;
  return `<a:clrScheme name="Atlante del tempo">${c('dk1', dk1)}${c('lt1', 'FFFFFF')}${c('dk2', T.scuro)}${c('lt2', T.contenutoScuro ? 'E9EFEE' : T.chiaro)}` +
    `${c('accent1', T.accento)}${c('accent2', T.scuro)}${c('accent3', T.oro)}${c('accent4', T.verde)}${c('accent5', T.blu)}${c('accent6', T.bruno)}${c('hlink', T.blu)}${c('folHlink', T.bruno)}</a:clrScheme>`;
}
/** ritocchi al file: colori e nome del tema, colore dei punti elenco, assi dei grafici, niente cartelle vuote nello ZIP */
async function rifinisciPptx(blob, D) {
  const JSZip = G.JSZip;
  if (!JSZip) return blob;
  try {
    const z = await JSZip.loadAsync(blob);
    const T = TEMI[D.tema] || TEMI.atlante;
    const th = z.file('ppt/theme/theme1.xml');
    if (th) {
      let x = await th.async('string');
      x = x.replace(/<a:clrScheme name="[^"]*">[\s\S]*?<\/a:clrScheme>/, schemaColori(T)).replace(/(<a:theme\b[^>]*\bname=")[^"]*"/, '$1Atlante del tempo"');
      z.file('ppt/theme/theme1.xml', x);
    }
    for (const k of Object.keys(z.files)) {
      if (/^ppt\/charts\/chart\d+\.xml$/.test(k)) {
        const x = await z.file(k).async('string');
        z.file(k, x.replace(/<c:crossesAt val="autoZero"\/>/g, '<c:crosses val="autoZero"/>'));
      } else if (/^ppt\/slides\/slide\d+\.xml$/.test(k)) {
        const x = await z.file(k).async('string');
        z.file(k, x.replace(/<a:buSzPct val="100000"\/><a:buChar/g, `<a:buClr><a:srgbClr val="${T.accento}"/></a:buClr><a:buSzPct val="90000"/><a:buChar`));
      }
    }
    for (const k of Object.keys(z.files)) if (z.files[k].dir) delete z.files[k];
    return await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  } catch (e) {
    console.warn('AtlasSlides: ritocco del PowerPoint non riuscito, uso il file originale', e);
    return blob;
  }
}
function sezioneDi(D, i) {
  const s = D.slides[i];
  if (i === 0) return 'Apertura';
  if (s.tipo === 'fonti') return 'Fonti';
  return 'Contenuti';
}
async function creaPptx(D) {
  const PptxGenJS = await caricaPptxGen();
  await caricaFont();
  await precaricaImmagini(D);
  const pr = new PptxGenJS();
  const T = TEMI[D.tema] || TEMI.atlante;
  pr.layout = 'LAYOUT_WIDE';
  pr.title = D.titolo || 'Presentazione';
  pr.subject = [D.tipo, D.periodo].filter(Boolean).join(' · ');
  pr.author = 'Atlante del tempo';
  pr.company = 'Atlante del tempo';
  pr.theme = { headFontFace: FONT.titoloPptx, bodyFontFace: FONT.corpoPptx };
  const piede = 'Atlante del tempo · ' + accorcia(D.titolo || '', 80);
  const layout = (nome, scuro) => {
    const C = colori(D.tema, scuro);
    pr.defineSlideMaster({
      title: nome, background: { color: C.fondo }, margin: [0.5, 0.65, 0.45, 0.65],
      objects: [
        { placeholder: { options: { name: 'title', type: 'title', x: XS, y: 0.5, w: LARG, h: 1.0, fontFace: FONT.titoloPptx, color: C.testo, bold: true, valign: 'top', margin: 0 }, text: '' } },
        { text: { text: piede, options: { x: XS, y: 6.98, w: 8.6, h: 0.26, fontFace: FONT.corpoPptx, fontSize: 10, color: C.muto, margin: 0, valign: 'top' } } }
      ],
      slideNumber: { x: XD - 1.2, y: 6.98, w: 1.2, h: 0.26, fontFace: FONT.corpoPptx, fontSize: 10, color: C.muto, align: 'right' }
    });
  };
  pr.defineSlideMaster({ title: 'COPERTINA', background: { color: colori(D.tema, T.copertinaScura).fondo }, objects: [] });
  layout('CONTENUTO', T.contenutoScuro);
  layout('CONTENUTO_SCURO', true);
  let sezione = null;
  for (let i = 0; i < D.slides.length; i++) {
    const L = impagina(D, i, 'pptx');
    L.tema = D.tema;
    const sec = sezioneDi(D, i);
    if (sec !== sezione) { pr.addSection({ title: sec }); sezione = sec; }
    const nome = L.master === 'copertina' ? 'COPERTINA' : (L.scuro && !T.contenutoScuro) ? 'CONTENUTO_SCURO' : 'CONTENUTO';
    const s = pr.addSlide({ masterName: nome, sectionTitle: sec });
    for (const p of L.prim) {
      const f = PPTX[p.k];
      if (!f) continue;
      try { f(pr, s, p, L); } catch (e) { console.warn('AtlasSlides: elemento saltato nel PowerPoint', p.k, e); }
    }
    const note = [D.slides[i].note, D.slides[i].nota].filter(Boolean).join('\n\n');
    if (note) s.addNotes(note);
  }
  const blob = await pr.write({ outputType: 'blob' });
  return rifinisciPptx(blob, D);
}

/* ================================================================= FILE: ZIP e WORD */
const TAB_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = TAB_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/** ZIP senza compressione (le PNG sono già compresse; Word apre senza problemi un .docx non compresso) */
async function creaZip(voci, mime) {
  const enc = new TextEncoder(), parti = [], centrale = [];
  let off = 0;
  const d = new Date();
  const ora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const data = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const v of voci) {
    const nome = enc.encode(v.nome);
    let dati = v.dati;
    if (typeof dati === 'string') dati = enc.encode(dati);
    else if (typeof Blob !== 'undefined' && dati instanceof Blob) dati = new Uint8Array(await dati.arrayBuffer());
    else if (dati instanceof ArrayBuffer) dati = new Uint8Array(dati);
    const crc = crc32(dati);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, ora, true); h.setUint16(12, data, true); h.setUint32(14, crc, true);
    h.setUint32(18, dati.length, true); h.setUint32(22, dati.length, true); h.setUint16(26, nome.length, true); h.setUint16(28, 0, true);
    parti.push(h, nome, dati);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true);
    cd.setUint16(12, ora, true); cd.setUint16(14, data, true); cd.setUint32(16, crc, true); cd.setUint32(20, dati.length, true); cd.setUint32(24, dati.length, true);
    cd.setUint16(28, nome.length, true); cd.setUint16(30, 0, true); cd.setUint16(32, 0, true); cd.setUint16(34, 0, true); cd.setUint16(36, 0, true);
    cd.setUint32(38, 0, true); cd.setUint32(42, off, true);
    centrale.push(cd, nome);
    off += 30 + nome.length + dati.length;
  }
  const dimC = centrale.reduce((t, x) => t + x.byteLength, 0);
  const fine = new DataView(new ArrayBuffer(22));
  fine.setUint32(0, 0x06054b50, true); fine.setUint16(8, voci.length, true); fine.setUint16(10, voci.length, true);
  fine.setUint32(12, dimC, true); fine.setUint32(16, off, true);
  return new Blob([...parti, ...centrale, fine], { type: mime || 'application/zip' });
}

/* ---------------------------------------------------------------- Markdown → blocchi */
function leggiMarkdown(md) {
  const righe = str(md).replace(/\r\n?/g, '\n').split('\n'), out = [];
  let par = [], lista = null, tab = null;
  const chiudi = () => {
    if (par.length) { out.push({ t: 'p', testo: par.join(' ') }); par = []; }
    if (lista) { out.push(lista); lista = null; }
    if (tab) { out.push(tab); tab = null; }
  };
  for (const r0 of righe) {
    const r = r0.trimEnd();
    let m;
    if (!r.trim()) { chiudi(); continue; }
    if ((m = r.match(/^(#{1,4})\s+(.*)$/))) { chiudi(); out.push({ t: 'h', livello: m[1].length, testo: m[2].trim() }); continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(r)) { chiudi(); continue; }
    if (/^\s*\|.*\|\s*$/.test(r)) {
      if (par.length || lista) { const t = tab; tab = null; chiudi(); tab = t; }
      const celle = r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      if (celle.every(c => /^:?-{2,}:?$/.test(c))) continue;
      if (!tab) tab = { t: 'tab', righe: [] };
      tab.righe.push(celle);
      continue;
    }
    if ((m = r.match(/^\s*[-*•]\s+(.*)$/)) || (m = r.match(/^\s*(\d+)[.)]\s+(.*)$/))) {
      const numerata = /^\s*\d/.test(r), testo = numerata ? m[2] : m[1];
      if (par.length || tab) { const l = lista; lista = null; chiudi(); lista = l; }
      if (!lista || lista.numerata !== numerata) { if (lista) out.push(lista); lista = { t: 'lista', numerata, voci: [] }; }
      lista.voci.push(testo.trim());
      continue;
    }
    if ((m = r.match(/^\s*>\s?(.*)$/))) { chiudi(); out.push({ t: 'cit', testo: m[1] }); continue; }
    if (lista && /^\s{2,}\S/.test(r0)) { lista.voci[lista.voci.length - 1] += ' ' + r.trim(); continue; }
    if (lista || tab) chiudi();
    par.push(r.trim());
  }
  chiudi();
  return out;
}
/** pezzi di testo con grassetto e corsivo da **…**, *…*, _…_ */
function pezziInline(t) {
  t = str(t).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)').replace(/`([^`]+)`/g, '$1');
  const out = [], re = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let i = 0, m;
  while ((m = re.exec(t))) {
    if (m.index > i) out.push({ testo: t.slice(i, m.index) });
    const s = m[0];
    if (s.startsWith('**') || s.startsWith('__')) out.push({ testo: s.slice(2, -2), b: true });
    else out.push({ testo: s.slice(1, -1), i: true });
    i = m.index + s.length;
  }
  if (i < t.length) out.push({ testo: t.slice(i) });
  return out.filter(x => x.testo);
}
function markdownInHtml(md) {
  const inl = t => pezziInline(t).map(p => p.b ? `<b>${escHtml(p.testo)}</b>` : p.i ? `<i>${escHtml(p.testo)}</i>` : escHtml(p.testo)).join('');
  return leggiMarkdown(md).map(b => {
    if (b.t === 'h') return `<h${b.livello}>${inl(b.testo)}</h${b.livello}>`;
    if (b.t === 'lista') return `<${b.numerata ? 'ol' : 'ul'}>${b.voci.map(v => `<li>${inl(v)}</li>`).join('')}</${b.numerata ? 'ol' : 'ul'}>`;
    if (b.t === 'cit') return `<blockquote>${inl(b.testo)}</blockquote>`;
    if (b.t === 'tab') return `<table>${b.righe.map((r, i) => `<tr>${r.map(c => i ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('')}</tr>`).join('')}</table>`;
    return `<p>${inl(b.testo)}</p>`;
  }).join('\n');
}

/* ---------------------------------------------------------------- Word (.docx) */
function runsDocx(t, extra) {
  return pezziInline(t).map(p => `<w:r><w:rPr>${p.b ? '<w:b/>' : ''}${p.i ? '<w:i/>' : ''}${extra || ''}</w:rPr><w:t xml:space="preserve">${escXml(p.testo)}</w:t></w:r>`).join('');
}
const parDocx = (stile, t, pPr) => `<w:p><w:pPr><w:pStyle w:val="${stile}"/>${pPr || ''}</w:pPr>${runsDocx(t)}</w:p>`;
function stiliDocx(T) {
  const st = (id, nome, ppr, rpr, extra) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>${extra || ''}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const titoli = (sz, col) => `<w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:eastAsia="Cambria" w:cs="Cambria"/><w:b/><w:color w:val="${col}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="23"/><w:szCs w:val="23"/><w:lang w:val="it-IT" w:eastAsia="it-IT" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:rPr><w:color w:val="${T.inchiostro === 'FFFFFF' ? '13262B' : T.inchiostro}"/></w:rPr></w:style>
${st('Title', 'Title', '<w:spacing w:after="120"/>', titoli(52, T.scuro))}
${st('Subtitle', 'Subtitle', '<w:spacing w:after="320"/>', '<w:color w:val="5B6D71"/><w:sz w:val="26"/><w:szCs w:val="26"/>')}
${st('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>', titoli(34, T.scuro))}
${st('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/>', titoli(28, T.accentoTesto))}
${st('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="2"/>', titoli(24, '13262B'))}
${st('ListParagraph', 'List Paragraph', '<w:spacing w:after="80"/><w:ind w:left="720"/>', '')}
${st('Quote', 'Quote', '<w:spacing w:before="160" w:after="160"/><w:ind w:left="567" w:right="567"/>', '<w:i/><w:color w:val="5B6D71"/>')}
${st('Caption', 'caption', '<w:spacing w:after="120"/>', '<w:i/><w:color w:val="5B6D71"/><w:sz w:val="19"/><w:szCs w:val="19"/>')}
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;
}
function numerazioneDocx(nListe) {
  const lvl = (num) => num
    ? '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>'
    : '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr></w:lvl>';
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">';
  x += `<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${lvl(false)}</w:abstractNum>`;
  x += `<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${lvl(true)}</w:abstractNum>`;
  x += '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';
  for (let i = 0; i < nListe; i++) x += `<w:num w:numId="${i + 2}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
  return x + '</w:numbering>';
}
function corpoDocx(md, T) {
  const blocchi = leggiMarkdown(md), out = [];
  let numerate = 0, primoTitolo = true;
  const largh = 9638;                                   // larghezza utile A4 con margini di 2 cm (twip)
  for (const b of blocchi) {
    if (b.t === 'h') {
      if (b.livello === 1 && primoTitolo) { out.push(parDocx('Title', b.testo)); primoTitolo = false; continue; }
      out.push(parDocx(b.livello <= 2 ? 'Heading1' : b.livello === 3 ? 'Heading2' : 'Heading3', b.testo));
    } else if (b.t === 'lista') {
      const id = b.numerata ? 2 + numerate++ : 1;
      for (const v of b.voci) out.push(parDocx('ListParagraph', v, `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr>`));
    } else if (b.t === 'cit') out.push(parDocx('Quote', b.testo));
    else if (b.t === 'tab') {
      const nc = Math.max(...b.righe.map(r => r.length)), w = Math.floor(largh / nc);
      const bordo = `<w:tblBorders><w:top w:val="single" w:sz="4" w:color="D5DEDD"/><w:bottom w:val="single" w:sz="4" w:color="D5DEDD"/><w:insideH w:val="single" w:sz="4" w:color="D5DEDD"/></w:tblBorders>`;
      let x = `<w:tbl><w:tblPr><w:tblW w:w="${w * nc}" w:type="dxa"/>${bordo}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + w + '"/>'.repeat(nc)}</w:tblGrid>`;
      b.righe.forEach((r, i) => {
        x += `<w:tr>${i === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}`;
        for (let j = 0; j < nc; j++) {
          const t = r[j] || '', numerico = i > 0 && /^[\s~≈circa]*[-+]?[\d.,]+\s*(%|mila|milioni|mld|km²|\$)?\s*$/.test(t);
          const fill = i === 0 ? `<w:shd w:val="clear" w:color="auto" w:fill="${T.scuro}"/>` : i % 2 === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E9EFEE"/>' : '';
          x += `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${fill}</w:tcPr><w:p><w:pPr><w:spacing w:after="0"/>${numerico ? '<w:jc w:val="right"/>' : ''}</w:pPr>${runsDocx(t, i === 0 ? '<w:b/><w:color w:val="FFFFFF"/>' : '')}</w:p></w:tc>`;
        }
        x += '</w:tr>';
      });
      out.push(x + '</w:tbl>', '<w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>');
    } else out.push(parDocx('Normal', b.testo));
  }
  return { xml: out.join(''), numerate };
}
async function creaDocx(D, opz) {
  opz = opz || {};
  const T = TEMI[D.tema] || TEMI.atlante;
  let md = str(D.testo || '');
  if (!/^\s*#\s/.test(md)) md = `# ${D.titolo || 'Testo'}\n\n${md}`;
  if (opz.conScaletta && D.slides && D.slides.length) {
    md += '\n\n## Scaletta della presentazione\n\n' + D.slides.map((s, i) => `${i + 1}. **${s.titolo}**${s.punti && s.punti.length ? ': ' + s.punti.slice(0, 3).join('; ') : ''}`).join('\n');
  }
  const { xml, numerate } = corpoDocx(md, T);
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const piede = `<w:ftr ${ns}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">Atlante del tempo · </w:t></w:r><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:color w:val="5B6D71"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  const documento = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${ns}><w:body>${xml}<w:sectPr><w:footerReference w:type="default" r:id="rId4"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const voci = [
    { nome: '[Content_Types].xml', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>' },
    { nome: '_rels/.rels', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>' },
    { nome: 'word/_rels/document.xml.rels', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>' },
    { nome: 'word/document.xml', dati: documento },
    { nome: 'word/styles.xml', dati: stiliDocx(T) },
    { nome: 'word/numbering.xml', dati: numerazioneDocx(numerate) },
    { nome: 'word/settings.xml', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>' },
    { nome: 'word/footer1.xml', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + piede },
    { nome: 'docProps/core.xml', dati: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escXml(D.titolo || 'Testo')}</dc:title><dc:subject>${escXml([D.tipo, D.periodo].filter(Boolean).join(' · '))}</dc:subject><dc:creator>Atlante del tempo</dc:creator><dc:language>it-IT</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${ora}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${ora}</dcterms:modified></cp:coreProperties>` },
    { nome: 'docProps/app.xml', dati: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Atlante del tempo</Application></Properties>' }
  ];
  return creaZip(voci, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/* ================================================================= API PUBBLICA */
/** sceglie il tipo di presentazione in base ai dati trovati */
async function deckDati(M, ctx, n) {
  if (M.citta) return deckCitta(M, ctx, n);
  const soloArgomento = M.argomento && !M.epoche.length && !M.capi.length;
  if (M.argomento && (soloArgomento || M.tipo === 'guerra' || M.tipo === 'crisi')) return deckArgomento(M, ctx, n);
  if (M.epoche.length || M.alias.length || M.capi.length || M.guerre.length) return deckStato(M, ctx, n);
  if (M.argomento) return deckArgomento(M, ctx, n);
  if (M.luogo) return deckLuogo(M, ctx, n);
  return deckMinimo(M, ctx, n);
}
/** rende utilizzabile anche un deck preparato a mano o da un altro generatore ({titolo, slides:[{titolo, punti}]}) */
function normalizzaDeck(D) {
  if (!D || !Array.isArray(D.slides) || !D.slides.length) throw new Error('AtlasSlides: il deck non ha slide.');
  if (!TEMI[D.tema]) D.tema = 'atlante';
  if (!D.titolo) D.titolo = str(D.slides[0].titolo || 'Presentazione');
  D.slides.forEach((s, i) => {
    if (!s.tipo || !LAYOUT[s.tipo]) {
      s.tipo = i === 0 ? 'copertina' : 'punti';
      if (i === 0 && !s.sottotitolo && arr(s.punti).length) s.sottotitolo = arr(s.punti).join(' · ');
    }
    s.titolo = str(s.titolo);
    s.punti = arr(s.punti).map(str).filter(Boolean);
  });
  return D;
}
function nomeFile(D, est, i) {
  const base = str((D && D.titolo) || 'presentazione').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'presentazione';
  return base + (i ? '_slide' + String(i).padStart(2, '0') : '') + (est ? '.' + est : '');
}

async function genera(argomento, opz) {
  opz = Object.assign({}, opz || {});
  if (typeof argomento === 'string') argomento = { titolo: argomento };
  argomento = Object.assign({}, argomento || {});
  const ctx = creaContesto(opz);
  CTX_ULTIMO = ctx;
  if (ctx.terra) TERRA = ctx.terra;
  const n = clamp(Math.round(num(opz.numeroSlide) || 8), 3, 20);
  const M = nuovoModello(argomento, opz);
  ctx.progresso('Leggo i dati…');
  applicaDati(M, argomento.dati, ctx);
  if (!M.haDati || ((M.tipo === 'guerra' || M.tipo === 'crisi') && !M.argomento)) await cercaDati(M, ctx);
  arricchisci(M, ctx);
  await caricaFont();
  const ai = typeof opz.ai === 'function' ? opz.ai : null;
  let D = null;
  if (ai) { ctx.progresso('Claude sta scrivendo slide e testo…'); D = await deckConAI(M, ctx, n, ai, opz); }
  else D = await deckDati(M, ctx, n);
  if (!D || !D.slides || !D.slides.length) D = deckMinimo(M, ctx);
  completaSlide(D);
  normalizzaDeck(D);
  if (opz.immaginiMappe !== false && typeof document !== 'undefined') {
    ctx.progresso('Disegno le mappe…');
    for (const s of D.slides) {
      if (!s.mappa) continue;
      try { s.immagine = immagineMappa(s.mappa, D.tema, 500, 520, 1).toDataURL('image/png'); } catch (e) { /* l'immagine è facoltativa */ }
    }
  }
  ctx.progresso('');
  return D;
}
async function pptx(D) { return creaPptx(normalizzaDeck(D)); }
async function immagini(D, opz) {
  normalizzaDeck(D);
  await caricaFont();
  await precaricaImmagini(D);
  const larg = (opz && opz.larghezza) || 1280, out = [];
  for (let i = 0; i < D.slides.length; i++) {
    const cv = document.createElement('canvas');
    disegnaSlide(cv, D, i, { larghezza: larg });
    out.push(await versoBlob(cv, 'image/png'));
  }
  return out;
}
async function immaginiZip(D, opz) {
  opz = opz || {};
  const bl = await immagini(D, opz);
  const voci = bl.map((b, i) => ({ nome: nomeFile(D, 'png', i + 1), dati: b }));
  if (opz.conTesto !== false && D.testo) voci.push({ nome: nomeFile(D, 'md'), dati: D.testo });
  return creaZip(voci, 'application/zip');
}
async function docx(D, opz) { return creaDocx(normalizzaDeck(D), opz); }
/** disegna le slide dentro un elemento della pagina; restituisce subito i canvas (poi li ridisegna quando caratteri e bandiere sono pronti) */
function anteprima(D, el, opz) {
  normalizzaDeck(D);
  opz = opz || {};
  const larg = opz.larghezza || 1280;
  const cv = D.slides.map((s, i) => {
    const c = document.createElement('canvas');
    c.width = larg; c.height = Math.round(larg * SH / SW);
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `Slide ${i + 1} di ${D.slides.length}: ${s.titolo}`);
    try { disegnaSlide(c, D, i, { larghezza: larg }); } catch (e) { console.warn('AtlasSlides: anteprima', e); }
    if (el) el.appendChild(c);
    return c;
  });
  Promise.all([caricaFont(), precaricaImmagini(D)]).then(() => {
    cv.forEach((c, i) => { try { disegnaSlide(c, D, i, { larghezza: larg }); } catch (e) { /* resta la prima versione */ } });
  }).catch(() => {});
  return cv;
}
/** elenco degli argomenti pronti (per suggerimenti nel sito) */
async function argomenti() {
  const ctx = creaContesto({});
  const bib = await caricaBiblioteca();
  const out = [];
  const visti = new Set();
  const add = (titolo, tipo) => { const k = chiave(titolo); if (titolo && !visti.has(k)) { visti.add(k); out.push({ titolo, tipo }); } };
  for (const t of bib || []) add(t.k, TIPI[codiceTipo(t.tipo)] || 'Altro');
  for (const t of ctx.topics || []) add(t.k, TIPI[codiceTipo(t.tipo)] || 'Altro');
  for (const e of ctx.ent || []) add(e.n, 'Paese');
  for (const c of ctx.citta || []) add(c[0], 'Città');
  return out;
}

G.AtlasSlides = {
  __atlante: true,
  versione: VERSIONE,
  genera, pptx, immagini, immaginiZip, docx, anteprima, argomenti, nomeFile,
  disegnaSlide: (canvas, D, i, opz) => disegnaSlide(canvas, normalizzaDeck(D), i, opz),
  testoHtml: D => markdownInHtml(D && D.testo),
  temi: Object.keys(TEMI),
  _interno: { impagina, leggiMarkdown, analizzaRispostaAI, creaContesto, nuovoModello, applicaDati, cercaDati, arricchisci, deckDati, creaZip, immagineMappa }
};
})(typeof window !== 'undefined' ? window : globalThis);
