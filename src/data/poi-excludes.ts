import type { Poi } from './poi'

// Hier lassen sich Ziele aus der Ortsdatenbank und den Tourenvorschlägen ausblenden.
// Ein Ziel wird ausgeblendet, wenn seine ID in excludedIds steht
// oder sein Name zu einem der Muster in excludedNamePatterns passt.

export const excludedIds: string[] = [
  // 'osm-w170189535', // Beispiel: Oettinger Brauerei
]

export const excludedNamePatterns: RegExp[] = [
  // Brauereien sind meist nicht besichtigbar (Brauereimuseen bleiben erhalten).
  /brauerei(?!museum)/i,
  /bräu\b/i,
]

export function isExcluded(poi: Pick<Poi, 'id' | 'name'>): boolean {
  return excludedIds.includes(poi.id) || excludedNamePatterns.some((pattern) => pattern.test(poi.name))
}
