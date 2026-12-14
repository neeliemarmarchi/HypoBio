import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { initializePhysics, simulate } from '../src/model'
import { initialSettings, slots } from '../src/settings'
import { challengeIds, challenges } from '../src/challenges'
import { careCase } from '../src/careCases'

before(initializePhysics)

test('only recorded misses open cases, independently of the prediction', () => {
  const base = initialSettings('forest')
  const hit = simulate(base, 'neither')
  for (const slot of slots) assert.equal(careCase(hit, slot), null)
  const miss = simulate({ ...base, target: 8 }, 'second')
  const wrong = simulate({ ...base, target: 8 }, 'both')
  const patient = careCase(miss, 'first')!
  assert.deepEqual(patient, careCase(wrong, 'first'))
  assert.equal(patient.answer, 'injury')
  assert.match(patient.observation, /3.75 m, below/)
  assert.equal(careCase(miss, 'second'), null)
})

test('every species can practice three different stories from the same miss', () => {
  for (const id of challengeIds) {
    const settings = initialSettings(id)
    if (id === 'forest') settings.target = 1
    else if (id === 'alpine') settings.distance = 13
    else settings.seconds = 1
    const run = simulate(settings, 'neither')
    const snapshot = structuredClone(run)
    for (const k of slots) {
      const cases = [0, 1, 2].map((i) => careCase(run, k, i)!)
      assert.equal(new Set(cases.map((p) => p.answer)).size, 3)
      assert.equal(new Set(cases.map((p) => p.observation)).size, 1)
      for (const patient of cases) {
        assert.equal(patient.animal.id, challenges[id][k].id)
        assert.equal(patient.signs.length, 3)
        assert.equal(new Set(patient.options.map((o) => o.id)).size, 3)
        assert.equal(patient.options.filter((o) => o.id === patient.answer).length, 1)
        assert.equal(patient.steps.length, 4)
        assert.equal(
          patient.steps.some((s) => s.scene === 'exam'),
          patient.answer === 'injury',
        )
      }
      if (run.attempts[k].reason === 'time') assert.notEqual(cases[0].answer, 'injury')
    }
    assert.deepEqual(run, snapshot)
  }
})
