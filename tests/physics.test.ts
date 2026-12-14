import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { initializePhysics, simulate, frameAt } from '../src/model'
import { baseline, slots } from '../src/settings'
import { reference, model, squirrelTraits } from '../src/science'
before(initializePhysics)

test('measured glide ratio calibrates the baseline and target height flips the squirrel outcome', () => {
  const low = simulate(baseline, 'both'),
    high = simulate({ ...baseline, target: 8 }, 'second')
  assert.ok(Math.abs(low.attempts.first.glideRatio! - reference.glideRatio) < 0.02)
  assert.ok(low.attempts.first.reached && low.attempts.second.reached)
  assert.ok(!high.attempts.first.reached && high.attempts.second.reached)
  assert.deepEqual(low.attempts.first.frames, high.attempts.first.frames)
})
test('repeated settings reproduce all positions, forces and contact events independent of prediction', () => {
  const a = simulate({ ...baseline, wind: -1.5, size: 1.25 }, 'first')
  const b = simulate({ ...a.settings }, 'neither', 2)
  assert.deepEqual(a.attempts, b.attempts)
})
test('replay reads stored frames at simulation time and holds each animal at its final contact', () => {
  const r = simulate(baseline, 'both')
  for (const k of slots) {
    const f = r.attempts[k]
    assert.equal(frameAt(f, 4 * model.dt), f.frames[4])
    assert.equal(frameAt(f, 1 * 0.25), f.frames[30])
    assert.equal(frameAt(f, r.duration + 1), f.frames.at(-1))
  }
})
test('mass grows cubically and independently of quadratically scaled area', () => {
  const a = squirrelTraits(2, 1),
    b = squirrelTraits(2, 1.5)
  assert.equal(a.massKg, reference.squirrelMassKg * 8)
  assert.equal(a.areaM2, reference.squirrelAreaM2 * 4)
  assert.equal(b.massKg, a.massKg * 1.5)
  assert.equal(b.areaM2, a.areaM2)
})
test('bat can climb above launch but cannot reach every allowed target in time', () => {
  const a = simulate({ ...baseline, target: 12 }, 'second')
  assert.ok(a.attempts.second.reached && a.attempts.second.peak > reference.launchHeightM)
  const b = simulate({ ...baseline, target: 1, gap: 6, wind: 3, speed: 9 }, 'second')
  assert.ok(!b.attempts.second.reached)
})
test('extreme wind and hypothetical traits yield finite frames and valid terminal events', () => {
  for (const size of [0.5, 2])
    for (const mass of [0.5, 2])
      for (const wind of [-3, 3]) {
        const r = simulate({ ...baseline, size, mass, wind, gap: 20 }, 'both')
        for (const k of slots)
          assert.ok(
            r.attempts[k].frames.every((f) => Number.isFinite(f.x) && Number.isFinite(f.y)) &&
              r.attempts[k].time <= model.maxTime,
          )
      }
})
