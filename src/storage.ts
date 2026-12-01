export interface PersonalState {
  favorites: string[]
  visited: string[]
  ratings: Record<string, number>
  avoidVisited: boolean
}

export type Memories = Pick<PersonalState, 'visited' | 'ratings' | 'avoidVisited'>
export class PersonalDataRollbackError extends Error {}
export const favoritesKey = 'wassertruedingen-touren-v1-favorites-v2'
export const memoriesKey = 'wassertruedingen-touren-v1-memories-v2'
export const defaultPersonalState: PersonalState = {
  favorites: [],
  visited: [],
  ratings: {},
  avoidVisited: false,
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function parseState(value: unknown, base: PersonalState = defaultPersonalState): PersonalState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Ungültige persönliche Daten')
  const data = Object.fromEntries(Object.entries(value))
  const favorites = 'favorites' in data ? data.favorites : base.favorites
  const visited = 'visited' in data ? data.visited : base.visited
  const ratings: unknown = 'ratings' in data ? data.ratings : base.ratings
  const avoidVisited = 'avoidVisited' in data ? data.avoidVisited : base.avoidVisited
  if (!strings(favorites) || !strings(visited) || !ratings || typeof ratings !== 'object' || Array.isArray(ratings)
    || !Object.values(ratings).every((rating) => typeof rating === 'number' && Number.isFinite(rating))
    || typeof avoidVisited !== 'boolean') throw new Error('Ungültige persönliche Daten')
  return { favorites, visited, ratings: Object.fromEntries(Object.entries(ratings)), avoidVisited }
}

function storage(): Storage {
  if (typeof localStorage === 'undefined') throw new Error('Browserspeicher nicht verfügbar')
  return localStorage
}

export function loadFavorites(): string[] {
  const value = storage().getItem(favoritesKey)
  if (!value) return []
  const parsed: unknown = JSON.parse(value)
  if (!strings(parsed)) throw new Error('Ungültige Favoriten')
  return parsed
}

export function loadMemories(): Memories {
  const value = storage().getItem(memoriesKey)
  const { visited, ratings, avoidVisited } = value ? parseState(JSON.parse(value)) : defaultPersonalState
  return { visited, ratings, avoidVisited }
}

export function saveFavorites(favorites: string[]): void {
  if (favorites.length) storage().setItem(favoritesKey, JSON.stringify(favorites))
  else storage().removeItem(favoritesKey)
}

export function saveMemories(memories: Memories): void {
  if (memories.visited.length || Object.keys(memories.ratings).length || memories.avoidVisited) {
    storage().setItem(memoriesKey, JSON.stringify({ visited: memories.visited, ratings: memories.ratings, avoidVisited: memories.avoidVisited }))
  } else {
    storage().removeItem(memoriesKey)
  }
}

export function loadAllPersonalData(): PersonalState {
  const favorites = loadFavorites()
  const memories = loadMemories()
  return { favorites, ...memories }
}

function saveAllPersonalData(state: PersonalState): void {
  const store = storage()
  const previous = new Map([
    [favoritesKey, store.getItem(favoritesKey)],
    [memoriesKey, store.getItem(memoriesKey)],
  ])
  const changed: string[] = []
  try {
    saveFavorites(state.favorites)
    changed.push(favoritesKey)
    saveMemories(state)
    changed.push(memoriesKey)
  } catch (error) {
    try {
      for (const key of changed.reverse()) {
        const value = previous.get(key)
        if (value === null) store.removeItem(key)
        else if (value !== undefined) store.setItem(key, value)
      }
    } catch (rollbackError) {
      throw new PersonalDataRollbackError('Persönliche Daten konnten nicht vollständig wiederhergestellt werden.', { cause: rollbackError })
    }
    throw error
  }
}

export function importPersonalData(value: unknown): PersonalState {
  const current = loadAllPersonalData()
  const imported = parseState(value, current)
  saveAllPersonalData(imported)
  return imported
}
