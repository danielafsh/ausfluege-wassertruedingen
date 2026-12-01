// Lädt Ausflugsziele im Umkreis von Wassertrüdingen aus OpenStreetMap (Overpass)
// und ergänzt fehlende Beschreibungen aus der deutschen Wikipedia.
// Aufruf: node scripts/fetch-poi.mjs  ->  schreibt scripts/poi.raw.json
import { writeFile } from 'node:fs/promises'

const CENTER = { lat: 49.0392, lon: 10.5984 }
const RADIUS_M = 100_000
const OVERPASS = 'https://overpass-api.de/api/interpreter'
const OUT = new URL('../scripts/poi.raw.json', import.meta.url)
const USER_AGENT = 'ausfluege-wassertruedingen/1.0 (privates Hobbyprojekt)'
const around = `(around:${RADIUS_M},${CENTER.lat},${CENTER.lon})`

const queries = {
  attractions: `nwr["tourism"~"^(attraction|museum|viewpoint|zoo|theme_park|gallery)$"]["name"]${around};`,
  historic: `nwr["historic"~"^(castle|ruins|archaeological_site|manor|fort|city_gate|tower|monastery)$"]["name"]${around};`,
  worship: `nwr["amenity"="place_of_worship"]["name"]["wikipedia"]${around};`,
  nature: `nwr["natural"~"^(peak|cave_entrance|spring)$"]["name"]["wikipedia"]${around};
nwr["geological"]["name"]${around};
nwr["leisure"="nature_reserve"]["name"]["wikipedia"]${around};
nwr["waterway"="waterfall"]["name"]${around};`,
  shopping: `nwr["shop"~"^(farm|outlet|craft|wine)$"]["name"]["website"]${around};
nwr["craft"~"^(brewery|distillery|pottery|glassblower)$"]["name"]${around};
nwr["industrial"="brewery"]["name"]${around};
nwr["amenity"="marketplace"]["name"]${around};`,
  food: `nwr["amenity"="biergarten"]["name"]["website"]${around};`,
  hikes: `rel["route"="hiking"]["name"]["distance"]${around};`,
}

async function overpass(body, label) {
  const data = `[out:json][timeout:180];(${body});out tags center;`
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(OVERPASS, {
      method: 'POST', headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data }),
    })
    if (response.ok) return (await response.json()).elements
    console.warn(`${label}: HTTP ${response.status}, Versuch ${attempt}`)
    await new Promise((resolve) => setTimeout(resolve, 15_000 * attempt))
  }
  throw new Error(`Overpass-Abfrage ${label} fehlgeschlagen`)
}

function distanceKm(lat, lon) {
  const rad = Math.PI / 180
  const a = Math.sin(((lat - CENTER.lat) * rad) / 2) ** 2
    + Math.cos(CENTER.lat * rad) * Math.cos(lat * rad) * Math.sin(((lon - CENTER.lon) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

function category(type, tags) {
  if (type === 'hikes') return 'Wanderungen'
  if (type === 'shopping' || type === 'food') return 'Shopping & Genuss'
  if (tags.amenity === 'place_of_worship' || tags.historic === 'monastery') return 'Kirchen & Klöster'
  if (tags.tourism === 'museum' || tags.tourism === 'gallery') return 'Museen'
  if (['castle', 'manor', 'fort', 'ruins'].includes(tags.historic)) return 'Burgen & Schlösser'
  if (type === 'nature' || tags.tourism === 'viewpoint') return 'Natur & Aussicht'
  if (['zoo', 'theme_park'].includes(tags.tourism)) return 'Freizeit & Familie'
  return 'Städte & Geschichte'
}

function place(tags) {
  return tags['addr:city'] ?? tags['addr:village'] ?? tags['addr:suburb'] ?? ''
}

function parseWikipedia(value) {
  const match = /^([a-z-]+):(.+)$/.exec(value ?? '')
  return match ? { lang: match[1], title: match[2] } : null
}

const seen = new Set()
const items = []
for (const [type, body] of Object.entries(queries)) {
  const elements = await overpass(body, type)
  console.log(`${type}: ${elements.length} Treffer`)
  for (const element of elements) {
    const tags = element.tags ?? {}
    const lat = element.lat ?? element.center?.lat
    const lon = element.lon ?? element.center?.lon
    if (!tags.name || lat == null || lon == null) continue
    const key = `${tags.name}|${Math.round(lat * 200)}|${Math.round(lon * 200)}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push({
      id: `osm-${element.type[0]}${element.id}`,
      name: tags.name,
      category: category(type, tags),
      place: place(tags),
      lat: Number(lat.toFixed(5)),
      lon: Number(lon.toFixed(5)),
      distanceKm: Math.round(distanceKm(lat, lon)),
      kind: tags.tourism ?? tags.historic ?? tags.shop ?? tags.craft ?? tags.amenity ?? tags.natural ?? tags.geological ?? tags.waterway ?? tags.leisure ?? tags.industrial ?? '',
      website: tags.website ?? tags['contact:website'] ?? '',
      openingHours: tags.opening_hours ?? '',
      description: tags.description ?? tags['description:de'] ?? '',
      wikipedia: parseWikipedia(tags.wikipedia),
      ...(type === 'hikes' ? { hikeKm: Number.parseFloat(String(tags.distance).replace(',', '.')) || null, hikeRef: tags.ref ?? '' } : {}),
    })
  }
  await new Promise((resolve) => setTimeout(resolve, 5_000))
}

items.sort((a, b) => a.distanceKm - b.distanceKm || a.name.localeCompare(b.name, 'de'))
await writeFile(OUT, JSON.stringify(items))
console.log(` Rohdaten geschrieben`)

