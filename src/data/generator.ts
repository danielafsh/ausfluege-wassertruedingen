import type { Destination, Interest, Season, Tour, TourLeg } from '../types'
import { totalMinutes, withMeal, type Filters } from '../tourLogic'
import type { Poi } from './poi'

export const HOME = { lat: 49.0392, lon: 10.5984 }
export const GENERATED_PREFIX = 'gen_'

// Fahrzeiten sind Näherungswerte aus Luftlinie: Straßenfaktor und Durchschnittstempo
// unterscheiden Landstraße (kurze Strecken) und Autobahn (lange Strecken).
const MAX_STOPS = 7
const MAX_CHURCHES = 2

const visitMinutes: Record<string, number> = {
  'Museen': 60,
  'Burgen & Schlösser': 45,
  'Kirchen & Klöster': 25,
  'Städte & Geschichte': 60,
  'Natur & Aussicht': 45,
  'Freizeit & Familie': 120,
  'Shopping & Genuss': 30,
}

const interestCategories: Record<Interest, string[]> = {
  'historische-altstaedte': ['Städte & Geschichte'],
  'schoene-kleinstaedte': ['Städte & Geschichte'],
  'natur': ['Natur & Aussicht', 'Wanderungen'],
  'seen-fluesse': ['Natur & Aussicht'],
  'burgen': ['Burgen & Schlösser'],
  'schloesser-gaerten': ['Burgen & Schlösser'],
  'kultur-museen': ['Museen', 'Kirchen & Klöster'],
  'aussichtspunkte': ['Natur & Aussicht'],
  'besondere-sehenswuerdigkeiten': ['Freizeit & Familie', 'Kirchen & Klöster'],
  'wandern': ['Wanderungen'],
  'shopping': ['Shopping & Genuss'],
}

const outdoorCategories = ['Natur & Aussicht', 'Wanderungen', 'Freizeit & Familie']

const walkBounds: Record<Filters['walk'], [number, number] | null> = {
  'egal': null, 'bis-2': [0, 2], '2-5': [2, 5], '5-8': [5, 8], '8-12': [8, 12],
}

export function airKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = Math.PI / 180
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2
    + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLon - aLon) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export function estimatedDriveMinutes(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const air = airKm(aLat, aLon, bLat, bLon)
  const minutes = air < 25 ? (air * 1.25 / 60) * 60 : (air * 1.2 / 75) * 60
  return Math.max(5, Math.ceil(minutes / 5) * 5)
}

function walkKmOf(poi: Poi): number {
  if (poi.category === 'Wanderungen') return poi.hikeKm ?? 0
  return poi.category === 'Shopping & Genuss' ? 0.2 : 0.5
}

function stopMinutes(poi: Poi): number {
  if (poi.category === 'Wanderungen') return Math.round(((poi.hikeKm ?? 5) / 4) * 60 / 5) * 5
  return visitMinutes[poi.category] ?? 45
}

function orderStops(stops: Poi[]): Poi[] {
  const remaining = [...stops]
  const ordered: Poi[] = []
  let current = HOME
  while (remaining.length) {
    let best = 0
    for (let i = 1; i < remaining.length; i++) {
      if (airKm(current.lat, current.lon, remaining[i].lat, remaining[i].lon) < airKm(current.lat, current.lon, remaining[best].lat, remaining[best].lon)) best = i
    }
    const [next] = remaining.splice(best, 1)
    ordered.push(next)
    current = next
  }
  return ordered
}

function mapsSearch(poi: Poi): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${poi.name} ${poi.place}`.trim())}`
}

export function poiToDestination(poi: Poi): Destination {
  const hike = poi.category === 'Wanderungen'
  return {
    id: poi.id,
    name: poi.name,
    place: poi.place || poi.name,
    region: `${poi.distanceKm} km Luftlinie`,
    description: poi.description || 'Keine Beschreibung hinterlegt. Über die Links lässt sich das Ziel genauer prüfen.',
    descriptionSource: poi.descriptionSource,
    wikipediaUrl: poi.wikipediaUrl,
    coordinates: [poi.lat, poi.lon],
    interests: [],
    seasons: ['fruehling', 'sommer', 'herbst', 'winter'],
    visitMinutes: stopMinutes(poi),
    walkKm: walkKmOf(poi),
    openingNote: poi.openingHours
      ? `Öffnungszeiten laut OpenStreetMap: ${poi.openingHours}. Bitte vorab bestätigen.`
      : 'Öffnungszeiten und Zugang bitte vorab prüfen.',
    sights: hike && poi.hikeKm ? [`Wanderung, ca. ${poi.hikeKm.toLocaleString('de')} km`] : [],
    sources: [poi.website, poi.wikipediaUrl, mapsSearch(poi)].filter(Boolean),
    quality: 'geschaetzt',
  }
}

export interface GeneratedTour {
  tour: Tour
  destinations: Destination[]
}

export function stopIdsOf(tourId: string): string[] {
  return tourId.startsWith(GENERATED_PREFIX) ? tourId.slice(GENERATED_PREFIX.length).split('_') : []
}

export function buildTour(stops: Poi[], meal: Filters['meal'] = 'none'): GeneratedTour {
  const ordered = orderStops(stops)
  const legs: TourLeg[] = [{ kind: 'departure', title: 'Start in Wassertrüdingen', minutes: 0 }]
  let previous = HOME
  for (const poi of ordered) {
    legs.push({
      kind: 'drive', title: `Fahrt zu ${poi.name}`, plannedDriveTime: true,
      minutes: estimatedDriveMinutes(previous.lat, previous.lon, poi.lat, poi.lon),
    })
    legs.push({
      kind: poi.category === 'Wanderungen' ? 'walk' : 'station', title: poi.name, minutes: stopMinutes(poi),
      destinationId: poi.id, note: poi.category === 'Wanderungen' ? 'Wanderzeit nach Länge geschätzt (4 km/h inkl. kurzer Pausen).' : undefined,
    })
    previous = poi
  }
  legs.push({
    kind: 'drive', title: 'Rückfahrt nach Wassertrüdingen', plannedDriveTime: true,
    minutes: estimatedDriveMinutes(previous.lat, previous.lon, HOME.lat, HOME.lon),
  })
  legs.push({ kind: 'arrival', title: 'Ankunft in Wassertrüdingen', minutes: 0 })

  const names = ordered.map((poi) => poi.name)
  const titleRank: Record<string, number> = {
    'Wanderungen': 3, 'Natur & Aussicht': 3, 'Museen': 3,
    'Burgen & Schlösser': 2, 'Freizeit & Familie': 2, 'Städte & Geschichte': 2,
    'Kirchen & Klöster': 1, 'Shopping & Genuss': 1,
  }
  const titleStops = [...ordered].sort((a, b) => (titleRank[b.category] ?? 0) - (titleRank[a.category] ?? 0) || a.name.length - b.name.length)
  const firstTitleStop = titleStops[0]
  const secondTitleStop = titleStops.find((poi) => poi.category !== firstTitleStop.category) ?? titleStops[1]
  const title = secondTitleStop ? `${firstTitleStop.name} & ${secondTitleStop.name}` : firstTitleStop.name
  const tour: Tour = {
    id: `${GENERATED_PREFIX}${ordered.map((poi) => poi.id).join('_')}`,
    title,
    description: `Automatisch zusammengestellt: ${names.join(', ')}. Fahr- und Besuchszeiten sind Näherungswerte.`,
    interests: [],
    seasons: ['fruehling', 'sommer', 'herbst', 'winter'],
    difficulty: 'leicht',
    destinationIds: ordered.map((poi) => poi.id),
    legs,
    quality: 'geschaetzt',
    quietScore: 0,
  }
  return { tour: withMeal(tour, meal), destinations: ordered.map(poiToDestination) }
}

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function baseScore(poi: Poi, filters: Filters, season: Season, random: () => number): number {
  const wanted = filters.interests.flatMap((interest) => interestCategories[interest])
  let score = random() * 4
  if (poi.wikipediaUrl) score += 3
  if (poi.website) score += 1
  if (poi.description.length > 100) score += 1
  if (wanted.includes(poi.category)) score += 5
  if (season === 'winter' && outdoorCategories.includes(poi.category)) score -= 3
  return score
}

function isPeak(poi: Poi): boolean {
  return poi.category === 'Natur & Aussicht'
    && (/(berg|buck|hügel|höhe)$/i.test(poi.name) || /\b(berg|bergrücken|erhebung|anhöhe|hügel|höhenzug|gipfel)\b/i.test(poi.description))
}

export function generateRuntimeTours(
  pois: Poi[],
  filters: Filters,
  options: { season: Season; seed?: number; dayTripMin: number; dayTripMax: number; anyBudget: number },
): GeneratedTour[] {
  const random = mulberry32(options.seed ?? 1)
  const isDayTrip = filters.duration === options.dayTripMax
  const anyDuration = filters.duration === 0
  const budget = anyDuration ? options.anyBudget : filters.duration
  const minimum = isDayTrip ? options.dayTripMin + 1 : anyDuration ? 0 : Math.round(budget * 0.5)
  const radius = budget <= 180 ? 8 : 15
  const bounds = walkBounds[filters.walk]
  const wanted = new Set(filters.interests.flatMap((interest) => interestCategories[interest]))

  const scored = pois.map((poi) => ({ poi, score: baseScore(poi, filters, options.season, random) }))
  const fits = (stops: Poi[]) => totalMinutes(buildTour(stops, filters.meal).tour)
  const walkTotal = (stops: Poi[]) => stops.reduce((sum, poi) => sum + walkKmOf(poi), 0)
  const hikeBounds = bounds !== null && bounds[0] >= 2 ? bounds : null

  const isAnchor = ({ poi }: { poi: Poi }) => {
    if (poi.category === 'Shopping & Genuss' && !wanted.has(poi.category)) return false
    if (hikeBounds) return poi.category === 'Wanderungen' && poi.hikeKm !== undefined && poi.hikeKm >= hikeBounds[0] && poi.hikeKm <= hikeBounds[1]
    if (poi.category === 'Wanderungen' && !wanted.has('Wanderungen')) return false
    if (wanted.size > 0 && !wanted.has(poi.category)) return false
    // Weite Anfahrten lohnen nur für Ziele mit Wikipedia-Eintrag.
    if (poi.distanceKm > 40 && poi.category !== 'Wanderungen' && !poi.wikipediaUrl) return false
    return poi.description !== '' || poi.category === 'Wanderungen' || poi.category === 'Shopping & Genuss'
  }
  // Tagesausflüge bevorzugen weiter entfernte Ziele, kürzere Ausflüge nahe gelegene.
  const distanceWeight = isDayTrip ? 1 / 15 : -1 / 15
  const anchors = scored.filter(isAnchor).sort((a, b) => (b.score + b.poi.distanceKm * distanceWeight) - (a.score + a.poi.distanceKm * distanceWeight)).slice(0, 200)
  const isChurch = (poi: Poi) => poi.category === 'Kirchen & Klöster'
  const activityMinutes = (tour: GeneratedTour) => tour.tour.legs.filter((leg) => leg.kind === 'station' || leg.kind === 'walk').reduce((sum, leg) => sum + leg.minutes, 0)

  const results: GeneratedTour[] = []
  const usedAnchors: Poi[] = []
  const usedStops = new Set<string>()
  const usedTitles = new Set<string>()
  for (const { poi: anchor } of anchors) {
    if (results.length >= filters.count) break
    if (usedStops.has(anchor.id)) continue
    if (usedAnchors.some((used) => airKm(used.lat, used.lon, anchor.lat, anchor.lon) < 12)) continue
    if (fits([anchor]) > budget) continue

    const stops = [anchor]
    const neighbors = scored.filter(({ poi }) => poi.id !== anchor.id && !usedStops.has(poi.id) && airKm(anchor.lat, anchor.lon, poi.lat, poi.lon) <= radius)
    while (neighbors.length && stops.length < MAX_STOPS) {
      neighbors.sort((a, b) => {
        const score = ({ poi, score: base }: typeof a) => base
          - airKm(anchor.lat, anchor.lon, poi.lat, poi.lon) / 3
          - stops.filter((stop) => stop.category === poi.category).length * 3
        return score(b) - score(a)
      })
      const { poi } = neighbors.shift()!
      if (poi.description === '' && poi.category !== 'Shopping & Genuss') continue
      if (poi.category === 'Wanderungen' && stops.some((stop) => stop.category === 'Wanderungen')) continue
      if (poi.category === 'Shopping & Genuss' && !wanted.has(poi.category)) continue
      if (poi.category === 'Shopping & Genuss' && stops.filter((stop) => stop.category === 'Shopping & Genuss').length >= 2) continue
      if (isChurch(poi) && stops.filter(isChurch).length >= MAX_CHURCHES) continue
      if (isPeak(poi) && stops.some(isPeak)) continue
      if (poi.category === 'Wanderungen' && !wanted.has('Wanderungen') && bounds === null) continue
      if (stops.some((stop) => stop.name.toLocaleLowerCase('de') === poi.name.toLocaleLowerCase('de')
        || airKm(stop.lat, stop.lon, poi.lat, poi.lon) > radius * 1.5)) continue
      const candidate = [...stops, poi]
      if (bounds !== null && walkTotal(candidate) > bounds[1]) continue
      if (fits(candidate) <= budget) stops.push(poi)
    }

    const walk = walkTotal(stops)
    if (bounds !== null && (walk < bounds[0] || walk > bounds[1])) continue
    const built = buildTour(stops, filters.meal)
    if (usedTitles.has(built.tour.title)) continue
    const minutes = totalMinutes(built.tour)
    if (minutes > budget || minutes < minimum) continue
    // Mindestens ein Drittel des Budgets soll aus Besichtigung statt Fahrt bestehen.
    if (activityMinutes(built) < budget / 3) continue
    results.push(built)
    usedAnchors.push(anchor)
    usedTitles.add(built.tour.title)
    stops.forEach((stop) => usedStops.add(stop.id))
  }
  return results
}
