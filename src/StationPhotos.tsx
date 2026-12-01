import { useEffect, useState } from 'react'
import type { Destination } from './types'
import { loadStationPhotos, type StationPhoto } from './wikimedia'

export function StationPhotos({ point }: { point: Destination }) {
  const sources = point.sources.join('\n')
  const [lat, lon] = point.coordinates
  const lookup = `${lat},${lon}\n${sources}`
  const [state, setState] = useState<{ lookup: string; status: 'ready' | 'error'; photos: StationPhoto[] } | null>(null)

  useEffect(() => {
    let active = true
    loadStationPhotos(sources.split('\n'), [lat, lon]).then(
      (photos) => { if (active) setState({ lookup, status: 'ready', photos }) },
      () => { if (active) setState({ lookup, status: 'error', photos: [] }) },
    )
    return () => { active = false }
  }, [sources, lat, lon, lookup])

  if (!state || state.lookup !== lookup) return <p className="station-note">Fotos werden geladen …</p>
  if (state.status === 'error') return <p className="station-note">Fotos konnten nicht geladen werden. Bitte später erneut versuchen.</p>
  if (!state.photos.length) return <p className="station-note">Keine passenden, frei lizenzierten Fotos gefunden.</p>
  return <div className="station-photos">{state.photos.map((photo) => <Photo key={photo.source} photo={photo} name={point.name} />)}</div>
}

function Photo({ photo, name }: { photo: StationPhoto; name: string }) {
  const [failed, setFailed] = useState(false)
  return <figure>
    {failed ? <p className="station-note">Foto konnte nicht geladen werden.</p> : <a href={photo.source} target="_blank" rel="noreferrer"><img src={photo.url} alt={`${name}: ${photo.title}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /></a>}
    <figcaption><a href={photo.source} target="_blank" rel="noreferrer">{photo.title}</a> · {photo.author} · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> · verkleinert</figcaption>
  </figure>
}
