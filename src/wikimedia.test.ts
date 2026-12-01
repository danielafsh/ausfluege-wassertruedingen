import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadStationPhotos } from './wikimedia'

const source = 'https://de.wikipedia.org/wiki/Testort'
const response = (data: object) => ({ ok: true, json: async () => data })
const claim = (value: string) => ({ mainsnak: { datavalue: { value } } })
const image = (name: string, license: string) => ({
  title: `File:${name}.jpg`,
  imageinfo: [{
    mime: 'image/jpeg',
    thumburl: `https://upload.wikimedia.org/${name}.jpg`,
    descriptionurl: `https://commons.wikimedia.org/wiki/File:${name}.jpg`,
    extmetadata: {
      Artist: { value: 'Fotograf' },
      LicenseShortName: { value: license },
      LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' },
    },
  }],
})

afterEach(() => vi.unstubAllGlobals())

describe('Wikimedia station photos', () => {
  it('does not use a general article without matching coordinates', async () => {
    const fetch = vi.fn().mockResolvedValue(response({ query: { pages: [{ pageimage: 'Limes.jpg' }] } }))
    vi.stubGlobal('fetch', fetch)
    expect(await loadStationPhotos([source], [49, 10])).toEqual([])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('selects up to three licensed photos from the matching article and category', async () => {
    vi.stubGlobal('DOMParser', class {
      parseFromString(text: string) { return { body: { textContent: text } } }
    })
    const fetch = vi.fn()
      .mockResolvedValueOnce(response({ query: { pages: [{ coordinates: [{ lat: 49, lon: 10 }], pageimage: 'a.jpg', pageprops: { wikibase_item: 'Q42' } }] } }))
      .mockResolvedValueOnce(response({ entities: { Q42: { claims: { P18: [claim('a.jpg')], P373: [claim('Testort')] } } } }))
      .mockResolvedValueOnce(response({ query: { categorymembers: ['b', 'c', 'd'].map((name) => ({ title: `File:${name}.jpg` })) } }))
      .mockResolvedValueOnce(response({ query: { pages: [image('a', 'CC BY 4.0'), image('b', 'unbekannt'), image('c', 'CC BY 4.0'), image('d', 'CC BY-SA 3.0')] } }))
    vi.stubGlobal('fetch', fetch)
    const photos = await loadStationPhotos([source], [49, 10])
    expect(photos.map((photo) => photo.title)).toEqual(['a.jpg', 'c.jpg', 'd.jpg'])
    expect(photos[0]).toMatchObject({ author: 'Fotograf', license: 'CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:a.jpg' })
  })

  it('reports failed requests rather than treating them as missing photos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))
    await expect(loadStationPhotos([source], [49, 10])).rejects.toThrow('HTTP 503')
  })

  it('aborts the photo lookup without starting later requests', async () => {
    const fetch = vi.fn((_url: URL, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('aborted')))
    }))
    vi.stubGlobal('fetch', fetch)
    const controller = new AbortController()
    const result = loadStationPhotos([source], [49, 10], controller.signal)
    controller.abort()
    await expect(result).rejects.toThrow('aborted')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][1]).toMatchObject({ signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  })
})
