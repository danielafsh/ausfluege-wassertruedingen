import { describe, expect, it } from 'vitest'
import { buildTour, generateRuntimeTours, stopIdsOf } from './generator'
import { loadPoi } from './poi'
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
    expect(totalMinutes(buildTour(stops).tour)).toBe(totalMinutes(first.tour))
  })
})
