import { challengeIds, type ChallengeId } from './challenges'
import { validSettings, validPrediction, type Settings, type Prediction } from './settings'
import { observedWinner, summarize } from './evidence'
import type { Run } from './model'

type SavedRun = { settings: Settings; prediction: Prediction; outcome: Prediction }
type Entry = { runs: number; correct: number; recent: SavedRun[] }
export type Journal = Record<ChallengeId, Entry>
// Keep the original key so existing players retain their progress after the rename.
const key = 'hypolimits.journal.v1'
export function emptyJournal(): Journal {
  return Object.fromEntries(
    challengeIds.map((id) => [id, { runs: 0, correct: 0, recent: [] as SavedRun[] }]),
  ) as Journal
}
export function readJournal(raw: string | null) {
  const journal = emptyJournal()
  if (!raw) return journal
  try {
    const data = JSON.parse(raw)
    for (const id of challengeIds) {
      const entry = data?.[id]
      if (
        !entry ||
        !Number.isSafeInteger(entry.runs) ||
        entry.runs < 0 ||
        !Number.isSafeInteger(entry.correct) ||
        entry.correct < 0 ||
        entry.correct > entry.runs
      )
        continue
      if (!Array.isArray(entry.recent) || entry.recent.length !== Math.min(entry.runs, 2)) continue
      if (
        !entry.recent.every(
          (r: SavedRun) =>
            r &&
            validSettings(r.settings) &&
            r.settings.challenge === id &&
            validPrediction(r.prediction) &&
            validPrediction(r.outcome),
        )
      )
        continue
      journal[id] = entry
    }
  } catch {
    /* Ignore a damaged or interrupted save. */
  }
  return journal
}
export function loadJournal() {
  try {
    return readJournal(localStorage.getItem(key))
  } catch {
    return emptyJournal()
  }
}
export function record(journal: Journal, run: Run) {
  const result = observedWinner(summarize(run))
  const entry = journal[run.settings.challenge]
  entry.runs++
  if (run.prediction === result) entry.correct++
  entry.recent = [
    { settings: { ...run.settings }, prediction: run.prediction, outcome: result },
    ...entry.recent,
  ].slice(0, 2)
}
export function saveJournal(journal: Journal) {
  try {
    localStorage.setItem(key, JSON.stringify(journal))
    return true
  } catch {
    return false
  }
}
