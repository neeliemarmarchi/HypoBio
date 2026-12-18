import { challengeIds, type ChallengeId } from './challenges'
import { activeSliders, initialSettings, selectors, validSettings, type Settings } from './settings'

// A versioned list of controls only. No predictions, results or browser identifiers.
const keys = (id: ChallengeId) => [...activeSliders(id), ...selectors]
const presets = ['reference', 'female', 'male']
export function challengeHash(s: Settings) {
  const values = keys(s.challenge).map(k =>
    k === 'firstSex' || k === 'secondSex' ? presets.indexOf(s[k]) : s[k])
  return '#' + s.challenge + '?v1=' + values.join(',')
}

export function sharedSettings(hash: string): Settings | null {
  const match = /^#([a-z]+)\?v1=([a-z0-9.,-]+)$/.exec(hash)
  if (!match) return null
  const id = match[1] as ChallengeId
  if (!challengeIds.includes(id)) return null
  const fields = keys(id)
  const parts = match[2].split(',')
  if (parts.length !== fields.length) return null
  const s = initialSettings(id)
  fields.forEach((key, i) => {
    if (key === 'firstAge' || key === 'secondAge') s[key] = parts[i] as Settings['firstAge']
    else if (key === 'firstSex' || key === 'secondSex') s[key] = presets[Number(parts[i])] as Settings['firstSex']
    else s[key] = Number(parts[i])
  })
  return validSettings(s) && challengeHash(s) === hash ? s : null
}
