import { zoneRange } from './measurements'
import { assetUrl } from './assets'
import { roundedBox } from './canvas'
import { frameAt, type Frame, type Recording } from './model'
import { model } from './science'
import { challenges, launchHeight, ledgeRise, profile, terrainFor, type RaceAnimal } from './challenges'
import { slots, type Settings, type Slot } from './settings'

type State = {
  settings: Settings
  run: Recording | null
  previous: Recording | null
  time: number
  forces: boolean
  animals?: Record<Slot, RaceAnimal>
}
type Point = { x: number; y: number }
const colors = { first: '#ffbd77', second: '#d8b8fa' }
const load = (path: string) => {
  const img = new Image()
  img.src = assetUrl(path)
  return img
}

export class Arena {
  private ctx: CanvasRenderingContext2D
  private resize = new ResizeObserver(() => this.paint(true))
  private images: Record<string, HTMLImageElement> = { perch: load('perch.webp') }
  private getImage(id: string) {
    if (!this.images[id]) {
      const image = load(id + '.webp')
      image.onload = () => this.paint()
      this.images[id] = image
    }
    return this.images[id]
  }
  private state?: State
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.resize.observe(canvas)
    Object.values(this.images).forEach((img) => (img.onload = () => this.paint()))
    document.fonts.ready.then(() => this.paint())
  }
  show(state: State) {
    this.state = state
    this.paint()
  }
  dispose() {
    this.resize.disconnect()
    this.state = undefined
  }

  private line(points: Point[], color: string, width = 1, dash: number[] = []) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.setLineDash(dash)
    points.forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
    ctx.setLineDash([])
  }

  private label(
    text: string,
    x: number,
    y: number,
    align: 'left' | 'center' | 'right',
    color = '#ecf4df',
  ) {
    const ctx = this.ctx
    ctx.font = '500 11px "IBM Plex Mono", monospace'
    const w = ctx.measureText(text).width + 16
    const left = Math.max(
      3,
      Math.min(
        this.canvas.clientWidth - w - 3,
        x - (align === 'right' ? w : align === 'center' ? w / 2 : 0),
      ),
    )
    ctx.fillStyle = '#14271fe8'
    ctx.beginPath()
    roundedBox(ctx, left, y - 10, w, 21, 4)
    ctx.fill()
    ctx.strokeStyle = '#80988080'
    ctx.lineWidth = 0.8
    ctx.stroke()
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = color
    ctx.fillText(text, left + 8, y + 1)
  }

  /** Anchor the launch lip and destination trunk to their physical x coordinates. */
  private tree(top: Point, px: number, destination: boolean) {
    const img = this.images.perch
    if (!img.complete || !img.naturalWidth) return
    const ctx = this.ctx
    const height = Math.max(
      (destination ? 15 : 12) * px,
      (this.canvas.clientHeight - top.y + 6) / 0.944,
    )
    const width = Math.min(
      this.canvas.clientWidth * 0.24,
      (height * img.naturalWidth) / img.naturalHeight,
    )
    ctx.save()
    ctx.translate(top.x, top.y)
    if (destination) ctx.scale(-1, 1)
    ctx.drawImage(img, -width * (destination ? 0.76 : 0.91), -height * 0.056, width, height)
    ctx.restore()
  }
  private sprite(kind: Slot, at: Point, width: number, time: number, flying: boolean, pitch = 0) {
    const state = this.state!
    const animal = state.animals?.[kind] ?? challenges[state.settings.challenge][kind]
    const flaps = animal.movement === 'Powered flyer'
    const img = this.getImage(animal.id), c = this.ctx
    if (!img.complete || !img.naturalWidth) return
    const h = (width * img.naturalHeight) / img.naturalWidth
    c.save()
    c.translate(at.x, at.y)
    c.rotate(pitch)
    // Strip deformation keeps the torso steady as the wings beat or membrane opens.
    const slices = 24
    for (let i = 0; i < slices; i++) {
      const u = (i + 0.5) / slices,
        wing = Math.min(1, Math.abs(u - 0.51) * 2.25)
      const beat = flying ? Math.sin(time * 2 * Math.PI * 4) : 0
      const spread = flying ? Math.min(time / model.spreadTime, 1) : 0
      const stretch = flaps ? 1 + wing * 0.35 * beat : 0.72 + 0.28 * spread
      const shift = flaps ? -h * 0.26 * beat * wing : 0
      c.drawImage(
        img,
        (i * img.naturalWidth) / slices,
        0,
        img.naturalWidth / slices,
        img.naturalHeight,
        (i / slices - 0.5) * width,
        -h * stretch * 0.5 + shift,
        width / slices + 0.32,
        h * stretch,
      )
    }
    c.restore()
  }
  private arrow(at: Point, v: Point, weight: number, color: string) {
    const len = Math.hypot(v.x, v.y)
    if (len < 0.0001) return
    const scale = Math.min(40, (27 * len) / weight) / len
    const end = { x: at.x + v.x * scale, y: at.y - v.y * scale }
    const angle = Math.atan2(end.y - at.y, end.x - at.x)
    this.line([at, end], color, 2)
    this.line(
      [
        { x: end.x - 6 * Math.cos(angle - 0.52), y: end.y - 6 * Math.sin(angle - 0.52) },
        end,
        { x: end.x - 6 * Math.cos(angle + 0.52), y: end.y - 6 * Math.sin(angle + 0.52) },
      ],
      color,
      2,
    )
  }
  /** Timed courses use two lanes so that a tied finish stays visible. */
  private course(state: State, w: number, h: number) {
    const { settings: s, run, previous, time, forces } = state
    const pair = challenges[s.challenge],
      ctx = this.ctx
    const jump = pair.mode === 'jump',
      swimming = pair.mode === 'swim'
    const margin = Math.max(46, Math.min(105, w * 0.135))
    const maxDistance = Math.max(s.distance, previous?.settings.distance ?? 0)
    const maxPeak = Math.max(
      5.4,
      ...[run, previous].flatMap((r) => (r ? slots.map((k) => r.attempts[k].peak) : [])),
    )
    const uphill = pair.mode === 'sprint' && (s.terrain === 2 || previous?.settings.terrain === 2)
    const usableWidth = uphill ? Math.min(w - 2 * margin, h * 2.05) : w - 2 * margin
    const scale = Math.min(usableWidth / maxDistance, jump ? (h - 99) / maxPeak : Infinity)
    const left = (w - maxDistance * scale) / 2
    const x = (m: number) => left + m * scale
    const finish = x(s.distance),
      floor = h - 40
    const ground = (slot: Slot, distance: number, settings: Settings) => {
      const base = h * (slot === 'first' ? 0.58 : 0.82)
      const slope =
        pair.mode === 'sprint' && settings.terrain === 2
          ? Math.sin((terrainFor(settings).value * Math.PI) / 180)
          : 0
      const rise = slope * settings.distance * scale
      const start = Math.min(base + rise / 2, h * (slot === 'first' ? 0.65 : 0.89))
      return start - slope * distance * scale
    }
    const point = (k: Slot, p: Point, settings: Settings): Point => ({
      x: x(p.x),
      y: jump ? floor - p.y * scale : ground(k, p.x, settings),
    })
    // The backdrop stays in place while the course geometry and surface change.
    const overlay = ctx.createLinearGradient(0, h * 0.15, 0, h)
    overlay.addColorStop(0, '#0e211900')
    overlay.addColorStop(1, swimming ? '#113e45ac' : '#14261f9e')
    ctx.fillStyle = overlay
    ctx.fillRect(0, 0, w, h)
    if (jump) {
      const cliff = (edge: number, top: number, direction: number) => {
        const img = this.getImage('cliff')
        if (!img.complete || !img.naturalWidth) return
        const width = Math.max((h - top) * 1.65, (direction === -1 ? edge : w - edge) * 1.16)
        const height = (width * img.naturalHeight) / img.naturalWidth
        ctx.save()
        ctx.translate(edge, top)
        ctx.scale(-direction, 1)
        ctx.drawImage(img, -width * 0.97, -height * 0.063, width, height)
        if (s.terrain === 1)
          this.line(
            [
              { x: 0, y: 0 },
              { x: -w, y: 0 },
            ],
            '#d9f5ff',
            6,
          )
        ctx.restore()
      }
      cliff(left, floor - 3 * scale, -1)
      cliff(finish, floor - (3 + ledgeRise(s)) * scale, 1)
    } else {
      for (const k of slots) {
        const start = ground(k, 0, s),
          end = ground(k, s.distance, s)
        this.line(
          [
            { x: left, y: start },
            { x: finish, y: end },
          ],
          swimming ? '#78dedb50' : s.terrain === 1 ? '#ce985274' : '#0d21196a',
          13,
        )
        this.line(
          [
            { x: left, y: start },
            { x: finish, y: end },
          ],
          '#f3f7d5bc',
          1,
          [5, 5],
        )
      }
    }
    const markerTop = jump
      ? floor - (3 + ledgeRise(s)) * scale - 42
      : Math.max(50, ground('first', s.distance, s) - 72)
    const markerBottom = jump
      ? floor - (3 + ledgeRise(s)) * scale
      : ground('second', s.distance, s) + 8
    this.line(
      [
        { x: finish, y: markerTop },
        { x: finish, y: markerBottom },
      ],
      '#e4ffa9',
      2.5,
    )
    ctx.beginPath()
    ctx.moveTo(finish, markerTop)
    ctx.lineTo(finish + 21, markerTop + 7)
    ctx.lineTo(finish, markerTop + 14)
    ctx.fillStyle = '#d5ff88'
    ctx.fill()
    this.label(jump ? 'FAR EDGE' : 'FINISH', finish, markerTop - 14, 'center', '#deff9f')
    this.label(
      jump ? 'TAKEOFF' : 'START',
      left,
      jump ? floor - 3 * scale + 25 : ground('first', 0, s) - 79,
      'center',
    )
    const timeLabel =
      jump || run
        ? time.toFixed(2) + ' s' + (jump ? '' : ' / ' + s.seconds + ' s')
        : s.seconds + ' s LIMIT'
    if (!jump || run) this.label(timeLabel, w - 10, 18, 'right')
    if (swimming && s.terrain !== 0) {
      const flow = terrainFor(s).value
      this.label(flow < 0 ? '← 0.6 m/s' : '0.6 m/s →', w / 2, h * 0.35, 'center', '#ccfcff')
    }
    const stamp = (r: Recording, k: Slot, prior: boolean) => {
      const a = r.attempts[k],
        end = frameAt(a, prior ? r.duration : time)
      const points = a.frames
        .filter((f, i) => f.t <= end.t && i % 3 === 0)
        .map((f) => point(k, f, r.settings))
      const stop = point(k, end, r.settings)
      points.push(stop)
      if (prior && !jump) {
        // Offset the old trace slightly to show repeated tracks on the same surface.
        for (const p of points) p.y += 9
      }
      this.line(
        points,
        prior ? '#f7fae888' : colors[k],
        prior ? 2 : 3,
        prior ? [3, 5] : k === 'second' ? [8, 4] : [],
      )
      for (const f of a.frames) {
        if (f.t > end.t) break
        if ((f.t * 2) % 1 !== 0) continue
        const p = point(k, f, r.settings)
        ctx.fillStyle = prior ? '#e5ece794' : colors[k]
        ctx.beginPath()
        ctx.arc(p.x, p.y + (prior && !jump ? 9 : 0), 2.6, 0, Math.PI * 2)
        ctx.fill()
      }
      if (prior) {
        ctx.strokeStyle = '#eef6dfaa'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(stop.x, stop.y, 4, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    if (previous) for (const k of slots) stamp(previous, k, true)
    if (run) for (const k of slots) stamp(run, k, false)
    for (const k of slots) {
      const f = run ? frameAt(run.attempts[k], time) : null
      const p = point(k, f ?? { x: 0, y: 3 }, s)
      const animal = state.animals?.[k] ?? pair[k]
      const img = this.getImage(animal.id)
      if (!img.complete || !img.naturalWidth) continue
      const moving = !!f && time < run!.attempts[k].time
      const ratio = img.naturalHeight / img.naturalWidth
      const size =
        Math.min(
          w * 0.16,
          125,
          (h * 0.195) / ratio,
          margin * 1.8,
          jump && !f ? left * 0.87 : Infinity,
        ) * profile(s, k, animal).scale
      const height = ratio * size
      const gait = animal.id === 'kangaroo' ? 2.1 : animal.id === 'hare' ? 3.1 : 3.75
      const phase = (f?.t ?? 0) * Math.PI * 2 * gait
      const bounce =
        moving && !jump
          ? Math.abs(Math.sin(phase / 2)) * (swimming ? 3 : animal.id === 'kangaroo' ? 14 : 5)
          : 0
      // Stage the jumpers side by side on the near ledge, then launch from the same edge.
      if (jump && !f) {
        const room = Math.min(size * 0.77, left - size * 0.44)
        p.x += k === 'second' ? -room : size * 0.06
      }
      const tilt = jump && f ? -Math.atan2(f.vy, f.vx) * 0.65 : moving ? Math.sin(phase) * 0.04 : 0
      const bottom = swimming ? height * 0.45 : 0
      ctx.save()
      ctx.translate(p.x, p.y - height / 2 - bounce + bottom)
      ctx.rotate(tilt)
      ctx.shadowColor = '#10170dab'
      ctx.shadowBlur = 4
      ctx.shadowOffsetY = 2
      ctx.drawImage(img, -size / 2, -height / 2, size, height)
      ctx.restore()
      if (swimming) {
        ctx.beginPath()
        ctx.ellipse(p.x, p.y + height * 0.18, size * 0.57, height * 0.3, 0, 0, 2 * Math.PI)
        ctx.fillStyle = '#367a835e'
        ctx.fill()
        this.line(
          [
            { x: p.x - size * 0.58, y: p.y },
            { x: p.x + size * 0.58, y: p.y },
          ],
          '#dbfff9af',
          1.5,
        )
      }
      if (f && forces) {
        const weight = profile(s, k, animal).massKg * model.g
        const at = { x: p.x, y: p.y - height * 0.4 }
        this.arrow(at, f.forces.gravity, weight, '#ffb977')
        this.arrow(at, f.forces.lift, weight, '#a8ec92')
        this.arrow(at, f.forces.drag, weight, '#9fdcfc')
        this.arrow(at, f.forces.thrust, weight, '#f6e796')
      }
    }
    this.line(
      [
        { x: left, y: h - 19 },
        { x: finish, y: h - 19 },
      ],
      '#ecffe29c',
      1,
      [3, 4],
    )
    this.label(
      s.distance + ' m ' + (jump ? 'GAP' : swimming ? 'CROSSING' : 'TRAIL'),
      (left + finish) / 2,
      h - 19,
      'center',
    )
  }

  paint(resizeOnly = false) {
    const state = this.state
    if (!state) return
    const { settings: s, run, previous, time, forces } = state,
      c = this.ctx,
      canvas = this.canvas
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    } else if (resizeOnly) {
      // Returning from Animal Care makes the canvas visible again at its original size.
      // Keep the already rendered frame unless the viewport actually changed.
      return
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, w, h)
    const runs = [run, previous].filter((r): r is Recording => !!r)
    if (s.challenge !== 'forest') {
      this.course(state, w, h)
      return
    }
    // A single scale for both axes preserves angles. History stays in world coordinates.
    const extentX = Math.max(s.gap, ...runs.map((r) => r.settings.gap))
    const high = Math.max(
      launchHeight(s) + 1.0,
      s.target + 1.1,
      ...runs.flatMap((r) => slots.map((k) => r.attempts[k].peak + 0.9)),
    )
    const low = Math.max(
      -0.4,
      Math.min(
        s.target - 1.5,
        launchHeight(s) - 2,
        ...runs.flatMap((r) => slots.map((k) => r.attempts[k].height - 0.8)),
      ),
    )
    const margin = w < 480 ? 46 : 65
    const px = Math.min((w - 2 * margin) / extentX, (h - 66) / (high - low))
    const originX = (w - extentX * px) / 2,
      originY = (h - 36 + (high + low) * px) / 2
    const project = (p: Point) => ({ x: originX + p.x * px, y: originY - p.y * px })
    const launch = project({ x: 0, y: launchHeight(s) }),
      target = project({ x: s.gap, y: s.target })
    this.tree(launch, px, false)
    if (s.terrain !== 0) {
      const x = launch.x,
        y = launch.y
      this.line(
        [
          { x: x - 12, y },
          { x: x - 12, y: y + terrainFor(s).value * px },
        ],
        '#faf6cb',
        2,
        [3, 3],
      )
    }
    this.tree(project({ x: s.gap, y: 13 }), px, true)
    const zoneHeight = Math.max(7, model.targetHalfHeight * px)
    c.fillStyle = '#d4f39731'
    c.strokeStyle = '#e1ff9a'
    c.lineWidth = 1.7
    c.beginPath()
    roundedBox(c, target.x - 5, target.y - zoneHeight, 11, zoneHeight * 2, 3)
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(target.x, target.y, 6, 0, 2 * Math.PI)
    c.stroke()
    c.fillStyle = '#dbff9b'
    c.beginPath()
    c.arc(target.x, target.y, 2, 0, 2 * Math.PI)
    c.fill()
    this.line(
      [
        { x: target.x + 7, y: target.y - zoneHeight },
        { x: target.x + 20, y: target.y - zoneHeight - 15 },
      ],
      '#d6f29e',
      1,
    )
    const trace = (r: Recording, kind: Slot, t: number, prior: boolean) => {
      const f = r.attempts[kind],
        stop = frameAt(f, t)
      const points = f.frames.filter((q, i) => q.t <= stop.t && i % 3 === 0).map(project)
      points.push(project(stop))
      this.line(
        points,
        prior ? (kind === 'second' ? '#d6c7e980' : '#f5d1a880') : colors[kind],
        prior ? 4.2 : 2.5,
        prior ? [2, 5] : kind === 'second' ? [7, 4] : [],
      )
    }
    if (previous) for (const k of slots) trace(previous, k, previous.duration, true)
    if (run) for (const k of slots) trace(run, k, time, false)
    const spriteW = Math.max(40, Math.min(79, w * 0.094))
    for (const k of slots) {
      const f: Frame | undefined = run ? frameAt(run.attempts[k], time) : undefined
      const at = f ? project(f) : { ...launch }
      const animal = state.animals?.[k] ?? challenges[s.challenge][k]
      const scale = profile(s, k, animal).scale
      // When perched, offset the illustrations and mark their shared physical origin.
      if (!f) {
        at.x += k === 'second' ? spriteW * 0.42 : -spriteW * 0.3
        at.y -= k === 'second' ? spriteW * 0.3 : spriteW * 0.08
        at.y = Math.max(at.y, spriteW * (k === 'first' ? 0.22 * scale : 0.32) + 3)
        at.x = Math.max(at.x, spriteW * scale * 0.5 + 1)
      }
      this.sprite(
        k,
        at,
        spriteW * (scale * (k === 'first' ? 1 : 0.95)),
        f?.t ?? 0,
        !!f,
        f ? Math.max(-0.24, Math.min(0.32, -Math.atan2(f.vy, Math.max(1, f.vx)) * 0.45)) : 0,
      )
      if (f && forces) {
        const weight = Math.abs(f.forces.gravity.y)
        this.arrow(at, f.forces.gravity, weight, '#ffb977')
        this.arrow(at, f.forces.lift, weight, '#a8ec92')
        this.arrow(at, f.forces.drag, weight, '#9fdcfc')
      }
    }
    this.label(
      'ZONE · ' + zoneRange(s.target),
      target.x + 6,
      Math.max(run && w < 580 ? 46 : 14, target.y - zoneHeight - (run ? 44 : 24)),
      'center',
      '#deff9f',
    )
    this.label(
      'LAUNCH · ' + launchHeight(s).toFixed(1) + ' m',
      launch.x - 5,
      Math.min(h - 38, launch.y + 25),
      'center',
    )
    const lineY = h - 20
    this.line(
      [
        { x: launch.x, y: lineY },
        { x: target.x, y: lineY },
      ],
      '#e5f0d69c',
      1,
      [3, 4],
    )
    for (const x of [launch.x, target.x])
      this.line(
        [
          { x, y: lineY - 4 },
          { x, y: lineY + 4 },
        ],
        '#e5f0d6',
        1.2,
      )
    this.label(s.gap.toFixed(1) + ' m GAP', (launch.x + target.x) / 2, lineY, 'center')
    if (run) this.label(time.toFixed(2) + ' s', w - 10, 19, 'right')
  }
}
