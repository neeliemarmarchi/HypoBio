import { competitors, type Competitor, type RaceOutcome } from './competitionRules'
import { rewards } from './raceSpecies'
import { slots } from './settings'

export const winsNeeded = 3
export type Championship = { first: number; second: number; titles: number }
const storageKey = 'hypobio.championship.v1'

export function newSeries(titles = 0): Championship {
  return { first: 0, second: 0, titles }
}

export function champion(score: Championship) {
  return slots.find((slot) => score[slot] === winsNeeded)
}

export function availableAnimals(titles: number): Competitor[] {
  return [...competitors, ...rewards.filter((reward) => reward.titles <= titles)]
}

// Only a completed, scored race can advance the series. Both players share discoveries.
export function scoreRace(score: Championship, result: RaceOutcome): Championship {
  if (champion(score) || result === 'tie' || result === 'no-finish') return score
  const next = { ...score, [result]: score[result] + 1 }
  if (champion(next)) next.titles++
  return next
}

export function readSeries(raw: string | null): Championship {
  if (!raw) return newSeries()
  try {
    const score = JSON.parse(raw)
    const valid = (n: number) => Number.isSafeInteger(n) && n >= 0
    if (valid(score.titles) && slots.every((slot) => valid(score[slot]) && score[slot] < winsNeeded))
      return { first: score.first, second: score.second, titles: score.titles }
  } catch { /* Damaged save. */ }
  return newSeries()
}

export function loadSeries() {
  try {
    return readSeries(localStorage.getItem(storageKey))
  } catch {
    return newSeries()
  }
}

export function saveSeries(score: Championship) {
  try {
    // Keep the trophy on screen, but open a fresh series after a reload.
    const saved = champion(score) ? newSeries(score.titles) : score
    localStorage.setItem(storageKey, JSON.stringify(saved))
    return true
  } catch {
    return false
  }
}
