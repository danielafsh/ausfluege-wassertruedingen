export interface PersonalState {
  favorites: string[]
  visited: string[]
  ratings: Record<string, number>
  avoidVisited: boolean
}

export const personalStateKey = 'wassertruedingen-touren-v1'
export const defaultPersonalState: PersonalState = {
  favorites: [],
  visited: [],
  ratings: {},
  avoidVisited: false,
}

export function loadPersonalState(): PersonalState {
  if (typeof localStorage === 'undefined') return defaultPersonalState
  try {
    const value = localStorage.getItem(personalStateKey)
    return value ? { ...defaultPersonalState, ...JSON.parse(value) } : defaultPersonalState
  } catch {
    return defaultPersonalState
  }
}

export function savePersonalState(state: PersonalState): void {
  if (typeof localStorage !== 'undefined') localStorage.setItem(personalStateKey, JSON.stringify(state))
}
