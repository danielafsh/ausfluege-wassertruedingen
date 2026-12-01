import { airKm } from './data/generator'
import type { Destination } from './types'

export interface StationPhoto {
  url: string
  source: string
  title: string
  author: string
  license: string
  licenseUrl: string
}

interface WikipediaPage {
  coordinates?: { lat: number; lon: number }[]
  pageimage?: string
  pageprops?: { wikibase_item?: string }
}

interface WikimediaImageInfo {
  thumburl?: string
  descriptionurl?: string
  mime?: string
  extmetadata?: Record<string, { value?: string }>
}

interface WikidataResponse {
  entities?: Record<string, { claims?: Record<string, { mainsnak?: { datavalue?: { value?: string } } }[]> }>
}

async function getJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(`Wikimedia: HTTP ${response.status}`)
  const data = await response.json() as T & { error?: { info?: string } }
  if (data.error) throw new Error(data.error.info || 'Wikimedia-API-Fehler')
  return data
}

function apiUrl(host: string, params: Record<string, string>): URL {
  const url = new URL(`https://${host}/w/api.php`)
  url.search = new URLSearchParams({ format: 'json', origin: '*', ...params }).toString()
  return url
}

function textFromHtml(html: string): string {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? ''
}

function httpsUrl(value: string, hostname: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === hostname
  } catch {
    return false
  }
}

export async function loadStationPhotos(sources: string[], coordinates: Destination['coordinates'], signal?: AbortSignal): Promise<StationPhoto[]> {
  const wikipedia = sources.find((source) => {
    try {
      const url = new URL(source)
      return url.protocol === 'https:' && url.hostname === 'de.wikipedia.org' && url.pathname.startsWith('/wiki/')
    } catch {
      return false
    }
  })
  if (!wikipedia) return []

  const title = decodeURIComponent(new URL(wikipedia).pathname.slice('/wiki/'.length)).replaceAll('_', ' ')
  const wiki = await getJson<{ query?: { pages?: WikipediaPage[] } }>(apiUrl('de.wikipedia.org', {
    action: 'query', formatversion: '2', prop: 'coordinates|pageimages|pageprops',
    piprop: 'name', redirects: '1', titles: title,
  }), signal)
  if (!Array.isArray(wiki.query?.pages)) throw new Error('Ungültige Wikipedia-Antwort')
  const page = wiki.query?.pages?.[0]
  const location = page?.coordinates?.[0]
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lon)
    || airKm(coordinates[0], coordinates[1], location.lat, location.lon) > 1) return []

  const filenames = page.pageimage ? [page.pageimage.replaceAll('_', ' ')] : []
  const entity = page.pageprops?.wikibase_item
  if (entity && /^Q\d+$/.test(entity)) {
    const data = await getJson<WikidataResponse>(
      apiUrl('www.wikidata.org', { action: 'wbgetentities', props: 'claims', ids: entity }), signal,
    )
    if (!data.entities?.[entity]) throw new Error('Ungültige Wikidata-Antwort')
    const claims = data.entities?.[entity]?.claims
    for (const claim of claims?.P18 ?? []) {
      const filename = claim.mainsnak?.datavalue?.value
      if (typeof filename === 'string') filenames.push(filename)
    }
    const category = claims?.P373?.[0]?.mainsnak?.datavalue?.value
    if (typeof category === 'string' && category) {
      const members = await getJson<{ query?: { categorymembers?: { title?: string }[] } }>(apiUrl('commons.wikimedia.org', {
        action: 'query', formatversion: '2', list: 'categorymembers', cmtitle: `Category:${category}`, cmtype: 'file', cmlimit: '20',
      }), signal)
      if (!Array.isArray(members.query?.categorymembers)) throw new Error('Ungültige Commons-Kategorieantwort')
      for (const member of members.query?.categorymembers ?? []) {
        if (member.title && /^File:.*\.jpe?g$/i.test(member.title) && !/wappen|coat of arms/i.test(member.title)) {
          filenames.push(member.title.slice('File:'.length))
        }
      }
    }
  }
  const unique = [...new Set(filenames.map((name) => name.replaceAll('_', ' ')))].slice(0, 20)
  if (!unique.length) return []
  const commons = await getJson<{ query?: { pages?: { title?: string; imageinfo?: WikimediaImageInfo[] }[] } }>(
    apiUrl('commons.wikimedia.org', {
      action: 'query', formatversion: '2', prop: 'imageinfo', iiprop: 'url|extmetadata|mime',
      iiurlwidth: '600', titles: unique.map((name) => `File:${name}`).join('|'),
    }), signal,
  )
  if (!Array.isArray(commons.query?.pages)) throw new Error('Ungültige Commons-Bildantwort')

  return (commons.query?.pages ?? []).flatMap((file) => {
    const info = file.imageinfo?.[0]
    const metadata = info?.extmetadata
    const license = metadata?.LicenseShortName?.value ?? ''
    const licenseUrl = metadata?.LicenseUrl?.value ?? ''
    const author = textFromHtml(metadata?.Attribution?.value || metadata?.Artist?.value || '')
    const url = info?.thumburl ?? ''
    const source = info?.descriptionurl ?? ''
    if (!file.title || info?.mime !== 'image/jpeg' || !author || metadata?.Restrictions?.value || !/^CC (?:BY|BY-SA) [234]\.0$/i.test(license)
      || !httpsUrl(licenseUrl, 'creativecommons.org') || (!httpsUrl(url, 'upload.wikimedia.org') && !httpsUrl(url, 'thumb.wikimedia.org'))
      || !httpsUrl(source, 'commons.wikimedia.org')) return []
    return [{ url, source, title: file.title.replace(/^File:/, ''), author, license, licenseUrl }]
  }).slice(0, 3)
}
