import { challengeIds, challenges, type RaceAnimal, type RaceEvent, type ChallengeId } from './challenges'
import { meters } from './measurements'
import type { Attempt, Recording } from './model'
import { raceSpecies, type FieldNote } from './raceSpecies'
import { initialSettings, type Slot } from './settings'

export const eventNames = {
  sprint: 'Land race',
  jump: 'Ravine leap',
  swim: 'River crossing',
  flight: 'Forest flight',
}

export type EventKind = RaceEvent
export const events = Object.keys(eventNames) as EventKind[]
export type Competitor = { animal: RaceAnimal; event: EventKind; note?: FieldNote }
const labAnimals = challengeIds.flatMap((id) => {
  const { mode: event, first, second } = challenges[id]
  return [first, second].map((animal) => ({ animal, event }))
})
export const competitors: Competitor[] = [...labAnimals, ...raceSpecies]

const terrainOrder = {
  forest: [1, 0, 2], // Raised ridge, level forest, low hollow.
  river: [2, 0, 1], // Downstream, still water, upstream.
  savanna: [0, 1, 2],
  alpine: [0, 1, 2],
  meadow: [0, 1, 2],
  outback: [0, 1, 2],
} satisfies Record<ChallengeId, number[]>

export const difficultyNames = ['Easy', 'Moderate', 'Hard'] as const

// Every event has a terrain at every difficulty. Draw the level first, then a
// course within that event so each level is equally likely on the land races too.
export function drawCourse(event: EventKind, random = Math.random) {
  const courses = challengeIds.filter((id) => challenges[id].mode === event)
  const level = Math.floor(random() * difficultyNames.length)
  const id = courses[Math.floor(random() * courses.length)]
  const settings = initialSettings(id)
  settings.terrain = terrainOrder[id][level]
  return { settings, difficulty: difficultyNames[level] }
}

export function techniqueFor(event: EventKind) {
  if (event === 'flight')
    return { label: 'Launch speed', unit: 'm/s', min: 3, max: 9, step: 0.1, hint: 'Change the speed at the starting branch.' }
  if (event === 'jump')
    return { label: 'Takeoff angle', unit: '°', min: 15, max: 70, step: 1, hint: 'Try balancing forward travel and jump height.' }
  return {
    label: event === 'swim' ? 'Paddling effort' : 'Stride effort',
    unit: '%', min: 80, max: 120, step: 5,
    hint: 'Set how hard each animal pushes.',
  }
}

export type RaceOutcome = Slot | 'tie' | 'no-finish'

export function raceOutcome({ attempts }: Recording): RaceOutcome {
  const { first, second } = attempts
  if (first.reached && !second.reached) return 'first'
  if (second.reached && !first.reached) return 'second'
  if (!first.reached && !second.reached) return 'no-finish'
  if (first.time === second.time) return 'tie'
  return first.time < second.time ? 'first' : 'second'
}

export function raceMeasurement(attempt: Attempt, event: EventKind) {
  const time = attempt.time.toFixed(2) + ' s'
  if (attempt.reached) return time + ' to reach the goal'
  const distance = attempt.distance.toFixed(2) + ' m across'
  if (event === 'flight' || event === 'jump')
    return distance + ' · ' + meters(attempt.height) + ' final height'
  return distance + ' in ' + time
}

// A race compares finish times, unlike a solo experiment where both can win.
export const racePredictions = {
  'first-fast': 'Player 1 finishes faster',
  'second-fast': 'Player 2 finishes faster',
  'first-only': 'Only Player 1 reaches the goal',
  'second-only': 'Only Player 2 reaches the goal',
  tie: 'Both finish at the same time',
  'no-finish': 'Neither reaches the goal',
}

export function raceVerdict(run: Recording, prediction: string) {
  const result = raceOutcome(run)
  const both = run.attempts.first.reached && run.attempts.second.reached
  const answer = result === 'first' || result === 'second'
    ? (`${result}-${both ? 'fast' : 'only'}` as const) : result
  return prediction === answer ? 'Your prediction and reason matched.' :
    'Check your prediction. ' + racePredictions[answer] + '.'
}

export function comebackCoach(before: Recording, after: Recording, slot: Slot, event: EventKind) {
  const a = before.attempts[slot], b = after.attempts[slot]
  const compare = `Before, ${raceMeasurement(a, event)}. Now, ${raceMeasurement(b, event)}.`
  const observation = a.reached && b.reached
    ? b.time < a.time ? 'You cut your time.' : b.time > a.time ? 'The finish took longer.' : 'The time stayed the same.'
    : a.reached !== b.reached ? b.reached ? 'You reached a goal you missed before.' : 'This time you missed the goal.'
    : 'Both attempts fell short.'
  return `${observation} ${compare} Only your setting changed. Would it help on another terrain? Try the same two settings there.`
}
