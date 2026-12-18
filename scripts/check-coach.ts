import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { ruleCoach, summarize, type Observation } from '../src/evidence'
import { initializePhysics, simulate } from '../src/model'
import { model } from '../src/science'
import { baseline, ranges, slots } from '../src/settings'

await initializePhysics()
const rows: (string | number | boolean)[][] = [[
  'Mass multiplier', 'Target center (m)', 'Lower edge (m)', 'Upper edge (m)',
  'Squirrel height (m)', 'Squirrel reached', 'Bat height (m)', 'Bat reached',
  'Squirrel time (s)', 'Bat time (s)', 'Coach squirrel (m)', 'Coach bat (m)',
  'Explanation', 'Next experiment',
]]
const [min, max, step] = ranges('forest').target
for (const mass of [1, 1.5]) {
  const setup = { ...baseline, mass }
  const reference = simulate({ ...setup, target: 4.25 }, 'both')
  let previous: Observation | null = null
  const hits: number[] = []
  let batHits = 0
  let checked = 0
  for (let target: number = min; target <= max; target += step) {
    const run = simulate({ ...setup, target }, 'both', rows.length)
    const current = summarize(run)
    const { explanation, next } = ruleCoach({ current, previous })
    const { first, second } = run.attempts
    assert.deepEqual(first.frames, reference.attempts.first.frames)
    if (first.reached) hits.push(target)
    if (second.reached) batHits++
    // Read the actual coach text. Compare each result to the raw solver value.
    const readings = [...explanation.matchAll(/The (squirrel|bat) (reached|missed) the zone \(([\d.]+) m,/g)]
    assert.equal(readings.length, 2)
    for (const [i, slot] of slots.entries()) {
      const attempt = run.attempts[slot]
      assert.equal(readings[i][1], i === 0 ? 'squirrel' : 'bat')
      assert.equal(readings[i][2], attempt.reached ? 'reached' : 'missed')
      assert.equal(readings[i][3], attempt.height.toFixed(2))
      checked++
    }
    rows.push([mass, target.toFixed(2), (target - model.targetHalfHeight).toFixed(2),
      (target + model.targetHalfHeight).toFixed(2), first.height, first.reached, second.height,
      second.reached, first.time, second.time, readings[0][3], readings[1][3], explanation, next])
    if (mass === 1 && target === 3) {
      assert.equal(Number(second.height.toFixed(3)).toFixed(1), '3.0')
      assert.equal(second.height.toFixed(1), '3.1')
      assert.equal(readings[1][3], '3.05')
    }
    previous = current
  }
  assert.equal(checked, 90)
  assert.equal(batHits, 42)
  assert.deepEqual(hits, mass === 1 ? [3.25, 3.5, 3.75, 4, 4.25] : [1.5, 1.75, 2, 2.25, 2.5])
  console.log(`${mass}× mass · ${hits.length} squirrel hits · ${batHits} bat hits · ${checked}/90 heights and outcomes matched · ${reference.attempts.first.frames.length} identical squirrel frames per trial`)
}
const csv = rows.map(row => row.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(',')).join('\n') + '\n'
const path = 'docs/forest-trials.csv'
if (process.argv.includes('--write')) await writeFile(path, csv)
else assert.ok(await readFile(path, 'utf8') === csv, 'Trial data changed. Review before regenerating with --write.')
