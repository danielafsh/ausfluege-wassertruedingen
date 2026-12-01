// Filtert die Rohdaten aus fetch-poi.mjs, ergänzt Wikipedia-Kurztexte und schreibt src/data/poi.generated.json.
// Aufruf: node scripts/build-poi.mjs (nach node scripts/fetch-poi.mjs)
import { readFile, writeFile } from 'node:fs/promises'

const RAW = new URL('./poi.raw.json', import.meta.url)
const CACHE = new URL('./wiki-cache.json', import.meta.url)
const OUT = new URL('../src/data/poi.generated.json', import.meta.url)
const USER_AGENT = 'ausfluege-wassertruedingen/1.0 (privates Hobbyprojekt)'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const notableChurch = /Dom\b|Münster|Kloster|Abtei|Basilika|Wallfahrt|Stift|Kathedrale|Synagoge|Frauenkirche|Stadtkirche/
const seenHikes = new Set()

function keep(item) {
  if (item.distanceKm > 100) return false
  const hasInfo = item.wikipedia || item.website
  switch (item.category) {
    case 'Kirchen & Klöster': return item.website || notableChurch.test(item.name)
    case 'Shopping & Genuss': return item.website && item.distanceKm <= 60
    case 'Wanderungen': {
      const key = item.name.toLocaleLowerCase('de')
      if (!item.hikeKm || item.hikeKm < 5 || item.hikeKm > 20 || item.distanceKm > 60 || seenHikes.has(key)) return false
      seenHikes.add(key)
      return true
    }
    default: return hasInfo
  }
}

async function readJson(url, fallback) {
  try { return JSON.parse(await readFile(url, 'utf8')) } catch { return fallback }
}

async function fetchExtracts(titles, cache) {
  const missing = [...new Set(titles)].filter((title) => !(title in cache))
  for (let i = 0; i < missing.length; i += 20) {
    const batch = missing.slice(i, i + 20)
    const url = new URL('https://de.wikipedia.org/w/api.php')
    url.search = new URLSearchParams({
      action: 'query', format: 'json', prop: 'extracts', exintro: '1', explaintext: '1', exsentences: '3',
      exlimit: 'max', redirects: '1', titles: batch.join('|'),
    })
    let json = null
    for (let attempt = 1; attempt <= 5 && !json; attempt++) {
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
      if (response.ok) json = await response.json()
      else await sleep(Number(response.headers.get('retry-after') ?? 10) * 1000 * attempt)
    }
    if (!json) continue
    const query = json.query ?? {}
    const byTitle = new Map(Object.values(query.pages ?? {}).filter((page) => page.extract).map((page) => [page.title, page.extract.trim()]))
    const redirects = new Map((query.redirects ?? []).map((r) => [r.from, r.to]))
    const normalized = new Map((query.normalized ?? []).map((r) => [r.from, r.to]))
    for (const title of batch) {
      const normal = normalized.get(title) ?? title
      cache[title] = byTitle.get(redirects.get(normal) ?? normal) ?? ''
    }
    await writeFile(CACHE, JSON.stringify(cache))
    console.log(`Wikipedia ${Math.min(i + 20, missing.length)}/${missing.length}`)
    await sleep(1500)
  }
}

const raw = await readJson(RAW, [])
const kept = raw.filter(keep)
const cache = await readJson(CACHE, {})
await fetchExtracts(kept.filter((item) => item.wikipedia?.lang === 'de').map((item) => item.wikipedia.title), cache)

const items = kept.map((item) => {
  const wikiDescription = item.wikipedia?.lang === 'de' ? cache[item.wikipedia.title] ?? '' : ''
  const description = item.description || wikiDescription
  return {
  id: item.id,
  name: item.name,
  category: item.category,
  place: item.place,
  lat: item.lat,
  lon: item.lon,
  distanceKm: item.distanceKm,
  website: item.website,
  openingHours: item.openingHours,
  description,
  descriptionSource: item.description ? 'osm' : wikiDescription ? 'wikipedia' : null,
  wikipediaUrl: item.wikipedia ? `https://${item.wikipedia.lang}.wikipedia.org/wiki/${encodeURIComponent(item.wikipedia.title.replaceAll(' ', '_'))}` : '',
  ...(item.hikeKm ? { hikeKm: item.hikeKm } : {}),
  }
})

await writeFile(OUT, JSON.stringify({
  generatedAt: new Date().toISOString().slice(0, 10),
  source: 'OpenStreetMap-Mitwirkende (ODbL), Wikipedia (CC BY-SA)',
  descriptionLicenses: {
    osm: 'https://www.openstreetmap.org/copyright',
    wikipedia: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  items,
}))
const counts = Object.groupBy(items, (item) => item.category)
for (const [name, list] of Object.entries(counts)) console.log(`${name}: ${list.length}, mit Beschreibung ${list.filter((i) => i.description).length}`)
console.log(`${items.length} Einträge geschrieben`)
