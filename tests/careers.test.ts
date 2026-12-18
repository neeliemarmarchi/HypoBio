import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { careerCase } from '../src/careers'
import { challengeIds } from '../src/challenges'
import { initializePhysics, simulate } from '../src/model'
import { initialSettings } from '../src/settings'
import { jobs, professions, type Puzzle } from '../src/professionsData'

before(initializePhysics)

function checkPuzzle(puzzle: Puzzle) {
  assert.equal(new Set(puzzle.choices).size, 3)
  assert.ok(puzzle.choices[puzzle.answer] && puzzle.question && puzzle.why)
  assert.doesNotMatch(JSON.stringify(puzzle), /NaN|undefined/)
}

test('each of ten professions has a practice question and a field source before play', () => {
  assert.equal(jobs.length, 10)
  assert.equal(new Set(jobs.map(id => professions[id].title)).size, jobs.length)
  for (const id of jobs) {
    checkPuzzle(professions[id].practice)
    assert.equal(new URL(professions[id].url).protocol, 'https:')
  }
})

test('every habitat offers a different profession using a recorded measurement', () => {
  const roles = new Set<string>()
  for (const id of challengeIds) {
    const run = simulate(initialSettings(id), 'both')
    const before = structuredClone(run)
    const record = careerCase(run, null)
    assert.match(record.puzzle.clue, /\d+\.\d\d m/)
    checkPuzzle(record.puzzle)
    assert.deepEqual(run, before)
    roles.add(record.job)
  }
  assert.equal(roles.size, challengeIds.length)
})

test('the trail camera, jumping robot and fish questions respond to changed conditions', () => {
  const solve = (s: ReturnType<typeof initialSettings>) => {
    const { puzzle } = careerCase(simulate(s, 'both'), null)
    return puzzle.choices[puzzle.answer]
  }
  const meadow = { ...initialSettings('meadow'), distance: 65 }
  assert.equal(solve({ ...meadow, seconds: 2 }), 'Before the last frame')
  assert.equal(solve({ ...meadow, seconds: 3 }), 'At the last frame')
  assert.equal(solve({ ...meadow, seconds: 4 }), 'After filming stops')
  const alpine = initialSettings('alpine')
  assert.equal(solve({ ...alpine, distance: 3 }), 'Past the edge')
  assert.equal(solve({ ...alpine, terrain: 1, angle: 70, distance: 13 }), 'Short of the edge')
  const river = initialSettings('river')
  assert.equal(solve(river), '1.00 m')
  assert.equal(solve({ ...river, terrain: 1 }), '0.40 m')
  assert.equal(solve({ ...river, terrain: 2 }), '1.60 m')
})

test('a wildlife biologist can compare two heights at the same tree or handle a short flight', () => {
  const s = initialSettings('forest')
  const first = simulate(s, 'both')
  const heavy = simulate({ ...s, mass: 1.5 }, 'second')
  const close = simulate({ ...s, mass: 1.05 }, 'both')
  const short = simulate({ ...s, mass: 2, size: 2, gap: 20, wind: -3 }, 'second')
  const { puzzle } = careerCase(heavy, first)
  assert.match(careerCase(first, null).puzzle.clue, /3.75 m/)
  assert.match(puzzle.clue, /3.75 m and 2.00 m.*1.10 m tall/)
  assert.equal(puzzle.choices[puzzle.answer], 'No')
  assert.match(puzzle.why, /175 cm/)
  const pair = careerCase(close, first).puzzle
  assert.equal(pair.choices[pair.answer], 'Yes')
  assert.match(careerCase(short, first).puzzle.clue, /20 m gap/)
  assert.doesNotMatch(careerCase(short, first).puzzle.clue, /reached the tree/)
  assert.doesNotMatch(careerCase(simulate({ ...s, gap: 10 }, 'both'), first).puzzle.clue, /landing zone/)
})
