import type { Run, Attempt } from './model'
import { assumptions, model } from './science'
import {
  challenges,
  challengeFacts,
  launchHeight,
  ledgeRise,
  modelNotes,
  profile,
  profileAssumptions,
  questionFor,
  terrainFor,
  sexProfiles,
  ageProfiles,
} from './challenges'
import {
  activeSliders,
  labelFor,
  predictionNames,
  selectors,
  settingInfo,
  type Settings,
  type Prediction,
  type Slot,
  type RangeKey,
} from './settings'

const round = (n: number) => Number(n.toFixed(3))
function summarizeAttempt(f: Attempt) {
  return {
    reached: f.reached,
    reason: f.reason,
    time: round(f.time),
    distance: round(f.distance),
    height: round(f.height),
    peak: round(f.peak),
    glideRatio: f.glideRatio === null ? null : round(f.glideRatio),
  }
}
export function summarize(run: Run) {
  return {
    number: run.number,
    settings: { ...run.settings },
    prediction: run.prediction,
    first: summarizeAttempt(run.attempts.first),
    second: summarizeAttempt(run.attempts.second),
  }
}
export type Observation = ReturnType<typeof summarize>
export type Comparison = { current: Observation; previous: Observation | null }
export const outcome = (reached: boolean) =>
  reached ? 'Reached in this simulation' : 'Missed in this simulation'
export function observedWinner(o: Observation): Prediction {
  if (o.first.reached) return o.second.reached ? 'both' : 'first'
  return o.second.reached ? 'second' : 'neither'
}
export function changes(a: Settings, b: Settings) {
  return [...activeSliders(b.challenge), ...selectors].filter((k) => a[k] !== b[k])
}
export function nextExperiment(o: Observation) {
  const s = o.settings,
    pair = challenges[s.challenge]
  if (pair.mode !== 'flight') {
    const [low, high, step] = pair.range
    const both = o.first.reached && o.second.reached
    const direction = (both && s.distance < high) || s.distance === low ? 1 : -1
    const delta = Math.max(step, Math.round((s.distance * 0.18) / step) * step)
    const next = Math.min(high, Math.max(low, s.distance + direction * delta))
    return `Change only the ${labelFor(s.challenge, 'distance').toLowerCase()} to ${next} m. Which animals reach the goal now?`
  }
  if (
    !o.first.reached &&
    o.first.reason === 'tree' &&
    o.first.height >= 1 &&
    o.first.height <= 12
  ) {
    const center = Math.round(o.first.height * 4) / 4
    return `Set only the target height to ${center} m. Can the squirrel reach the zone this time?`
  }
  if (o.first.reason === 'ground' && s.gap > 6)
    return `Shorten only the gap to ${Math.max(6, s.gap - 2)} m. Does the squirrel reach the next tree?`
  return `${s.target <= 10 ? 'Raise' : 'Lower'} only the target to ${s.target <= 10 ? s.target + 2 : s.target - 2} m. Which result changes?`
}
export function relevantFact(o: Observation) {
  const s = o.settings,
    facts = challengeFacts(s.challenge)
  if (s.challenge === 'forest')
    return s.size !== 1 || s.mass !== 1 ? facts[1] : o.first.reached ? facts[0] : facts[2]
  return facts[(o.number - 1) % 2]
}
export const formatMass = (kg: number) =>
  kg < 1 ? `${(kg * 1000).toFixed(1)} g` : `${kg.toFixed(1)} kg`
function report(o: Observation, k: Slot) {
  const s = o.settings,
    pair = challenges[s.challenge],
    a = o[k]
  if (pair.mode === 'flight')
    return a.reason === 'ground'
      ? `hit the ground after ${a.distance.toFixed(1)} m`
      : `finished at ${a.height.toFixed(1)} m high`
  if (pair.mode === 'jump')
    return a.reason === 'ground'
      ? `landed short after ${a.distance.toFixed(1)} m`
      : `crossed the edge at ${a.height.toFixed(1)} m high`
  return a.reached
    ? `reached the finish in ${a.time.toFixed(2)} s`
    : `covered ${a.distance.toFixed(1)} m in ${a.time.toFixed(2)} s`
}
function explanationOfChange(p: Observation, c: Observation) {
  const s = c.settings,
    before = p.settings,
    changed = changes(before, s),
    pair = challenges[s.challenge]
  if (!changed.length)
    return 'You repeated the same conditions. The model applies the same forces every time, so the paths repeat.'
  if (changed.length > 1)
    return 'Several changes could explain the difference. Test one condition at a time to see its effect.'
  const key = changed[0]
  if (key === 'terrain')
    return `You changed from ${terrainFor(before).name} to ${terrainFor(s).name}. ${terrainFor(s).effect}`
  if (key === 'firstAge' || key === 'secondAge' || key === 'firstSex' || key === 'secondSex') {
    const k = key.startsWith('first') ? 'first' : 'second'
    const age = key === 'firstAge' || key === 'secondAge'
    const name = (v: Settings) =>
      age ? ageProfiles[v[`${k}Age`]].label : sexProfiles[v[`${k}Sex`]]
    const measure = (v: Settings) =>
      `${formatMass(profile(v, k).massKg)} at ${Math.round(profile(v, k).effort * 100)}% effort`
    return `You changed the ${pair[k].short.toLowerCase()} from ${name(before)} (${measure(before)}) to ${name(s)} (${measure(s)}). It previously ${report(p, k)}. These are hypothetical individual traits. ${age ? 'Size and effort affect motion.' : 'Changing mass changes how the same push accelerates a body. Sex alone cannot tell us which animal will win.'}`
  }
  const mechanisms: Record<RangeKey, string> = {
    target:
      'The same glide meets a different part of the tree. The bat can steer toward the new height.',
    gap: 'A different gap changes how far the animals must travel.',
    speed: 'A different speed changes the initial motion and the air moving past each animal.',
    wind: 'Wind changes airspeed, which changes the forces on each animal.',
    size: 'Area grows with size squared, but mass grows with size cubed. This changes how much weight the membrane must carry.',
    mass: 'The same membrane has to support a different weight.',
    distance:
      pair.mode === 'jump'
        ? 'A wider gap gives gravity more time to pull each animal down.'
        : 'A longer course takes more time to finish.',
    angle: 'Tilting up trades forward speed for more time in the air.',
    seconds: 'The timer controls how long the animals can keep moving.',
  }
  return `You changed ${labelFor(s.challenge, key).toLowerCase()} from ${before[key]} to ${s[key]} ${settingInfo[key].unit}. The ${pair.first.short.toLowerCase()} previously ${report(p, 'first')}. ${mechanisms[key]}`
}
export function ruleCoach({ current: c, previous: p }: Comparison) {
  const s = c.settings,
    pair = challenges[s.challenge],
    names = predictionNames(s.challenge)
  const goal =
    pair.mode === 'flight'
      ? `The target was centered at ${s.target} m.`
      : pair.mode === 'jump'
        ? `The far edge was ${3 + ledgeRise(s)} m high.`
        : `The goal was ${s.distance} m in ${s.seconds} s.`
  const evidence = `The ${pair.first.short.toLowerCase()} ${report(c, 'first')}. The ${pair.second.short.toLowerCase()} ${report(c, 'second')}. ${goal}`
  const initial =
    pair.mode === 'flight'
      ? 'The squirrel trades height for forward motion. The bat steers by flapping.'
      : modelNotes(s.challenge)
  const explanation = `Your prediction was “${names[c.prediction]}.” ${evidence} ${p ? explanationOfChange(p, c) : initial + ' ' + terrainFor(s).effect}`
  return { explanation, next: nextExperiment(c) }
}
function details(o: Observation) {
  const s = o.settings
  return {
    first: profile(s, 'first'),
    second: profile(s, 'second'),
    terrain: terrainFor(s),
    launchHeightM: s.challenge === 'forest' ? launchHeight(s) : undefined,
  }
}
export function coachEvidence(c: Comparison) {
  const id = c.current.settings.challenge,
    pair = challenges[id]
  return {
    ...c,
    challenge: pair.title,
    question: questionFor(c.current.settings),
    mode: pair.mode,
    first: pair.first,
    second: pair.second,
    activeSettings: [...activeSliders(id), ...selectors],
    predictionLabels: predictionNames(id),
    units:
      'Metres, kilograms, seconds, degrees and newtons. Ignore inactive controls. For a sprint or swim distance is along the course, and height is unused.',
    currentTraits: details(c.current),
    previousTraits: c.previous && details(c.previous),
    assumptions: [
      ...profileAssumptions,
      modelNotes(id),
      ...(id === 'forest'
        ? assumptions
        : [
            'All individual masses, pace, acceleration, terrain and age effects are hypothetical examples.',
          ]),
    ],
    parameters: id === 'forest' ? model : { dt: model.dt, g: model.g },
    facts: challengeFacts(id),
  }
}
