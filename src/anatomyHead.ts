import type { Animal } from './challenges'
import { poses } from './landmarks'
import { align, bundle, edge, ivory, oval, shape, stroke, wash, type Pen } from './anatomyInk'

// Use the orbit as the origin. Scale the braincase and muzzle independently
// so a fox, a capybara and a short-faced cat keep their different proportions.
export function head(c: Pen, id: Animal['id'], muscles: boolean) {
  const [eye, nose, back, depth] = poses[id].skull
  const bird = id === 'emu'
  const horned = id === 'gazelle' || id === 'bharal'
  const grazes = horned || id === 'kangaroo'
  const incisors = ['squirrel', 'hare', 'capybara'].includes(id)
  if (horned && !muscles) {
    const core =
      id === 'gazelle'
        ? 'M387 68 Q376 44 349 30 Q329 18 326 8 Q337 19 353 25 Q383 34 397 62Z'
        : 'M390 51 C366 7 311 6 291 47 C298 -4 369 -10 404 42Z'
    shape(c, core, ivory(c, 6, 61))
  }
  const snout = align(c, eye, nose)
  c.scale(depth / 50, depth / 50)
  const n = (snout * 50) / depth,
    b = (back * 50) / depth
  if (muscles) {
    bundle(c, [-b, -1], [-3, 18], 26, -0.18, 1, 0.32)
    bundle(c, [-b * 0.83, 6], [n * 0.34, 22], 22, 0.15, 1, 0.27)
    bundle(c, [-b * 0.35, -11], [n * 0.87, 0], 11, -0.26)
    bundle(c, [-5, 10], [n * 0.94, 6], 11, 0.09)
    oval(c, 0, 0, 9, 8, '#8c402e')
    oval(c, 0, 0, 7.3, 6.3, '#412326')
    oval(c, 0, 0, 4.8, 5, '#231918')
    oval(c, 1, -2, 1.6, 1.3, '#fbeddc')
    c.restore()
    return
  }
  const enamel = '#fff7df'
  const jaw = bird ? 11 : horned ? 24 : 27
  const gum = n * (grazes || incisors ? 0.38 : 0.63)
  shape(
    c,
    `M${-b * 0.77} 4 Q${-b * 0.9} ${jaw + 8} ${-b * 0.31} ${jaw + 4}
    Q${n * 0.23} ${jaw + 1} ${n * 0.84} ${jaw * 0.72} L${n * 0.95} ${jaw * 0.51}
    Q${gum} ${jaw * 0.73} -3 15 L${-b * 0.49} 0Z`,
    ivory(c, 6, jaw + 5),
  )
  shape(
    c,
    `M${-b} -1 C${-b} -23 -12 -23 3 -16
    Q${n * 0.43} -12 ${n * 0.92} -6 L${n} 2 L${n * 0.89} 8
    Q${n * 0.55} 7 ${gum} 12 L-4 12 Q${-b * 0.4} 1 ${-b * 0.64} 9 Q${-b} 14 ${-b} -1Z`,
    ivory(c, -20, 13),
  )
  if (bird) {
    shape(c, `M7 -10 Q${n * 0.5} -6 ${n} 0 L${n * 0.9} 3 L9 6Z`, ivory(c, -10, 8))
    stroke(c, `M9 10 L${n} 1`, edge, 1.8)
  } else {
    for (let i = 0; i < 4; i++) {
      const x = -2 + (i * (gum + 2)) / 4
      const w = (gum + 2) / 4
      shape(c, `M${x} 11 h${w} l-1 5 l-${w * 0.37} -1 L${x} 16 Z`, enamel, 0.55)
    }
    if (incisors) shape(c, `M${n * 0.85} 7 l4 -1 q4 7 -3 11Z`, enamel)
    if (incisors || grazes) shape(c, `M${n * 0.77} 15 l${n * 0.19} -6 l-1 5 -4 4Z`, enamel)
    if (!grazes && !incisors) {
      shape(c, `M${n * 0.66} 7 l5 -1 q0 10 -5 14 q2 -8 0 -13Z`, enamel)
      shape(c, `M${n * 0.79} 16 l4 -8 l1 7Z`, enamel)
    }
    stroke(c, `M${-b * 0.78} 6 Q${-b * 0.19} 19 ${gum} 10`, edge, 4.1)
    stroke(c, `M${-b * 0.78} 6 Q${-b * 0.19} 19 ${gum} 10`, '#f7ddb0', 2.7)
    stroke(c, `M${-b * 0.47} -15 q-4 6 -1 12`, '#a27b528c', 0.65)
  }
  const r = bird ? 12 : id === 'capybara' ? 6.8 : incisors ? 10 : 8.5
  oval(c, 0, 0, r + 1.3, r + 1.4, '#f8eac3')
  oval(c, 0, 0, r, r, wash(c, -r, r, '#5a4536', '#241f1b', '#966e47'))
  oval(c, -r * 0.23, -r * 0.1, r * 0.43, r * 0.57, '#1e231f')
  oval(c, n * 0.8, 0, n * 0.117, 3.2, '#62452e', -0.18)
  if (!bird) oval(c, n * 0.49, 4, 1.6, 1.2, '#775842')
  c.restore()
}
