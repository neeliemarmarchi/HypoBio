import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { challenges, terrainFor } from '../src/challenges'
import { competitors, drawCourse, events, raceOutcome } from '../src/competitionRules'
import { initializePhysics, simulateRace } from '../src/model'
import { initialSettings } from '../src/settings'
import { availableAnimals, champion, newSeries, readSeries, scoreRace } from '../src/championship'
import { raceSpecies, rewards } from '../src/raceSpecies'

before(async () => { await initializePhysics() })

test('all eighteen starting animals are selectable and every event can draw all three difficulty levels', () => {
  assert.equal(new Set(competitors.map(({ animal }) => animal.id)).size, 18)
  for (const event of events) {
    const draws = [0.1, 0.5, 0.9].map((n) => drawCourse(event, () => n))
    assert.deepEqual(draws.map((draw) => draw.difficulty), ['Easy', 'Moderate', 'Hard'])
    assert.equal(new Set(draws.map((draw) => terrainFor(draw.settings).name)).size, 3)
    for (const { settings } of draws) assert.equal(challenges[settings.challenge].mode, event)
  }
})

test('glider and bat physics follow the species when players swap slots', () => {
  const settings = { ...initialSettings('forest'), target: 4.5 }
  const squirrel = { animal: challenges.forest.first, technique: 5.4 }
  const bat = { animal: challenges.forest.second, technique: 5.4 }
  const run = simulateRace(settings, { first: squirrel, second: bat })
  const swapped = simulateRace(settings, { first: bat, second: squirrel })
  assert.deepEqual(run.attempts.first, swapped.attempts.second)
  assert.deepEqual(run.attempts.second, swapped.attempts.first)
  assert.equal(raceOutcome(run), 'second')
  assert.equal(raceOutcome(swapped), 'first')
})

test('changing a player’s settings leaves the other player’s attempt unchanged', () => {
  const settings = initialSettings('savanna')
  const first = { animal: challenges.meadow.first, technique: 100 }
  const second = { animal: challenges.outback.second, technique: 100 }
  const base = simulateRace(settings, { first, second })
  const changed = simulateRace(settings, { first: { ...first, technique: 120 }, second })
  assert.deepEqual(changed.attempts.second, base.attempts.second)
  assert.ok(changed.attempts.first.distance > base.attempts.first.distance)
  assert.deepEqual(changed, simulateRace(settings, { first: { ...first, technique: 120 }, second }))
})

test('finish times resolve a race and a mirrored matchup can tie', () => {
  const settings = { ...initialSettings('savanna'), distance: 15 }
  const animal = challenges.savanna.first
  const first = { animal, technique: 100 }
  const second = { animal, technique: 80 }
  const run = simulateRace(settings, { first, second })
  assert.ok(run.attempts.first.reached && run.attempts.second.reached)
  assert.equal(raceOutcome(run), 'first')
  assert.equal(raceOutcome(simulateRace(settings, { first, second: first })), 'tie')
  assert.equal(raceOutcome(simulateRace({ ...settings, seconds: 1 }, { first, second: first })), 'no-finish')
})

test('each additional species can finish an attempt on every difficulty', () => {
  for (const { animal, event, note } of [...raceSpecies, ...rewards]) {
    const opponent = competitors.find((item) => item.event === event && item.animal.id !== animal.id)!
    for (const random of [0.1, 0.5, 0.9]) {
      const { settings } = drawCourse(event, () => random)
      const technique = event === 'flight' ? settings.speed : event === 'jump' ? settings.angle : 100
      const run = simulateRace(settings, { first: { animal, technique }, second: { animal: opponent.animal, technique } })
      const attempt = run.attempts.first
      assert.ok(attempt.frames.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)), animal.id)
      assert.ok(attempt.time > 0, animal.id)
    }
    assert.match(note.source.url, /^https:\/\//)
  }
})

test('a championship needs three decisive wins, then stays final until a new series', () => {
  let score = newSeries()
  for (const result of ['no-finish', 'first', 'second', 'tie', 'second', 'first'] as const)
    score = scoreRace(score, result)
  assert.deepEqual(score, { first: 2, second: 2, titles: 0 })
  assert.equal(champion(score), undefined)
  score = scoreRace(score, 'second')
  assert.equal(champion(score), 'second')
  assert.deepEqual(score, { first: 2, second: 3, titles: 1 })
  assert.deepEqual(scoreRace(score, 'first'), score)
  assert.deepEqual(newSeries(score.titles), { first: 0, second: 0, titles: 1 })
})

test('shared unlocks preserve all 18 starters and appear only at their milestones', () => {
  assert.deepEqual(availableAnimals(0), competitors)
  assert.deepEqual(rewards.map(({ titles }) => titles), [1, 3, 5, 7, 10])
  for (const { animal, titles } of rewards) {
    assert.ok(!availableAnimals(titles - 1).some((choice) => choice.animal.id === animal.id))
    assert.ok(availableAnimals(titles).some((choice) => choice.animal.id === animal.id))
  }
  assert.equal(new Set(availableAnimals(100).map(({ animal }) => animal.id)).size, 23)
})

test('valid progress resumes, and corrupted or impossible scores start fresh', () => {
  const score = { first: 2, second: 1, titles: 3 }
  assert.deepEqual(readSeries(JSON.stringify(score)), score)
  for (const raw of [null, '{', 'null', ...[3, -1, 0.5, '1'].map(first => JSON.stringify({ ...score, first }))])
    assert.deepEqual(readSeries(raw), newSeries())
})
