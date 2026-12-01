import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Destination } from './types'
import { loadStationPhotos, type StationPhoto } from './wikimedia'

export function StationPhotos({ point }: { point: Destination }) {
  const [enabled, setEnabled] = useState(false)
  return <div>
    <p className="station-note">Beim Laden der Fotos kann sich dein Browser mit Wikipedia, Wikidata und Wikimedia Commons verbinden. Dabei werden unter anderem deine IP-Adresse und der gesuchte Artikel übertragen. Du kannst die Fotos jederzeit ausblenden. <Link to="/datenschutz">Mehr zum Datenschutz</Link>.</p>
    <button className="button secondary" type="button" onClick={() => setEnabled(!enabled)}>{enabled ? 'Fotos ausblenden und Einwilligung widerrufen' : 'Ich stimme zu und lade die Fotos'}</button>
    {enabled && <PhotoResults point={point} />}
  </div>
}

function PhotoResults({ point }: { point: Destination }) {
  const sources = point.sources.join('\n')
  const [lat, lon] = point.coordinates
  const lookup = `${lat},${lon}\n${sources}`
  const [state, setState] = useState<{ lookup: string; status: 'ready' | 'error'; photos: StationPhoto[] } | null>(null)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    loadStationPhotos(sources.split('\n'), [lat, lon], controller.signal).then(
      (photos) => { if (active) setState({ lookup, status: 'ready', photos }) },
      () => { if (active) setState({ lookup, status: 'error', photos: [] }) },
    )
    return () => { active = false; controller.abort() }
  }, [sources, lat, lon, lookup])

  if (!state || state.lookup !== lookup) return <p className="station-note">Fotos werden geladen …</p>
  if (state.status === 'error') return <p className="station-note">Fotos konnten nicht geladen werden. Bitte später erneut versuchen.</p>
  if (!state.photos.length) return <p className="station-note">Keine passenden, frei lizenzierten Fotos gefunden.</p>
  return <div className="station-photos">{state.photos.map((photo) => <Photo key={photo.source} photo={photo} name={point.name} />)}</div>
}

function Photo({ photo, name }: { photo: StationPhoto; name: string }) {
  const [failed, setFailed] = useState(false)
  return <figure>
    {failed ? <p className="station-note">Foto konnte nicht geladen werden.</p> : <a href={photo.source} target="_blank" rel="noreferrer"><img src={photo.url} alt={`${name}: ${photo.title}`} loading="lazy" crossOrigin="anonymous" referrerPolicy="no-referrer" onError={() => setFailed(true)} /></a>}
    <figcaption><a href={photo.source} target="_blank" rel="noreferrer">{photo.title}</a> · {photo.author} · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> · verkleinert</figcaption>
  </figure>
}
