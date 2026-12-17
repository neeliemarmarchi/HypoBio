import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { careerNote } from '../src/careers'
import { challengeIds } from '../src/challenges'
import { initializePhysics, simulate } from '../src/model'
import { initialSettings } from '../src/settings'

before(async () => { await initializePhysics() })

test('every habitat offers a single optional job using a recorded measurement', () => {
  const jobs = new Set<string>()
  for (const id of challengeIds) {
    const run = simulate(initialSettings(id), 'both')
    const text = careerNote(run, null)
    assert.match(text, /<summary>Who uses this number\?<\/summary>/)
    assert.match(text, /\d+\.\d\d m/)
    assert.doesNotMatch(text, /NaN|undefined|<details[^>]* open/)
    jobs.add(text.match(/<strong>([^<]+)<\/strong>/)![1])
  }
  assert.equal(jobs.size, challengeIds.length)
})

test('compare two heights at the same tree and handle a squirrel that falls short', () => {
  const settings = initialSettings('forest')
  const first = simulate(settings, 'both')
  const heavy = simulate({ ...settings, mass: 1.5 }, 'second')
  const short = simulate({ ...settings, mass: 2, size: 2, gap: 20, wind: -3 }, 'second')
  assert.match(careerNote(first, null), /3.75 m.*landing branch/)
  assert.match(careerNote(heavy, first), /3.75 m and 2.00 m.*1.10 m tall/)
  assert.match(careerNote(short, first), /20 m gap/)
  assert.doesNotMatch(careerNote(short, first), /reached the tree/)
})
