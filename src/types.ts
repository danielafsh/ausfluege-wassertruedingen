export type Interest =
  | 'historische-altstaedte'
  | 'schoene-kleinstaedte'
  | 'natur'
  | 'seen-fluesse'
  | 'burgen'
  | 'schloesser-gaerten'
  | 'kultur-museen'
  | 'aussichtspunkte'
  | 'besondere-sehenswuerdigkeiten'
  | 'wandern'
  | 'shopping'

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter'
export type Quality = 'verifiziert' | 'geschaetzt' | 'unvollstaendig'

export interface Destination {
  id: string
  name: string
  place: string
  region: string
  description: string
  descriptionSource?: 'osm' | 'wikipedia' | null
  wikipediaUrl?: string
  coordinates: [number, number]
  interests: Interest[]
  seasons: Season[]
  visitMinutes: number
  walkKm: number | null
  openingNote: string
  sights: string[]
  imageUrl?: string
  sources: string[]
  quality: Quality
}

export interface TourLeg {
  kind: 'departure' | 'drive' | 'station' | 'walk' | 'buffer' | 'meal' | 'arrival'
  title: string
  minutes: number
  walkingMinutes?: number
  destinationId?: string
  note?: string
  plannedDriveTime?: boolean
  source?: string
}

export interface Tour {
  id: string
  title: string
  description: string
  interests: Interest[]
  seasons: Season[]
  difficulty: 'leicht' | 'mittel' | 'anspruchsvoll'
  destinationIds: string[]
  legs: TourLeg[]
  quality: Quality
  quietScore: number
  dayTrip?: boolean
}
