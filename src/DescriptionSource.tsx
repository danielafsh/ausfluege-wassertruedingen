import type { Poi } from './data/poi'

export function DescriptionSource({ source, wikipediaUrl }: { source?: Poi['descriptionSource']; wikipediaUrl?: string }) {
  if (source === 'wikipedia' && wikipediaUrl) {
    return <p className="text-source">Textauszug aus <a href={wikipediaUrl} target="_blank" rel="noreferrer">Wikipedia</a>
      {' '}(<a href={`${wikipediaUrl}?action=history`} target="_blank" rel="noreferrer">Autorinnen und Autoren</a>),
      {' '}<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
  }
  if (source === 'osm') {
    return <p className="text-source">Beschreibung: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap-Mitwirkende</a>.</p>
  }
  return null
}
