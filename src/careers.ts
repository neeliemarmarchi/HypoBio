import { challenges, type RaceAnimal } from './challenges'
import { frameAt, type Attempt, type Recording } from './model'
import { model } from './science'
import type { Slot } from './settings'

const atTree = (a: Attempt) => a.reason === 'target' || a.reason === 'tree'
const metres = (value: number) => value.toFixed(2) + ' m'

// Use only the recorded attempt. A player can edit the controls before opening this.
export function careerNote(
  run: Recording,
  previous: Recording | null,
  racer?: { slot: Slot; animal: RaceAnimal },
) {
  const { challenge, distance, gap } = run.settings
  const slot = racer?.slot ?? 'first'
  const animal = racer?.animal ?? challenges[challenge].first
  const owner = racer ? (slot === 'first' ? 'Player 1’s' : 'Player 2’s') : 'Your'
  const who = owner + ' ' + animal.short.toLowerCase()
  const a = run.attempts[slot]
  const travel = metres(Math.min(distance, a.distance))
  const time = a.time.toFixed(2) + ' s'

  function note(job: string, question: string) {
    return `<details class="career">
      <summary>Who uses this number?</summary>
      <div><strong>${job}</strong>${question}</div>
    </details>`
  }

  switch (challenge) {
    case 'forest': {
      const job = 'Wildlife biologist'
      if (!atTree(a))
        return note(job,
          `${who} traveled ${metres(a.distance)} across a ${gap} m gap. Where would you add a tree to help it cross?`)
      const before = previous?.attempts[slot]
      if (before && previous?.settings.gap === gap && atTree(before) && metres(before.height) !== metres(a.height)) {
        const zone = metres(2 * model.targetHalfHeight)
        return note(job,
          `${who} reached the tree at ${metres(before.height)} and ${metres(a.height)}. Could one landing zone ${zone} tall cover both heights?`)
      }
      return note(job,
        `${who} reached the tree at ${metres(a.height)}. How high would you put a landing branch to help it cross a road?`)
    }
    case 'savanna':
      return note('Biomechanics researcher',
        `${who} covered ${metres(frameAt(a, 1).x)} in the first second. Did it lead the whole way? Check the slow replay.`)
    case 'alpine':
      return note('Robotics engineer',
        `${who} traveled ${metres(a.distance)} in one leap. Before copying that jump for a robot, what would you check about the landing?`)
    case 'meadow':
      return note('Urban ecologist',
        `${who} covered ${travel} in ${time}. Where would you put a trail camera to catch it coming back?`)
    case 'outback':
      return note('Movement ecologist',
        `${who} covered ${travel} in ${time}. Could two GPS dots tell you if it stopped along the way? Check the replay.`)
    case 'river':
      return note('Fisheries biologist',
        `${who} swam ${travel} in ${time}. To find out if a fish could make that crossing, what would you measure about the current?`)
  }
}
