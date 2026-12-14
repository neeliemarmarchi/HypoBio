import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { challengeIds, challenges } from '../src/challenges'
import { slots, initialSettings } from '../src/settings'
import { initializePhysics, simulate, testTrait } from '../src/model'
import { measurement, resultSummary, traitFor } from '../src/traitLab'
import { anatomyNotes } from '../src/anatomyNotes'
import { poses } from '../src/landmarks'

before(initializePhysics)

test('every diagram has two labeled points and cited notes', () => {
  for (const challenge of Object.values(challenges)) {
    for (const k of slots) {
      const { id } = challenge[k]
      assert.equal(poses[id].pins.length, 2)
      assert.equal(anatomyNotes[id].length, 2)
      for (const note of anatomyNotes[id]) {
        assert.ok(note.text && note.source && note.name)
        assert.equal(new URL(note.url).protocol, 'https:')
      }
    }
  }
})

test('100% reproduces each animal, and testing one trait preserves the recording', () => {
  for (const id of challengeIds) {
    const s = initialSettings(id)
    s.terrain = 1
    s.firstAge = 'juvenile'
    s.secondSex = 'female'
    const run = simulate(s, 'both')
    const untouched = structuredClone(run)
    for (const k of slots) {
      const a = run.attempts[k]
      assert.deepEqual(testTrait(run, k, 100), a)
      const weaker = testTrait(run, k, 50)
      assert.ok(traitFor(run, k).value > 0)
      assert.notDeepEqual(weaker.frames, a.frames)
      if (id === 'alpine') {
        assert.equal(weaker.frames[0].vx, a.frames[0].vx / 2)
        assert.equal(weaker.frames[0].vy, a.frames[0].vy / 2)
      } else if (id === 'forest') {
        assert.deepEqual(weaker.frames[0].forces.gravity, a.frames[0].forces.gravity)
        assert.equal(weaker.frames[0].vx, a.frames[0].vx)
        if (k === 'first') {
          assert.equal(weaker.frames[0].forces.lift.y, a.frames[0].forces.lift.y / 2)
          assert.equal(weaker.frames[0].forces.drag.x, a.frames[0].forces.drag.x / 2)
        }
      } else {
        assert.equal(weaker.frames[0].forces.thrust.x, a.frames[0].forces.thrust.x / 2)
        assert.deepEqual(weaker.frames[0].forces.drag, a.frames[0].forces.drag)
      }
    }
    assert.deepEqual(run, untouched)
  }
})

test('the recorded result covers ties, misses, and either animal reaching alone', () => {
  const s = initialSettings('forest')
  const run = simulate(s, 'both')
  assert.match(resultSummary(run).title, /Both/)
  assert.match(measurement(s, testTrait(run, 'first', 50)), /below/)
  assert.match(measurement(s, testTrait(run, 'first', 150)), /above/)
  const high = simulate({ ...s, target: 8 }, 'neither')
  assert.match(resultSummary(high).title, /Only the bat/)
  assert.equal(testTrait(high, 'second', 50).reached, false)
  assert.match(resultSummary(simulate({ ...s, target: 1 }, 'both')).title, /Neither/)
  const dash = simulate(initialSettings('savanna'), 'second')
  assert.match(resultSummary(dash).title, /Only the cheetah/)
  assert.equal(testTrait(dash, 'second', 150).reached, true)
  assert.throws(() => testTrait(run, 'first', 0), RangeError)
})
