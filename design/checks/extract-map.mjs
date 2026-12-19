// Convert a single Overpass JSON response to a local street network. See MAP.md.
import { readFileSync, writeFileSync } from 'node:fs'
const { elements, osm3s } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const points = [],
  lines = [],
  labels = [],
  ids = new Map()
const within = ({ lon, lat }) =>
  lon >= 79.445 && lon <= 79.57 && lat >= 29.125 && lat <= 29.265
const xy = ({ lon, lat }) => [
  Math.round((lon - 79.5) * 97250),
  Math.round((29.2 - lat) * 110860),
]
const speed = {
  motorway: 42,
  trunk: 32,
  primary: 27,
  secondary: 24,
  tertiary: 21,
  unclassified: 17,
  residential: 14,
  living_street: 9,
  service: 9,
  road: 12,
}
for (const { type, tags: t, nodes, geometry, ...p } of elements) {
  if (type === 'node' && t.name && within(p))
    labels.push([...xy(p), t['name:en'] || t.name])
  if (type !== 'way' || !geometry?.length || !nodes?.length) continue
  const h = t.highway?.replace('_link', '')
  const klass = h
    ? speed[h] >= 27
      ? 4
      : speed[h] >= 21
        ? 3
        : speed[h] >= 14
          ? 2
          : 1
    : t.waterway
      ? -1
      : t.railway
        ? -2
        : t.landuse === 'industrial'
          ? -3
          : -4
  const access = t.motorcar || t.motor_vehicle || t.vehicle || t.access
  const dir =
    t['oneway:motor_vehicle'] ||
    t.oneway ||
    (t.junction === 'roundabout' || h === 'motorway' ? 'yes' : 'no')
  const blocked =
    !h ||
    t.area === 'yes' ||
    (access && !['yes', 'permissive', 'designated'].includes(access)) ||
    ['driveway', 'parking_aisle', 'emergency_access'].includes(t.service) ||
    !['yes', '1', 'true', 'no', '0', 'false', '-1'].includes(dir) ||
    t.construction
  const kph = blocked ? 0 : Math.min(speed[h] || 10, parseInt(t.maxspeed) || 90)
  let path = []
  const flush = () => {
    if (path.length > 1)
      lines.push([
        klass,
        kph,
        ['yes', '1', 'true'].includes(dir) ? 1 : dir === '-1' ? -1 : 0,
        klass >= 3 ? t['name:en'] || t.name || '' : '',
        path,
      ])
    path = []
  }
  geometry.forEach((p, i) => {
    if (!p || !within(p)) return flush()
    let id = ids.get(nodes[i])
    if (id === undefined) {
      id = points.length
      points.push(xy(p))
      ids.set(nodes[i], id)
    }
    path.push(id)
  })
  flush()
}
const map = {
  source:
    '© OpenStreetMap contributors • ODbL 1.0 • https://www.openstreetmap.org/copyright',
  asOf: osm3s.timestamp_osm_base,
  origin: [29.2, 79.5],
  points,
  lines,
  labels,
}
if (lines.length < 1000) throw Error('Incomplete streets')
writeFileSync('haldwani.json', JSON.stringify(map))
console.log(
  points.length,
  lines.length,
  labels.length,
  JSON.stringify(map).length,
)
