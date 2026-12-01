import { describe, expect, it } from 'vitest'
import { airKm, buildTour, generateRuntimeTours, stopIdsOf } from './generator'
import { loadPoi, type Poi } from './poi'
import { DAY_TRIP_MAX_MINUTES, DAY_TRIP_MINUTES, defaultFilters, totalMinutes, walkDistance, type Filters } from '../tourLogic'

const options = { season: 'sommer' as const, seed: 7, dayTripMin: DAY_TRIP_MINUTES, dayTripMax: DAY_TRIP_MAX_MINUTES, anyBudget: 300 }
const run = async (filters: Partial<Filters>) => generateRuntimeTours((await loadPoi()).items, { ...defaultFilters, count: 5, ...filters }, options)

describe('Tourgenerator', () => {
  it('stays within the time budget including meal time', async () => {
    for (const [duration, meal] of [[120, 'none'], [240, 'restaurant'], [360, 'restaurant']] as const) {
      const tours = await run({ duration, meal })
      expect(tours.length).toBeGreaterThan(0)
      for (const { tour } of tours) expect(totalMinutes(tour)).toBeLessThanOrEqual(duration)
    }
  })

  it('creates day trips between six and ten hours', async () => {
    const tours = await run({ duration: DAY_TRIP_MAX_MINUTES })
    expect(tours.length).toBeGreaterThan(0)
    for (const { tour } of tours) {
      expect(totalMinutes(tour)).toBeGreaterThan(DAY_TRIP_MINUTES)
      expect(totalMinutes(tour)).toBeLessThanOrEqual(DAY_TRIP_MAX_MINUTES)
    }
  })

  it('honours hiking and shopping interests', async () => {
    const hikes = await run({ duration: 300, interests: ['wandern'] })
    expect(hikes.length).toBeGreaterThan(0)
    expect(hikes.every(({ destinations }) => destinations.some((item) => item.sights[0]?.startsWith('Wanderung')))).toBe(true)
    const shopping = await run({ duration: 300, interests: ['shopping'] })
    expect(shopping.length).toBeGreaterThan(0)
  })

  it('respects the walking distance range', async () => {
    const tours = await run({ duration: 360, walk: '5-8' })
    expect(tours.length).toBeGreaterThan(0)
    for (const { tour, destinations } of tours) {
      const km = walkDistance(tour, destinations) ?? 0
      expect(km).toBeGreaterThanOrEqual(5)
      expect(km).toBeLessThanOrEqual(8)
    }
  })

  it('rebuilds the same tour from its id', async () => {
    const [first] = await run({ duration: 240 })
    const items = (await loadPoi()).items
    const stops = stopIdsOf(first.tour.id).map((id) => items.find((item) => item.id === id)!)
    expect(buildTour(stops).tour.id).toBe(first.tour.id)
    expect(buildTour(stops).tour.title).toBe(first.tour.title)
    expect(totalMinutes(buildTour(stops).tour)).toBe(totalMinutes(first.tour))
  })

  it('creates distinct titles and avoids sharing stops between nearby suggestions', async () => {
    const tours = await run({ duration: 300 })
    expect(tours.length).toBeGreaterThanOrEqual(3)
    expect(new Set(tours.map(({ tour }) => tour.title)).size).toBe(tours.length)
    const allIds = tours.flatMap(({ tour }) => tour.destinationIds)
    expect(new Set(allIds).size).toBe(allIds.length)
    const items = (await loadPoi()).items
    for (const { tour } of tours) {
      const stops = tour.destinationIds.map((id) => items.find((item) => item.id === id)!)
      expect(tour.description).toContain(stops[0].name)
      for (const a of stops) for (const b of stops) {
        expect(airKm(a.lat, a.lon, b.lat, b.lon)).toBeLessThanOrEqual(22.5)
      }
    }
  })

  it('does not fill a nature tour with several nearby peaks', () => {
    const base: Poi = {
      id: 'a', name: 'Sonnenberg', category: 'Natur & Aussicht', place: '', lat: 49.04, lon: 10.60, distanceKm: 1,
      website: '', openingHours: '', description: 'Ein Berg.', descriptionSource: 'osm', wikipediaUrl: '',
    }
    const pois: Poi[] = [
      base,
      { ...base, id: 'b', name: 'Morgenberg', lon: 10.61 },
      { ...base, id: 'c', name: 'Abendberg', lon: 10.62 },
      { ...base, id: 'd', name: 'Quelle', lon: 10.63, description: 'Eine Quelle.' },
      { ...base, id: 'e', name: 'Museum', lon: 10.64, category: 'Museen', description: 'Ein Museum.' },
      { ...base, id: 'f', name: 'Schloss', lon: 10.65, category: 'Burgen & Schlösser', description: 'Ein Schloss.' },
    ]
    const tours = generateRuntimeTours(pois, { ...defaultFilters, interests: ['natur'], count: 1 }, options)
    expect(tours).toHaveLength(1)
    expect(tours[0].tour.destinationIds.filter((id) => ['a', 'b', 'c'].includes(id))).toHaveLength(1)
    expect(tours[0].tour.destinationIds.length).toBeGreaterThan(1)
  })
})
