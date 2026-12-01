import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'
import { attractions, filterAttractions } from './data/attractions'
import { destinations } from './data/destinations'
import { filterPoi, loadPoi, type PoiData, type PoiFilters } from './data/poi'
import { GENERATED_PREFIX, HOME, buildTour, generateRuntimeTours, stopIdsOf, type GeneratedTour } from './data/generator'
import { preparedTours } from './data/tours'
import { ANY_BUDGET_MINUTES, ANY_DURATION, DAY_TRIP_MAX_MINUTES, DAY_TRIP_MINUTES, currentSeason, defaultFilters, effectiveLegMinutes, googleMapsUrl, isValidCoordinates, totalMinutes, tourEmailUrl, tourPageUrl, tourShareText, walkDistance, withMeal, type Filters } from './tourLogic'
import { defaultPersonalState, favoritesKey, importPersonalData, loadAllPersonalData, loadFavorites, loadMemories, memoriesKey, PersonalDataRollbackError, saveFavorites, saveMemories, type Memories, type PersonalState } from './storage'
import { StationPhotos } from './StationPhotos'
import { DescriptionSource } from './DescriptionSource'
import { PrivacyDraft } from './PrivacyDraft'
import type { Destination, Interest, Tour } from './types'

const interestOptions: { id: Interest; label: string; icon: string }[] = [
  { id:'historische-altstaedte', label:'Historische Altstädte', icon:'⌂' },
  { id:'schoene-kleinstaedte', label:'Schöne Kleinstädte', icon:'◈' },
  { id:'natur', label:'Natur & Landschaft', icon:'♧' },
  { id:'seen-fluesse', label:'Seen & Flüsse', icon:'≈' },
  { id:'burgen', label:'Burgen & Burgruinen', icon:'♜' },
  { id:'schloesser-gaerten', label:'Schlösser & Gärten', icon:'❦' },
  { id:'kultur-museen', label:'Kultur & Museen', icon:'◇' },
  { id:'aussichtspunkte', label:'Aussichtspunkte', icon:'⌃' },
  { id:'besondere-sehenswuerdigkeiten', label:'Besondere Sehenswürdigkeiten', icon:'✦' },
  { id:'wandern', label:'Wandern', icon:'⇢' },
  { id:'shopping', label:'Shopping & Genuss', icon:'◎' },
]

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} Std. ${rest} Min.` : `${hours} Std.`
}

function TourCard({ tour, known, state, favoritesLoaded, toggleFavorite, meal = 'none' }: { tour: Tour; known: Destination[]; state: PersonalState; favoritesLoaded: boolean; toggleFavorite: (id: string) => void; meal?: Filters['meal'] }) {
  const favorite = state.favorites.includes(tour.id)
  const distance = walkDistance(tour, known)
  const stations = tour.destinationIds.map((id) => known.find((point) => point.id === id)?.name).filter((name) => name !== undefined)
  return (
    <article className="tour-card">
      <div className="tour-card-body">
        <div className="tag-row">
          <span className="quality-tag">Rundtour · Zeiten geschätzt</span>
          <span>{tour.destinationIds.length} Stationen</span>
        </div>
        <h3>{tour.title}</h3>
        <p className="station-preview">{stations.length ? stations.join(' · ') : 'Stationsangaben nicht verfügbar'}</p>
        <div className="card-meta">
          <span>{formatDuration(totalMinutes(tour))} geschätzt</span>
          <span>{distance === null ? 'Gehstrecke unvollständig' : `${distance.toLocaleString('de-DE')} km Gehstrecke geschätzt`}</span>
        </div>
        <div className="card-actions">
          <Link className="button primary" to={`/tour/${tour.id}?meal=${meal}`} target="_blank" rel="noopener noreferrer">Tour ansehen</Link>
          <button className={`icon-button ${favorite ? 'active' : ''}`} aria-label={!favoritesLoaded ? `${tour.title}: Favorit speichern oder entfernen, Status noch nicht geladen` : favorite ? `${tour.title}: Favorit entfernen` : `${tour.title}: Als Favorit speichern`} aria-pressed={favoritesLoaded ? favorite : undefined} onClick={() => toggleFavorite(tour.id)}>{favorite ? '♥' : '♡'}</button>
        </div>
      </div>
    </article>
  )
}

function Header() {
  return (
    <header className="site-header">
      <Link className="brand" to="/">
        <span className="brand-mark">A</span>
        <span><strong>Ausflüge</strong><small>WASSERTRÜDINGEN</small></span>
      </Link>
      <nav>
        <Link to="/">Entdecken</Link>
        <Link to="/sehenswuerdigkeiten">Sehenswürdigkeiten</Link>
        <Link to="/favorites">Meine Favoriten</Link>
      </nav>
    </header>
  )
}

function usePoiData() {
  const [data, setData] = useState<PoiData | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { loadPoi().then(setData, () => setFailed(true)) }, [])
  return { data, failed }
}

function Home({ state, favoritesLoaded, toggleFavorite }: { state: PersonalState; favoritesLoaded: boolean; toggleFavorite: (id: string) => void }) {
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const poi = usePoiData()
  const [applied, setApplied] = useState<{ tours: GeneratedTour[]; meal: Filters['meal'] } | null>(null)
  const generate = (next: Filters, seed: number, items = poi.data?.items) => {
    if (!items) return []
    return generateRuntimeTours(items, next, {
      season: next.season === 'auto' ? currentSeason() : next.season,
      seed,
      dayTripMin: DAY_TRIP_MINUTES,
      dayTripMax: DAY_TRIP_MAX_MINUTES,
      anyBudget: ANY_BUDGET_MINUTES,
    })
  }
  const apply = (next: Filters) => setApplied({ tours: generate(next, Math.floor(Math.random() * 1e9)), meal: next.meal })
  const initialTours = useMemo(() => poi.data ? generate(defaultFilters, 1, poi.data.items) : null, [poi.data])
  const suggestions = applied?.tours ?? initialTours
  const appliedMeal = applied?.meal ?? defaultFilters.meal
  const toggleInterest = (id: Interest) => setFilters((current) => ({
    ...current,
    interests: current.interests.includes(id) ? current.interests.filter((item) => item !== id) : [...current.interests, id],
  }))

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">DEINE AUSZEIT IN DER REGION</p>
          <h1>Ausflüge ab Wassertrüdingen</h1>
          <p>Stelle deine Rundtour nach Interessen und verfügbarer Zeit zusammen.</p>
        </div>
      </section>

      <section className="finder" aria-label="Tourensuche">
        <div className="finder-grid">
          <label>Gesamtdauer
            <select value={filters.duration} onChange={(event) => setFilters({ ...filters, duration: Number(event.target.value) })}>
              <option value={ANY_DURATION}>Alle (egal)</option>
              {[120,150,180,210,240,270,300,330,360].map((value) => <option key={value} value={value}>{formatDuration(value)}</option>)}
              <option value={DAY_TRIP_MAX_MINUTES}>Tagesausflug (über 6 bis 10 Std.)</option>
            </select>
          </label>
          <label>Jahreszeit
            <select value={filters.season} onChange={(event) => setFilters({ ...filters, season: event.target.value as Filters['season'] })}>
              <option value="auto">Automatisch</option><option value="fruehling">Frühling</option><option value="sommer">Sommer</option><option value="herbst">Herbst</option><option value="winter">Winter</option>
            </select>
          </label>
          <label>Einkehr
            <select value={filters.meal} onChange={(event) => setFilters({ ...filters, meal: event.target.value as Filters['meal'] })}>
              <option value="cafe">Café</option><option value="restaurant">Restaurant</option><option value="either">Café oder Restaurant</option><option value="none">Keine Einkehr</option>
            </select>
          </label>
          <label>Spazierstrecke
            <select value={filters.walk} onChange={(event) => setFilters({ ...filters, walk: event.target.value as Filters['walk'] })}>
              <option value="egal">Egal</option>
              <option value="bis-2">Bis 2 km</option><option value="2-5">2–5 km</option><option value="5-8">5–8 km</option><option value="8-12">8–12 km</option>
            </select>
          </label>
          <label>Anzahl Vorschläge
            <select value={filters.count} onChange={(event) => setFilters({ ...filters, count: Number(event.target.value) as Filters['count'] })}>
              <option value="1">Eine Rundtour</option><option value="3">Drei Rundtouren</option><option value="5">Fünf Rundtouren</option>
            </select>
          </label>
        </div>
        <p className="finder-note">Bei Einkehr wird Zeit eingeplant; ein passendes Lokal und dessen Öffnungszeiten sind noch selbst zu prüfen.</p>
        <fieldset>
          <legend>Wofür interessierst du dich?</legend>
          <div className="interest-grid">
            {interestOptions.map((option) => (
              <button type="button" key={option.id} className={filters.interests.includes(option.id) ? 'interest active' : 'interest'} onClick={() => toggleInterest(option.id)}>
                <span>{option.icon}</span>{option.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="finder-actions">
          <button className="text-button" onClick={() => { setFilters(defaultFilters); apply(defaultFilters) }}>Alle Filter zurücksetzen</button>
          <button className="button primary" onClick={() => apply(filters)}>Neue Touren entdecken <span>→</span></button>
        </div>
      </section>

      <section className="section">
        <div className="section-heading"><div><p className="eyebrow">AUTOMATISCH ZUSAMMENGESTELLT</p><h2>Rundtouren für dich</h2></div></div>
        {poi.failed ? <div className="empty">Die Ortsdatenbank konnte nicht geladen werden.</div>
          : suggestions === null ? <div className="empty">Touren werden zusammengestellt …</div>
          : suggestions.length ? <div className="tour-grid">{suggestions.map(({ tour, destinations: known }) => <TourCard key={tour.id} tour={tour} known={known} state={state} favoritesLoaded={favoritesLoaded} toggleFavorite={toggleFavorite} meal={appliedMeal} />)}</div>
          : <div className="empty">Mit diesen Filtern wurde keine Tour gefunden. Probiere eine längere Gesamtdauer, weniger Interessen oder „Keine Einkehr“.</div>}
        <p className="finder-note">Fahr- und Besuchszeiten sind Näherungswerte (Luftlinie mit Straßenfaktor und Zuschlag). Öffnungszeiten bitte vorab prüfen.</p>
      </section>

      <section className="attractions-callout">
        <div><p className="eyebrow">IDEEN FÜR DEINEN NÄCHSTEN AUSFLUG</p><h2>Sehenswürdigkeiten entdecken</h2><p>Entdecke Kirchen, Burgen, Museen und Naturziele mit Quellen und Besuchshinweisen.</p></div>
        <Link className="button primary" to="/sehenswuerdigkeiten">Alle Sehenswürdigkeiten ansehen →</Link>
      </section>
    </main>
  )
}

function Attractions() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('alle')
  const categories = [...new Set(attractions.map((item) => item.category))].sort()
  const results = filterAttractions(attractions, search, category)

  return (
    <main className="attractions-page">
      <section className="section">
        <p className="eyebrow">INSPIRATION MIT QUELLEN</p>
        <h1>Sehenswürdigkeiten entdecken</h1>
        <p className="attractions-intro">Konkrete Ausflugsziele aus der Region, recherchiert anhand von Gemeinde-, Tourismus- und Betreiberseiten. Öffnungszeiten und Zugang bitte vor jedem Besuch prüfen.</p>
        <p className="attractions-disclaimer">Diese Sammlung ist noch keine automatische Tourenplanung. Für neue Ziele fehlen teilweise geprüfte Fahr- und Gehzeiten. Google Maps öffnet sich nur über einen eigenen Link; Bewertungen werden nicht übernommen.</p>
        <div className="attractions-filters">
          <label>Ort oder Sehenswürdigkeit suchen
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="z. B. Neresheim" />
          </label>
          <label>Kategorie
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="alle">Alle Kategorien</option>
              {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
        <p className="attractions-count" aria-live="polite">{results.length} {results.length === 1 ? 'Sehenswürdigkeit' : 'Sehenswürdigkeiten'} gefunden</p>
        {results.length === 0 ? <div className="empty">Keine Sehenswürdigkeit gefunden. Versuche einen anderen Suchbegriff oder eine andere Kategorie.</div> :
          <div className="attractions-grid">{results.map((item) => (
            <article key={item.id} className="attraction-card">
              <div className="tag-row"><span className="quality-tag">{item.category}</span><span>{item.region}</span></div>
              <h2>{item.name}</h2>
              <p className="attraction-place">{item.place}</p>
              <p>{item.description}</p>
              <p className="attraction-note"><strong>Besuch:</strong> {item.visitNote}</p>
              <p className="attraction-source">Recherche: {item.checkedAt.split('-').reverse().join('.')} · <a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.sourceName} ↗</a></p>
              <div className="attraction-links">
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name}, ${item.place}`)}`} target="_blank" rel="noreferrer">In Google Maps ansehen ↗</a>
                {item.tourId && <Link to={`/tour/${item.tourId}`} target="_blank" rel="noopener noreferrer">Vorbereitete Tour ansehen →</Link>}
              </div>
            </article>
          ))}</div>}
      </section>
      <PoiBrowser />
    </main>
  )
}

const POI_PAGE_SIZE = 30

function PoiBrowser() {
  const [data, setData] = useState<PoiData | null>(null)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState<PoiFilters>({ search: '', category: 'alle', maxDistanceKm: 100, onlyDescribed: true })
  const [visible, setVisible] = useState(POI_PAGE_SIZE)

  useEffect(() => { loadPoi().then(setData, () => setFailed(true)) }, [])

  const update = (next: Partial<PoiFilters>) => { setFilters({ ...filters, ...next }); setVisible(POI_PAGE_SIZE) }
  if (failed) return <section className="section"><div className="empty">Die Ortsdatenbank konnte nicht geladen werden.</div></section>
  if (!data) return <section className="section"><p className="attractions-count">Ortsdatenbank wird geladen …</p></section>

  const categories = [...new Set(data.items.map((item) => item.category))].sort()
  const results = filterPoi(data.items, filters)

  return (
    <section className="section">
      <p className="eyebrow">ORTSDATENBANK · 100 KM UMKREIS</p>
      <h2>Weitere Ziele, Wanderungen und Shopping</h2>
      <p className="attractions-disclaimer">Automatisch aus OpenStreetMap und Wikipedia gesammelt (Stand {data.generatedAt.split('-').reverse().join('.')}). Entfernungen sind Luftlinie ab Wassertrüdingen, Fahrzeiten sind nicht geprüft. Öffnungszeiten bitte beim Anbieter bestätigen.</p>
      <div className="attractions-filters">
        <label>Suche
          <input type="search" value={filters.search} onChange={(event) => update({ search: event.target.value })} placeholder="z. B. Brauerei, Burg, Hofladen" />
        </label>
        <label>Kategorie
          <select value={filters.category} onChange={(event) => update({ category: event.target.value })}>
            <option value="alle">Alle Kategorien</option>
            {categories.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label>Entfernung (Luftlinie)
          <select value={filters.maxDistanceKm} onChange={(event) => update({ maxDistanceKm: Number(event.target.value) })}>
            {[15, 30, 50, 75, 100].map((km) => <option key={km} value={km}>bis {km} km</option>)}
          </select>
        </label>
        <label className="check-label">
          <input type="checkbox" checked={filters.onlyDescribed} onChange={(event) => update({ onlyDescribed: event.target.checked })} /> Nur mit Beschreibung
        </label>
      </div>
      <p className="attractions-count" aria-live="polite">{results.length} Ziele gefunden</p>
      {results.length === 0 ? <div className="empty">Keine Treffer. Lockere die Filter.</div> :
        <div className="attractions-grid">{results.slice(0, visible).map((item) => (
          <article key={item.id} className="attraction-card">
            <div className="tag-row"><span className="quality-tag">{item.category}</span><span>{item.distanceKm} km</span></div>
            <h3>{item.name}</h3>
            {item.place && <p className="attraction-place">{item.place}</p>}
            {item.hikeKm && <p className="attraction-note"><strong>Länge:</strong> ca. {item.hikeKm.toLocaleString('de')} km</p>}
            {item.description ? <p>{item.description}</p> : <p className="attraction-note">Keine Beschreibung hinterlegt.</p>}
            <DescriptionSource source={item.descriptionSource} wikipediaUrl={item.wikipediaUrl} />
            {item.openingHours && <p className="attraction-note"><strong>Öffnungszeiten (OSM):</strong> {item.openingHours}</p>}
            <div className="attraction-links">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name} ${item.place}`.trim())}`} target="_blank" rel="noreferrer">Google Maps ↗</a>
              {item.website && <a href={item.website} target="_blank" rel="noreferrer">Website ↗</a>}
              {item.wikipediaUrl && <a href={item.wikipediaUrl} target="_blank" rel="noreferrer">Wikipedia ↗</a>}
            </div>
          </article>
        ))}</div>}
      {visible < results.length && <button type="button" className="more-button" onClick={() => setVisible(visible + POI_PAGE_SIZE)}>Mehr anzeigen ({results.length - visible} weitere)</button>}
      <p className="attraction-source">Daten: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap-Mitwirkende (ODbL)</a>. Wikipedia-Texte sind an den jeweiligen Einträgen gekennzeichnet.</p>
    </section>
  )
}

function Favorites({ state, favoritesLoaded, loadFavorites, toggleFavorite, exportData, importData }: { state: PersonalState; favoritesLoaded: boolean; loadFavorites: () => void; toggleFavorite: (id: string) => void; exportData: () => void; importData: (file?: File) => void }) {
  useEffect(() => { loadFavorites() }, [loadFavorites])
  const poi = usePoiData()
  const prepared = preparedTours.filter((tour) => state.favorites.includes(tour.id))
  const generatedIds = state.favorites.filter((id) => id.startsWith(GENERATED_PREFIX))
  const generated = generatedIds.flatMap((id) => {
    const ids = stopIdsOf(id)
    const stops = ids.map((stopId) => poi.data?.items.find((item) => item.id === stopId)).filter((item) => item !== undefined)
    return ids.length > 0 && stops.length === ids.length ? [buildTour(stops)] : []
  })
  const entries = [...prepared.map((tour) => ({ tour, known: destinations })), ...generated.map((item) => ({ tour: item.tour, known: item.destinations }))]
  const loadingGenerated = favoritesLoaded && generatedIds.length > 0 && !poi.data && !poi.failed
  const missingGenerated = favoritesLoaded && generatedIds.length > 0 && (poi.failed || (poi.data && generated.length < generatedIds.length))
  return <main className="favorites-page"><section className="section"><p className="eyebrow">GESPEICHERT AUF DIESEM GERÄT</p><h1>Meine Favoriten</h1>{!favoritesLoaded ? <div className="empty">Favoriten konnten noch nicht geladen werden.</div> : loadingGenerated ? <div className="empty">Favoriten werden geladen …</div> : entries.length ? <div className="tour-grid">{entries.map(({ tour, known }) => <TourCard key={tour.id} tour={tour} known={known} state={state} favoritesLoaded={favoritesLoaded} toggleFavorite={toggleFavorite} />)}</div> : !missingGenerated && <div className="empty">Noch keine Favoriten gespeichert.</div>}
    {missingGenerated && <p role="status">Einige gespeicherte Touren konnten nicht angezeigt werden, weil Stationsdaten fehlen oder nicht geladen werden konnten.</p>}
    <section className="backup-card"><h2>Datensicherung</h2><p>Favoriten, Besuchsmarkierungen und Bewertungen werden nur in diesem Browser auf diesem Gerät gespeichert. Mit einer Sicherungsdatei kannst du sie auf ein anderes Gerät übertragen.</p><div className="backup-actions"><button className="button secondary" type="button" onClick={exportData}>Meine Daten sichern</button><label>Sicherung einspielen<input type="file" accept="application/json,.json" onChange={(event) => { importData(event.target.files?.[0]); event.target.value = '' }} /></label></div></section>
  </section></main>
}

function InteractiveMap({ points, center }: { points: Destination[]; center: [number, number] }) {
  const [enabled, setEnabled] = useState(false)
  return <>
    <p className="map-note">Beim Laden der Karte verbindet sich dein Browser mit OpenStreetMap über Fastly. Dabei werden unter anderem deine IP-Adresse und der sichtbare Kartenausschnitt übertragen. Du kannst die Karte jederzeit ausblenden. <Link to="/datenschutz">Mehr zum Datenschutz</Link>.</p>
    <button className="button secondary" type="button" onClick={() => setEnabled(!enabled)}>{enabled ? 'Karte ausblenden und Einwilligung widerrufen' : 'Ich stimme zu und lade die Karte'}</button>
    {enabled && <div className="map-wrap"><MapContainer center={center} zoom={9} scrollWheelZoom={false}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" crossOrigin="anonymous" />
      {points.map((point, index) => isValidCoordinates(point.coordinates) && <Marker key={point.id} position={point.coordinates} icon={L.divIcon({ className:'number-marker', html:`<span>${index + 1}</span>` })}><Popup><strong>{point.name}</strong></Popup></Marker>)}
    </MapContainer></div>}
  </>
}

function DataInformation() {
  return <main className="section">
    <h1>Daten und Quellen</h1>
    <p>Diese technischen Hinweise ergänzen die Datenschutzerklärung.</p>
    <h2>Website und lokale Daten</h2>
    <p>Die Website wird über GitHub Pages bereitgestellt. Beim Aufruf erhält GitHub Verbindungsdaten wie die IP-Adresse. Näheres enthält die <a href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">Datenschutzerklärung von GitHub</a>.</p>
    <p>Favoriten, besuchte Touren und Bewertungen werden im lokalen Speicher deines Browsers abgelegt. Sie bleiben auf diesem Gerät und können über die Browser-Einstellungen gelöscht werden. Beim Export werden sie in einer Datei auf deinem Gerät gespeichert.</p>
    <h2>Karten, Fotos und Links</h2>
    <p>Auf Tourseiten werden Karten von OpenStreetMap und Fotos von Wikimedia erst nach Zustimmung abgerufen. Dabei erhalten die jeweiligen Dienste deine IP-Adresse und Informationen zur Anfrage; Übermittlungen in Drittländer sind möglich. Bereits übertragene Daten können durch Ausblenden nicht zurückgeholt werden. Weitere Angaben stehen in der <Link to="/datenschutz">Datenschutzerklärung</Link>.</p>
    <p>Links zu Google Maps und anderen Websites öffnen die jeweiligen Dienste erst nach einem Klick. Dort gelten deren eigene Datenschutzinformationen.</p>
    <h2>Quellen und Lizenzen</h2>
    <p>Die Ortsdaten stammen von © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap-Mitwirkenden</a> und stehen unter der Open Database License (ODbL). Beschreibungen aus Wikipedia sind am jeweiligen Text mit Artikel, Autorengeschichte und <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> gekennzeichnet. Bei Fotos stehen Quelle, Urheber und Lizenz direkt am Bild.</p>
  </main>
}

function ImprintDraft() {
  return <main className="section privacy-draft">
    <h1>Impressum</h1>
    <h2>Angaben nach § 18 Abs. 1 MStV</h2>
    <p>Daniela Fischer<br />Flößaustr. 122<br />90763 Fürth<br />E-Mail: <a href="mailto:df.fuerth@gmail.com">df.fuerth@gmail.com</a></p>
  </main>
}

function StationDetails({ point, split }: { point: Destination; split: number }) {
  const [open, setOpen] = useState(false)
  return <details onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>Mehr zum Ort</summary>
    {open && <>
      {split > 0 && <p>{point.description.slice(split).trimStart()}</p>}
      {isValidCoordinates(point.coordinates) && <StationPhotos point={point} />}
      {point.sights.length > 0 && <><strong>Vor Ort:</strong><ul>{point.sights.map((sight) => <li key={sight}>{sight}</li>)}</ul></>}
      <p className="station-note"><strong>Hinweis:</strong> {point.openingNote}</p>
      {point.sources.length > 0 && <p className="station-note">Quellen: {point.sources.map((source, sourceIndex) => <span key={source}>{sourceIndex > 0 && ' · '}<a href={source} target="_blank" rel="noreferrer">Informationen zur Station ↗</a></span>)}</p>}
    </>}
  </details>
}

function Detail({ state, favoritesLoaded, memoriesLoaded, loadMemories, toggleFavorite, updateMemories }: { state: PersonalState; favoritesLoaded: boolean; memoriesLoaded: boolean; loadMemories: () => void; toggleFavorite: (id: string) => void; updateMemories: (memories: Memories) => void }) {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const meal = searchParams.get('meal')
  const poi = usePoiData()
  const prepared = preparedTours.find((item) => item.id === id)
  const generated = useMemo(() => {
    if (prepared || !id || !poi.data) return null
    const ids = stopIdsOf(id)
    const stops = ids.map((stopId) => poi.data?.items.find((item) => item.id === stopId)).filter((item) => item !== undefined)
    return ids.length > 0 && stops.length === ids.length ? buildTour(stops) : null
  }, [id, poi.data, prepared])
  const baseTour = prepared ?? generated?.tour
  const [startTime, setStartTime] = useState('10:00')
  const [shareStatus, setShareStatus] = useState('')
  const [showShareText, setShowShareText] = useState(false)
  const [memoriesOpen, setMemoriesOpen] = useState(false)
  if (!baseTour) return <main className="empty">{!prepared && id?.startsWith(GENERATED_PREFIX) && !poi.failed && !poi.data ? 'Tour wird geladen …' : 'Tour nicht gefunden.'}</main>
  if (meal !== null && meal !== 'none' && meal !== 'cafe' && meal !== 'restaurant' && meal !== 'either') {
    return <main className="empty">Ungültige Einkehrauswahl im Tourlink.</main>
  }
  const tour = withMeal(baseTour, meal ?? 'none')
  const knownDestinations = generated ? generated.destinations : destinations
  const distance = walkDistance(tour, knownDestinations)

  const points = tour.destinationIds.map((destinationId) => knownDestinations.find((item) => item.id === destinationId)).filter((item) => item !== undefined)
  const mapPoints = points.filter((point) => isValidCoordinates(point.coordinates))
  const center: [number, number] = mapPoints[0]?.coordinates ?? [HOME.lat, HOME.lon]
  const toggleVisit = () => updateMemories({ ...state, visited: state.visited.includes(tour.id) ? state.visited.filter((item) => item !== tour.id) : [...state.visited, tour.id] })
  const setRating = (rating: number) => updateMemories({ ...state, ratings: { ...state.ratings, [tour.id]: rating } })
  const removeRating = () => {
    const ratings = { ...state.ratings }
    delete ratings[tour.id]
    updateMemories({ ...state, ratings })
  }

  let elapsed = 0
  const [hours, minutes] = startTime.split(':').map(Number)
  const startMinutes = hours * 60 + minutes
  const timeline = tour.legs.map((entry, index) => {
    const time = startMinutes + elapsed
    elapsed += effectiveLegMinutes(entry)
    const hh = String(Math.floor(time / 60) % 24).padStart(2, '0')
    const mm = String(time % 60).padStart(2, '0')
    return { entry, index, time: `${hh}:${mm}`, shownMinutes: effectiveLegMinutes(entry) }
  })

  const home: [number, number] = [HOME.lat, HOME.lon]
  const googleStops = [home, ...tour.destinationIds.filter((id) => id !== 'wassertruedingen').map((id) => knownDestinations.find((point) => point.id === id)?.coordinates), home]
  const googleUrl = googleMapsUrl(googleStops)
  const pageUrl = tourPageUrl(tour.id, meal ?? 'none')
  const shareText = googleUrl ? tourShareText(tour.title, tour.description, formatDuration(totalMinutes(tour)),
    timeline.map(({ entry, time, shownMinutes }) => `${time} – ${entry.title}${shownMinutes ? ` (${shownMinutes} Min.)` : ''}`), googleUrl, pageUrl) : ''
  const shareTour = async () => {
    setShareStatus('')
    setShowShareText(false)
    try {
      if (navigator.share) {
        await navigator.share({ title: `Ausflugstour: ${tour.title}`, text: shareText })
        setShareStatus('Teilen-Funktion geöffnet.')
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText)
        setShareStatus('Tourinformationen und Google-Maps-Link kopiert.')
      } else {
        setShareStatus('Automatisches Teilen ist nicht verfügbar. Bitte den Text unten kopieren.')
        setShowShareText(true)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setShareStatus('Teilen abgebrochen.')
      } else {
        setShareStatus('Teilen oder Kopieren fehlgeschlagen. Bitte den Text unten kopieren.')
        setShowShareText(true)
      }
    }
  }

  return (
    <main className="detail-page">
      <Link className="back-link" to="/">← Alle Touren</Link>
      <header className="detail-header">
        <div><p className="eyebrow">RUNDTOUR AB WASSERTRÜDINGEN</p><h1>{tour.title}</h1><p>{tour.description}</p></div>
        <div className="detail-actions"><button className={state.favorites.includes(tour.id) ? 'icon-button active' : 'icon-button'} aria-label={!favoritesLoaded ? `${tour.title}: Favorit speichern oder entfernen, Status noch nicht geladen` : state.favorites.includes(tour.id) ? `${tour.title}: Favorit entfernen` : `${tour.title}: Als Favorit speichern`} aria-pressed={favoritesLoaded ? state.favorites.includes(tour.id) : undefined} onClick={() => toggleFavorite(tour.id)}>{state.favorites.includes(tour.id) ? '♥' : '♡'}</button><button className="button secondary" disabled={!googleUrl} onClick={shareTour}>Tour teilen</button>{googleUrl && <a className="button secondary" href={tourEmailUrl(tour.title, shareText)}>Per E-Mail teilen</a>}</div>
      </header>
      {shareStatus && <p role="status">{shareStatus}</p>}
      {showShareText && <label className="share-fallback">Tourinformationen zum Kopieren<textarea readOnly value={shareText} rows={8} onFocus={(event) => event.currentTarget.select()} /></label>}
      <div className="detail-stats"><span><small>GESAMTDAUER</small><strong>{formatDuration(totalMinutes(tour))} geschätzt</strong></span><span><small>GEHSTRECKE</small><strong>{distance === null ? 'Unvollständig' : `${distance.toLocaleString('de-DE')} km geschätzt`}</strong></span><span><small>STATIONEN</small><strong>{tour.destinationIds.length}</strong></span></div>
      <div className="detail-grid">
        <section className="timeline-card"><div className="timeline-head"><h2>Dein Ablauf</h2><label>Startzeit <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label></div>
          <ol className="timeline">{timeline.map(({ entry, index, time, shownMinutes }) => <li key={`${entry.title}-${index}`}><time>{time}</time><div className={`timeline-dot ${entry.kind}`} /><div><strong>{entry.title}</strong>{entry.note && <p>{entry.note}</p>}<small>{shownMinutes ? `${shownMinutes} Minuten${entry.kind === 'drive' ? entry.plannedDriveTime ? ' (Fahrzeit geschätzt)' : ' (Schätzung inkl. 25 % Zuschlag)' : entry.kind === 'station' || entry.kind === 'walk' ? ' (geschätzt)' : ''}` : 'Zielort'}</small>{entry.source && <p className="station-note"><a href={entry.source} target="_blank" rel="noreferrer">{entry.kind === 'drive' ? 'Grundlage der Fahrzeitschätzung' : 'Weitere Informationen zum Weg'} ↗</a></p>}</div></li>)}</ol>
        </section>
        <aside className="map-card"><h2>Streckenübersicht</h2><InteractiveMap key={id} points={points} center={center} />{googleUrl ? <a className="button map-button" href={googleUrl} target="_blank" rel="noreferrer">Route in Google Maps öffnen ↗</a> : <p className="map-note">Die Route kann nicht geöffnet werden: Für mindestens eine Station fehlen gültige Koordinaten oder Stationsdaten.</p>}<p className="map-note">Die Karte zeigt nur nummerierte Stationen, keine erfundenen Fahrtrouten. Google Maps berechnet die Fahrstrecke und kann einen nahegelegenen erreichbaren Punkt wählen.</p></aside>
      </div>
      <section className="station-overview">
        <p className="eyebrow">SEHENSWÜRDIGKEITEN UNTERWEGS</p>
        <h2>Was dich an den Stationen erwartet</h2>
        <p className="station-note">Fotos und weitere Informationen findest du unter „Mehr zum Ort“. Fotos werden erst nach deiner Zustimmung geladen.</p>
        <div className="station-grid">
          {points.filter((point) => point.id !== 'wassertruedingen').map((point, index) => {
            const split = point.description.length > 220 ? point.description.lastIndexOf(' ', 220) : -1
            return <article key={point.id}>
              <span className="station-number">{index + 1}</span>
              <div>
                <h3>{point.name}</h3>
                <p>{split > 0 ? `${point.description.slice(0, split)} …` : point.description}</p>
                <DescriptionSource source={point.descriptionSource} wikipediaUrl={point.wikipediaUrl} />
                <StationDetails point={point} split={split} />
              </div>
            </article>
          })}
        </div>
      </section>
      <section className="personal-card"><h2>Persönliche Erinnerung</h2>
        {!memoriesOpen ? <button className="button secondary" onClick={() => { loadMemories(); setMemoriesOpen(true) }}>Besuchsmarkierungen und Bewertungen öffnen</button>
          : !memoriesLoaded ? <p>Die persönlichen Erinnerungen konnten nicht geladen werden. <button className="button secondary" onClick={loadMemories}>Erneut versuchen</button></p>
          : <div className="personal-controls"><button className="button secondary" onClick={toggleVisit}>{state.visited.includes(tour.id) ? 'Als unbesucht markieren' : 'Als besucht markieren'}</button><div className="rating" role="group" aria-label="Persönliche Bewertung">{[1,2,3,4,5].map((rating) => <button key={rating} aria-label={`${rating} ${rating === 1 ? 'Stern' : 'Sterne'}`} aria-pressed={rating === state.ratings[tour.id]} onClick={() => setRating(rating)} className={rating <= (state.ratings[tour.id] ?? 0) ? 'active' : ''}>★</button>)}</div>{state.ratings[tour.id] !== undefined && <button className="button secondary" onClick={removeRating}>Bewertung entfernen</button>}</div>}
      </section>
    </main>
  )
}

function App() {
  const [state, setState] = useState(defaultPersonalState)
  const [favoritesLoaded, setFavoritesLoaded] = useState(false)
  const [memoriesLoaded, setMemoriesLoaded] = useState(false)
  const [storageError, setStorageError] = useState('')
  const [storageStatus, setStorageStatus] = useState('')
  const activateFavorites = useCallback(() => {
    try {
      const favorites = loadFavorites()
      setState((current) => ({ ...current, favorites }))
      setFavoritesLoaded(true)
      setStorageError('')
    } catch {
      setFavoritesLoaded(false)
      setStorageStatus('')
      setStorageError('Favoriten konnten nicht gelesen werden. Vorhandene Daten werden nicht überschrieben.')
    }
  }, [])
  const activateMemories = useCallback(() => {
    try {
      const memories = loadMemories()
      setState((current) => ({ ...current, ...memories }))
      setMemoriesLoaded(true)
      setStorageError('')
    } catch {
      setMemoriesLoaded(false)
      setStorageStatus('')
      setStorageError('Persönliche Erinnerungen konnten nicht gelesen werden. Vorhandene Daten werden nicht überschrieben.')
    }
  }, [])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if ((!favoritesLoaded && !memoriesLoaded) || event.storageArea !== localStorage) return
      if (favoritesLoaded && (event.key === favoritesKey || event.key === null)) activateFavorites()
      if (memoriesLoaded && (event.key === memoriesKey || event.key === null)) activateMemories()
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [favoritesLoaded, memoriesLoaded, activateFavorites, activateMemories])
  const toggleFavorite = (id: string) => {
    let currentFavorites = state.favorites
    if (!favoritesLoaded) {
      try {
        currentFavorites = loadFavorites()
      } catch {
        setStorageStatus('')
        setStorageError('Favoriten konnten nicht gelesen werden. Vorhandene Daten werden nicht überschrieben.')
        return
      }
    }
    const favorites = currentFavorites.includes(id) ? currentFavorites.filter((item) => item !== id) : [...currentFavorites, id]
    try {
      saveFavorites(favorites)
      setState((current) => ({ ...current, favorites }))
      setFavoritesLoaded(true)
      setStorageError('')
    } catch {
      setStorageStatus('')
      setStorageError('Die Favoriten konnten nicht im Browser gespeichert werden.')
    }
  }
  const updateMemories = (memories: Memories) => {
    if (!memoriesLoaded) return
    try {
      const next = { visited: memories.visited, ratings: memories.ratings, avoidVisited: memories.avoidVisited }
      saveMemories(next)
      setState((current) => ({ ...current, ...next }))
      setStorageError('')
    } catch {
      setStorageStatus('')
      setStorageError('Die persönlichen Erinnerungen konnten nicht im Browser gespeichert werden.')
    }
  }
  const exportData = () => {
    try {
      const blob = new Blob([JSON.stringify(loadAllPersonalData(), null, 2)], { type:'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'ausfluege-wassertruedingen.json'; anchor.click(); URL.revokeObjectURL(url)
      setStorageError('')
    } catch {
      setStorageStatus('')
      setStorageError('Die persönlichen Daten konnten nicht für den Export gelesen werden.')
    }
  }
  const importData = (file?: File) => {
    if (!file) return
    setStorageStatus('')
    file.text().then((text) => {
      try {
        const imported = importPersonalData(JSON.parse(text))
        setState(imported)
        setFavoritesLoaded(true)
        setMemoriesLoaded(true)
        setStorageError('')
        setStorageStatus('Persönliche Daten wurden importiert.')
      } catch (error) {
        if (error instanceof PersonalDataRollbackError) {
          setFavoritesLoaded(false)
          setMemoriesLoaded(false)
          setStorageError('Der Import ist fehlgeschlagen und die bisherigen Daten konnten nicht vollständig wiederhergestellt werden. Prüfe deine Einträge.')
        } else {
          setStorageError('Die Datei oder der Browserspeicher konnte nicht verarbeitet werden. Prüfe die vorhandenen Einträge, bevor du es erneut versuchst.')
        }
      }
    }, () => setStorageError('Die ausgewählte Datei konnte nicht gelesen werden.'))
  }
  return (
    <>
      <Header />
      {storageError && <p role="alert" className="storage-error">{storageError}</p>}
      {storageStatus && <p role="status" className="empty">{storageStatus}</p>}
      <Routes>
        <Route path="/" element={<Home state={state} favoritesLoaded={favoritesLoaded} toggleFavorite={toggleFavorite} />} />
        <Route path="/sehenswuerdigkeiten" element={<Attractions />} />
        <Route path="/favorites" element={<Favorites state={state} favoritesLoaded={favoritesLoaded} loadFavorites={activateFavorites} toggleFavorite={toggleFavorite} exportData={exportData} importData={importData} />} />
        <Route path="/daten-und-quellen" element={<DataInformation />} />
        <Route path="/datenschutz" element={<PrivacyDraft />} />
        <Route path="/impressum" element={<ImprintDraft />} />
        <Route path="/tour/:id" element={<Detail state={state} favoritesLoaded={favoritesLoaded} memoriesLoaded={memoriesLoaded} loadMemories={activateMemories} toggleFavorite={toggleFavorite} updateMemories={updateMemories} />} />
      </Routes>
      <footer><div className="brand footer-brand"><span className="brand-mark">A</span><span><strong>Ausflüge</strong><small>WASSERTRÜDINGEN</small></span></div><p>Lokale persönliche Daten. Keine Registrierung.<br /><Link to="/impressum">Impressum</Link> · <Link to="/datenschutz">Datenschutz</Link> · <Link to="/daten-und-quellen">Daten &amp; Quellen</Link> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap-Mitwirkende</a></p></footer>
    </>
  )
}

export default App
