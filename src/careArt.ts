import { assetUrl } from './assets'
import { roundedBox } from './canvas'
import { drawAnatomy } from './anatomyArt'
import { poses, type Point } from './landmarks'
import type { CareCase, Focus } from './careCases'

type Pen = CanvasRenderingContext2D
const mint = '#baf4cf'
const gold = '#ffbe75'
const deep = '#112e2e'
const paper = '#fffbe8'
const tau = Math.PI * 2
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (n: number) => (1 - Math.cos(Math.PI * clamp(n))) / 2

function circle(c: Pen, x: number, y: number, r: number, color: string, width = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
function box(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  roundedBox(c, x, y, w, h, r)
  c.fill()
}
function line(c: Pen, color: string, width: number, ...path: Point[]) {
  c.beginPath()
  c.moveTo(...path[0])
  for (const pt of path.slice(1)) c.lineTo(...pt)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

// Animated field report on a phone. The signal travels from the observation to the clinic.
function report(c: Pen, t: number, x: number, y: number) {
  c.save()
  c.setLineDash([5, 12])
  c.lineDashOffset = -t * 200
  line(c, mint, 3, [x, y], [646, 195])
  c.restore()
  c.translate(667, 200 + (1 - ease(t * 4)) * 130)
  c.rotate(0.09)
  box(c, -62, -104, 124, 208, 20, paper)
  box(c, -56, -98, 112, 196, 16, deep)
  box(c, -18, -91, 36, 5, 2, '#63958c')
  for (let n = 0; n < 3; n++) {
    const wave = (t * 2 + n / 3) % 1
    c.globalAlpha = 1 - wave
    circle(c, 0, -24, 29 + wave * 24, mint, 2)
  }
  c.globalAlpha = 1
  circle(c, 0, -24, 30, mint)
  line(c, deep, 9, [0, -38], [0, -10])
  line(c, deep, 9, [-14, -24], [14, -24])
  for (let i = 0; i < 11; i++) {
    const h = 6 + Math.abs(Math.sin(t * 28 + i * 2)) * 28
    box(c, i * 8 - 42, 42 - h / 2, 4, h, 2, gold)
  }
  box(c, -20, 85, 40, 4, 2, paper)
}

function scope(c: Pen, x: number, y: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.bezierCurveTo(x + 55, y + 100, 765, 440, 820, 290)
  c.strokeStyle = '#08191c'
  c.lineWidth = 16
  c.stroke()
  c.lineWidth = 10
  c.strokeStyle = '#5fc0b4'
  c.stroke()
  circle(c, x, y, 30, deep)
  circle(c, x, y, 25, '#b7ced1')
  circle(c, x, y, 20, '#658290')
  circle(c, x, y, 14, paper)
  circle(c, x - 4, y - 4, 6, '#fff')
}

function quiet(c: Pen, t: number, clinic: boolean) {
  const night = Math.sin(Math.PI * t)
  c.fillStyle = `rgba(7,17,51,${night * 0.52})`
  c.fillRect(0, 0, 800, 400)
  c.save()
  c.globalAlpha = night
  for (let i = 1; i < 19; i++) {
    const x = ((i * 173) % 780) + 10,
      y = 32 + ((i * 91) % 104),
      r = 3 + 2 * Math.sin(i + t * 10)
    line(c, paper, 2, [x - r, y], [x + r, y])
    line(c, paper, 2, [x, y - r], [x, y + r])
  }
  c.restore()
  const mx = 624 + t * 80,
    my = 114 - night * 38
  circle(c, mx, my, 40, '#ffeba92a')
  circle(c, mx, my, 29, paper)
  circle(c, mx + 12, my - 8, 25, '#243550')
  if (!clinic) return
  // The trace is symbolic. No clinical measurements are derived from the experiment.
  box(c, 528, 267, 225, 87, 16, '#102622')
  box(c, 534, 273, 213, 75, 12, '#173934')
  const points: Point[] = []
  for (let i = 0; i <= 192; i++) {
    const p = (i + 190 - t * 180) % 90
    const rise = (pos: number, width: number) => Math.max(0, 1 - Math.abs(p - pos) / width)
    const h =
      rise(20, 6) * 5 - rise(37, 5) * 8 + rise(44, 5) * 25 - rise(50, 5) * 16 + rise(65, 9) * 7
    points.push([545 + i, 312 - h])
  }
  line(c, mint, 3, ...points)
}

function review(c: Pen, t: number) {
  c.translate(653, 210 + (1 - ease(t * 5)) * 60)
  c.rotate(0.08)
  box(c, -97, -115, 194, 246, 18, '#99663f')
  box(c, -90, -111, 180, 232, 14, '#d9975d')
  box(c, -80, -95, 160, 204, 6, paper)
  box(c, -43, -123, 86, 43, 9, deep)
  box(c, -33, -110, 66, 12, 5, '#7eb7b0')
  for (let i = 0; i < 3; i++) {
    const y = i * 52 - 39
    circle(c, -48, y, 17, '#a9d9c7')
    box(c, -17, y - 10, 77, 6, 3, deep)
    box(c, -17, y + 3, 50 + i * 6, 5, 2, '#75a198')
    c.setLineDash([60 * ease(t * 4 - i - 0.45), 100])
    line(c, '#156853', 6, [-59, y], [-49, y + 9], [-33, y - 13])
    c.setLineDash([])
  }
}

// A non-graphic illustration of the clinic's dressing, sized for visibility.
function dressing(c: Pen, x: number, y: number, t: number) {
  const arrival = ease(t * 2.6)
  c.save()
  c.translate(x + 85 * (1 - arrival), y - 98 * (1 - arrival))
  c.rotate(-0.6)
  c.scale(1.7 - 0.7 * arrival, 1.7 - 0.7 * arrival)
  c.globalAlpha = ease(t * 7)
  box(c, -29, -12, 58, 24, 9, '#aa7949')
  box(c, -29, -12, 58, 22, 9, '#ffdaa1')
  box(c, -10, -11, 20, 20, 4, paper)
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++)
      for (const row of [-1, 1]) circle(c, side * (15 + i * 6), row * 4 - 1, 1.3, '#b37944')
  line(c, '#19634e', 3, [-5, -1], [5, -1])
  line(c, '#19634e', 3, [0, -6], [0, 4])
  c.restore()
}

export function careArt(canvas: HTMLCanvasElement, patient: CareCase) {
  const c = canvas.getContext('2d')!
  const img = new Image()
  const bones = document.createElement('canvas')
  const pose = poses[patient.animal.id]
  const points: Record<Focus, Point> = {
    head: pose.spine.at(-1)!,
    wing: pose.limbs.at(-1)!.at(-1)!,
    front: pose.limbs[1].at(-1)!,
    back: pose.limbs.at(-2)!.at(-2)!,
    chest: pose.ribs ? [pose.ribs[0][0], pose.ribs[0][1]] : pose.spine[2],
  }
  let last: [number, number, number] = [-1, 0, 0]
  function paint(stage: number, t: number, sign = 0) {
    last = [stage, t, sign]
    if (!img.naturalWidth) return
    const scene = patient.steps[stage]?.scene
    const clinical = patient.answer === 'injury'
    const focus = scene ? patient.focus : patient.signs[sign][0]
    const side = scene === 'review' || scene === 'call' || scene === 'quiet'
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.clearRect(0, 0, 800, 400)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const ratio = Math.min(
      (side ? 422 : 560) / img.naturalWidth,
      (side ? 254 : 285) / img.naturalHeight,
    )
    const scale = scene === 'observe' ? ratio * (1 - 0.26 * ease(t)) : ratio
    const w = img.naturalWidth * scale,
      h = img.naturalHeight * scale
    const left = (side ? 272 : 400) - w / 2,
      top = 204 - h / 2
    const position = ([x, y]: Point): Point => [left + x * scale, top + y * scale]
    const [x, y] = position(points[focus])
    const [cx, cy] = position(points.chest)
    c.save()
    c.shadowColor = '#0009'
    c.shadowBlur = 26
    c.shadowOffsetY = 9
    c.drawImage(img, left, top, w, h)
    c.restore()
    if (clinical && scene !== 'review') {
      const [px, py] = position(points[patient.focus])
      const glow = c.createRadialGradient(px, py, 2, px, py, 22)
      glow.addColorStop(0, '#ffab79db')
      glow.addColorStop(1, '#e26a3200')
      c.fillStyle = glow
      c.fillRect(px - 22, py - 22, 44, 44)
    }
    c.save()
    if (!scene) {
      const color = focus === 'head' || focus === 'chest' ? mint : gold
      circle(c, x, y, 35, color + '32')
      circle(c, x, y, 29, color, 3)
      circle(c, x, y, 20, color, 1)
      const dx = x > 400 ? -53 : 53,
        dy = y > 220 ? -50 : 50
      line(c, color, 2, [x + dx * 0.42, y + dy * 0.42], [x + dx, y + dy])
      circle(c, x + dx, y + dy, 19, color)
      c.font = 'bold 21px sans-serif'
      c.textAlign = 'center'
      c.fillStyle = deep
      c.fillText(String(sign + 1), x + dx, y + dy + 7)
    } else if (scene === 'call') report(c, t, x, y)
    else if (scene === 'exam') {
      const sweep = ease(t * 1.65)
      c.save()
      c.beginPath()
      c.rect(left, top, w * sweep, h)
      c.clip()
      c.drawImage(bones, left, top, w, h)
      c.restore()
      if (sweep < 1) line(c, mint, 4, [left + w * sweep, top - 8], [left + w * sweep, top + h + 8])
      const reach = ease((t - 0.45) * 3)
      scope(c, cx + Math.sin(t * 8) * 5, cy - 225 * (1 - ease(t * 4)))
      if (reach > 0) {
        circle(c, x, y, 35 * reach, gold + '44')
        circle(c, x, y, 35 * reach, gold, 3)
      }
    } else if (scene === 'quiet') {
      quiet(c, t, clinical)
      if (clinical) dressing(c, x, y, t)
    } else if (scene === 'review') review(c, t)
    else if (scene === 'breathing') {
      const cycle = patient.answer === 'rest' ? t * 5 - 2 * t * t : t * 2
      const r = 29 + 8 * (1 - Math.cos(tau * cycle))
      circle(c, cx, cy, r, mint + '40')
      circle(c, cx, cy, r, mint, 3)
      circle(c, cx, cy, r + 8, mint, 1)
    } else if (scene === 'observe') {
      c.beginPath()
      c.rect(0, 0, 800, 400)
      c.moveTo(400, 58)
      c.arc(400, 200, 142, -Math.PI / 2, Math.PI * 1.5)
      c.fillStyle = '#05101072'
      c.fill('evenodd')
      circle(c, 400, 200, 142, mint, 2)
      for (const i of [-1, 1]) line(c, mint, 3, [400 + i * 120, 200], [400 + i * 158, 200])
    }
    c.restore()
  }
  img.onload = () => {
    if (!canvas.isConnected) return
    if (patient.answer === 'injury') drawAnatomy(bones, img, patient.animal.id, 'Bones')
    paint(...last)
  }
  img.src = assetUrl(patient.animal.id + '.webp')
  return paint
}
