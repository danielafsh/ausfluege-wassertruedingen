export interface Attraction {
  id: string
  name: string
  place: string
  region: string
  category: 'Kirchen & Klöster' | 'Städte & Geschichte' | 'Museen' | 'Burgen & Schlösser' | 'Natur & Aussicht'
  description: string
  visitNote: string
  sourceName: string
  sourceUrl: string
  checkedAt: string
  tourId?: string
}

export const attractions: Attraction[] = [
  {
    id: 'augsburg-fuggerei', name: 'Fuggerei', place: 'Augsburg', region: 'Bayerisch-Schwaben', category: 'Städte & Geschichte',
    description: 'Die von Jakob Fugger gestiftete Sozialsiedlung wird bis heute bewohnt. Beim Rundgang zeigen Museum, historische Wohnung und Bunker Einblicke in ihre Geschichte.',
    visitNote: 'Eintritt und Öffnungszeiten vorab prüfen; die Privatsphäre der Bewohner respektieren.',
    sourceName: 'Fugger – Informationen für Besucher', sourceUrl: 'https://www.fugger.de/fuggerei/info-fuer-besucher', checkedAt: '2026-11-21', tourId: 'augsburg-tagesausflug',
  },
  {
    id: 'augsburg-rathaus', name: 'Rathaus und Goldener Saal', place: 'Augsburg', region: 'Bayerisch-Schwaben', category: 'Städte & Geschichte',
    description: 'Das Renaissance-Rathaus am Rathausplatz beherbergt den Goldenen Saal mit seiner prunkvollen Decke.',
    visitNote: 'Zugang, Öffnungszeiten und Eintritt für den Goldenen Saal vorab prüfen.',
    sourceName: 'Stadt Augsburg – Sehenswürdigkeiten', sourceUrl: 'https://www.augsburg.de/kultur/sehenswuerdigkeiten/', checkedAt: '2026-11-21', tourId: 'augsburg-tagesausflug',
  },
  {
    id: 'augsburg-dom', name: 'Augsburger Dom', place: 'Augsburg', region: 'Bayerisch-Schwaben', category: 'Kirchen & Klöster',
    description: 'Der Dom verbindet romanische und gotische Bauteile. Sehenswert sind die historischen Glasfenster und der Kreuzgang.',
    visitNote: 'Zugänglichkeit und mögliche Einschränkungen während Gottesdiensten vorab prüfen.',
    sourceName: 'Regio Augsburg Tourismus – Highlights', sourceUrl: 'https://www.augsburg-tourismus.de/de/sehenswuerdigkeiten/highlights/augsburg-innenstadt', checkedAt: '2026-11-21', tourId: 'augsburg-tagesausflug',
  },
  {
    id: 'ingolstadt-schloss', name: 'Neues Schloss und Bayerisches Armeemuseum', place: 'Ingolstadt', region: 'Oberbayern', category: 'Museen',
    description: 'Das spätmittelalterliche Neue Schloss beherbergt das Bayerische Armeemuseum mit historischen Waffen und Rüstungen.',
    visitNote: 'Für das Museum Öffnungszeiten und Eintritt vorab prüfen.',
    sourceName: 'Bayerisches Armeemuseum – Besuch', sourceUrl: 'https://www.armeemuseum.de/de/besuch.html?view=article', checkedAt: '2026-11-21', tourId: 'ingolstadt-tagesausflug',
  },
  {
    id: 'ingolstadt-asamkirche', name: 'Asamkirche Maria de Victoria', place: 'Ingolstadt', region: 'Oberbayern', category: 'Kirchen & Klöster',
    description: 'Die Kirche ist für ihr großes Deckenfresko von Cosmas Damian Asam und ihre barocke Ausstattung bekannt.',
    visitNote: 'Öffnungszeiten, Eintritt und eventuelle Einschränkungen vorab prüfen.',
    sourceName: 'Stadt Ingolstadt – Asamkirche', sourceUrl: 'https://www.ingolstadt.de/Kultur/Museen/weitere-/Asamkirche-Maria-de-Victoria/', checkedAt: '2026-11-21', tourId: 'ingolstadt-tagesausflug',
  },
  {
    id: 'ingolstadt-kreuztor', name: 'Kreuztor und Liebfrauenmünster', place: 'Ingolstadt', region: 'Oberbayern', category: 'Städte & Geschichte',
    description: 'Das mittelalterliche Kreuztor ist ein Wahrzeichen der Stadt. Wenige Schritte entfernt steht das spätgotische Liebfrauenmünster.',
    visitNote: 'Kirchenzugang und Veranstaltungen im Kreuztor vorab prüfen.',
    sourceName: 'Bayern Tourismus – Sehenswürdigkeiten Ingolstadt', sourceUrl: 'https://bavaria.travel/listicles/sights-ingolstadt/', checkedAt: '2026-11-21', tourId: 'ingolstadt-tagesausflug',
  },
  {
    id: 'schloss-baldern', name: 'Schloss Baldern', place: 'Bopfingen-Baldern', region: 'Ostalb', category: 'Burgen & Schlösser',
    description: 'Das barocke Schloss zeigt Wohnräume, Festsaal und eine historische Waffensammlung. Der Rundgang vermittelt einen Eindruck vom Leben im Schloss.',
    visitNote: 'Öffnungszeiten und Führungen sind saisonabhängig; vorab prüfen.',
    sourceName: 'Ostalbkreis – Schloss Baldern', sourceUrl: 'https://www.ostalbkreis.de/schloss-baldern', checkedAt: '2026-11-21',
  },
  {
    id: 'ipf-bopfingen', name: 'Ipf bei Bopfingen', place: 'Bopfingen', region: 'Ostalb', category: 'Natur & Aussicht',
    description: 'Der markante Zeugenberg mit Resten einer keltischen Befestigung bietet einen weiten Blick über das Nördlinger Ries und die Schwäbische Alb.',
    visitNote: 'Für den Aufstieg Wetter, Wegzustand und Naturschutzregeln beachten.',
    sourceName: 'Geopark Ries – Ipf bei Bopfingen', sourceUrl: 'https://www.geopark-ries.de/freizeit/a-z/ipf_bei_bopfingen-21852/', checkedAt: '2026-11-21',
  },
  {
    id: 'hobbysteinbruch-solnhofen', name: 'Hobbysteinbruch Solnhofen', place: 'Solnhofen', region: 'Altmühltal', category: 'Natur & Aussicht',
    description: 'Im Hobbysteinbruch können Besucher selbst in Kalkplatten nach Fossilien suchen; Werkzeug kann laut Museum vor Ort ausgeliehen werden.',
    visitNote: 'Öffnung, Kosten und aktuelle Regeln zur Fossiliensuche vor dem Besuch prüfen.',
    sourceName: 'Museum Solnhofen – Hobbysteinbruch', sourceUrl: 'https://www.museum-solnhofen.de/m/seite/756537/selbst-fossilien-finden--im-hobbysteinbruch-solnhofen', checkedAt: '2026-11-21',
  },
  {
    id: 'abtei-neresheim', name: 'Abtei Neresheim', place: 'Neresheim', region: 'Schwäbische Alb', category: 'Kirchen & Klöster',
    description: 'Die Abteikirche wurde von Balthasar Neumann entworfen. Bei einem Besuch lassen sich die Kuppelfresken von Martin Knoller betrachten; die Abtei bietet auch Kirchenführungen an.',
    visitNote: 'Eine Kirchenführung dauert laut Abtei etwa 50 Minuten. Termine, Zugang und Einschränkungen während Gottesdiensten bitte vorher prüfen.',
    sourceName: 'Abtei Neresheim – Führungen', sourceUrl: 'https://www.abtei-neresheim.de/fuehrungen-2/', checkedAt: '2026-11-21',
  },
  {
    id: 'limeseum', name: 'Limeseum und Römerpark Ruffenhofen', place: 'Wittelshofen', region: 'Hesselbergregion', category: 'Museen',
    description: 'Das Museum erzählt vom römischen Kastell Ruffenhofen. Im Römerpark führt ein Rundweg zum Aussichtshügel mit Blick auf das Kastellmodell und den Hesselberg.',
    visitNote: 'Der veröffentlichte Rundweg ist 3,1 km lang. Museum und Römerpark haben unterschiedliche Zugangsbedingungen; Öffnungszeiten vorher prüfen.',
    sourceName: 'Limeseum – Öffnungszeiten', sourceUrl: 'https://www.limeseum.de/de/home---ihr-besuch---aktuelles---programm/oeffnungszeiten', checkedAt: '2026-11-21',
    tourId: 'limeseum-dinkelsbuehl',
  },
  {
    id: 'kloster-heidenheim', name: 'Kloster Heidenheim und Münster', place: 'Heidenheim am Hahnenkamm', region: 'Hahnenkamm', category: 'Kirchen & Klöster',
    description: 'Die Klosteranlage verbindet Münster, historische Klosterräume und Ausstellungen zur Klostergeschichte. Sie kann laut Betreiber individuell oder mit Führung erkundet werden.',
    visitNote: 'Öffnungszeiten, Führungen und Zugang zu den einzelnen Räumen bitte beim Kloster prüfen.',
    sourceName: 'Kloster Heidenheim – Tagesbesuch', sourceUrl: 'https://www.kloster-heidenheim.eu/tagesbesucher.html', checkedAt: '2026-11-21',
  },
  {
    id: 'vogelinsel', name: 'Vogelinsel am Altmühlsee', place: 'Muhr am See', region: 'Fränkisches Seenland', category: 'Natur & Aussicht',
    description: 'Ein Rundweg führt durch einen Teil des Naturschutzgebiets zu einem Beobachtungsturm. Hier lassen sich je nach Jahreszeit Vögel und die Landschaft am See beobachten.',
    visitNote: 'Naturkundliche Führungen sind saisonal. Auf den ausgewiesenen Wegen bleiben und aktuelle Hinweise beachten.',
    sourceName: 'Fränkisches Seenland – Vogelinsel', sourceUrl: 'https://www.fraenkisches-seenland.de/sehenswertes/vogelinsel_im_altmuehlsee-1548/', checkedAt: '2026-11-21',
  },
  {
    id: 'geotop-lindle', name: 'Erlebnis-Geotop Lindle', place: 'Nördlingen-Holheim', region: 'Nördlinger Ries', category: 'Natur & Aussicht',
    description: 'Ein Lehrpfad durch einen ehemaligen Steinbruch erklärt die Geologie des Rieskraters. Aussichtspunkte und eine Steinklopfstelle ergänzen den Rundgang.',
    visitNote: 'Der Geopark nennt eine 3,4-km-Runde und eine kürzere Variante von 1,8 km. Wetter und Wegzustand beachten.',
    sourceName: 'Geopark Ries – Lehrpfad Lindle', sourceUrl: 'https://www.geopark-ries.de/wege/geopark_lehrpfad_lindle-2284/', checkedAt: '2026-11-21',
  },
  {
    id: 'residenz-ellingen', name: 'Residenz und Schlosspark Ellingen', place: 'Ellingen', region: 'Westliches Mittelfranken', category: 'Burgen & Schlösser',
    description: 'Die frühere Residenz des Deutschen Ordens zeigt repräsentative Innenräume; unmittelbar dahinter liegt der Schlosspark.',
    visitNote: 'Die Residenz ist laut Schlösserverwaltung nur mit Führung zu besichtigen. Aktuelle Zeiten und Eintritt prüfen.',
    sourceName: 'Bayerische Schlösserverwaltung – Residenz Ellingen', sourceUrl: 'https://www.schloesser.bayern.de/deutsch/schloss/objekte/ellingen.htm', checkedAt: '2026-11-21',
  },
  {
    id: 'hofgarten-ansbach', name: 'Hofgarten und Orangerie', place: 'Ansbach', region: 'Westliches Mittelfranken', category: 'Natur & Aussicht',
    description: 'Der Hofgarten gehört zur Ansbacher Residenz. Ein Spaziergang führt zur Orangerie und durch die Gartenanlage.',
    visitNote: 'Die Öffnungszeiten des Gartens ändern sich mit der Jahreszeit; sie stehen auf der Seite der Schlösserverwaltung.',
    sourceName: 'Bayerische Schlösserverwaltung – Hofgarten Ansbach', sourceUrl: 'https://www.schloesser.bayern.de/deutsch/garten/objekte/ansbach.htm', checkedAt: '2026-11-21',
  },
  {
    id: 'muenster-dinkelsbuehl', name: 'Münster St. Georg', place: 'Dinkelsbühl', region: 'Romantische Straße', category: 'Kirchen & Klöster',
    description: 'Die spätgotische Hallenkirche liegt in der Altstadt. Im Inneren sind unter anderem die Gewölbe und historische Altäre sehenswert.',
    visitNote: 'Kirchenzugang und Zeiten für eine mögliche Turmbesteigung sind gesondert zu prüfen.',
    sourceName: 'Stadt Dinkelsbühl – St. Georg', sourceUrl: 'https://www.dinkelsbuehl.de/englisch/discovery-tour/treasured-sights/st-georgs-minster', checkedAt: '2026-11-21',
  },
  {
    id: 'noerdlingen-stadtmauer', name: 'Nördlinger Stadtmauer', place: 'Nördlingen', region: 'Nördlinger Ries', category: 'Städte & Geschichte',
    description: 'Die begehbare Stadtmauer umschließt die Altstadt. Von ihr aus blickt man auf Tore, Türme und die Dächer der Stadt.',
    visitNote: 'Die Stadt nennt für die Runde etwa 2,7 km. Zugang und Wegzustand bitte vor Ort prüfen.',
    sourceName: 'Stadt Nördlingen – Ortsprospekt', sourceUrl: 'https://www.noerdlingen.de/fileadmin/noerdlingen/prospekte/pdf/2024-01_Ortsprospekt_deutsch.pdf', checkedAt: '2026-11-21',
  },
  {
    id: 'noerdlingen-daniel', name: 'St.-Georgs-Kirche und Daniel', place: 'Nördlingen', region: 'Nördlinger Ries', category: 'Kirchen & Klöster',
    description: 'Der Turm „Daniel“ der St.-Georgs-Kirche prägt die Altstadt. Von oben bietet sich ein Blick über Nördlingen und das Ries.',
    visitNote: 'Öffnungszeiten der Kirche und des Turms sowie die Bedingungen der Besteigung bitte vorab prüfen.',
    sourceName: 'Stadt Nördlingen – Ortsprospekt', sourceUrl: 'https://www.noerdlingen.de/fileadmin/noerdlingen/prospekte/pdf/2024-01_Ortsprospekt_deutsch.pdf', checkedAt: '2026-11-21',
  },
  {
    id: 'rieskratermuseum', name: 'RiesKraterMuseum', place: 'Nördlingen', region: 'Nördlinger Ries', category: 'Museen',
    description: 'Das Museum beschäftigt sich mit der Entstehung des Rieskraters durch einen Asteroideneinschlag. Der städtische Prospekt nennt auch ausgestelltes Mondgestein.',
    visitNote: 'Aktuelle Öffnungszeiten und Eintritt vor dem Besuch beim Museum prüfen.',
    sourceName: 'Stadt Nördlingen – Ortsprospekt', sourceUrl: 'https://www.noerdlingen.de/fileadmin/noerdlingen/prospekte/pdf/2024-01_Ortsprospekt_deutsch.pdf', checkedAt: '2026-11-21',
  },
  {
    id: 'burg-harburg', name: 'Burg Harburg', place: 'Harburg (Schwaben)', region: 'Romantische Straße', category: 'Burgen & Schlösser',
    description: 'Die Burganlage über der Wörnitz lässt sich bei einem Rundgang erkunden. Führungen geben Einblicke unter anderem in Wehrgang und Schlosskirche.',
    visitNote: 'Zugängliche Bereiche, Führungstermine und Eintritt vorab beim Betreiber prüfen.',
    sourceName: 'Burg Harburg – Führungen', sourceUrl: 'https://burg-harburg.de/fuehrungen/fuehrungen/', checkedAt: '2026-11-21',
  },
  {
    id: 'museum-solnhofen', name: 'Bürgermeister-Müller-Museum', place: 'Solnhofen', region: 'Altmühltal', category: 'Museen',
    description: 'Das Museum zeigt Fossilien aus der Region, darunter Originalfunde des Archaeopteryx, und erklärt deren Lebensraum.',
    visitNote: 'Das Museum nennt eine Winterpause; aktuelle Öffnungszeiten und Eintritt bitte vorab prüfen.',
    sourceName: 'Gemeinde Solnhofen – Museum', sourceUrl: 'https://www.solnhofen.de/startseite-museum', checkedAt: '2026-11-21',
  },
  {
    id: 'schlosspark-dennenlohe', name: 'Schlosspark Dennenlohe', place: 'Unterschwaningen', region: 'Hesselbergregion', category: 'Burgen & Schlösser',
    description: 'Der Schloss- und Landschaftspark bietet Gartenbereiche und saisonale Pflanzenblüten. Besonders bekannt ist die Rhododendronblüte.',
    visitNote: 'Öffnungszeiten und Blütezeiten sind saisonabhängig; die aktuellen Besucherinformationen beachten.',
    sourceName: 'Schloss Dennenlohe – Besucherinfo', sourceUrl: 'https://www.dennenlohe.de/de/besucher-info.html', checkedAt: '2026-11-21',
  },
  {
    id: 'merkendorf-altstadt', name: 'Altstadt und Stadtmauer Merkendorf', place: 'Merkendorf', region: 'Westliches Mittelfranken', category: 'Städte & Geschichte',
    description: 'Die historische Hauptstraße verbindet das Untere und Obere Tor. Unterwegs liegt der Marktplatz mit dem historischen Rathaus.',
    visitNote: 'Der städtische Stadtrundgang beschreibt weitere Gebäude und Tore; Öffnungszeiten von Innenräumen vorher prüfen.',
    sourceName: 'Stadt Merkendorf – Stadtrundgang', sourceUrl: 'https://www.merkendorf.de/Tourismus-Freizeit/Sehenswertes/Stadtrundgang.html', checkedAt: '2026-11-21',
  },
  {
    id: 'klosterkirche-auhausen', name: 'Klosterkirche Auhausen', place: 'Auhausen', region: 'Nördlicher Riesrand', category: 'Kirchen & Klöster',
    description: 'Die ehemalige Klosterkirche im Dorfzentrum ist an ihrem romanischen Turmpaar zu erkennen. Das Klosterumfeld erinnert an die Geschichte des Ortes.',
    visitNote: 'Zugang zur Kirche und zum Klostergelände bitte vorab prüfen.',
    sourceName: 'Verwaltungsgemeinschaft Oettingen – Sehenswürdigkeiten Auhausen', sourceUrl: 'https://www.vg-oettingen.de/mitgliedsgemeinden/auhausen/sehenswuerdigkeiten', checkedAt: '2026-11-21',
  },
  {
    id: 'westheim-pankratius', name: 'St. Pankratius und frühchristliche Kirche', place: 'Westheim', region: 'Hesselbergregion', category: 'Kirchen & Klöster',
    description: 'In der Ortsmitte steht die Pfarrkirche St. Pankratius. Am Nordeingang erinnert ein Nachbau einer frühchristlichen Kirche an Ausgrabungen in Westheim.',
    visitNote: 'Zugang und Möglichkeiten zur Innenbesichtigung bitte vorab prüfen.',
    sourceName: 'Gemeinde Westheim – Geschichte', sourceUrl: 'https://westheim.de/index.php/gemeindeportrait/geschichte/westheim', checkedAt: '2026-11-21',
  },
]

export function filterAttractions(items: Attraction[], search: string, category: string): Attraction[] {
  const term = search.trim().toLocaleLowerCase('de')
  return items.filter((item) =>
    (category === 'alle' || item.category === category)
    && [item.name, item.place, item.region, item.description].some((value) => value.toLocaleLowerCase('de').includes(term)),
  )
}
