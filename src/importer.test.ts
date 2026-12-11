// @vitest-environment jsdom
import { zipSync, strToU8 } from 'fflate'
import { describe, expect, it, vi } from 'vitest'
vi.mock('./db', () => ({ listActivities: async () => [], saveActivity: async () => {} }))
import { guessSport, parseGpx, parseKml, parseKmz, parseSlopes, toActivity } from './importer'

const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Jasna</name><type>Skiing</type><trkseg>
<trkpt lat="48.95" lon="19.58"><ele>1500</ele><time>2026-02-01T09:00:00Z</time></trkpt>
<trkpt lat="48.951" lon="19.58"><ele>1480</ele><time>2026-02-01T09:00:10Z</time></trkpt>
<trkpt lat="48.952" lon="19.58"><time>bad</time></trkpt></trkseg></trk></gpx>`

const kml = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><name>Snowboard day</name><Placemark><gx:Track>
<when>2026-02-01T09:00:00Z</when><when>2026-02-01T09:00:10Z</when>
<gx:coord>19.58 48.95 1500</gx:coord><gx:coord>19.58 48.951 1480</gx:coord></gx:Track></Placemark></Document></kml>`

describe('importer', () => {
  it('parses GPX and skips points without valid time', () => {
    const p = parseGpx(gpx)
    expect(p.points).toHaveLength(2)
    expect(p.points[0]).toMatchObject({ lat: 48.95, lon: 19.58, alt: 1500 })
    expect(guessSport(p.hint)).toBe('ski')
  })
  it('parses gx:Track KML and KMZ', () => {
    expect(parseKml(kml).points).toHaveLength(2)
    const kmz = zipSync({ 'doc.kml': strToU8(kml) })
    const p = parseKmz(kmz)
    expect(p.points[1].alt).toBe(1480)
    expect(guessSport(p.hint)).toBe('snowboard')
  })
  it('builds an activity, rejects too-short input, picks explicit sport', () => {
    expect(toActivity(parseGpx(gpx), 'auto').sport).toBe('ski')
    expect(toActivity(parseGpx(gpx), 'bike').sport).toBe('bike')
    expect(() => toActivity({ points: [], hint: '' }, 'auto')).toThrow()
  })
  it('rejects non-XML', () => expect(() => parseGpx('not xml')).toThrow())
})

describe('Slopes backup', () => {
  const rows = Array.from({ length: 12 }, (_, i) => `${1581147540 + i * 3},${47.3 + i * 0.0005},12.78,${1900 - i * 20},300,${i < 3 ? -1 : 8},5,5`).join('\n')
  const meta = `<?xml version="1.0"?><Activity locationName="Test Resort" equipment="2"><actions>
    <Action type="Lift" start="2020-02-08 08:39:00 +0100" end="2020-02-08 08:39:09 +0100"/>
    <Action type="Run" start="2020-02-08 08:39:09 +0100" end="2020-02-08 08:39:33 +0100"/></actions></Activity>`
  const zip = () => zipSync({ 'GPS.csv': strToU8(rows), 'RawGPS.csv': strToU8(rows), 'Metadata.xml': strToU8(meta) })

  it('reads points, place, sport and Slopes run/lift boundaries', () => {
    const p = parseSlopes(zip())
    expect(p.points).toHaveLength(12)
    expect(p.points[0].t).toBe(1581147540000)
    expect(p.points[0].speed).toBeNull() // -1 means unknown
    expect(p.place).toBe('Test Resort')
    expect(p.sport).toBe('snowboard')
    const a = toActivity(p, 'auto')
    expect(a.sport).toBe('snowboard')
    expect(a.place).toBe('Test Resort')
    expect(a.stats.segments.map((s) => s.kind)).toEqual(['lift', 'run'])
    expect(a.stats.segments[1].vertical).toBeGreaterThan(50)
  })
  it('explicit sport overrides file', () => expect(toActivity(parseSlopes(zip()), 'ski').sport).toBe('ski'))
  it('rejects zip without GPS data', () => expect(() => parseSlopes(zipSync({ 'x.txt': strToU8('a') }))).toThrow())
})
