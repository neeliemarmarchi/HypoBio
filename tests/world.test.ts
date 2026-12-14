import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { initializePhysics, simulate } from '../src/model'
import { initialSettings, slots } from '../src/settings'
import { challenges, challengeIds, profile, terrainFor, challengeFacts } from '../src/challenges'
import { summarize, ruleCoach, coachEvidence, observedWinner } from '../src/evidence'
import { emptyJournal, record, readJournal } from '../src/progress'
import { handleCoach } from '../server/coach'
before(initializePhysics)
test('six distinct experiments have twelve species, cited field notes and three working terrains each', () => {
  assert.equal(challengeIds.length, 6)
  assert.equal(
    new Set(challengeIds.flatMap((id) => slots.map((k) => challenges[id][k].id))).size,
    12,
  )
  for (const id of challengeIds) {
    assert.ok(challengeFacts(id).every((f) => f.url.startsWith('https://')))
    const base = initialSettings(id)
    // At this width the snow leopard clears level rock but falls below the raised edge.
    if (id === 'alpine') base.distance = 8.5
    const trials = challenges[id].terrains.map((_, terrain) =>
      simulate({ ...base, terrain }, 'both'),
    )
    for (const trial of trials) {
      assert.deepEqual(trial.attempts, simulate(trial.settings, 'neither').attempts)
      assert.ok(
        slots.every((k) =>
          trial.attempts[k].frames.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
        ),
      )
    }
    for (const trial of trials.slice(1)) {
      assert.notDeepEqual(summarize(trial).first, summarize(trials[0]).first)
      const c = { current: summarize(trial), previous: summarize(trials[0]) }
      assert.ok(ruleCoach(c).explanation.includes(terrainFor(trial.settings).name))
      assert.equal(coachEvidence(c).first.name, challenges[id].first.name)
    }
  }
})
test('changing one individual changes its motion independently of the other animal', () => {
  for (const id of challengeIds) {
    const s = initialSettings(id),
      base = simulate(s, 'both')
    for (const k of slots) {
      const other = k === 'first' ? 'second' : 'first'
      for (const change of [
        { [`${k}Age`]: 'juvenile' },
        { [`${k}Age`]: 'older' },
        { [`${k}Sex`]: 'female' },
        { [`${k}Sex`]: 'male' },
      ]) {
        const edited = { ...s, ...change },
          run = simulate(edited, 'both')
        assert.notDeepEqual(profile(s, k), profile(edited, k))
        assert.notDeepEqual(run.attempts[k].frames[20], base.attempts[k].frames[20])
        assert.deepEqual(run.attempts[other], base.attempts[other])
      }
    }
  }
})
test('new coach records are accepted, use the right pair and reject cross-challenge comparisons', async () => {
  const request = (data: unknown) =>
    new Request('https://example.test/api/coach', { method: 'POST', body: JSON.stringify(data) })
  for (const id of challengeIds) {
    const s = initialSettings(id)
    const previous = summarize(simulate(s, 'both')),
      current = summarize(simulate({ ...s, secondSex: 'female' }, 'first', 2))
    const response = await handleCoach(request({ current, previous }), {})
    assert.equal(response.status, 200)
    const answer = await response.json()
    assert.match(answer.explanation, /hypothetical/)
    assert.ok(answer.explanation.includes(challenges[id].second.short.toLowerCase()))
    const mixed = summarize(simulate(initialSettings(id === 'forest' ? 'river' : 'forest'), 'both'))
    assert.equal((await handleCoach(request({ current, previous: mixed }), {})).status, 400)
  }
})
test('progress retains two records per pair, counts correct predictions and recovers from damaged data', () => {
  const j = emptyJournal()
  for (const id of challengeIds) {
    for (const terrain of [0, 1, 2]) {
      const s = { ...initialSettings(id), terrain },
        actual = observedWinner(summarize(simulate(s, 'first')))
      record(
        j,
        simulate(
          s,
          terrain === 0 ? (actual === 'first' ? 'second' : 'first') : actual,
          terrain + 1,
        ),
      )
    }
    assert.equal(j[id].runs, 3)
    assert.equal(j[id].correct, 2)
    assert.deepEqual(
      j[id].recent.map((x) => x.settings.terrain),
      [2, 1],
    )
  }
  assert.deepEqual(readJournal(JSON.stringify(j)), j)
  assert.deepEqual(readJournal('{bad'), emptyJournal())
  j.river.recent[0].settings.terrain = 99
  const repaired = readJournal(JSON.stringify(j))
  assert.equal(repaired.river.runs, 0)
  assert.equal(repaired.forest.runs, 3)
})
