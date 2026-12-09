/* Piccola biblioteca di argomenti per slide offline (senza IA). */
const TOPICS=[
{k:"Guerre puniche",tipo:"Guerra",anno:-218,slides:[
["Le guerre puniche (264–146 a.C.)",["Tre guerre tra Roma e Cartagine per il controllo del Mediterraneo occidentale","Cartagine: potenza commerciale e navale fenicia; Roma: potenza terrestre italica"]],
["Prima guerra punica (264–241 a.C.)",["Inizia in Sicilia (Messina)","Roma costruisce una flotta e vince alle Egadi (241 a.C.)","Sicilia prima provincia romana"]],
["Seconda guerra punica (218–202 a.C.)",["Annibale attraversa le Alpi con gli elefanti","Vittorie cartaginesi: Trebbia, Trasimeno, Canne (216 a.C.)","Scipione porta la guerra in Africa: Zama (202 a.C.)"]],
["Terza guerra punica (149–146 a.C.)",["'Carthago delenda est' (Catone)","Cartagine rasa al suolo nel 146 a.C.","Nasce la provincia d'Africa"]],
["Conseguenze",["Roma egemone del Mediterraneo","Afflusso di schiavi e ricchezze, crisi dei piccoli contadini","Premesse delle riforme dei Gracchi"]]]},
{k:"Collasso dell'età del bronzo",tipo:"Crisi",anno:-1200,slides:[
["Il collasso dell'età del bronzo (c. 1200–1150 a.C.)",["Crollo quasi simultaneo delle civiltà del Mediterraneo orientale","Ittiti, Micenei, Ugarit scompaiono; l'Egitto si indebolisce"]],
["Cause probabili",["Siccità prolungata (dati da pollini e sedimenti)","Terremoti","Popoli del Mare e migrazioni","Rete commerciale dello stagno e del rame troppo interdipendente"]],
["Effetti",["Perdita della scrittura in Grecia (Lineare B)","Passaggio all'età del ferro","Nascita di nuovi attori: Fenici, Israeliti, Aramei"]],
["Lezioni",["Esempio classico di crisi sistemica di un mondo globalizzato","Studiato oggi come caso di fragilità delle reti commerciali"]]]},
{k:"Crisi del III secolo",tipo:"Crisi",anno:250,slides:[
["La crisi del III secolo (235–284)",["Circa 50 anni di instabilità nell'Impero romano","Oltre 20 imperatori, quasi tutti uccisi"]],
["Cause",["Pressione di Goti e Sasanidi sui confini","Peste di Cipriano","Svalutazione della moneta: l'argento dell'antoniniano scende sotto il 5%"]],
["Effetti economici",["Inflazione e ritorno al baratto in alcune zone","Ruralizzazione e declino delle città","Imperi separati: Gallico e di Palmira"]],
["Soluzione",["Aureliano riunifica l'impero (274)","Diocleziano: tetrarchia, editto sui prezzi (301)"]]]},
{k:"Peste nera",tipo:"Crisi",anno:1348,slides:[
["La peste nera (1347–1352)",["Pandemia di peste bubbonica partita dall'Asia centrale","Arriva in Europa con navi genovesi da Caffa (Crimea)"]],
["Numeri",["Morti in Europa: tra il 30% e il 50% della popolazione","Circa 75–200 milioni di morti in Eurasia"]],
["Conseguenze economiche",["Carenza di manodopera: salari reali in aumento","Crisi del sistema feudale","Rivolte contadine (Jacquerie 1358, Ciompi 1378)"]],
["Conseguenze culturali",["Flagellanti e persecuzioni degli ebrei","Arte macabra (danza della morte)","Nascita delle quarantene (Ragusa, 1377)"]]]},
{k:"Crisi del 1929",tipo:"Crisi",anno:1929,slides:[
["La Grande Depressione (1929–1939)",["Inizia con il crollo di Wall Street (24–29 ottobre 1929)","La peggiore crisi economica del XX secolo"]],
["Cause",["Bolla speculativa a credito","Sovrapproduzione industriale e agricola","Sistema aureo rigido e debiti di guerra"]],
["Numeri",["PIL USA −26% tra 1929 e 1933","Disoccupazione USA al 25%","Commercio mondiale −65%"]],
["Risposte",["New Deal di Roosevelt (1933)","Protezionismo (Smoot-Hawley)","Abbandono del gold standard"]],
["Conseguenze",["Ascesa dei totalitarismi in Europa","Nascita della macroeconomia keynesiana","Premessa della Seconda guerra mondiale"]]]},
{k:"Prima guerra mondiale",tipo:"Guerra",anno:1914,slides:[
["La Prima guerra mondiale (1914–1918)",["Intesa (Francia, Regno Unito, Russia, poi Italia e USA) contro Imperi centrali (Germania, Austria-Ungheria, Ottomani, Bulgaria)"]],
["Cause",["Alleanze contrapposte e corsa agli armamenti","Nazionalismi e imperialismo","Attentato di Sarajevo (28 giugno 1914)"]],
["La guerra",["Guerra di trincea sul fronte occidentale","Battaglie: Marna, Verdun, Somme, Caporetto, Vittorio Veneto","Nuove armi: gas, carri armati, aerei, sottomarini"]],
["Bilancio",["Circa 17 milioni di morti","Crollo di quattro imperi: tedesco, austro-ungarico, russo, ottomano"]],
["Conseguenze",["Trattato di Versailles (1919)","Società delle Nazioni","Rivoluzione russa e nuovi Stati in Europa orientale"]]]},
{k:"Seconda guerra mondiale",tipo:"Guerra",anno:1939,slides:[
["La Seconda guerra mondiale (1939–1945)",["Alleati (Regno Unito, URSS, USA, Cina, Francia libera) contro Asse (Germania, Italia, Giappone)"]],
["Cause",["Revanscismo dopo Versailles","Grande Depressione e ascesa dei totalitarismi","Espansionismo tedesco e giapponese"]],
["Fasi",["1939–41: guerra lampo, caduta della Francia","1941: invasione dell'URSS e Pearl Harbor","1942–43: Stalingrado, El Alamein, Midway","1944–45: sbarco in Normandia, bombe atomiche"]],
["Bilancio",["70–85 milioni di morti, la guerra più letale della storia","Olocausto: circa 6 milioni di ebrei uccisi"]],
["Conseguenze",["Nascita dell'ONU","Guerra fredda tra USA e URSS","Decolonizzazione"]]]},
{k:"Crisi finanziaria del 2008",tipo:"Crisi",anno:2008,slides:[
["La crisi finanziaria globale (2007–2009)",["Nasce nel mercato dei mutui subprime statunitensi","Fallimento di Lehman Brothers (15 settembre 2008)"]],
["Cause",["Bolla immobiliare USA","Derivati e cartolarizzazioni opache","Leva finanziaria eccessiva delle banche"]],
["Effetti",["Recessione mondiale nel 2009","Salvataggi bancari pubblici","Crisi del debito sovrano nell'eurozona (2010–2012)"]],
["Risposte",["Tassi a zero e quantitative easing","Nuove regole bancarie (Basilea III, Dodd-Frank)"]]]}
];
