# Ausflüge Wassertrüdingen

Interaktiver Ausflugs- und Rundtourenplaner ab Wassertrüdingen. Die React/TypeScript-Anwendung verwendet lokale vorbereitete Daten, Leaflet mit OpenStreetMap und den Browser-localStorage.

## Lokaler Start

```powershell
npm install
npm run dev
```

Die Anwendung ist danach unter `http://localhost:5173/ausfluege-wassertruedingen/` erreichbar.

## Tests und Produktions-Build

```powershell
npm run test
npm run build
npm run preview
```

## GitHub Pages

Die Vite-Konfiguration verwendet den Basispfad `/ausfluege-wassertruedingen/`. Nach dem Push auf `main` veröffentlicht `.github/workflows/deploy.yml` die Anwendung über GitHub Pages.

In den Repository-Einstellungen unter **Settings → Pages → Build and deployment → Source** muss **GitHub Actions** gewählt sein. Danach den Workflow unter **Actions → Deploy to GitHub Pages → Run workflow** starten oder eine Änderung nach `main` pushen. Die öffentliche Adresse lautet `https://danielafsh.github.io/ausfluege-wassertruedingen/`.

GitHub Pages liefert bei direkten Unterseiten zunächst `404.html` aus. Diese leitet zur Anwendung weiter, die den ursprünglichen Pfad einschließlich Einkehrauswahl wiederherstellt. Tourlinks funktionieren, solange die referenzierten Ziele in der veröffentlichten Datenbank vorhanden sind. Favoriten und Bewertungen liegen nur im jeweiligen Browser und werden nicht zwischen Geräten synchronisiert. Karten und Stationsfotos benötigen eine Internetverbindung.

## Datenpflege

- Ausflugsziele: `src/data/destinations.ts`
- Recherchierte Sehenswürdigkeiten: `src/data/attractions.ts`
- Vorbereitete Rundtouren: `src/data/tours.ts`
- Filter und Bewertungslogik: `src/tourLogic.ts`

Neue Einträge benötigen eine eindeutige ID, Koordinaten, Beschreibung, Quellen und eine Datenqualität. Zeitangaben sind als geschätzte Etappen gekennzeichnet. Fahrtrouten werden nicht als erfundene Routengeometrien dargestellt. Die Karte zeigt nummerierte Stationen. Der Google-Maps-Link übergibt die Stationskoordinaten in Tourreihenfolge; bei fehlenden oder ungültigen Stationsdaten wird kein unvollständiger Link angeboten. Google Maps berechnet die Fahrstrecke und kann einen nahegelegenen erreichbaren Punkt wählen.

Wenn ein Spaziergang Teil eines Aufenthalts ist, steht beides als eine Etappe im Ablauf. `minutes` enthält die gesamte Aufenthaltszeit einschließlich Spaziergang; `walkingMinutes` beschreibt den darin enthaltenen geschätzten Gehanteil und wird nicht zusätzlich zur Gesamtdauer addiert. Getrennte Etappen sind nur für eigenständige Aktivitäten vorgesehen, etwa den Museumsbesuch im Limeseum und den anschließenden Rundweg im Römerpark. Die älteren Orts- und Gehzeiten sind Planungsschätzungen und keine geprüften Routen. Fehlt bei einem Ziel die Gehstrecke, wird die Gesamtstrecke als unvollständig angezeigt und bei einer gewählten Streckenvorgabe nicht als passend bewertet.

Der Sehenswürdigkeiten-Katalog ist getrennt von der Tourensuche: Ein Katalogeintrag ist eine recherchierte Ausflugsidee, aber noch keine planbare Tourstation. Für die spätere Tourenplanung müssen unter anderem konkrete Lage, Fahr- und Gehstrecken sowie Besuchsdauer einzeln geprüft werden. `checkedAt` dokumentiert den Recherchezeitpunkt der angegebenen Quelle; aktuelle Öffnungszeiten und Zugänglichkeit müssen vor dem Besuch erneut geprüft werden. Ein optionales `tourId` verweist nur auf eine vorhandene vorbereitete Tour.

Touren öffnen sich in einem neuen Tab, sodass die Suche im bisherigen Tab erhalten bleibt. „Tour teilen“ gibt den aktuellen Ablauf und den Google-Maps-Link über die Teilen-Funktion des Geräts weiter oder kopiert sie; ein lokaler Tourlink wird nicht mitgeschickt. Ohne Teilen- oder Kopierfunktion lässt sich der Text manuell kopieren. „Per E-Mail teilen“ öffnet eine E-Mail mit tourbezogenem Betreff und demselben Text. Ob der Betreff beim Teilen über die Systemfunktion übernommen wird, hängt von der gewählten App ab.

Stationsfotos werden erst nach einem Klick über Wikipedia, Wikidata und Wikimedia Commons geladen. Die Zuordnung nutzt einen Wikipedia-Artikel mit nahegelegenen Koordinaten und die im Wikidata-Eintrag verlinkten Bilder oder Commons-Kategorie; angezeigt werden höchstens drei JPEG-Bilder mit unterstützter freier Lizenz und Urheberangabe. Nicht für jede Station sind Bilder verfügbar. Beim Laden erfahren die Wikimedia-Dienste die angefragten Artikel und die IP-Adresse des Nutzers. Auch die Karte lädt OpenStreetMap-Kacheln erst nach einem Klick. Ausblenden beendet die Anzeige; bereits übertragene Daten können nicht zurückgeholt werden.

Die Seite „Daten und Quellen“ beschreibt die technischen Datenflüsse. Vor dem Laden von Karten und Fotos werden Empfänger und Daten genannt und die Datenschutzerklärung verlinkt. Beim Ausblenden werden laufende Wikimedia-API-Anfragen abgebrochen. Die Anwendung liest beim Start keine persönlichen Einträge: Favoriten sowie Besuchsmarkierungen und Bewertungen werden beim jeweiligen Öffnen geladen. Persönliche Einträge können als JSON exportiert und importiert werden.

Ein Klick auf das Herz lädt den Favoritenstatus bei Bedarf und ändert ihn sofort. Vor dem Laden zeigt das nicht ausgefüllte Herz noch keinen verlässlichen gespeicherten Status an. Unter „Meine Favoriten“ können die persönlichen Daten gesichert und wieder eingespielt werden. Die Tourdetails zeigen zunächst den Ablauf; unter „Mehr zum Ort“ stehen die vollständigen Beschreibungen und die Fotofunktion. Das Schließen dieses Bereichs beendet dort auch laufende Fotoabrufe.

Google-Maps-Links öffnen lediglich eine externe Suche. Es werden keine Google-Bewertungen oder -Inhalte automatisiert ausgelesen, gespeichert oder übernommen; für eine mögliche Integration müssten Nutzungsbedingungen, Quellenangaben und Kosten gesondert geprüft werden.

## Fahrzeiten

Fahrzeiten sind Schätzungen und keine Live-Verkehrsdaten. Für ältere, noch nicht einzeln geprüfte Etappen wird weiterhin pauschal ein Zuschlag von 25 Prozent und eine Aufrundung auf fünf Minuten berechnet; das macht die Schätzung nicht automatisch zuverlässig. Bei gesondert dokumentierten Etappen (`plannedDriveTime`) steht die gerundete Planungszeit direkt im Datensatz, ohne weiteren Zuschlag.

Für Wassertrüdingen–Oettingen werden in beide Richtungen 15 Minuten angesetzt, entsprechend der gerundeten Angabe des Nutzers; eine externe Quelle nennt für die Hinfahrt etwa 10 Minuten. Die Tour zum Limeseum und nach Dinkelsbühl sowie die Tagesausflüge nach Augsburg und Ingolstadt verwenden Straßenrouten-Schätzungen von OSRM auf OpenStreetMap-Daten (Abfrage vom 21. November 2026). Bei den Tagesausflügen sind zusätzlich 15 Prozent Planungszuschlag und eine Aufrundung auf fünf Minuten berücksichtigt; beim Limeseum nur die Aufrundung. Für die Städte beziehen sich die Schätzungen auf die Ausgangspunkte der Rundgänge, nicht auf einen geprüften Parkplatz. Straßenlage, Parken und Verkehr können die tatsächliche Dauer verändern. Die übrigen Touren müssen noch einzeln geprüft werden. Vor der Abfahrt sollte die Route mit aktuellen Informationen geprüft werden.

## Tagesausflug

„Tagesausflug (über 6 bis 10 Std.)“ zeigt Touren mit mehr als 360 und höchstens 600 Minuten Gesamtdauer; eine ausgewählte Einkehr zählt mit. Speziell ausgearbeitete Tagesausflüge werden bei der Bewertung bevorzugt, Interessen und weitere Filter beeinflussen weiterhin die Reihenfolge. Die bisherigen Zeitoptionen bis sechs Stunden bleiben Obergrenzen ohne Mindestdauer.

In Augsburg und Ingolstadt basieren die Rundgänge auf veröffentlichten Wegen. Neben der angegebenen Gehzeit sind jeweils zwei Stunden für ausgewählte Besichtigungen unterwegs und insgesamt 30 Minuten für Parken und Parkplatzwege eingeplant. Diese Besuchs- und Pufferzeiten sind eigene Planungsschätzungen, keine Angaben der Wegquelle. Die angezeigte Gehstrecke umfasst nur den Rundgang, nicht zusätzliche Wege vom Parkplatz oder zur Einkehr; Parkmöglichkeiten, Einfahrtsregeln, Öffnungszeiten und tatsächliche Fahrzeiten müssen vorab geprüft werden. Es ist nicht zugesichert, dass alle Sehenswürdigkeiten in der eingeplanten Zeit von innen besichtigt werden können.

## Einkehr

Standardmäßig sind „Keine Einkehr“ und bei der Spazierstrecke „Egal“ ausgewählt. „Alle Filter zurücksetzen“ stellt diese Werte wieder her.

Bei der Tourensuche werden für ein Café 45 Minuten, für ein Restaurant oder die Auswahl „Café oder Restaurant“ 60 Minuten zusätzlich eingeplant. „Keine Einkehr“ ergänzt keine Einkehrzeit; vorhandene allgemeine Zeitpuffer bleiben bestehen. Die Zeit wird vor der Rückfahrt eingeplant und ist im Zeitbudget und im Ablauf enthalten. Ein konkretes Lokal, Öffnungszeiten und eventuell nötige zusätzliche Fahrtzeiten sind noch nicht hinterlegt und müssen selbst geprüft werden. Der Tourlink übernimmt die Einkehrauswahl; Favoriten speichern derzeit nur die Grundtour.

## Tourengenerierung

Die Startseite stellt Touren zur Laufzeit im Browser aus der Ortsdatenbank zusammen (`src/data/generator.ts`). Ein Ankerziel wird nach Interessen, Wikipedia-/Website-Vorhandensein und Entfernung bewertet, danach werden Ziele im Umkreis ergänzt, bis das Zeitbudget (inkl. Einkehr) erreicht ist. Neue Daten aus `build-poi.mjs` erscheinen damit automatisch in den Touren; die Tour-ID `gen_…` enthält die Ziel-IDs und lässt sich daraus wieder aufbauen.

Fahrzeiten sind Näherungswerte aus der Luftlinie (Straßenfaktor 1,25 bei bis zu 25 km mit 60 km/h, darüber 1,2 mit 75 km/h, auf 5 Minuten aufgerundet). Besuchszeiten richten sich nach der Kategorie, Wanderzeiten nach 4 km/h. Die handgeschriebenen Touren in `src/data/tours.ts` werden in der Oberfläche nicht mehr verwendet, bestehende Links dazu funktionieren weiter.

## Ortsdatenbank (100 km Umkreis)

Die Seite „Sehenswürdigkeiten“ enthält unter den handrecherchierten Zielen eine automatisch erzeugte Ortsdatenbank (Burgen, Museen, Kirchen, Natur, Wanderungen, Shopping & Genuss). Sie stammt aus OpenStreetMap (ODbL) und deutschen Wikipedia-Kurztexten (CC BY-SA). Entfernungen sind Luftlinie ab Wassertrüdingen, Fahrzeiten sind nicht geprüft.

Das Feld `descriptionSource` unterscheidet OpenStreetMap-Beschreibungen, Wikipedia-Auszüge und fehlende Texte. Bei Wikipedia-Auszügen werden am Text Artikel, Autorengeschichte und Lizenz verlinkt; das Importskript übernimmt die Zuordnung bei jedem Datenupdate.

Aktualisieren (selten nötig):

```powershell
node scripts/fetch-poi.mjs   # Rohdaten per Overpass laden (mehrere Minuten) -> scripts/poi.raw.json
node scripts/build-poi.mjs   # filtern, Wikipedia-Texte ergänzen -> src/data/poi.generated.json
```

Die Filterregeln stehen in `scripts/build-poi.mjs`. Die erzeugte Datei wird eingecheckt, die Rohdaten nicht.