import type { Interest, Season, Tour } from './types'

export interface Filters {
  duration: number
  season: Season | 'auto'
  interests: Interest[]
  walk: 'egal' | 'bis-2' | '2-5' | '5-8' | '8-12'
  meal: 'cafe' | 'restaurant' | 'either' | 'none'
  count: 1 | 3 | 5
}

export const DAY_TRIP_MINUTES = 360
export const DAY_TRIP_MAX_MINUTES = 600
export const ANY_DURATION = 0
export const ANY_BUDGET_MINUTES = 300

export const defaultFilters: Filters = {
  duration: ANY_DURATION,
  season: 'auto',
  interests: [],
  walk: 'egal',
  meal: 'none',
  count: 3,
}

export function totalMinutes(tour: Tour): number {
  return tour.legs.reduce((sum, leg) => sum + effectiveLegMinutes(leg), 0)
}

export function effectiveLegMinutes(leg: Tour['legs'][number]): number {
  if (leg.kind !== 'drive' || leg.plannedDriveTime) return leg.minutes

  // Fahrzeiten sind für diese geschätzten, vorbereiteten Etappen absichtlich
  // konservativ: 25 Prozent zusätzlich plus Aufrundung auf fünf Minuten.
  return Math.ceil((leg.minutes * 1.25) / 5) * 5
}

export function withMeal(tour: Tour, meal: Filters['meal']): Tour {
  if (meal === 'none') return tour

  const options = {
    cafe: { title: 'Zeit für einen Cafébesuch', minutes: 45 },
    restaurant: { title: 'Zeit für einen Restaurantbesuch', minutes: 60 },
    either: { title: 'Zeit für Café oder Restaurant', minutes: 60 },
  }
  const lastDrive = tour.legs.findLastIndex((leg) => leg.kind === 'drive')
  const insertionIndex = lastDrive === -1
    ? tour.legs.findIndex((leg) => leg.kind === 'arrival')
    : lastDrive
  const mealLeg: Tour['legs'][number] = {
    kind: 'meal',
    ...options[meal],
    note: 'Nur Zeit eingeplant: Lokal, Öffnungszeiten und eventuell nötige zusätzliche Fahrt bitte selbst prüfen.',
  }
  const legs = [...tour.legs]
  legs.splice(insertionIndex === -1 ? legs.length : insertionIndex, 0, mealLeg)
  return { ...tour, legs }
}

export function walkMinutes(tour: Tour): number {
  return tour.legs.filter((leg) => leg.kind === 'walk').reduce((sum, leg) => sum + (leg.walkingMinutes ?? leg.minutes), 0)
}

export function walkDistance(tour: Tour, destinations: { id: string; walkKm: number | null }[]): number | null {
  return tour.destinationIds.reduce<number | null>((sum, id) => {
    const destination = destinations.find((item) => item.id === id)
    if (sum === null || destination?.walkKm == null) return null
    return sum + destination.walkKm
  }, 0)
}

export function currentSeason(date = new Date()): Season {
  const month = date.getMonth()
  if (month >= 2 && month <= 4) return 'fruehling'
  if (month >= 5 && month <= 7) return 'sommer'
  if (month >= 8 && month <= 10) return 'herbst'
  return 'winter'
}

export function generateTours(
  tours: Tour[],
  filters: Filters,
  destinationData: { id: string; walkKm: number | null }[] = [],
): Tour[] {
  const season = filters.season === 'auto' ? currentSeason() : filters.season
  const walkBounds: Record<Filters['walk'], [number, number] | null> = {
    egal: null,
    'bis-2': [0, 2],
    '2-5': [2, 5],
    '5-8': [5, 8],
    '8-12': [8, 12],
  }

  const scored = tours.map((baseTour) => {
    const tour = withMeal(baseTour, filters.meal)
    const duration = totalMinutes(tour)
    const estimatedWalk = walkDistance(tour, destinationData)
    const interestMatches = filters.interests.length
      ? tour.interests.filter((interest) => filters.interests.includes(interest)).length / filters.interests.length
      : 0.5
    const seasonMatch = tour.seasons.includes(season) ? 1 : 0
    const selectedWalkBounds = walkBounds[filters.walk]
    const walkMatch = selectedWalkBounds === null
      || (estimatedWalk !== null && estimatedWalk >= selectedWalkBounds[0] && estimatedWalk <= selectedWalkBounds[1])
      ? 1
      : 0.35
    const budgetMatch = filters.duration === ANY_DURATION || duration <= filters.duration ? 1 : 0
    const dayTripBonus = filters.duration === DAY_TRIP_MAX_MINUTES && tour.dayTrip ? 10 : 0
    const score = interestMatches * 40 + seasonMatch * 25 + walkMatch * 15 + budgetMatch * 20 + tour.quietScore + dayTripBonus
    return { tour, score }
  })

  return scored
    .filter(({ tour }) => (filters.duration === ANY_DURATION || totalMinutes(tour) <= filters.duration)
      && (filters.duration !== DAY_TRIP_MAX_MINUTES || totalMinutes(tour) > DAY_TRIP_MINUTES))
    .sort((a, b) => b.score - a.score)
    .slice(0, filters.count)
    .map(({ tour }) => tour)
}

export function isValidCoordinates(coordinates: readonly [number, number] | undefined): coordinates is readonly [number, number] {
  return Array.isArray(coordinates) && coordinates.length === 2
    && Number.isFinite(coordinates[0]) && coordinates[0] >= -90 && coordinates[0] <= 90
    && Number.isFinite(coordinates[1]) && coordinates[1] >= -180 && coordinates[1] <= 180
}

export function googleMapsUrl(stops: (readonly [number, number] | undefined)[]): string | null {
  if (stops.length < 2 || !stops.every(isValidCoordinates)) return null
  return `https://www.google.com/maps/dir/${stops.map((stop) => `${stop[0]},${stop[1]}`).join('/')}`
}

export function tourPageUrl(tourId: string, meal: Filters['meal']): string {
  return `https://danielafsh.github.io/ausfluege-wassertruedingen/tour/${encodeURIComponent(tourId)}?meal=${meal}`
}

export function tourShareText(title: string, description: string, duration: string, timeline: string[], mapsUrl: string, pageUrl: string): string {
  return [title, description, `Gesamtdauer: ${duration} (geschätzt)`, 'Ablauf:', ...timeline, `Google Maps: ${mapsUrl}`, `Tour direkt öffnen: ${pageUrl}`].join('\n')
}

export function tourEmailUrl(title: string, text: string): string {
  return `mailto:?subject=${encodeURIComponent(`Ausflugstour: ${title}`)}&body=${encodeURIComponent(text)}`
}
