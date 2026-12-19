import data from './haldwani.json'
import type { Place } from './model'
export type Point = [number, number]
export type Leg = {
  path: Point[]
  metres: number
  seconds: number
  approach: number
}
export const points = data.points as Point[]
export const roads = data.lines as [number, number, number, string, number[]][]
export const areas = data.labels as [number, number, string][]
export const project = (lat: number, lon: number): Point => [
  (lon - 79.5) * 97250,
  (29.2 - lat) * 110860,
]
export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const inArea = ([x, y]: Point) =>
  x >= -5348 && x <= 6807 && y >= -7205 && y <= 8314
export function getData() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'Haldwani-ODbL.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
// Fictional destinations anchored to public road nodes. No residences or volunteer records.
export const sites: Record<Place, { point: Point; road: string }> = {
  centre: { point: [-477, 2664], road: 'Rampur Road' },
  seva: { point: [347, 633], road: 'Devalchor Road' },
  asha: { point: [2747, -1303], road: 'Bareilly Road' },
}
export const lengthLabel = (m: number) =>
  m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(2) + ' km'
type Edge = [number, number]
type Tree = { cost: Float64Array; next: Int32Array; target: number }
export type StopsMap = typeof sites
const trees = new Map<string, Tree>()
let reverse: Edge[][] | undefined
// Run Dijkstra once per destination on the reversed car graph. GPS fixes only
// need a projection onto a nearby reachable edge and a walk down the next array.
function tree(point: Point) {
  const key = point.join(',')
  const old = trees.get(key)
  if (old) return old
  if (!reverse) {
    const adj: Edge[][] = points.map(() => [])
    for (const [, speed, dir, , ids] of roads)
      if (speed)
        for (let i = 1; i < ids.length; i++) {
          const a = ids[i - 1],
            b = ids[i],
            t = (dist(points[a], points[b]) * 3.6) / speed
          if (dir >= 0) adj[b].push([a, t])
          if (dir <= 0) adj[a].push([b, t])
        }
    reverse = adj
  }
  const cost = new Float64Array(points.length).fill(Infinity),
    next = new Int32Array(points.length).fill(-1)
  const target = points.findIndex((p) => dist(p, point) === 0)
  if (target < 0) throw Error('Map and stop configuration do not match')
  const heap: Edge[] = [[target, 0]]
  cost[target] = 0
  while (heap.length) {
    const [id, total] = heap[0],
      last = heap.pop()!
    if (heap.length) {
      let i = 0
      while (2 * i + 1 < heap.length) {
        let k = i * 2 + 1
        if (k + 1 < heap.length && heap[k + 1][1] < heap[k][1]) k++
        if (heap[k][1] >= last[1]) break
        heap[i] = heap[k]
        i = k
      }
      heap[i] = last
    }
    if (cost[id] !== total) continue
    for (const [from, time] of reverse[id]) {
      const value = total + time
      if (value >= cost[from]) continue
      cost[from] = value
      next[from] = id
      let i = heap.length
      while (i > 0) {
        const parent = (i - 1) >> 1
        if (heap[parent][1] <= value) break
        heap[i] = heap[parent]
        i = parent
      }
      heap[i] = [from, value]
    }
  }
  const result = { cost, next, target }
  trees.set(key, result)
  return result
}
export function routeFrom(
  p: Point,
  site: Place,
  locations: StopsMap = sites,
): Leg | null {
  if (!inArea(p)) return null
  const { cost, next } = tree(locations[site].point)
  let nearest = 120,
    seconds = Infinity,
    start = -1,
    join: Point = p
  for (const [, speed, dir, , ids] of roads)
    if (speed)
      for (let i = 1; i < ids.length; i++) {
        const a = ids[i - 1],
          b = ids[i],
          u = points[a],
          v = points[b]
        if (
          p[0] < Math.min(u[0], v[0]) - nearest ||
          p[0] > Math.max(u[0], v[0]) + nearest ||
          p[1] < Math.min(u[1], v[1]) - nearest ||
          p[1] > Math.max(u[1], v[1]) + nearest
        )
          continue
        const x = v[0] - u[0],
          y = v[1] - u[1]
        const f = Math.min(
          1,
          Math.max(
            0,
            ((p[0] - u[0]) * x + (p[1] - u[1]) * y) / (x * x + y * y || 1),
          ),
        )
        const q: Point = [u[0] + x * f, u[1] + y * f],
          offset = dist(q, p)
        if (offset > nearest) continue
        for (const id of [a, b]) {
          if (
            (id === a && dir > 0 && f > 0) ||
            (id === b && dir < 0 && f < 1) ||
            !Number.isFinite(cost[id])
          )
            continue
          const time = (dist(q, points[id]) * 3.6) / speed + cost[id]
          if (offset < nearest || time < seconds) {
            nearest = offset
            start = id
            join = q
            seconds = time
          }
        }
      }
  if (start < 0) return null
  const path: Point[] = [join]
  let metres = nearest
  for (let i = start; i >= 0; i = next[i]) {
    metres += dist(path[path.length - 1], points[i])
    path.push(points[i])
  }
  return { path, metres, seconds: seconds + nearest / 1.2, approach: nearest }
}
