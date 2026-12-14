import { challenges, type Animal } from './challenges'
import type { Run } from './model'
import type { Slot } from './settings'

export type Scenario = 'injury' | 'rest' | 'steady'
export type Focus = 'front' | 'back' | 'wing' | 'chest' | 'head'
type Sign = [Focus, string]
export type CareStep = {
  scene: 'observe' | 'call' | 'exam' | 'quiet' | 'breathing' | 'review'
  title: string
  detail: string
}
export const careSources = {
  clinic: 'https://vetmed.illinois.edu/wildlife/time-to-triage/',
  help: 'https://www.wildlifecenter.org/help-advice/sick-and-injured-wildlife',
  bats: 'https://www.cdc.gov/rabies/prevention/bats.html',
}

// The solver ends at contact or the time limit. Only this sentence describes the actual run.
function observation(run: Run, slot: Slot) {
  const { settings: s } = run
  const a = run.attempts[slot]
  const mode = challenges[s.challenge].mode
  if (a.reason === 'tree')
    return `Reached the tree at ${a.height.toFixed(2)} m, ${a.height > s.target ? 'above' : 'below'} the target zone.`
  if (a.reason === 'ledge') return `Met the far ledge below its top after ${a.time.toFixed(2)} s.`
  if (a.reason === 'ground') return `Reached the ground after traveling ${a.distance.toFixed(1)} m.`
  if (mode === 'sprint' || mode === 'swim')
    return `Time ran out ${Math.max(0, s.distance - a.distance).toFixed(2)} m short of the goal.`
  return `Time ran out after ${a.time.toFixed(2)} s.`
}

function limb(animal: Animal): { focus: Focus; name: string; sign: string; check: string } {
  if (animal.id === 'bat')
    return {
      focus: 'wing',
      name: 'wing',
      sign: 'One wing hangs lower than the other.',
      check: 'A puffy spot is visible near the bend of that wing.',
    }
  if (animal.id === 'squirrel')
    return {
      focus: 'front',
      name: 'front paw',
      sign: 'One front paw has a small puffy spot.',
      check: 'It avoids gripping the branch with that paw again.',
    }
  const name = animal.id === 'emu' ? 'leg' : 'hind leg'
  return {
    focus: 'back',
    name,
    sign: `It keeps weight off one ${name}.`,
    check: 'A small puffy spot is visible on the same leg.',
  }
}

// A miss opens a case, never a medical prediction. The same run can support other stories.
export function careCase(run: Run, slot: Slot, variation = 0) {
  const a = run.attempts[slot]
  if (a.reached) return null
  const pair = challenges[run.settings.challenge]
  const animal = pair[slot]
  const part = limb(animal)
  const motion =
    pair.mode === 'swim'
      ? 'paddling'
      : animal.id === 'bat'
        ? 'wingbeats'
        : animal.id === 'squirrel'
          ? 'climbing'
          : animal.id === 'kangaroo'
            ? 'hopping'
            : 'steps'
  const start: Scenario =
    a.reason === 'time'
      ? slot === 'first'
        ? 'rest'
        : 'steady'
      : a.reason === 'tree' && animal.id === 'squirrel' && a.height > run.settings.target
        ? 'steady'
        : 'injury'
  const scenarios: Scenario[] = ['injury', 'rest', 'steady']
  const answer = scenarios[(scenarios.indexOf(start) + variation) % 3]
  const signs: Record<Scenario, Sign[]> = {
    injury: [
      [part.focus, part.sign],
      ['head', 'It turns toward nearby sounds.'],
      [part.focus, part.check],
    ],
    rest: [
      ['chest', 'Its breathing looks fast just after the effort.'],
      ['chest', 'Breathing slows during a quiet pause.'],
      [part.focus, `It moves evenly on both sides when it starts again.`],
    ],
    steady: [
      ['head', 'It looks around and follows nearby movement.'],
      [part.focus, `The animal moves evenly on both sides.`],
      ['chest', 'Breathing stays steady as it continues moving.'],
    ],
  }
  const choices: Record<Scenario, string> = {
    injury: `A possible ${part.name} injury`,
    rest: 'A short rest after hard work',
    steady: 'Steady movement with no visible problem',
  }
  const why: Record<Scenario, string> = {
    injury: `Two clues point to the same ${part.name}. That is a reason for an expert to check it. These clues alone cannot tell us the cause.`,
    rest: 'Breathing slowed during the pause and movement was even afterward. That pattern fits recovery after effort.',
    steady:
      'Movement stayed even and breathing stayed steady. Missing a goal alone tells us very little about health.',
  }
  const steps: CareStep[] =
    answer === 'injury'
      ? [
          {
            scene: 'call',
            title: 'Call for help',
            detail:
              'An adult reports the location and signs to a licensed wildlife rehabilitator. Everyone stays back.',
          },
          {
            scene: 'exam',
            title: 'Check the whole animal',
            detail: `At the clinic, the wildlife team checks breathing and posture, then examines the ${part.name}. The diagram shows normal anatomy for comparison.`,
          },
          {
            scene: 'quiet',
            title: 'Protect and monitor',
            detail:
              'In this story the vet finds a scrape and covers it with a dressing. The wildlife team monitors the animal in a quiet space.',
          },
          {
            scene: 'review',
            title: 'Recheck movement',
            detail: `The team checks ${motion} and other survival skills over time. Care continues until specialists decide what is safe.`,
          },
        ]
      : [
          {
            scene: 'observe',
            title: 'Give it space',
            detail:
              'The observers stay well back. They keep people and pets away so the animal can move freely.',
          },
          {
            scene: 'breathing',
            title: 'Watch breathing',
            detail:
              answer === 'rest'
                ? 'From a distance, the observers notice breathing slowing as the animal pauses.'
                : 'A distant view shows a steady breathing pattern. The observers leave the animal undisturbed.',
          },
          {
            scene: 'quiet',
            title: 'Allow quiet time',
            detail:
              'Time passes without anyone approaching or trying to feed the animal. Later, the observers look again.',
          },
          {
            scene: 'review',
            title: 'Check for a change',
            detail: `The observers see steady movement and leave the animal in the wild. If anything looks wrong, an adult can call a wildlife expert.`,
          },
        ]
  const offset = (run.number + animal.id.length + variation * 2) % 3
  return {
    slot,
    animal,
    observation: observation(run, slot),
    answer,
    focus: part.focus,
    signs: signs[answer],
    why: why[answer],
    steps,
    options: scenarios.map((_, i) => {
      const id = scenarios[(i + offset) % 3]
      return { id, label: choices[id] }
    }),
  }
}
export type CareCase = NonNullable<ReturnType<typeof careCase>>
