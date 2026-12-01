import { describe, expect, it } from 'vitest'
import { filterPoi, loadPoi, type Poi } from './poi'

const base: Poi = {
  id: 'a', name: 'Burg Test', category: 'Burgen & Schlösser', place: 'Ort', lat: 49, lon: 10, distanceKm: 20,
  website: '', openingHours: '', description: 'Eine Burg', descriptionSource: 'osm', wikipediaUrl: '',
}
const items: Poi[] = [
  base,
  { ...base, id: 'b', name: 'Hofladen', category: 'Shopping & Genuss', distanceKm: 80, description: '', descriptionSource: null },
]
const all = { search: '', category: 'alle', maxDistanceKm: 100, onlyDescribed: false }

describe('Ortsdatenbank', () => {
  it('filters by distance, description, category and text', () => {
    expect(filterPoi(items, all)).toHaveLength(2)
    expect(filterPoi(items, { ...all, maxDistanceKm: 30 }).map((item) => item.id)).toEqual(['a'])
    expect(filterPoi(items, { ...all, onlyDescribed: true }).map((item) => item.id)).toEqual(['a'])
    expect(filterPoi(items, { ...all, category: 'Shopping & Genuss' }).map((item) => item.id)).toEqual(['b'])
    expect(filterPoi(items, { ...all, search: ' HOFLADEN ' }).map((item) => item.id)).toEqual(['b'])
  })

  it('ships generated data within 100 km that contains hikes and shopping', async () => {
    const data = await loadPoi()
    const categories = new Set(data.items.map((item) => item.category))
    expect(categories.has('Wanderungen')).toBe(true)
    expect(categories.has('Shopping & Genuss')).toBe(true)
    expect(data.items.every((item) => item.distanceKm <= 100)).toBe(true)
  })

  it('identifies the source of every description and links Wikipedia excerpts', async () => {
    const data = await loadPoi()
    for (const item of data.items) {
      if (!item.description) expect(item.descriptionSource).toBeNull()
      else if (item.descriptionSource === 'wikipedia') expect(item.wikipediaUrl).toMatch(/^https:\/\/de\.wikipedia\.org\/wiki\//)
      else expect(item.descriptionSource).toBe('osm')
    }
  })
})
