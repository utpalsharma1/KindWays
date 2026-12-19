import { points, roads, areas, type Point } from './roads'
type Frame = { width: number; height: number; scale: number; centre: Point }
export function screen(
  { width, height, scale, centre }: Frame,
  p: Point,
): Point {
  return [
    width / 2 + (p[0] - centre[0]) * scale,
    height / 2 + (p[1] - centre[1]) * scale,
  ]
}
let index:
  | {
      k: number
      ids: number[]
      name: string
      x: number
      y: number
      right: number
      bottom: number
    }[]
  | undefined
export function draw(canvas: HTMLCanvasElement, f: Frame) {
  const {
    width: w,
    height: h,
    scale: s,
    centre: [cx, cy],
  } = f
  const d = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(w * d)
  canvas.height = Math.round(h * d)
  const c = canvas.getContext('2d')!
  if (!c) return
  c.scale(d, d)
  c.fillStyle = '#edeae4'
  c.fillRect(0, 0, w, h)
  if (!index)
    index = roads
      .map(([k, , , name, ids]) => {
        let x = Infinity,
          y = Infinity,
          right = -Infinity,
          bottom = -Infinity
        for (const id of ids) {
          const [a, b] = points[id]
          x = Math.min(a, x)
          right = Math.max(a, right)
          y = Math.min(b, y)
          bottom = Math.max(b, bottom)
        }
        return { k, ids, name, x, y, right, bottom }
      })
      .sort((a, b) => a.k - b.k)
  const lines = index.filter(
    (l) =>
      l.x < cx + (w / 2 + 30) / s &&
      l.y < cy + (h / 2 + 30) / s &&
      l.right > cx - (w / 2 + 30) / s &&
      l.bottom > cy - (h / 2 + 30) / s,
  )
  c.lineJoin = c.lineCap = 'round'
  for (const pass of [0, 1]) {
    for (const k of [-4, -3, -2, -1, 1, 2, 3, 4]) {
      if (pass && k < 0) continue
      if (k === 1 && s < 0.052) continue
      c.beginPath()
      for (const l of lines) {
        if (l.k !== k) continue
        let first = true
        for (const id of l.ids) {
          const [x, y] = points[id],
            u = (x - cx) * s + w / 2,
            v = (y - cy) * s + h / 2
          if (first) c.moveTo(u, v)
          else c.lineTo(u, v)
          first = false
        }
      }
      if (k <= -3) {
        c.fillStyle = k === -4 ? '#c9e4c2' : '#e4dfe4'
        c.fill()
        continue
      }
      const size = Math.min(2.4, Math.max(0.32, Math.pow(s * 4, 0.58)))
      c.strokeStyle =
        k === -1
          ? '#a4dbe6'
          : k === -2
            ? '#bbadb0'
            : !pass
              ? '#dad6cf'
              : k === 4
                ? '#ffdf9e'
                : '#fffefa'
      c.lineWidth =
        k < 0
          ? k === -2
            ? 2
            : Math.max(2, 6 * size)
          : [0, 2.1, 3.5, 5.5, 7][k] * size +
            (pass ? 0 : Math.min(2, size * 1.8))
      c.setLineDash(k === -2 ? [4, 4] : [])
      c.stroke()
    }
  }
  const boxes: number[][] = []
  function label(x: number, y: number, text: string, big: boolean, angle = 0) {
    const len = (text.length * (big ? 7 : 6)) / 2
    if (
      x < len ||
      x > w - len ||
      y < 19 ||
      y > h - 25 ||
      boxes.some(
        ([a, b, l]) => Math.abs(a - x) < len + l + 18 && Math.abs(b - y) < 36,
      )
    )
      return
    boxes.push([x, y, len])
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.font = big ? 'bold 12px Arial' : '600 11px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 3
    c.strokeStyle = '#fffdf6ef'
    c.strokeText(text, 0, 0)
    c.fillStyle = big ? '#67636c' : '#797066'
    c.fillText(text, 0, 0)
    c.restore()
  }
  for (const [x, y, name] of areas) {
    const p = screen(f, [x, y])
    label(...p, name.toUpperCase(), true)
  }
  const used = new Set()
  for (const l of lines) {
    if (!l.name || used.has(l.name) || s < 0.05) continue
    for (let i = 1; i < l.ids.length; i++) {
      const [x, y] = screen(f, points[l.ids[i]]),
        [a, b] = screen(f, points[l.ids[i - 1]])
      if (
        x < 45 ||
        x > w - 45 ||
        y < 45 ||
        y > h - 45 ||
        Math.hypot(x - a, y - b) < 3
      )
        continue
      const angle = Math.atan((y - b) / (x - a))
      if (Math.abs(angle) > 1.3) continue
      const old = boxes.length
      label(x, y, l.name, false, angle)
      if (boxes.length > old) {
        used.add(l.name)
        break
      }
    }
  }
}
