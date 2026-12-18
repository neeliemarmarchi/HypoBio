import type { Animal } from './challenges'
import { poses, type Point } from './landmarks'
import {
  align,
  bone,
  bundle,
  cartilage,
  edge,
  ivory,
  mix,
  oval,
  shape,
  stroke,
  tendon,
  type Pen,
} from './anatomyInk'
import { blade, trunk } from './anatomyTrunk'
import { head } from './anatomyHead'

export type Layer = 'Muscles' | 'Bones'
type Id = Animal['id']

function joint(c: Pen, a: Point, b: Point, r: number) {
  const l = align(c, a, b)
  for (const side of [-1, 1]) {
    oval(c, l, side * r * 0.47, r * 0.79, r * 0.59, edge)
    oval(c, l, side * r * 0.47, r * 0.65, r * 0.49, ivory(c, -r, r))
  }
  c.restore()
}

// Foreshorten the toes that overlap in a side view. Show the two principal
// weight-bearing digits of the hoofed species and the long fourth toe of the roo.
function foot(c: Pen, id: Id, from: Point, to: Point, fore: boolean, w: number, muscles: boolean) {
  const hoof = id === 'gazelle' || id === 'bharal'
  const roo = id === 'kangaroo' && !fore
  const bird = id === 'emu'
  if (bird) {
    // In profile the outer toes overlap. Trace the three visible tracks.
    const toes: Point[][] =
      to[0] > 200
        ? [
            [
              [374, 296],
              [393, 307],
              [409, 319],
            ],
            [
              [382, 307],
              [400, 317],
              [417, 325],
            ],
            [
              [371, 311],
              [380, 320],
              [392, 326],
            ],
          ]
        : [
            [
              [36, 332],
              [31, 333],
              [26, 335],
            ],
            [
              [30, 348],
              [20, 357],
              [9, 363],
            ],
            [
              [36, 344],
              [29, 352],
              [20, 361],
            ],
          ]
    for (const [a, b, d] of toes) {
      if (muscles) stroke(c, `M${from} L${a} L${b} L${d}`, tendon, 1.8)
      else {
        bone(c, from, a, 2.8)
        bone(c, a, b, 2.2)
        bone(c, b, d, 1.6)
      }
    }
    return
  }
  const l = align(c, from, to)
  const count =
    hoof || roo
      ? 2
      : id === 'capybara'
        ? fore
          ? 4
          : 3
        : id === 'bat' || (id === 'squirrel' && !fore)
          ? 5
          : 4
  const spread = Math.min(l * 0.36, w * (hoof ? 0.22 : 0.32))
  for (let i = 0; i < count; i++) {
    const across = (2 * i) / (count - 1) - 1
    const y = across * spread
    const reach = l * (roo ? (i === 0 ? 1 : 0.68) : 1 - across ** 2 * (hoof ? 0.03 : 0.12))
    const a: Point = [0, y * 0.32],
      b: Point = [reach * 0.47, y * 0.5],
      d: Point = [reach * 0.77, y * 0.86],
      e: Point = [reach, y]
    const radius = Math.min((spread / (count - 1)) * 0.76, 2.1) * (roo && i === 0 ? 1.6 : 1)
    if (id === 'capybara' && i > 0)
      shape(c, `M0 0 L${reach * 0.63} ${y * 0.71} l0 ${(-spread * 1.42) / (count - 1)}Z`, '#7edacebb', 0)
    if (muscles) {
      stroke(c, `M0 0 Q${b} ${e}`, tendon, Math.max(0.9, radius * 1.16))
    } else {
      bone(c, a, b, radius)
      bone(c, b, d, radius * 0.88)
      bone(c, d, e, radius * 0.7)
    }
    if (hoof) shape(c, `M${d} l${l * 0.24} -1 l1 2.6 l${-l * 0.25} 1.5Z`, '#dfbd8f', 0.5)
    else stroke(c, `M${e} q2 0 3 1.7`, '#efdaad', 0.89)
  }
  c.restore()
}

function limb(c: Pen, id: Id, index: number, muscles: boolean) {
  const p = poses[id]
  const bird = id === 'emu'
  const fore = !bird && (id === 'bat' ? index === 0 || index === 3 : index % 2 === 1)
  const small = id === 'kangaroo' && fore
  const wing = id === 'bat' && fore
  const far = index < p.limbs.length / 2
  const ungulate = id === 'gazelle' || id === 'bharal'
  const w = p.width * (small ? 0.42 : wing ? 0.79 : bird ? 0.82 : 1)
  const line = p.limbs[index]
  const [base, elbow, wrist] = line
  const ankle = line.length === 5 ? line[3] : undefined
  const paw = line.at(-1)!
  c.save()
  if (far) c.globalAlpha *= 0.64
  if (muscles) {
    if (!far && fore) {
      bundle(c, p.blade, base, w * 1.14, -0.23, 1, 0.32)
      bundle(c, p.blade, mix(base, elbow, 0.46), w * 0.85, 0.08, 1, 0.37)
    }
    if (!far && !fore && id !== 'bat') {
      const origin = bird ? p.spine[1] : p.spine[0]
      bundle(c, origin, elbow, w * 1.54, 0.28, 1, 0.26)
      bundle(c, p.spine[1], base, w * 1.22, 0.12, 1, 0.23)
      bundle(c, origin, mix(elbow, wrist, 0.34), w * 1.05, 0.31, 1, 0.23)
    }
    bundle(c, base, elbow, w * (wing ? 0.81 : 1.18), -0.16, 1, 0.31)
    bundle(c, base, elbow, w * 0.72, 0.42, 0.94, 0.24)
    // Narrow lower legs carry pale tendons beyond the red muscle bellies.
    const long = bird || id === 'kangaroo' || ungulate
    bundle(c, elbow, wrist, w * (wing ? 0.41 : 0.68), 0.15, long ? 0.62 : 0.76, 0.31)
    bundle(c, elbow, wrist, w * (wing ? 0.24 : 0.34), -0.42, 0.9, 0.14)
    if (ankle) {
      const d = `M${wrist} L${ankle}`
      stroke(c, d, '#644f3f', w * 0.21)
      stroke(c, d, tendon, w * 0.15)
      stroke(c, d, '#fffae4', w * 0.055)
    }
  } else {
    if (!far && fore) blade(c, p, base)
    bone(c, base, elbow, w * 0.29, fore ? 0.27 : -0.19)
    bone(c, elbow, wrist, w * 0.211, 0.21)
    // Radius and ulna, or tibia and fibula. The bat and emu have a reduced
    // companion bone, and the bovid hind leg lacks a complete fibular shaft.
    if (fore || !ungulate) {
      const l = align(c, elbow, wrist)
      const end = wing ? 0.32 : bird ? 0.61 : 1
      bone(c, [-w * 0.12, -w * 0.115], [l * end, -w * 0.06], w * 0.11, -1.05)
      c.restore()
    }
    if (ankle) bone(c, wrist, ankle, w * (ungulate ? 0.17 : 0.19), -0.15)
    joint(c, elbow, wrist, w * 0.205)
    if (ankle) joint(c, wrist, ankle, w * 0.148)
  }
  if (!wing) foot(c, id, ankle ?? wrist, paw, fore, w, muscles)
  c.restore()
}

function wingSupport(c: Pen, id: Id, muscles: boolean) {
  if (id === 'squirrel') {
    shape(
      c,
      'M270 70 Q300 207 165 277 L299 216 L437 142Z M398 311 Q485 202 598 183 L457 156 L346 226Z',
      '#63d8ce41',
      0,
    )
    for (const d of ['M281 64 Q267 84 276 125', 'M587 179 Q565 188 536 198']) {
      stroke(c, d, edge, 7)
      stroke(c, d, cartilage, 4.8)
      stroke(c, d, '#d9fff0', 1.1)
    }
  }
  if (id !== 'bat') return
  const p = poses.bat
  for (const [i, ray] of p.fingers!.entries()) {
    for (let j = 1; j < ray.length; j++) {
      const w = (i % 4 === 0 ? 2.9 : 4.1) - j * 0.49
      bone(c, ray[j - 1], ray[j], w)
      if (muscles) stroke(c, `M${ray[j - 1]} L${ray[j]}`, tendon, 1.25)
    }
  }
  // Small free thumbs, separate from the membrane-bearing fingers.
  for (const [a, b, d] of [
    [
      [255, 84],
      [259, 73],
      [265, 74],
    ],
    [
      [524, 226],
      [531, 219],
      [535, 224],
    ],
  ] as Point[][]) {
    bone(c, a, b, 3.1)
    bone(c, b, d, 1.9)
    stroke(c, `M${d} q1 3 -3 5`, '#ffe5b2', 1.5)
  }
}

export function drawAnatomy(canvas: HTMLCanvasElement, image: HTMLImageElement, id: Id, layer: Layer) {
  const p = poses[id]
  const muscles = layer === 'Muscles'
  const bird = id === 'emu'
  const scale = 3
  canvas.width = image.naturalWidth * scale
  canvas.height = image.naturalHeight * scale
  const c = canvas.getContext('2d')!
  c.scale(scale, scale)
  c.drawImage(image, 0, 0)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.globalCompositeOperation = 'source-atop'
  // Keep fur, feather and membrane textures visible behind the mapped anatomy.
  c.fillStyle = muscles ? '#24191c97' : '#0b272cba'
  c.fillRect(0, 0, image.naturalWidth, image.naturalHeight)
  wingSupport(c, id, muscles)
  for (let i = 0; i < p.limbs.length; i++) {
    if (i === p.limbs.length / 2) {
      trunk(c, p, id, muscles)
      if (bird) {
        if (muscles) bundle(c, [303, 142], [269, 169], 11, 0.12)
        else {
          bone(c, [260, 116], [307, 138], 4.4)
          bone(c, [307, 138], [276, 158], 3.7)
          bone(c, [276, 158], [284, 175], 2.1)
          bone(c, [273, 157], [281, 175], 1.35)
          bone(c, [283, 175], [273, 185], 1.5)
        }
      }
    }
    limb(c, id, i, muscles)
  }
  head(c, id, muscles)
}
