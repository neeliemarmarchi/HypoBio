import type { Animal } from './challenges'
import { poses, type Point } from './landmarks'

export type Layer = 'Muscles' | 'Bones'
type Pen = CanvasRenderingContext2D
const size = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

// Local coordinates make the same tapered marks work on any angled limb.
function align(c: Pen, a: Point, b: Point) {
  c.save()
  c.translate(...a)
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
  return size(a, b)
}

function bone(c: Pen, a: Point, b: Point, w: number) {
  const length = align(c, a, b)
  const joint = Math.min(w * 0.82, length * 0.35)
  c.beginPath()
  c.moveTo(0, -joint)
  c.quadraticCurveTo(length / 2, -w * 0.08, length, -joint)
  c.arc(length, 0, joint, -Math.PI / 2, Math.PI / 2)
  c.quadraticCurveTo(length / 2, w * 0.08, 0, joint)
  c.arc(0, 0, joint, Math.PI / 2, Math.PI * 1.5)
  c.closePath()
  const ivory = c.createLinearGradient(0, -joint, 0, joint)
  ivory.addColorStop(0, '#e7cc9c')
  ivory.addColorStop(0.34, '#fff8dd')
  ivory.addColorStop(1, '#d3b385')
  c.fillStyle = ivory
  c.lineWidth = Math.min(w * 0.25, 1.7)
  c.strokeStyle = '#594532'
  c.fill()
  c.stroke()
  c.restore()
}

function muscle(c: Pen, a: Point, b: Point, w: number) {
  const length = align(c, a, b)
  // Tendon ends and parallel curved fibres show the direction of pull.
  c.lineCap = 'round'
  c.strokeStyle = '#efdaab'
  c.lineWidth = w * 0.17
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(length, 0)
  c.stroke()
  const sinew = c.createLinearGradient(0, -w / 2, 0, w / 2)
  sinew.addColorStop(0, '#983f32')
  sinew.addColorStop(0.33, '#f59a69')
  sinew.addColorStop(0.64, '#cd5e41')
  sinew.addColorStop(1, '#662c28')
  c.fillStyle = sinew
  c.lineWidth = 1
  c.strokeStyle = '#753525'
  c.beginPath()
  c.moveTo(1, 0)
  c.bezierCurveTo(w * 0.25, -w * 0.79, length * 0.65, -w * 0.52, length - 1, 0)
  c.bezierCurveTo(length * 0.63, w * 0.56, w * 0.25, w * 0.75, 1, 0)
  c.fill()
  c.stroke()
  c.lineWidth = 0.66
  c.strokeStyle = '#ffdfa870'
  for (let i = -2; i <= 2; i++) {
    c.beginPath()
    c.moveTo(3, 0)
    c.bezierCurveTo(length * 0.25, w * i * 0.24, length * 0.56, w * i * 0.19, length - 3, 0)
    c.stroke()
  }
  c.restore()
}

function vertebrae(c: Pen, line: Point[], w: number, tail = false) {
  for (let j = 1; j < line.length; j++) {
    const length = align(c, line[j - 1], line[j])
    const n = Math.ceil(length / w)
    for (let i = 0; i < n; i++) {
      const r = tail ? w * (1 - (0.8 * (j - 1 + i / n)) / line.length) : w
      bone(c, [(length * i) / n, 0], [(length * (i + 1)) / n, 0], r * 0.75)
      if (!tail) {
        c.fillStyle = '#e7c999'
        c.beginPath()
        c.moveTo((length * i) / n, 0)
        c.lineTo((length * i) / n - r * 0.21, -r * 0.95)
        c.lineTo((length * (i + 0.8)) / n, 0)
        c.fill()
      }
    }
    c.restore()
  }
}

function torso(c: Pen, id: Animal['id'], layer: Layer) {
  const { ribs, spine, width: w, tail } = poses[id]
  if (ribs) {
    const [center, rx, ry, angle] = ribs
    c.save()
    c.translate(...center)
    c.rotate(angle)
    if (layer === 'Bones') {
      for (let i = -3; i <= 3; i++) {
        const x = i * rx * 0.215
        c.beginPath()
        c.moveTo(x, -ry * 0.75)
        c.bezierCurveTo(
          x - rx * 0.43,
          -ry * 0.37,
          x - rx * 0.25,
          ry * 0.9,
          x + rx * 0.12,
          ry * (0.78 - i * i * 0.05),
        )
        c.lineWidth = rx * 0.069
        c.strokeStyle = '#f7e4bd'
        c.stroke()
      }
    } else {
      // Overlapping sheets run from the upper trunk across the ribs.
      muscle(c, [-rx, ry * 0.38], [rx * 0.95, -ry * 0.5], ry * 1.13)
      muscle(c, [-rx * 0.66, ry * 0.65], [rx * 0.9, -ry * 0.36], ry * 0.84)
      muscle(c, [-rx * 0.18, ry * 0.86], [rx * 0.92, -ry * 0.24], ry * 0.62)
    }
    c.restore()
  }
  if (layer === 'Bones') {
    vertebrae(c, spine, w * 0.41)
    if (tail) vertebrae(c, tail, w * 0.26, true)
  } else {
    const end = spine.length - 1
    for (let i = 0; i < end; i += 2) muscle(c, spine[i], spine[Math.min(i + 2, end)], w * 0.86)
  }
}

export function drawAnatomy(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  id: Animal['id'],
  layer: Layer,
) {
  const { limbs, fingers, width: w } = poses[id]
  canvas.width = image.naturalWidth * 2
  canvas.height = image.naturalHeight * 2
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.drawImage(image, 0, 0)
  // Keep the outline and pose of the naturalist illustration visible.
  c.globalCompositeOperation = 'source-atop'
  const shade = c.createLinearGradient(0, 0, image.naturalWidth, 0)
  shade.addColorStop(0, '#0a292a98')
  shade.addColorStop(0.66, '#0a292abb')
  shade.addColorStop(0.92, '#0a292a30')
  c.fillStyle = shade
  c.fillRect(0, 0, image.naturalWidth, image.naturalHeight)
  if (id === 'squirrel') {
    c.fillStyle = '#65ceba56'
    c.fill(
      new Path2D(
        'M269 62 Q304 209 151 280 L295 214 L437 142 Z M394 318 Q485 203 610 187 L468 145 L340 213 Z',
      ),
    )
  }
  if (fingers)
    for (const line of fingers) {
      for (let j = 1; j < line.length; j++)
        bone(c, line[j - 1], line[j], layer === 'Bones' ? 5 - j * 0.59 : 2.4)
    }
  for (const [index, limb] of limbs.entries()) {
    if (index === limbs.length / 2) torso(c, id, layer)
    c.save()
    if (index < limbs.length / 2) c.globalAlpha = 0.57
    const smallArm = id === 'kangaroo' && index % 2 === 1
    const thickness = smallArm ? w * 0.43 : w
    for (let j = 1; j < limb.length; j++) {
      const a = limb[j - 1],
        b = limb[j]
      if (layer === 'Bones') {
        bone(c, a, b, thickness * [0, 0.37, 0.29, 0.23, 0.17][j])
      } else {
        const width = Math.min(size(a, b) * 0.83, thickness * [0, 1.24, 0.65, 0.32, 0.21][j])
        muscle(c, a, b, width)
        if (j === 1) {
          const length = align(c, a, b)
          muscle(c, [0, width * 0.31], [length, width * 0.14], width * 0.61)
          c.restore()
        }
      }
    }
    c.restore()
  }
}
