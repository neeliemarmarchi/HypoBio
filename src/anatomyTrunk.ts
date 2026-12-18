import type { Animal } from './challenges'
import type { Point, Pose } from './landmarks'
import { align, bundle, edge, ivory, mix, oval, shape, stroke, wash, type Pen } from './anatomyInk'

// Smooth only between mapped joints. Sampling by length avoids stacking miniature
// vertebrae or leaving gaps where two sections of the back meet.
function column(c: Pen, line: Point[], thickness: number, tail = false) {
  const points = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i]
    const before = line[i - 2] ?? a,
      after = line[i + 1] ?? b
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / thickness)
    for (let j = 1; j <= n; j++) {
      const t = j / n
      function value(k: number) {
        const u = 1 - t
        return (
          (1 + 2 * t) * u * u * a[k] +
          (3 - 2 * t) * t * t * b[k] +
          (u * u * t * (b[k] - before[k]) - u * t * t * (after[k] - a[k])) / 2
        )
      }
      points.push([value(0), value(1)])
    }
  }
  for (let i = 1; i < points.length; i++) {
    const progress = (i - 1) / (points.length - 1)
    const l = align(c, points[i - 1], points[i])
    const h = thickness * (tail ? 1 - 0.72 * progress : 1 - 0.28 * progress)
    c.scale(l / 10, h / 10)
    if (!tail) {
      const high = 7 + Math.sin(Math.PI * progress) * 3
      shape(c, `M3 -1 L1 -${high} Q3 ${-high - 1} 4 ${-high + 1} L8 -2Z`, '#e1c198', 0.63)
    }
    shape(c, 'M0 -4 Q5 -2 9.6 -4 L10 4 Q4 2 0 4Z', ivory(c, -4, 4), 0.78)
    shape(c, 'M1 -2 Q6 -4 8 0 L3 2Z', '#efdab7', 0.43)
    c.restore()
  }
}

function ribcage(c: Pen, pose: Pose, flying: boolean, bird: boolean) {
  const [[cx, cy], rx, ry, angle] = pose.ribs
  c.save()
  c.translate(cx, cy)
  c.rotate(angle)
  // Project the curved backbone into chest coordinates to anchor the rib heads.
  const back = pose.spine.map(([x, y]) => [
    (x - cx) * Math.cos(angle) + (y - cy) * Math.sin(angle),
    (y - cy) * Math.cos(angle) - (x - cx) * Math.sin(angle),
  ])
  function dorsal(x: number) {
    const i = back.findIndex((p) => p[0] >= x)
    if (i < 1) return -ry
    const [x0, y0] = back[i - 1],
      [x1, y1] = back[i]
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  const n = bird ? 7 : 11 // selected ribs, not a count for identification
  const w = rx * 0.045
  if (flying) {
    // The flying pair are seen obliquely from below. Show both sides of the chest.
    for (const side of [-1, 1]) {
      c.save()
      c.scale(1, side)
      for (let i = 0; i < 9; i++) {
        const u = i / 8,
          x = (u * 1.48 - 0.73) * rx
        const y = ry * (1.05 - 1.9 * (u - 0.43) ** 2)
        const path = `M${x} 0 C${x - rx * 0.35} ${y * 1.4} ${x + rx * 0.04} ${y * 1.22} ${x + rx * 0.12} 0`
        stroke(c, path, edge, w + 1)
        stroke(c, path, ivory(c, 0, y), w)
      }
      c.restore()
    }
  } else {
    for (const side of [-1, 1]) {
      c.save()
      if (side < 0) c.globalAlpha *= 0.35
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1),
          x = rx * (u * 1.57 - 0.76)
        const start = dorsal(x)
        const base = ry * (0.91 - 2.2 * (u - 0.55) ** 2)
        const foot = x + rx * (0.19 - 0.1 * u)
        const bend = rx * (side === 1 ? -0.42 : 0.18) * (1.17 - u * 0.48)
        const d = `M${x} ${start} C${x + bend} ${start * 0.41} ${x + bend * 0.68} ${base * 0.84} ${foot} ${base}`
        stroke(c, d, edge, w + 1.25)
        stroke(c, d, ivory(c, start, base), w)
        if (i > 0 && i < 9 && side === 1)
          stroke(c, `M${foot} ${base} l${rx * 0.16} ${ry * (0.26 - 0.47 * u)}`, '#b8cfbb', w * 0.78)
      }
      c.restore()
    }
    const s = `M${-rx * 0.19} ${ry * 0.85} Q${rx * 0.46} ${ry * 1.1} ${rx * 0.89} ${ry * 0.5}`
    stroke(c, s, edge, w * 1.85)
    stroke(c, s, '#cedecc', w * 1.42)
    if (bird)
      shape(
        c,
        `M${-rx * 0.61} ${ry * 0.65} Q0 ${ry * 1.42} ${rx * 0.9} ${ry * 0.5} Q0 ${ry * 0.72} ${-rx * 0.61} ${ry * 0.65}`,
        ivory(c, ry * 0.6, ry),
      )
  }
  c.restore()
}

function pelvis(c: Pen, p: Pose, bird: boolean, flying: boolean) {
  const hip = p.limbs.at(-2)![0]
  const anchor = bird ? p.spine[2] : p.spine[1]
  const len = align(c, hip, anchor)
  c.scale(len / 36, p.width / 23)
  if (bird) {
    shape(
      c,
      'M-49 -15 Q-29 -33 -12 -14 Q8 -13 32 -4 L36 6 Q9 18 -3 9 Q-21 19 -47 11 Q-12 7 -12 -1Z',
      ivory(c, -25, 16),
    )
    stroke(c, 'M-2 5 Q-17 19 -48 16', '#dec098', 2.1)
  } else {
    shape(
      c,
      'M-6 -6 Q7 -3 22 -14 Q32 -20 41 -6 Q30 3 14 3 L4 6 L-8 15 L-22 10 L-18 -2Z M-8 3 C-3 6 -14 14 -17 7 Q-17 1 -8 3Z',
      ivory(c, -16, 13),
    )
    stroke(c, 'M4 -1 Q20 -3 33 -11', '#ac7949', 1.1)
  }
  oval(c, 0, 0, 6, 5, edge)
  oval(c, 0, 0, 4.5, 4, '#b3926c')
  c.restore()
  if (flying) {
    const far = p.limbs[p.fingers ? 1 : 0][0]
    stroke(c, `M${far} Q${p.spine[0]} ${anchor}`, '#e4c697', p.width * 0.29)
  }
}

export function blade(c: Pen, p: Pose, shoulder: Point) {
  const l = align(c, shoulder, p.blade)
  c.scale(l / 45, p.width / 22)
  shape(c, 'M-1 -5 C18 -3 23 -10 43 -17 Q51 3 44 16 Q28 16 7 5 L-2 5Z', ivory(c, -17, 15))
  shape(c, 'M4 0 Q25 -5 46 3 Q21 1 7 3Z', '#f8dfaf', 0.65)
  stroke(c, 'M7 4 Q24 4 41 12', '#a96e4088', 1)
  oval(c, 0, 0, 3.5, 4.3, '#b8966b')
  c.restore()
}

// Smooth longitudinal fibres follow the neck and tail rather than ending at
// each bend. The distal tail tapers toward its tip.
function ribbon(c: Pen, axis: Point[], width: number, taper: boolean) {
  const sides = axis.map(([x, y], i) => {
    const a = axis[Math.max(0, i - 1)],
      b = axis[Math.min(axis.length - 1, i + 1)]
    const normal = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
    const r = width * (taper ? 1 - (0.91 * i) / (axis.length - 1) : 0.82 + 0.18 * Math.sin(i))
    return (f: number): Point => [x + f * r * Math.cos(normal), y + f * r * Math.sin(normal)]
  })
  for (let i = -14; i <= 14; i++) {
    const path = sides.map((side) => side(i / 14))
    let d = 'M' + path[0]
    for (let j = 1; j < path.length - 1; j++) d += ' Q' + path[j] + ' ' + mix(path[j], path[j + 1], 0.5)
    d += ' L' + path.at(-1)
    const color =
      Math.abs(i) > 11 ? '#6d272b' : Math.abs(i) > 6 ? '#b84135' : i % 2 ? '#e37456' : '#d65b44'
    stroke(c, d, color, Math.max(0.65, width * 0.125))
  }
}

export function trunk(c: Pen, p: Pose, id: Animal['id'], muscles: boolean) {
  const flying = id === 'bat' || id === 'squirrel',
    bird = id === 'emu',
    roo = id === 'kangaroo'
  const { spine, width: w, tail } = p
  const [[x, y], rx, ry, angle] = p.ribs
  if (!muscles) {
    ribcage(c, p, flying, bird)
    if (tail) column(c, tail, w * 0.34, true)
    column(c, spine, w * 0.41)
    pelvis(c, p, bird, flying)
    return
  }
  if (tail) {
    ribbon(c, tail, w * (roo ? 0.71 : 0.19), true)
    if (roo) bundle(c, spine[1], tail[2], w * 1.32, 0.04, 1, 0.19)
  }
  const last = spine.at(-1)!
  const n = bird ? 4 : spine.length - 2
  const hip = p.limbs.at(-2)![0]
  const shoulder = bird ? ([315, 157] as Point) : p.limbs.at(-1)![0]
  // The flank and broad back sheets overlap. Neck fibres follow the S bend in the emu.
  bundle(
    c,
    mix(hip, [hip[0], hip[1] + w], 0.74),
    [x + rx * 0.24, y + ry * 0.34],
    ry * 1.06,
    0.12,
    1,
    0.2,
  )
  ribbon(
    c,
    spine.slice(0, n + 1).map(([x, y]) => [x, y + w * 0.22]),
    w * 0.46,
    false,
  )
  if (bird) {
    ribbon(c, spine.slice(4), w * 0.29, false)
    bundle(c, spine[1], mix(spine[0], hip, 0.19), w * 1.08, -0.09)
  } else {
    bundle(c, p.blade, last, w * 1.15, -0.05, 1, 0.35)
    bundle(c, shoulder, last, w * 0.75, 0.33)
  }
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  if (flying) {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(1, side)
      bundle(c, [-rx * 0.68, ry * 0.34], [rx * 0.56, ry * 0.84], ry * 1.05, 0.14, 1, 0.28)
      bundle(c, [-rx * 0.52, ry * 0.18], [rx * 0.62, ry * 0.68], ry * 0.74, -0.18, 1, 0.21)
      c.restore()
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const start = rx * (-0.95 + i * 0.22)
      bundle(
        c,
        [start, ry * (0.35 + i * 0.096)],
        [start + rx * 0.53, -ry * 0.33],
        ry * 0.52,
        -0.12,
        1,
        0.19,
      )
    }
    // Broad latissimus sheet tapers from the back toward the upper arm.
    c.save()
    c.scale(rx / 100, ry / 60)
    shape(
      c,
      'M-139 -49 Q-26 -58 57 -36 L90 -8 Q8 23 -45 28 Q-114 11 -139 -49Z',
      wash(c, -51, 25, '#702527', '#b73f34', '#e57755', '#c44639', '#76282b'),
      1.4,
      '#5f2c26',
    )
    for (let i = 1; i < 28; i++) {
      const s = i / 28
      stroke(
        c,
        `M${-135 + 173 * s} ${-48 + 9 * s * s} Q${-52 + 86 * s} ${55 - 93 * s} 88 -9`,
        i % 2 ? '#ffcca36b' : '#9023297a',
        0.95,
      )
    }
    shape(
      c,
      'M-46 -47 Q23 -67 72 -45 L81 -12 Q36 -9 -46 -47Z',
      wash(c, -55, -13, '#cb684e', '#f39269', '#b8372e'),
      1,
      '#91362a',
    )
    c.restore()
    bundle(c, [rx * 0.06, ry * 0.86], [rx * 0.86, ry * 0.23], ry * 0.54, 0.19, 1, 0.19)
  }
  c.restore()
}
