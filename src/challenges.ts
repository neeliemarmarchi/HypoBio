import { facts, reference, squirrelTraits } from './science'
import { fieldFacts } from './fieldFacts'
import type { Settings, Slot } from './settings'

export type Fact = { text: string; source: string; url: string }
export const challengeIds = ['forest', 'savanna', 'alpine', 'meadow', 'outback', 'river'] as const
export type ChallengeId = (typeof challengeIds)[number]
export type RaceAnimal = {
  id: string
  name: string
  short: string
  latin: string
  movement: string
  // Hypothetical individual mass presets in kg, then example pace and acceleration.
  referenceKg: number
  femaleKg: number
  maleKg: number
  pace: number
  acceleration: number
  poweredFlight?: { cruiseMps: number; climbMps: number; maxAcceleration: number }
}
export type Animal = RaceAnimal & { id: 'squirrel' | 'bat' | keyof typeof fieldFacts }
export type RaceEvent = 'flight' | 'sprint' | 'jump' | 'swim'

type Terrain = { name: string; effect: string; value: number }
type Challenge = {
  title: string
  region: string
  place: string
  mode: RaceEvent
  question: string
  first: Animal
  second: Animal
  terrains: Terrain[]
  distance: number
  seconds: number
  range: readonly [number, number, number]
}
const ground = (firm: string, soft: string): Terrain[] => [
  { name: firm, effect: 'Level ground gives full traction.', value: 1 },
  { name: soft, effect: 'Loose footing cuts the push from each stride by 30%.', value: 0.7 },
  { name: 'Uphill trail', effect: 'Both animals climb a 10° slope against gravity.', value: 10 },
]
// New numerical presets are teaching examples, not population measurements.
// The age and mass selectors choose individuals. Only their physical traits enter the solver.
export const challenges: Record<ChallengeId, Challenge> = {
  forest: {
    title: 'Forest flight',
    region: 'North America',
    place: 'Boreal forest',
    mode: 'flight',
    question:
      'Can a northern flying squirrel and a big brown bat reach the same target on the next tree?',
    first: {
      id: 'squirrel',
      name: 'Northern flying squirrel',
      short: 'Squirrel',
      latin: 'Glaucomys sabrinus',
      movement: 'Glider',
      referenceKg: reference.squirrelMassKg,
      femaleKg: 0.103,
      maleKg: 0.095,
      pace: 0,
      acceleration: 0,
    },
    second: {
      id: 'bat',
      name: 'Big brown bat',
      short: 'Bat',
      latin: 'Eptesicus fuscus',
      movement: 'Powered flyer',
      referenceKg: reference.batMassKg,
      femaleKg: 0.016,
      maleKg: 0.014,
      pace: 0,
      acceleration: 0,
    },
    terrains: [
      {
        name: 'Level forest',
        effect: 'The launch branch is 9.8 m above the far tree’s base.',
        value: 0,
      },
      { name: 'Raised ridge', effect: 'The ridge raises the launch branch by 1.5 m.', value: 1.5 },
      { name: 'Low hollow', effect: 'The hollow lowers the launch branch by 1.5 m.', value: -1.5 },
    ],
    distance: 12,
    seconds: 8,
    range: [6, 20, 0.5],
  },
  savanna: {
    title: 'Savanna sprint',
    region: 'Africa',
    place: 'Serengeti plains',
    mode: 'sprint',
    question: 'Can a cheetah and a Thomson’s gazelle both reach the shade of an acacia in {time}?',
    first: {
      id: 'cheetah',
      name: 'Cheetah',
      short: 'Cheetah',
      latin: 'Acinonyx jubatus',
      movement: 'Sprinter',
      referenceKg: 45,
      femaleKg: 40,
      maleKg: 50,
      pace: 23,
      acceleration: 8.8,
    },
    second: {
      id: 'gazelle',
      name: 'Thomson’s gazelle',
      short: 'Gazelle',
      latin: 'Eudorcas thomsonii',
      movement: 'Runner',
      referenceKg: 23,
      femaleKg: 20,
      maleKg: 27,
      pace: 18,
      acceleration: 6.7,
    },
    terrains: ground('Firm grassland', 'Loose sand'),
    distance: 48,
    seconds: 4,
    range: [10, 95, 1],
  },
  alpine: {
    title: 'Ravine leap',
    region: 'Asia',
    place: 'Himalayan cliffs',
    mode: 'jump',
    question: 'Can a snow leopard and a bharal clear the same rocky ravine in one leap?',
    first: {
      id: 'leopard',
      name: 'Snow leopard',
      short: 'Leopard',
      latin: 'Panthera uncia',
      movement: 'Leaper',
      referenceKg: 42,
      femaleKg: 38,
      maleKg: 48,
      pace: 9.8,
      acceleration: 0,
    },
    second: {
      id: 'bharal',
      name: 'Bharal',
      short: 'Bharal',
      latin: 'Pseudois nayaur',
      movement: 'Leaper',
      referenceKg: 55,
      femaleKg: 45,
      maleKg: 65,
      pace: 8.6,
      acceleration: 0,
    },
    terrains: [
      { name: 'Bare rock', effect: 'Both ledges are level, with a firm takeoff.', value: 1 },
      { name: 'Icy rock', effect: 'Less grip cuts takeoff speed by 18%.', value: 0.82 },
      { name: 'Higher ledge', effect: 'The far ledge rises 0.8 m above takeoff.', value: 0.8 },
    ],
    distance: 8,
    seconds: 3,
    range: [3, 13, 0.25],
  },
  meadow: {
    title: 'Meadow dash',
    region: 'Europe',
    place: 'Woodland edge',
    mode: 'sprint',
    question: 'Can a red fox and a European hare reach the hedgerow in {time}?',
    first: {
      id: 'fox',
      name: 'Red fox',
      short: 'Fox',
      latin: 'Vulpes vulpes',
      movement: 'Runner',
      referenceKg: 6,
      femaleKg: 5.2,
      maleKg: 6.6,
      pace: 12,
      acceleration: 5.4,
    },
    second: {
      id: 'hare',
      name: 'European hare',
      short: 'Hare',
      latin: 'Lepus europaeus',
      movement: 'Bounder',
      referenceKg: 4,
      femaleKg: 4.1,
      maleKg: 3.9,
      pace: 15,
      acceleration: 7.2,
    },
    terrains: ground('Short grass', 'Soft mud'),
    distance: 25,
    seconds: 3.5,
    range: [5, 65, 1],
  },
  outback: {
    title: 'Outback bound',
    region: 'Oceania',
    place: 'Australian outback',
    mode: 'sprint',
    question: 'Can a hopping red kangaroo and a running emu make it to the waterhole in {time}?',
    first: {
      id: 'kangaroo',
      name: 'Red kangaroo',
      short: 'Kangaroo',
      latin: 'Osphranter rufus',
      movement: 'Hopper',
      referenceKg: 48,
      femaleKg: 32,
      maleKg: 64,
      pace: 14,
      acceleration: 6.6,
    },
    second: {
      id: 'emu',
      name: 'Emu',
      short: 'Emu',
      latin: 'Dromaius novaehollandiae',
      movement: 'Runner',
      referenceKg: 38,
      femaleKg: 40,
      maleKg: 36,
      pace: 13,
      acceleration: 5.4,
    },
    terrains: ground('Hard red earth', 'Sandy track'),
    distance: 39,
    seconds: 4.5,
    range: [8, 75, 1],
  },
  river: {
    title: 'River crossing',
    region: 'South America',
    place: 'Pantanal wetlands',
    mode: 'swim',
    question: 'Can a jaguar and a capybara swim to the far bank in {time}?',
    first: {
      id: 'jaguar',
      name: 'Jaguar',
      short: 'Jaguar',
      latin: 'Panthera onca',
      movement: 'Swimmer',
      referenceKg: 82,
      femaleKg: 74,
      maleKg: 90,
      pace: 2.2,
      acceleration: 2.4,
    },
    second: {
      id: 'capybara',
      name: 'Capybara',
      short: 'Capybara',
      latin: 'Hydrochoerus hydrochaeris',
      movement: 'Paddler',
      referenceKg: 43,
      femaleKg: 45,
      maleKg: 41,
      pace: 1.7,
      acceleration: 2.1,
    },
    terrains: [
      { name: 'Quiet channel', effect: 'Still water gives no extra push.', value: 0 },
      {
        name: 'Upstream channel',
        effect: 'A 0.6 m/s current flows against both swimmers.',
        value: -0.6,
      },
      {
        name: 'Downstream channel',
        effect: 'A 0.6 m/s current flows toward the finish.',
        value: 0.6,
      },
    ],
    distance: 8,
    seconds: 5,
    range: [2, 16, 0.25],
  },
}

export function questionFor(s: Settings) {
  return challenges[s.challenge].question.replace(
    '{time}',
    s.seconds + (s.seconds === 1 ? ' second' : ' seconds'),
  )
}
export const ageProfiles = {
  juvenile: { label: 'Juvenile', length: 0.85, effort: 0.72 },
  adult: { label: 'Adult', length: 1, effort: 1 },
  older: { label: 'Older adult', length: 1, effort: 0.84 },
}
// Preserve legacy save keys. The lighter example varies by species, and both
// alternate squirrels are heavier than the 92.7 g reference.
export const sexProfiles = { reference: true, female: true, male: true }
export function massLabels(animal: RaceAnimal) {
  const option = (mass: number, other: number) => {
    const heavier = mass > animal.referenceKg
    const sameSide = heavier === (other > animal.referenceKg)
    const delta = Math.round(100 * Math.abs(mass / animal.referenceKg - 1))
    if (sameSide) return delta + (heavier ? '% heavier' : '% lighter')
    return heavier ? 'Heavier' : 'Lighter'
  }
  return {
    reference: 'Reference',
    female: option(animal.femaleKg, animal.maleKg),
    male: option(animal.maleKg, animal.femaleKg),
  }
}
export function profile(s: Settings, k: Slot, animal: RaceAnimal = challenges[s.challenge][k]) {
  const age = ageProfiles[s[`${k}Age`]],
    sex = s[`${k}Sex`]
  const selectedMass = animal[`${sex}Kg`]
  const length = age.length * Math.cbrt(selectedMass / animal.referenceKg)
  const scale = length * (animal.id === 'squirrel' ? s.size : 1)
  const physical =
    animal.id === 'squirrel'
      ? squirrelTraits(scale, s.mass)
      : { massKg: selectedMass * age.length ** 3, areaM2: 0 }
  return { ...physical, scale, effort: age.effort }
}
export const terrainFor = (s: Settings) => challenges[s.challenge].terrains[s.terrain]
export const launchHeight = (s: Settings) => reference.launchHeightM + terrainFor(s).value
export const ledgeRise = (s: Settings) => (s.terrain === 2 ? terrainFor(s).value : 0)
export function challengeFacts(id: ChallengeId): readonly Fact[] {
  if (id === 'forest') return facts
  const { first, second } = challenges[id]
  return [first, second].map((a) => fieldFacts[a.id as keyof typeof fieldFacts])
}
export const profileAssumptions = [
  'Body mass presets show hypothetical animals. Reference uses the starting mass. A different mass also changes body size and, for the squirrel, membrane area.',
  'A juvenile is modeled at 85% of adult length and 72% of adult effort. An older adult has 84% effort. These are hypothetical classroom examples, not measured age effects.',
  'Mass scales with length cubed and surface area with length squared. The two animals share terrain and goal.',
]
export function modelNotes(id: ChallengeId) {
  const mode = challenges[id].mode
  if (mode === 'flight')
    return 'Ridges and hollows change the launch height. The squirrel has no thrust. The bat steers toward the mark with bounded wing force. Effort scales the squirrel’s lift coefficient and the bat’s commanded speeds and wing-force limit.'
  if (mode === 'jump')
    return 'The animals need to cross the far edge at or above its top. Starting speed depends on available push, body size and footing. Gravity bends the path downward. The gap below is 3 m deep.'
  if (mode === 'swim')
    return 'The swimmers start at rest. A steady paddling force pushes them forward. Water resistance depends on speed relative to the current. They must touch the finish before time runs out.'
  return 'The animals start at rest. Leg force and resistance set their acceleration along the trail. Soft footing reduces push. On a hill, part of gravity pulls backward. Reaching the finish within the time limit counts.'
}
