import { isExcluded } from './poi-excludes'

export interface Poi {
  id: string
  name: string
  category: string
  place: string
  lat: number
  lon: number
  distanceKm: number
  website: string
  openingHours: string
  description: string
  descriptionSource: 'osm' | 'wikipedia' | null
  wikipediaUrl: string
  hikeKm?: number
}

export interface PoiData {
  generatedAt: string
  source: string
  items: Poi[]
}

export interface PoiFilters {
  search: string
  category: string
  maxDistanceKm: number
  onlyDescribed: boolean
}

export const loadPoi = async (): Promise<PoiData> => {
  const data = (await import('./poi.generated.json')).default as PoiData
  return { ...data, items: data.items.filter((item) => !isExcluded(item)) }
}

export function filterPoi(items: Poi[], filters: PoiFilters): Poi[] {
  const term = filters.search.trim().toLocaleLowerCase('de')
  return items.filter((item) =>
    (filters.category === 'alle' || item.category === filters.category)
    && item.distanceKm <= filters.maxDistanceKm
    && (!filters.onlyDescribed || item.description !== '')
    && [item.name, item.place, item.description].some((value) => value.toLocaleLowerCase('de').includes(term)),
  )
}
