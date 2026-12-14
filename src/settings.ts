import { reference } from './science'
import { ageProfiles, challenges, challengeIds, sexProfiles, type ChallengeId } from './challenges'

export const slots = ['first', 'second'] as const
export type Slot = (typeof slots)[number]
export type Prediction = Slot | 'both' | 'neither'
export const settingInfo = {
  target: { label: 'Target height', unit: 'm' },
  gap: { label: 'Gap width', unit: 'm' },
  wind: { label: 'Wind', unit: 'm/s' },
  speed: { label: 'Launch speed', unit: 'm/s' },
  size: { label: 'Squirrel size', unit: '×' },
  mass: { label: 'Squirrel mass multiplier', unit: '×' },
  distance: { label: 'Finish distance', unit: 'm' },
  seconds: { label: 'Time limit', unit: 's' },
  angle: { label: 'Takeoff angle', unit: '°' },
} as const
export type RangeKey = keyof typeof settingInfo
export const selectors = ['terrain', 'firstAge', 'firstSex', 'secondAge', 'secondSex'] as const
export type ChoiceKey = (typeof selectors)[number]
export type Settings = Record<RangeKey, number> & {
  challenge: ChallengeId
  terrain: number
  firstAge: keyof typeof ageProfiles
  secondAge: keyof typeof ageProfiles
  firstSex: keyof typeof sexProfiles
  secondSex: keyof typeof sexProfiles
}
export function initialSettings(id: ChallengeId): Settings {
  return {
    challenge: id,
    terrain: 0,
    target: 4,
    gap: 12,
    wind: 0,
    speed: reference.launchSpeedMps,
    size: 1,
    mass: 1,
    distance: challenges[id].distance,
    seconds: challenges[id].seconds,
    angle: 38,
    firstAge: 'adult',
    secondAge: 'adult',
    firstSex: 'reference',
    secondSex: 'reference',
  }
}
export const baseline = initialSettings('forest')
export function activeSliders(id: ChallengeId): RangeKey[] {
  switch (challenges[id].mode) {
    case 'flight':
      return ['target', 'gap', 'wind', 'speed', 'size', 'mass']
    case 'jump':
      return ['distance', 'angle']
    default:
      return ['distance', 'seconds']
  }
}
export function labelFor(id: ChallengeId, key: RangeKey) {
  if (key === 'distance' && id === 'alpine') return 'Ravine width'
  if (key === 'distance' && id === 'river') return 'River width'
  return settingInfo[key].label
}
export function ranges(id: ChallengeId) {
  return {
    target: [1, 12, 0.25],
    gap: [6, 20, 0.5],
    wind: [-3, 3, 0.25],
    speed: [3, 9, 0.1],
    size: [0.5, 2, 0.05],
    mass: [0.5, 2, 0.05],
    distance: challenges[id].range,
    seconds: [1, 8, 0.25],
    angle: [15, 70, 1],
  } as const
}
export function predictionNames(id: ChallengeId): Record<Prediction, string> {
  const pair = challenges[id]
  return {
    first: pair.first.short + ' only',
    second: pair.second.short + ' only',
    both: 'Both animals',
    neither: 'Neither animal',
  }
}
export function validPrediction(value: unknown): value is Prediction {
  return typeof value === 'string' && ['first', 'second', 'both', 'neither'].includes(value)
}
export function validSettings(value: unknown): value is Settings {
  if (
    !value ||
    typeof value !== 'object' ||
    Object.keys(value).length !== Object.keys(baseline).length
  )
    return false
  const s = value as Settings
  if (
    !challengeIds.includes(s.challenge) ||
    !Number.isInteger(s.terrain) ||
    s.terrain < 0 ||
    s.terrain >= challenges[s.challenge].terrains.length
  )
    return false
  for (const k of slots) {
    const sex = s[`${k}Sex`],
      age = s[`${k}Age`]
    if (
      typeof sex !== 'string' ||
      !Object.hasOwn(sexProfiles, sex) ||
      typeof age !== 'string' ||
      !Object.hasOwn(ageProfiles, age)
    )
      return false
  }
  const bounds = ranges(s.challenge)
  return (Object.keys(bounds) as RangeKey[]).every((k) => {
    const [min, max, step] = bounds[k]
    const n = s[k]
    return (
      Number.isFinite(n) &&
      n >= min &&
      n <= max &&
      Math.abs((n - min) / step - Math.round((n - min) / step)) < 1e-6
    )
  })
}
