import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { initializePhysics, simulate, testTrait } from '../src/model'
import { challenges, challengeIds } from '../src/challenges'
import { initialSettings, slots } from '../src/settings'
import {
  modelLinks,
  compareTerrains,
  terrainBaselines,
  explainRace,
  comparisonSummary,
  performanceMetric,
} from '../src/terrainLab'
import { anatomyNotes } from '../src/anatomyNotes'

before(initializePhysics)
test('both subjects in every habitat keep their profiles, goal, and unchanged competition', () => {
  for (const id of challengeIds) {
    const s = initialSettings(id)
    s.firstAge = 'juvenile'
    s.secondSex = 'male'
    s.terrain = 2
    const run = simulate(s, 'neither', 5)
    const saved = structuredClone(run)
    const baselines = terrainBaselines(run)
    assert.equal(baselines.length, 3)
    assert.equal(baselines[2], run)
    for (const k of slots) {
      const idOfAnimal = challenges[id][k].id
      assert.equal(modelLinks[idOfAnimal].length, anatomyNotes[idOfAnimal].length)
      const other = k === 'first' ? 'second' : 'first'
      const original = compareTerrains(baselines, k, 100)
      const trials = compareTerrains(baselines, k, 120)
      trials.forEach((t, i) => {
        assert.deepEqual(t.race.settings, { ...s, terrain: i })
        assert.equal(t.race.attempts[other], t.base.attempts[other])
        assert.equal(original[i].changed, t.original)
        assert.deepEqual(t.changed, testTrait(t.base, k, 120))
        assert.equal(t.race.duration, Math.max(t.changed.time, t.race.attempts[other].time))
        assert.doesNotMatch(explainRace(t, k, 120), /NaN|undefined/)
        assert.doesNotMatch(performanceMetric(t.race.settings, t.changed), /NaN|undefined/)
      })
    }
    assert.deepEqual(run, saved)
  }
})
test('grip on sand limits effective push, so the same 20% change only flips the uphill result', () => {
  const run = simulate(initialSettings('savanna'), 'first')
  const trials = compareTerrains(terrainBaselines(run), 'first', 120)
  assert.deepEqual(
    trials.map((t) => t.original.reached),
    [true, false, false],
  )
  assert.deepEqual(
    trials.map((t) => t.changed.reached),
    [true, false, true],
  )
  const force = (i: number) => trials[i].changed.frames[0].forces.thrust.x
  assert.ok(Math.abs(force(1) / force(0) - 0.7) < 1e-8)
  assert.match(
    comparisonSummary(trials, 'first', 120),
    /Uphill trail changed from a miss to a success/,
  )
  assert.match(explainRace(trials[1], 'first', 120), /1.77 m short/)
})
test('a bigger gliding surface can help on one terrain while hurting on another', () => {
  const run = simulate(initialSettings('forest'), 'both')
  const trials = compareTerrains(terrainBaselines(run), 'first', 150)
  assert.deepEqual(
    trials.map((t) => t.original.reached),
    [true, false, false],
  )
  assert.deepEqual(
    trials.map((t) => t.changed.reached),
    [false, false, true],
  )
  assert.match(explainRace(trials[0], 'first', 150), /above/)
})
