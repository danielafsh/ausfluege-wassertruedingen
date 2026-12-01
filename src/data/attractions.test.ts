import { describe, expect, it } from 'vitest'
import { attractions, filterAttractions } from './attractions'
import { preparedTours } from './tours'

describe('Sehenswürdigkeiten', () => {
  it('finds the abbey by place name regardless of case', () => {
    expect(filterAttractions(attractions, '  NERESHEIM ', 'alle').map((item) => item.id)).toContain('abtei-neresheim')
  })

  it('combines the category and text filters', () => {
    expect(filterAttractions(attractions, 'Neresheim', 'Museen')).toEqual([])
    expect(filterAttractions(attractions, 'Neresheim', 'Kirchen & Klöster').map((item) => item.id)).toEqual(['abtei-neresheim'])
  })

  it('finds researched city and regional attractions', () => {
    expect(filterAttractions(attractions, 'Augsburg', 'alle').map((item) => item.id)).toContain('augsburg-fuggerei')
    expect(filterAttractions(attractions, 'Ingolstadt', 'Museen').map((item) => item.id)).toContain('ingolstadt-schloss')
    expect(filterAttractions(attractions, 'Bopfingen', 'alle').map((item) => item.id)).toContain('schloss-baldern')
  })

  it('keeps linked prepared tours resolvable', () => {
    for (const attraction of attractions) {
      if (attraction.tourId) {
        expect(preparedTours.some((tour) => tour.id === attraction.tourId)).toBe(true)
      }
    }
  })
})
