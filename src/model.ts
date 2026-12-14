import RAPIER from '@dimforge/rapier2d-compat'
import { model } from './science'
import { challenges, launchHeight, ledgeRise, profile, terrainFor, type RaceAnimal } from './challenges'
import type { Slot, Prediction, Settings } from './settings'

export type Vector = { x: number; y: number }
export type Forces = { lift: Vector; drag: Vector; gravity: Vector; thrust: Vector }
export type Frame = Vector & { t: number; vx: number; vy: number; forces: Forces }
export type Attempt = {
  frames: Frame[]
  reached: boolean
  reason: 'target' | 'tree' | 'ground' | 'time' | 'ledge'
  time: number
  distance: number
  height: number
  peak: number
  glideRatio: number | null
}
export type Recording = {
  settings: Settings
  attempts: Record<Slot, Attempt>
  duration: number
}
export type Run = Recording & { number: number; prediction: Prediction }

const zero = (): Vector => ({ x: 0, y: 0 })
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high))
let ready: Promise<void> | undefined
export function initializePhysics() {
  return (ready ??= RAPIER.init())
}

type Traits = ReturnType<typeof profile>
const defaultPoweredFlight = {
  cruiseMps: model.batCruise,
  climbMps: model.batClimb,
  maxAcceleration: model.batMaxAcceleration,
}
function flightForces(
  species: RaceAnimal,
  body: RAPIER.RigidBody,
  s: Settings,
  t: number,
  traits: Traits,
  wingForceFactor: number,
): Forces {
  const { massKg: mass, scale, effort } = traits
  const velocity = body.linvel()
  const ax = velocity.x - s.wind,
    ay = velocity.y
  const airspeed = Math.hypot(ax, ay)
  const gravity = { x: 0, y: -mass * model.g }
  if (species.id === 'squirrel') {
    const spread = 0.55 + 0.45 * Math.min(t / model.spreadTime, 1)
    // One factor of airspeed comes from the vector components below.
    const pressure = 0.5 * model.airDensity * traits.areaM2 * spread * airspeed
    return {
      lift: {
        x: -ay * pressure * model.liftCoefficient * effort,
        y: ax * pressure * model.liftCoefficient * effort,
      },
      drag: {
        x: -ax * pressure * model.dragCoefficient,
        y: -ay * pressure * model.dragCoefficient,
      },
      gravity,
      thrust: zero(),
    }
  }
  const { cruiseMps, climbMps, maxAcceleration } = species.poweredFlight ?? defaultPoweredFlight
  const pos = body.translation()
  const remaining = Math.max(0.15, s.gap - pos.x)
  const desiredVy = clamp(
    ((s.target - pos.y) * Math.max(1, velocity.x)) / remaining,
    -model.batDescent,
    climbMps * effort,
  )
  const drag = {
    x: (-mass * 0.018 * airspeed * ax) / scale,
    y: (-mass * 0.018 * airspeed * ay) / scale,
  }
  const driveX = 2.6 * ((cruiseMps * effort) / Math.sqrt(scale) - ax) - drag.x / mass
  const driveY = Math.max(0, model.g + 4 * (desiredVy - velocity.y) - drag.y / mass)
  const limit = Math.min(
    1,
    (maxAcceleration * effort * wingForceFactor) / (scale * Math.hypot(driveX, driveY)),
  )
  return {
    lift: { x: 0, y: mass * driveY * limit },
    thrust: { x: mass * driveX * limit, y: 0 },
    gravity,
    drag,
  }
}

// A runner moves along the trail. A swimmer moves relative to the bank.
// Normal support or buoyancy balances gravity perpendicular to the course.
function courseForces(s: Settings, animal: RaceAnimal, vx: number, traits: Traits): Forces {
  const { massKg: mass, effort, scale } = traits
  const pair = challenges[s.challenge],
    terrain = terrainFor(s)
  const swimming = pair.mode === 'swim'
  const slope = !swimming && s.terrain === 2 ? (terrain.value * Math.PI) / 180 : 0
  const grip = !swimming && s.terrain === 1 ? terrain.value : 1
  const speed = vx - (swimming ? terrain.value : 0)
  const push = animal.referenceKg * animal.acceleration * scale ** 2 * effort * grip
  const resistance =
    (animal.referenceKg * animal.acceleration * scale ** 2 * speed * Math.abs(speed)) /
    animal.pace ** 2
  return {
    gravity: { x: -mass * model.g * Math.sin(slope), y: -mass * model.g * Math.cos(slope) },
    lift: { x: 0, y: mass * model.g * Math.cos(slope) },
    drag: { x: -resistance, y: 0 },
    thrust: { x: push, y: 0 },
  }
}

function takeoff(s: Settings, animal: RaceAnimal, traits: Traits) {
  const pair = challenges[s.challenge]
  if (pair.mode === 'flight') return { height: launchHeight(s), vx: s.speed, vy: 0 }
  if (pair.mode === 'jump') {
    const grip = s.terrain === 1 ? terrainFor(s).value : 1
    // Fixed push duration, with force proportional to muscle cross section.
    const speed = (animal.pace * grip * traits.effort) / traits.scale
    const angle = (s.angle * Math.PI) / 180
    return { height: 3, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) }
  }
  return { height: 0, vx: 0, vy: 0 }
}

/** Independent worlds keep the two attempts from colliding with each other. */
function attempt(k: Slot, s: Settings, traitFactor = 1, species: RaceAnimal = challenges[s.challenge][k]): Attempt {
  const { mode } = challenges[s.challenge],
    traits = profile(s, k, species)
  const glider = species.id === 'squirrel'
  const flight = mode === 'flight',
    jump = mode === 'jump',
    course = !flight && !jump
  // A dissection trial changes just one input on this fresh profile. On land
  // or in water, effort only affects the push or the speed at takeoff.
  if (!flight) traits.effort *= traitFactor
  else if (glider) traits.areaM2 *= traitFactor
  const start = takeoff(s, species, traits)
  const gravity = course
    ? courseForces(s, species, 0, traits).gravity
    : { x: 0, y: -traits.massKg * model.g }
  const world = new RAPIER.World({ x: gravity.x / traits.massKg, y: gravity.y / traits.massKg })
  world.timestep = model.dt
  try {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, start.height)
        .setLinvel(start.vx, start.vy)
        .lockRotations()
        .setCanSleep(false),
    )
    const radius = flight ? model.contactRadius * traits.scale : 0.01
    const animal = world.createCollider(
      RAPIER.ColliderDesc.ball(radius).setMass(traits.massKg),
      body,
    )
    const sensor = (w: number, h: number, x: number, y: number) =>
      world.createCollider(RAPIER.ColliderDesc.cuboid(w, h).setTranslation(x, y).setSensor(true))
    const goal = flight ? s.gap : s.distance
    const target = flight
      ? sensor(model.treeHalfWidth, model.targetHalfHeight, goal, s.target)
      : sensor(1, 15, goal + 1 + radius, jump ? start.height + ledgeRise(s) + 15 : 0)
    const barrier = course
      ? null
      : sensor(flight ? model.treeHalfWidth : 1, 20, flight ? goal : goal + 1 + radius, 15)
    const floor = course ? null : sensor(60, 1, 0, -1)
    const frames: Frame[] = []
    let reason: Attempt['reason'] = 'time',
      peak = start.height
    const steps = Math.round((flight ? model.maxTime : s.seconds) / model.dt)
    for (let step = 0; step <= steps; step++) {
      const t = step * model.dt
      const { x, y } = body.translation(),
        { x: vx, y: vy } = body.linvel()
      const forces = flight
        ? flightForces(species, body, s, t, traits, glider ? 1 : traitFactor)
        : jump
          ? { lift: zero(), drag: zero(), thrust: zero(), gravity }
          : courseForces(s, species, vx, traits)
      frames.push({ x, y, vx, vy, t, forces })
      peak = Math.max(peak, y)
      // Rapier checks overlaps at the beginning of a step. Test the final pose too,
      // including an arrival exactly on the last tick of a timed course.
      const touches = (other: RAPIER.Collider) =>
        flight
          ? world.intersectionPair(animal, other)
          : animal.intersectsShape(other.shape, other.translation(), other.rotation())
      if (touches(target)) {
        reason = 'target'
        break
      }
      if (barrier && touches(barrier)) {
        reason = jump ? 'ledge' : 'tree'
        break
      }
      if (floor && touches(floor)) {
        reason = 'ground'
        break
      }
      if (step === steps) break
      body.resetForces(true)
      body.addForce(
        {
          x: forces.lift.x + forces.drag.x + forces.thrust.x,
          y: forces.lift.y + forces.drag.y + forces.thrust.y,
        },
        true,
      )
      world.step()
    }
    const last = frames[frames.length - 1]
    const drop = start.height - last.y
    return {
      frames,
      reached: reason === 'target',
      reason,
      time: last.t,
      distance: last.x,
      height: last.y,
      peak,
      glideRatio: flight && glider && drop > 0 ? last.x / drop : null,
    }
  } finally {
    world.free()
  }
}
/** Recompute one animal from the recorded conditions, keeping both original paths intact. */
export function testTrait(run: Run, k: Slot, percent: number): Attempt {
  if (!Number.isFinite(percent) || percent < 50 || percent > 150)
    throw new RangeError('Use 50% to 150% of the recorded trait.')
  return attempt(k, run.settings, percent / 100)
}
export function simulate(settings: Settings, prediction: Prediction, number = 1): Run {
  const attempts = { first: attempt('first', settings), second: attempt('second', settings) }
  return {
    number,
    prediction,
    settings: { ...settings },
    attempts,
    duration: Math.max(attempts.first.time, attempts.second.time),
  }
}
// The roster and individual controls belong to this matchup. The arena and goal
// stay shared. Each player may set launch technique or effective push.
export type RaceEntry = { animal: RaceAnimal; technique: number }
export function simulateRace(settings: Settings, roster: Record<Slot, RaceEntry>): Recording {
  const mode = challenges[settings.challenge].mode
  function raceAttempt(slot: Slot) {
    const { animal, technique } = roster[slot]
    if (mode === 'flight') return attempt(slot, { ...settings, speed: technique }, 1, animal)
    if (mode === 'jump') return attempt(slot, { ...settings, angle: technique }, 1, animal)
    return attempt(slot, settings, technique / 100, animal)
  }
  const attempts = { first: raceAttempt('first'), second: raceAttempt('second') }
  return {
    settings: { ...settings },
    attempts,
    duration: Math.max(attempts.first.time, attempts.second.time),
  }
}

/** Live playback and slow replay sample the same recording. */
export function frameAt(flight: Attempt, t: number): Frame {
  return flight.frames[clamp(Math.floor(t / model.dt + 1e-8), 0, flight.frames.length - 1)]
}
