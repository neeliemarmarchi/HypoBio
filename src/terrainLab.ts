import { challenges, terrainFor, type Animal } from './challenges'
import { meters } from './measurements'
import { simulate, testTrait, type Attempt, type Run } from './model'
import type { Settings, Slot } from './settings'

// Each line follows its matching source-backed structure in anatomyNotes.
// Explain the physical quantity we can test, including where the link is indirect.
export const modelLinks: Record<Animal['id'], [string, string]> = {
  squirrel: [
    'A larger spread changes lift and drag. A glide that reaches the target from a hollow can pass too high from a ridge.',
    'The wrist supports the gliding membrane. Test how its area affects the glide while keeping the squirrel’s mass fixed.',
  ],
  bat: [
    'The finger bones support the wing. Test the force the entire wing can produce. Finger length stays fixed.',
    'The chest powers the wing stroke. Test the bat’s limit on wing force. The bat only uses as much as it needs.',
  ],
  cheetah: [
    'The spine helps the legs reach farther. The model combines each stride into a forward push. It cannot measure the spine’s contribution alone.',
    'The hind legs push against the ground. More leg force can help on a slope, but loose sand reduces how much push moves the cheetah forward.',
  ],
  gazelle: [
    'The back legs push the gazelle forward. Test how much of that push turns into speed on each surface.',
    'The hooves meet the ground. The model gives both animals the same grip on each surface. Test leg push with that grip.',
  ],
  leopard: [
    'A stronger push can increase takeoff speed. Ice reduces the speed the leopard can build before leaving the ledge.',
    'The tail helps with balance. The model holds the launch angle fixed and tests the speed from the legs. It cannot isolate tail balance.',
  ],
  bharal: [
    'Legs supply the push at takeoff. Compare how far the same change in speed carries the bharal from rock and ice.',
    'Hooves contact the rock. The model reduces takeoff speed on ice for both animals, without giving either a special grip advantage.',
  ],
  fox: [
    'The fox lands on its front legs. The model combines all four legs into one push. See how that push works on soft mud.',
    'Paws transfer force to the ground. Mud reduces how much of the legs’ push moves the fox forward.',
  ],
  hare: [
    'The hind legs supply much of the hare’s push. See how the same increase in effort works on grass and uphill.',
    'The hind feet contact the ground during a bound. Test the push through the feet while foot length stays fixed.',
  ],
  kangaroo: [
    'Tendons return energy to a hop. Test the total push from a hop. The model does not track elastic energy separately.',
    'The feet push on the ground at takeoff. Compare how much forward push works on hard earth and sand.',
  ],
  emu: [
    'Leg muscles supply the push for each stride. Uphill, gravity pulls back along the trail.',
    'The toes meet the ground. Test the combined leg push on different surfaces while the number of toes stays fixed.',
  ],
  jaguar: [
    'The forelegs push water back. A stronger paddle can help the jaguar make progress against a current.',
    'The paws act like paddles. Test the push through the water while paw size stays fixed.',
  ],
  capybara: [
    'Webbing helps the feet push water back. Test total paddling force with and against the current.',
    'High nostrils help with breathing. Breathing is outside this model, so test propulsion from the webbed feet instead.',
  ],
}

// Calculate the unchanged pair once per surface. Keep the original run intact.
export function terrainBaselines(record: Run) {
  return challenges[record.settings.challenge].terrains.map((_, terrain) =>
    terrain === record.settings.terrain
      ? record
      : simulate({ ...record.settings, terrain }, record.prediction, record.number),
  )
}

export function compareTerrains(baselines: Run[], subject: Slot, percent: number) {
  return baselines.map((base) => {
    const original = base.attempts[subject]
    const changed = percent === 100 ? original : testTrait(base, subject, percent)
    const attempts = { ...base.attempts, [subject]: changed }
    const race: Run = {
      ...base,
      attempts,
      duration: Math.max(attempts.first.time, attempts.second.time),
    }
    return { terrain: terrainFor(base.settings), base, original, changed, race }
  })
}

export type TerrainTrial = ReturnType<typeof compareTerrains>[number]

export function courseGoal(s: Settings) {
  const { mode } = challenges[s.challenge]
  if (mode === 'flight') return `${s.gap} m gap · target at ${s.target} m`
  if (mode === 'jump') return `${s.distance} m gap · ${s.angle}° takeoff`
  return `${s.distance} m in ${s.seconds} s`
}

export function performanceMetric(s: Settings, a: Attempt) {
  const mode = challenges[s.challenge].mode
  if (mode === 'flight' || mode === 'jump') {
    if (a.reason === 'ground' || a.reason === 'time') return a.distance.toFixed(2) + ' m across'
    return meters(a.height) + ' high'
  }
  // Distinguish a shortfall from the finish time even when rounding is close.
  return a.reached ? a.time.toFixed(2) + ' s' : a.distance.toFixed(2) + ' m'
}

export function comparisonSummary(trials: TerrainTrial[], subject: Slot, percent: number) {
  const s = trials[0].base.settings,
    name = challenges[s.challenge][subject].short
  const count = trials.filter((t) => t.changed.reached).length
  const total = `At ${percent}%, the ${name.toLowerCase()} reached the goal in ${count} of ${trials.length} environments.`
  if (percent === 100) return total + ' Move the slider to test a different value.'
  const flips = trials.filter((t) => t.original.reached !== t.changed.reached)
  if (!flips.length) return total + ' The outcome stayed the same on each terrain.'
  return (
    total +
    ' ' +
    flips
      .map(
        (t) =>
          t.terrain.name +
          (t.changed.reached
            ? ' changed from a miss to a success.'
            : ' changed from a success to a miss.'),
      )
      .join(' ')
  )
}

// Always compare against the same animal on the same terrain.
export function explainRace(t: TerrainTrial, subject: Slot, percent: number) {
  const { original, changed, race } = t
  const s = race.settings,
    pair = challenges[s.challenge],
    name = 'The ' + pair[subject].short.toLowerCase()
  if (percent === 100) return 'Both animals are using their original traits.'
  if (pair.mode === 'sprint' || pair.mode === 'swim') {
    if (!changed.reached) {
      const short = s.distance - changed.distance
      return `${name} was ${short < 0.005 ? 'less than 0.01' : short.toFixed(2)} m short when time ran out.`
    }
    if (!original.reached)
      return `${name} now finishes in ${changed.time.toFixed(2)} s. At 100% it was ${(s.distance - original.distance).toFixed(2)} m short.`
    const delta = changed.time - original.time
    return delta === 0
      ? 'The finish time stayed the same.'
      : `${name} finished ${Math.abs(delta).toFixed(2)} s ${delta < 0 ? 'faster' : 'slower'} than at 100%.`
  }
  if (changed.reason === 'ground') return name + ' landed before the far side.'
  if (changed.reason === 'time') return name + ' ran out of time.'
  if (pair.mode === 'flight') {
    const where = changed.reached ? 'in' : changed.height > s.target ? 'above' : 'below'
    return `${name} arrived ${where} the target zone at ${meters(changed.height)}.`
  }
  return name + (changed.reached ? ' cleared the far edge.' : ' hit the ledge below the top.')
}
