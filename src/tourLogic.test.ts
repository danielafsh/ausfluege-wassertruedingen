import { afterEach, describe, expect, it, vi } from 'vitest'
import { preparedTours } from './data/tours'
import { ANY_DURATION, DAY_TRIP_MAX_MINUTES, defaultFilters, effectiveLegMinutes, generateTours, googleMapsUrl, totalMinutes, tourEmailUrl, tourPageUrl, tourShareText, walkDistance, walkMinutes, withMeal } from './tourLogic'
import { destinations } from './data/destinations'
import { favoritesKey, importPersonalData, loadAllPersonalData, loadFavorites, loadMemories, memoriesKey, PersonalDataRollbackError, saveFavorites, saveMemories } from './storage'

describe('tour logic', () => {
  it('offers Oettingen within a two-hour budget', () => {
    const tours = generateTours(preparedTours, { ...defaultFilters, duration:120, walk:'egal', meal:'none', count:5 }, destinations)
    expect(tours.some((tour) => tour.id === 'oettingen-zweistunden')).toBe(true)
  })

  it('treats walk egal as any walking distance', () => {
    const result = generateTours(preparedTours, { ...defaultFilters, duration:360, walk:'egal', count:5 }, destinations)
    expect(result.length).toBeGreaterThan(0)
  })
  it('offers at least three choices at the five-hour default', () => {
    const tours = generateTours(preparedTours, { ...defaultFilters, duration:300, meal:'none', count:5 }, destinations)
    expect(tours.length).toBeGreaterThanOrEqual(3)
  })
  it('calculates a maximum of 300 minutes for a five-hour filter', () => {
    const tour = preparedTours.find((item) => item.id === 'wolframs-merkendorf')!
    expect(totalMinutes(tour)).toBeLessThanOrEqual(300)
  })

  it('adds a 25 percent buffer to optimistic drive estimates', () => {
    expect(effectiveLegMinutes({ kind:'drive', title:'Testfahrt', minutes:20 })).toBe(25)
  })

  it('uses the same 15-minute planned estimate for direct Oettingen drives', () => {
    const short = preparedTours.find((tour) => tour.id === 'oettingen-zweistunden')!
    const longer = preparedTours.find((tour) => tour.id === 'oettingen-wassertruedingen')!
    const onward = preparedTours.find((tour) => tour.id === 'oettingen-wemding')!
    for (const tour of [short, longer]) {
      expect(tour.legs.filter((leg) => leg.kind === 'drive').map(effectiveLegMinutes)).toEqual([15, 15])
    }
    expect(effectiveLegMinutes(onward.legs.find((leg) => leg.title === 'Fahrt nach Oettingen')!)).toBe(15)
  })

  it('includes the Limeseum as a timed stop before Dinkelsbühl', () => {
    const tour = preparedTours.find((item) => item.id === 'limeseum-dinkelsbuehl')!
    expect(tour.destinationIds).toEqual(['limeseum', 'dinkelsbuehl'])
    expect(tour.legs.filter((leg) => leg.kind === 'drive').map(effectiveLegMinutes)).toEqual([15, 20, 25])
    expect(tour.legs.some((leg) => leg.kind === 'station' && leg.destinationId === 'limeseum')).toBe(true)
    expect(tour.legs.some((leg) => leg.kind === 'walk' && leg.destinationId === 'limeseum' && leg.minutes === 47)).toBe(true)
    expect(walkDistance(tour, destinations)).toBeCloseTo(6.1)
    expect(totalMinutes(tour)).toBe(247)
    expect(generateTours([tour], { ...defaultFilters, duration:300, meal:'none' }, destinations)).toHaveLength(1)
    expect(generateTours([tour], { ...defaultFilters, duration:300, meal:'restaurant' }, destinations)).toHaveLength(0)
  })

  it('calculates the sum of all legs', () => {
    const tour = preparedTours[0]
    expect(totalMinutes(tour)).toBe(tour.legs.reduce((sum, leg) => sum + effectiveLegMinutes(leg), 0))
  })

  it('adds meal time before the return drive without changing the base tour or its buffer', () => {
    const base = preparedTours.find((tour) => tour.id === 'oettingen-zweistunden')!
    const noMeal = withMeal(base, 'none')
    const cafe = withMeal(base, 'cafe')
    const restaurant = withMeal(base, 'restaurant')
    const either = withMeal(base, 'either')
    expect(totalMinutes(cafe) - totalMinutes(noMeal)).toBe(45)
    expect(totalMinutes(restaurant) - totalMinutes(noMeal)).toBe(60)
    expect(totalMinutes(either) - totalMinutes(noMeal)).toBe(60)
    expect(base.legs.some((leg) => leg.kind === 'meal')).toBe(false)
    expect(restaurant.legs.filter((leg) => leg.kind === 'buffer')).toEqual(base.legs.filter((leg) => leg.kind === 'buffer'))
    const mealIndex = restaurant.legs.findIndex((leg) => leg.kind === 'meal')
    expect(restaurant.legs[mealIndex + 1].kind).toBe('drive')
  })

  it('applies the time limit after adding the selected meal', () => {
    const base = preparedTours.find((tour) => tour.id === 'oettingen-zweistunden')!
    const filters = { ...defaultFilters, duration: 120, walk: 'egal' as const }
    expect(generateTours([base], { ...filters, meal: 'none' }, destinations)).toHaveLength(1)
    expect(generateTours([base], { ...filters, meal: 'restaurant' }, destinations)).toHaveLength(0)
    const restaurant = generateTours([base], { ...filters, duration: 180, meal: 'restaurant' }, destinations)
    expect(restaurant).toHaveLength(1)
    expect(totalMinutes(restaurant[0])).toBe(140)
    expect(restaurant[0].legs.some((leg) => leg.kind === 'meal')).toBe(true)
  })

  it('calculates walk distance from destination data', () => {
    const tour = preparedTours.find((item) => item.id === 'oettingen-wemding')!
    expect(walkDistance(tour, destinations)).toBe(4)
  })

  it('includes the walks in the Hesselberg and Dennenlohe visit times', () => {
    const tour = preparedTours.find((item) => item.id === 'hesselberg-dennenlohe')!
    const visits = tour.legs.filter((leg) => leg.kind === 'walk')
    expect(visits.map(({ destinationId, minutes, walkingMinutes }) => ({ destinationId, minutes, walkingMinutes }))).toEqual([
      { destinationId:'hesselberg', minutes:120, walkingMinutes:60 },
      { destinationId:'dennenlohe', minutes:120, walkingMinutes:45 },
    ])
    expect(visits.every((visit) => visit.note?.includes('Darin enthalten'))).toBe(true)
    expect(walkMinutes(tour)).toBe(105)
    expect(walkDistance(tour, destinations)).toBeNull()
    expect(totalMinutes(tour)).toBe(355)
    expect(totalMinutes(withMeal(tour, 'restaurant'))).toBe(415)
    expect(generateTours([tour], { ...defaultFilters, duration:360, meal:'none' }, destinations)).toHaveLength(1)
    expect(generateTours([tour], { ...defaultFilters, duration:360, meal:'restaurant' }, destinations)).toHaveLength(0)
  })

  it('counts the Oettingen walk within the short city visit', () => {
    const tour = preparedTours.find((item) => item.id === 'oettingen-zweistunden')!
    expect(tour.legs.filter((leg) => leg.destinationId === 'oettingen')).toHaveLength(1)
    expect(walkMinutes(tour)).toBe(20)
    expect(totalMinutes(tour)).toBe(80)
  })

  it('returns only tours within the budget', () => {
    const tours = generateTours(preparedTours, { ...defaultFilters, duration: 300, count: 5 })
    expect(tours.length).toBeGreaterThan(0)
    expect(tours.every((tour) => totalMinutes(tour) <= 300)).toBe(true)
  })

  it('does not filter by duration when set to any', () => {
    const tours = [60, 360, 700].map((minutes) => ({
      ...preparedTours[0], id: String(minutes), legs: [{ kind:'station' as const, title:'Test', minutes }],
    }))
    const result = generateTours(tours, { ...defaultFilters, duration: ANY_DURATION, count:5 })
    expect(result.map((tour) => tour.id).sort()).toEqual(['360', '60', '700'])
  })

  it('limits day trips to more than six and at most ten hours', () => {
    const tours = [360, 361, 600, 601].map((minutes) => ({
      ...preparedTours[0], id: String(minutes), legs: [{ kind:'station' as const, title:'Test', minutes }],
    }))
    const filters = { ...defaultFilters, duration: DAY_TRIP_MAX_MINUTES, count:5 as const }
    expect(generateTours(tours, filters).map((tour) => tour.id).sort()).toEqual(['361', '600'])
    expect(generateTours(tours, { ...filters, duration:360 }).map((tour) => tour.id)).toEqual(['360'])
  })

  it('applies both day-trip boundaries after adding meal time', () => {
    const tours = [300, 301, 540, 541].map((minutes) => ({
      ...preparedTours[0], id: String(minutes), legs: [{ kind:'station' as const, title:'Test', minutes }],
    }))
    const filters = { ...defaultFilters, duration: DAY_TRIP_MAX_MINUTES, meal:'restaurant' as const, count:5 as const }
    const result = generateTours(tours, filters)
    expect(result.map((tour) => tour.id).sort()).toEqual(['301', '540'])
    expect(result.map(totalMinutes).sort((a, b) => a - b)).toEqual([361, 600])
  })

  it('offers the researched city day trips with and without a restaurant', () => {
    for (const meal of ['none', 'restaurant'] as const) {
      const result = generateTours(preparedTours, { ...defaultFilters, duration:DAY_TRIP_MAX_MINUTES, meal }, destinations)
      expect(result.map((tour) => tour.id)).toEqual(expect.arrayContaining(['augsburg-tagesausflug', 'ingolstadt-tagesausflug']))
      expect(result.every((tour) => totalMinutes(tour) > 360 && totalMinutes(tour) <= 600)).toBe(true)
    }
    const augsburg = preparedTours.find((tour) => tour.id === 'augsburg-tagesausflug')!
    const ingolstadt = preparedTours.find((tour) => tour.id === 'ingolstadt-tagesausflug')!
    expect(walkDistance(augsburg, destinations)).toBe(8.3)
    expect(walkDistance(ingolstadt, destinations)).toBe(3.4)
    expect(walkMinutes(augsburg)).toBe(120)
    expect(walkMinutes(ingolstadt)).toBe(61)
  })

  it('creates a Google Maps round-trip URL with coordinates in station order', () => {
    expect(googleMapsUrl([[49.0392, 10.5984], [49.00469, 10.58487], [49.10537, 10.5915], [49.0392, 10.5984]]))
      .toBe('https://www.google.com/maps/dir/49.0392,10.5984/49.00469,10.58487/49.10537,10.5915/49.0392,10.5984')
  })

  it('does not create an incomplete or invalid Google Maps route', () => {
    const home: [number, number] = [49.0392, 10.5984]
    expect(googleMapsUrl([home, undefined, home])).toBeNull()
    expect(googleMapsUrl([home, [NaN, 10], home])).toBeNull()
    expect(googleMapsUrl([home, [91, 10], home])).toBeNull()
    expect(googleMapsUrl([home, [49, 181], home])).toBeNull()
    expect(googleMapsUrl([home])).toBeNull()
  })

  it('shares the selected tour and its map link without a localhost URL', () => {
    const map = 'https://www.google.com/maps/dir/49,10/48,11/49,10'
    const url = tourPageUrl('gen_abc_123', 'restaurant')
    const text = tourShareText('Rundtour', 'Beschreibung', '2 Std.', ['10:00 – Start', '11:00 – Ziel'], map, url)
    expect(text).toBe(`Rundtour\nBeschreibung\nGesamtdauer: 2 Std. (geschätzt)\nAblauf:\n10:00 – Start\n11:00 – Ziel\nGoogle Maps: ${map}\nTour direkt öffnen: ${url}`)
    expect(text).not.toContain('localhost')
    expect(tourPageUrl('prepared tour', 'none')).toBe('https://danielafsh.github.io/ausfluege-wassertruedingen/tour/prepared%20tour?meal=none')
  })

  it('encodes the tour-specific email subject and the complete route text', () => {
    const text = 'Tour & Ziele\nGoogle Maps: https://maps.example/?a=1&b=2'
    const url = new URL(tourEmailUrl('Storchenturm & Schloss Bechhofen', text))
    expect(url.searchParams.get('subject')).toBe('Ausflugstour: Storchenturm & Schloss Bechhofen')
    expect(url.searchParams.get('body')).toBe(text)
  })
})

describe('personal storage', () => {
  afterEach(() => vi.unstubAllGlobals())

  function mockStorage(initial: Record<string, string> = {}) {
    const values = new Map(Object.entries(initial))
    const getItem = vi.fn((key: string) => values.get(key) ?? null)
    const setItem = vi.fn((key: string, value: string) => { values.set(key, value) })
    const removeItem = vi.fn((key: string) => { values.delete(key) })
    vi.stubGlobal('localStorage', { getItem, setItem, removeItem })
    return { values, getItem, setItem, removeItem }
  }

  it('reads and saves favorites and memories independently', () => {
    const { getItem, values } = mockStorage()
    saveFavorites(['tour'])
    saveMemories({ visited: ['visit'], ratings: { visit: 4 }, avoidVisited: false })
    expect(loadFavorites()).toEqual(['tour'])
    expect(getItem.mock.calls.map(([key]) => key)).toEqual([favoritesKey])
    expect(loadMemories()).toEqual({ visited: ['visit'], ratings: { visit: 4 }, avoidVisited: false })
    expect(JSON.parse(values.get(memoriesKey)!)).not.toHaveProperty('favorites')
    saveFavorites([])
    expect(values.has(favoritesKey)).toBe(false)
  })

  it('restores existing favorites if an import cannot write memories', () => {
    const { values, setItem } = mockStorage({
      [favoritesKey]: JSON.stringify(['existing']),
      [memoriesKey]: JSON.stringify({ visited: ['old'], ratings: {}, avoidVisited: false }),
    })
    setItem.mockImplementation((key, value) => {
      if (key === memoriesKey) throw new Error('blocked')
      values.set(key, value)
    })
    expect(() => importPersonalData({ favorites: ['replacement'], visited: ['new'] })).toThrow('blocked')
    expect(JSON.parse(values.get(favoritesKey)!)).toEqual(['existing'])
    expect(JSON.parse(values.get(memoriesKey)!).visited).toEqual(['old'])
  })

  it('reports when restoring data after a failed import also fails', () => {
    const originalFavorites = JSON.stringify(['existing'])
    const { values, setItem } = mockStorage({ [favoritesKey]: originalFavorites })
    setItem.mockImplementation((key, value) => {
      if (key === memoriesKey || (key === favoritesKey && value === originalFavorites)) throw new Error('blocked')
      values.set(key, value)
    })
    expect(() => importPersonalData({ favorites: ['replacement'], visited: ['new'] })).toThrow(PersonalDataRollbackError)
  })

  it('exports current data and imports partial files without dropping other entries', () => {
    mockStorage({
      [favoritesKey]: JSON.stringify(['old']),
      [memoriesKey]: JSON.stringify({ visited: ['visit'], ratings: { visit: 2 }, avoidVisited: false }),
    })
    expect(loadAllPersonalData()).toEqual({ favorites: ['old'], visited: ['visit'], ratings: { visit: 2 }, avoidVisited: false })
    expect(importPersonalData({ favorites: ['new'] })).toEqual({ favorites: ['new'], visited: ['visit'], ratings: { visit: 2 }, avoidVisited: false })
    expect(loadAllPersonalData().favorites).toEqual(['new'])
    expect(() => importPersonalData({ favorites: null })).toThrow('Ungültige persönliche Daten')
  })

  it('reports read failures instead of replacing existing data with defaults', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') } })
    expect(() => loadFavorites()).toThrow('blocked')
  })
})
