import { challenges, ledgeRise, profile } from './challenges'
import { observedWinner, summarize } from './evidence'
import type { Attempt, Run } from './model'
import { model } from './science'
import type { Settings, Slot } from './settings'
import { meters, zoneRange } from './measurements'

const launchSpeed = (a: Attempt) => Math.hypot(a.frames[0].vx, a.frames[0].vy)

// Describe the actual contact. A squirrel can miss above a low target, too.
export function measurement(s: Settings, a: Attempt) {
  const mode = challenges[s.challenge].mode
  if (a.reason === 'ground') return 'Ground after ' + meters(a.distance)
  if (mode === 'flight') {
    if (a.reason === 'time') return meters(a.distance) + ' across at timeout'
    const where = a.reached
      ? 'in the zone'
      : a.height > s.target
        ? 'above the zone'
        : 'below the zone'
    return meters(a.height) + ' high · ' + where
  }
  if (mode === 'jump') {
    if (a.reason === 'time') return meters(a.distance) + ' across at timeout'
    return (
      meters(a.height) + ' high at the far edge · ' + launchSpeed(a).toFixed(1) + ' m/s takeoff'
    )
  }
  return meters(Math.min(a.distance, s.distance)) + ' in ' + a.time.toFixed(2) + ' s'
}

export function resultSummary(run: Run) {
  const s = run.settings,
    pair = challenges[s.challenge],
    winner = observedWinner(summarize(run))
  const title = {
    both: 'Both reached the goal.',
    neither: 'Neither reached the goal.',
    first: 'Only the ' + pair.first.short.toLowerCase() + ' reached the goal.',
    second: 'Only the ' + pair.second.short.toLowerCase() + ' reached the goal.',
  }[winner]
  if (pair.mode === 'flight') {
    const glide = run.attempts.first
    const difference = glide.height - s.target
    const where =
      glide.reason === 'ground'
        ? 'It landed before the tree.'
        : glide.reason === 'time'
          ? 'It ran out of time before the tree.'
          : Math.abs(difference) < 0.005
            ? 'It glided to the center of the zone.'
            : 'It arrived ' +
              meters(Math.abs(difference)) +
              (difference > 0 ? ' above ' : ' below ') +
              'the center.'
    return {
      title,
      text:
        'The target was centered at ' +
        meters(s.target) + '. Target zone ' + zoneRange(s.target) +
        '. The squirrel’s membrane gives it lift, but it glides without flapping. ' +
        where +
        ' The bat can use powered wingbeats to steer toward the zone.',
    }
  }
  if (pair.mode === 'jump') {
    const edge = 3 + ledgeRise(s)
    return {
      title,
      text: `Both needed to clear a ${edge} m high edge across a ${s.distance} m gap. A faster push-off at the same angle gives gravity less time to pull the animal down before the edge.`,
    }
  }
  const action =
    pair.mode === 'swim'
      ? 'Paddling pushes against water resistance.'
      : 'Legs push against the ground. Resistance increases with speed.'
  const average = (a: Attempt) => (Math.min(a.distance, s.distance) / a.time).toFixed(2)
  const required = (s.distance / s.seconds).toFixed(2)
  const first = pair.first.short.toLowerCase(),
    second = pair.second.short.toLowerCase()
  return {
    title,
    text: `${action} To cover ${s.distance} m in ${s.seconds} s, each needed to average ${required} m/s. The ${first} averaged ${average(run.attempts.first)} m/s and the ${second} averaged ${average(run.attempts.second)} m/s.`,
  }
}

// Read the actual push and launch speed so footing and individual presets are included.
export function traitFor(run: Run, k: Slot) {
  const s = run.settings,
    mode = challenges[s.challenge].mode,
    a = run.attempts[k]
  if (mode === 'flight') {
    const traits = profile(s, k)
    return k === 'first'
      ? {
          name: 'Membrane area',
          value: traits.areaM2 * 10000,
          unit: 'cm²',
          hint: 'Area changes lift and drag while body mass stays the same.',
        }
      : {
          name: 'Maximum wing force',
          value: (traits.massKg * model.batMaxAcceleration * traits.effort) / traits.scale,
          unit: 'N',
          hint: 'The bat only uses as much wing force as it needs, up to this limit.',
        }
  }
  if (mode === 'jump')
    return {
      name: 'Takeoff speed',
      value: launchSpeed(a),
      unit: 'm/s',
      hint: 'Change the speed from the legs’ push while keeping the takeoff angle fixed.',
    }
  return mode === 'swim'
    ? {
        name: 'Paddling force',
        value: a.frames[0].forces.thrust.x,
        unit: 'N',
        hint: 'Change the push from paddling while the current and body mass stay fixed.',
      }
    : {
        name: 'Leg push',
        value: a.frames[0].forces.thrust.x,
        unit: 'N',
        hint: 'Change the forward push from the legs while the terrain and body mass stay fixed.',
      }
}
