import { meters } from './measurements'
import { challenges, terrainFor, type RaceAnimal } from './challenges'
import { frameAt, type Attempt, type Recording } from './model'
import { model } from './science'
import { jobFor, type Job, type Puzzle } from './professionsData'
import type { Slot } from './settings'

const atTree = (a: Attempt) => a.reason === 'target' || a.reason === 'tree'
export type FieldCase = { job: Job; label: string; puzzle: Puzzle }

// Read recorded attempts only. Sliders and animal controls can already have changed.
export function careerCase(
  run: Recording,
  previous: Recording | null,
  racer?: { slot: Slot; animal: RaceAnimal },
): FieldCase {
  const { challenge, distance, gap } = run.settings
  const slot = racer?.slot ?? 'first'
  const animal = racer?.animal ?? challenges[challenge].first
  const owner = racer ? (slot === 'first' ? 'Player 1’s' : 'Player 2’s') : 'Your'
  const who = owner + ' ' + animal.short.toLowerCase()
  const a = run.attempts[slot]
  const travel = meters(Math.min(distance, a.distance))
  const seconds = Number(a.time.toFixed(2))
  const time = seconds.toFixed(2) + ' s'
  const record = (puzzle: Puzzle) => ({
    job: jobFor[challenge],
    label: racer ? 'Your race' : challenges[challenge].title + ' · Your run',
    puzzle,
  })

  switch (challenge) {
    case 'forest': {
      if (!atTree(a)) return record({
        clue: `${who} traveled ${meters(a.distance)} across a ${gap} m gap and didn’t reach the far tree.`,
        question: 'How could you test whether a closer tree helps?',
        choices: ['Change the gap and wind together', 'Shorten only the gap', 'Make the animal heavier'],
        answer: 1,
        why: 'Move just the tree. Keep the launch, wind and animal the same so you can tell what the shorter gap changed.',
      })
      const before = previous?.attempts[slot]
      const height = meters(a.height)
      if (before && previous?.settings.gap === gap && atTree(before) && meters(before.height) !== height) {
        // The question asks about the two displayed center heights, not contact circles.
        const cm = (h: number) => Math.round(Number(h.toFixed(2)) * 100)
        const apart = Math.abs(cm(before.height) - cm(a.height))
        const band = Math.round(2 * model.targetHalfHeight * 100)
        return record({
          clue: `${who} reached the tree at ${meters(before.height)} and ${height}. A landing zone is ${meters(band / 100)} tall.`,
          question: 'Could one band cover both displayed heights if you could place it anywhere?',
          choices: ['Yes', 'No', 'We need the flight times'],
          answer: apart <= band ? 0 : 1,
          why: `The marks are ${apart} cm apart. The band spans ${band} cm. ${apart <= band
            ? 'Put its bottom edge at the lower mark and it will cover both.'
            : 'Even with one mark at the bottom edge, the other would be above the top.'}`,
        })
      }
      const others = [meters(a.height + 0.75), meters(a.height + 1.5)]
      return record({
        clue: `${who} reached the far tree at ${height} above the ground.`,
        question: 'Which landing branch would line up with that path at the tree?',
        choices: [others[1], height, others[0]],
        answer: 1,
        why: `The path ends at ${height}. A biologist would check many crossings before choosing a height for a real structure.`,
      })
    }
    case 'savanna': {
      const t = Math.min(1, a.time, run.attempts[slot === 'first' ? 'second' : 'first'].time)
      const position = (k: Slot) => Math.round(Math.min(distance, frameAt(run.attempts[k], t).x) * 100)
      const other = slot === 'first' ? 'second' : 'first'
      const x = position(slot), y = position(other)
      return record({
        clue: `${who} covered ${meters(x / 100)} in ${t.toFixed(2)} s. The other runner covered ${meters(y / 100)} in the same time.`,
        question: 'Who was ahead at that instant, using the displayed distances?',
        choices: [who, 'The other runner', 'They were level'],
        answer: x > y ? 0 : x < y ? 1 : 2,
        why: `Compare the two positions at the same time. The gap was ${meters(Math.abs(x - y) / 100)}. Check slow replay to see if the lead changed.`,
      })
    }
    case 'alpine': {
      const reach = Number(a.distance.toFixed(2)) + 0.5
      return record({
        clue: `${who} traveled ${meters(a.distance)} horizontally in ${time}. Imagine a robot can jump 50 cm farther. The gap is ${meters(distance)} wide.`,
        question: 'How far across could the robot jump?',
        choices: ['Short of the edge', 'Exactly to the edge', 'Past the edge'],
        answer: reach < distance ? 0 : reach === distance ? 1 : 2,
        why: `Add 0.50 m to get ${meters(reach)}. Compare that with the ${meters(distance)} gap. You’d also need to check the robot’s height to know if it clears the ledge.`,
      })
    }
    case 'meadow':
      return record({
        clue: `${who} covered ${travel} in ${time}. A trail camera starts filming at the first step and stops at 3.00 s.`,
        question: 'When would the run end in that video?',
        choices: ['Before the last frame', 'At the last frame', 'After filming stops'],
        answer: seconds < 3 ? 0 : seconds === 3 ? 1 : 2,
        why: `Compare ${time} with 3.00 s. ${seconds > 3
          ? 'The camera would miss the end. Extend the clip to see the whole run.'
          : 'The clip is long enough to show the whole run if the animal stays in view.'}`,
      })
    case 'outback':
      return record({
        clue: `${who} covered ${travel} in ${time}. Imagine a GPS tag saved only the start and end points.`,
        question: 'Would those two points tell you whether the animal stopped on the way?',
        choices: ['Yes, it kept moving', 'No, we need more positions', 'Yes, it stopped once'],
        answer: 1,
        why: 'Different trips can have the same endpoints and total time. In slow replay you can check positions between those points.',
      })
    case 'river': {
      const current = terrainFor(run.settings).value
      const flow = current === 0 ? 'The water is still.'
        : `The current flows ${current < 0 ? 'against it' : 'with it'} at ${Math.abs(current)} m/s.`
      const speed = 1 + current
      return record({
        clue: `${who} swam ${travel} in ${time}. Imagine a fish swimming the same way at 1.0 m/s through the water. ${flow}`,
        question: 'From the bank, how far would you see the fish move in one second?',
        choices: ['0.40 m', '1.00 m', '1.60 m'],
        answer: current < 0 ? 0 : current === 0 ? 1 : 2,
        why: `${current === 0 ? 'Still water adds no push.' : current < 0
          ? 'Subtract the opposing current from the fish’s speed.' : 'Add the current to the fish’s speed.'} The fish gains ${meters(speed)} per second toward the far bank.`,
      })
    }
  }
}
