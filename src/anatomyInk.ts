// Shared drawing primitives, in native illustration coordinates. Each caller supplies
// the endpoints and proportions for that species and pose.
import type { Point } from './landmarks'

export type Pen = CanvasRenderingContext2D
type Paint = string | CanvasGradient
export const edge = '#50392c'
export const tendon = '#cee6df'
export const cartilage = '#79ded2'
export const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]

export function align(c: Pen, a: Point, b: Point) {
  c.save()
  c.translate(...a)
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

export function wash(c: Pen, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export const ivory = (c: Pen, y: number, end: number) =>
  wash(c, y, end, '#c79f72', '#ffedca', '#fff9de', '#e9c99b', '#b48357')

export function shape(c: Pen, d: string, fill: Paint, width = 0.8, stroke = edge) {
  const p = new Path2D(d)
  c.fillStyle = fill
  c.fill(p, 'evenodd')
  if (width > 0) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke(p)
  }
}
export function stroke(c: Pen, d: string, color: Paint, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(new Path2D(d))
}
export function oval(c: Pen, x: number, y: number, rx: number, ry: number, color: Paint, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
}

// A gently curved shaft, flared ends, a narrow highlight and articular margins.
export function bone(c: Pen, a: Point, b: Point, w: number, bow = 0) {
  const l = align(c, a, b)
  const r = Math.min(w, l * 0.27)
  const d = `M0 -0.95 C${l * 0.18} -0.58 ${l * 0.37} ${bow - 0.22} ${l * 0.63} ${bow - 0.4}
    Q${l * 0.84} ${bow * 0.5 - 0.42} ${l} -0.84
    C${l + r} -0.97 ${l + r} 0.7 ${l} 0.83
    C${l * 0.68} ${bow + 0.16} ${l * 0.29} ${bow + 0.54} 0 0.96
    C${-r} 1 ${-r * 1.14} -0.78 0 -0.95Z`
  // Stretch the path, preserving the outline weight at different magnifications.
  const path = new Path2D()
  path.addPath(new Path2D(d), { a: 1, d: r })
  c.fillStyle = ivory(c, r * (-1.1 + bow * 0.6), r * (1.05 + bow * 0.6))
  c.fill(path)
  c.strokeStyle = edge
  c.lineWidth = Math.min(0.9, r * 0.23)
  c.stroke(path)
  if (r > 1.4) {
    oval(c, 0, -r * 0.35, 0.53 * r, 0.35 * r, '#fff6d9')
    oval(c, l, 0.27 * r, 0.38 * r, 0.42 * r, '#ad80579c')
  }
  c.restore()
}

// Vary width and attachment along the muscle, keeping the distal tendon thin.
// Fibres follow the belly and converge toward the tendon.
export function bundle(c: Pen, a: Point, b: Point, width: number, bend = 0, end = 1, fan = 0) {
  const length = align(c, a, b)
  const l = length * end
  const w = Math.min(width, l * 1.3)
  const y = bend * w
  if (end < 1) {
    const path = `M${l * 0.53} ${y * 0.65} Q${l} 0 ${length} 0`
    stroke(c, path, '#354849', Math.max(1.5, w * 0.24))
    stroke(c, path, tendon, Math.max(1, w * 0.17))
    stroke(c, path, '#ffffff85', Math.max(0.45, w * 0.065))
  }
  const strand = (i: number) =>
    `M0 ${i * w * fan} C${l * 0.22} ${y + i * w * 0.81} ${l * 0.6} ${y + i * w * 0.56} ${l} ${i * w * 0.048}`
  const path =
    strand(-1) +
    ` L${l} ${w * 0.048} C${l * 0.6} ${y + w * 0.56} ${l * 0.22} ${y + w * 0.81} 0 ${w * fan}Z`
  shape(
    c,
    path,
    wash(
      c,
      y * 0.68 - w * 0.56,
      y * 0.68 + w * 0.56,
      '#69232a',
      '#c24439',
      '#f48a68',
      '#ba3b31',
      '#6d2025',
    ),
    Math.min(0.72, w * 0.06),
    '#541f23',
  )
  const n = Math.max(3, Math.min(40, Math.round(w / 1.12)))
  for (let j = 1; j < n; j++) {
    stroke(c, strand((2 * j) / n - 1), j % 2 ? '#ffe6bd64' : '#8a222759', j % 2 ? 0.52 : 0.4)
  }
  stroke(c, strand(-0.92), '#ffe5bbad', Math.min(1.1, w * 0.05))
  if (end < 1 || fan) {
    shape(c, `M${l} ${-w * 0.066} L${l * 0.54} ${y * 0.72} L${l} ${w * 0.066}Z`, '#f3dfbdac', 0)
  }
  c.restore()
}
