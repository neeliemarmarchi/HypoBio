import { before, test } from 'node:test'
import assert from 'node:assert/strict'
import { initializePhysics, simulate } from '../src/model'
import { baseline } from '../src/settings'
import { summarize, ruleCoach } from '../src/evidence'
import { handleCoach } from '../server/coach'
before(initializePhysics)
const records = () => ({
  previous: summarize(simulate(baseline, 'both')),
  current: summarize(simulate({ ...baseline, target: 8 }, 'second', 2)),
})
const request = (data: unknown) =>
  new Request('https://lab.test/api/coach', { method: 'POST', body: JSON.stringify(data) })
test('no-key coach explains the actual measured difference and proposes one condition', async () => {
  const c = records(),
    response = await handleCoach(request(c), {})
  const a = await response.json()
  assert.equal(a.mode, 'rule')
  assert.match(a.explanation, /4 to 8 m/)
  assert.match(a.explanation, /Bat only/)
  assert.match(a.explanation, /3.7 m/)
  assert.match(a.next, /target height/)
})
test('multi-variable experiments communicate causal ambiguity', () => {
  const c = records()
  c.current = summarize(simulate({ ...baseline, target: 8, mass: 1.5 }, 'second'))
  assert.match(ruleCoach(c).explanation, /Several changes/)
})
test('configured endpoint receives both runs, facts, assumptions, model and server-side authorization', async () => {
  let captured = false
  const c = records(),
    env = {
      COACH_API_KEY: 'test-key',
      COACH_ENDPOINT: 'https://coach.test/chat',
      COACH_MODEL: 'classroom',
    }
  const mock: typeof fetch = async (url, init) => {
    captured = true
    assert.equal(url, env.COACH_ENDPOINT)
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer test-key')
    const body = JSON.parse(init?.body as string),
      e = JSON.parse(body.messages[1].content)
    assert.equal(body.model, env.COACH_MODEL)
    assert.deepEqual(e.current, c.current)
    assert.deepEqual(e.previous, c.previous)
    assert.ok(e.facts.every((f: { url: string }) => f.url.startsWith('https://')))
    assert.ok(e.assumptions.length)
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              explanation:
                'The target moved from 4 m to 8 m. The squirrel arrived at 3.7 m on both runs.',
              next: 'Try moving only the target back to 4 m.',
            }),
          },
        },
      ],
    })
  }
  const reply = await (await handleCoach(request(c), env, mock)).json()
  assert.ok(captured)
  assert.equal(reply.mode, 'ai')
  assert.match(reply.explanation, /8 m/)
  assert.ok(!Object.hasOwn(reply, 'reached'))
})
test('unavailable endpoint falls back and malformed records are rejected', async () => {
  const c = records(),
    r = await handleCoach(
      request(c),
      { COACH_API_KEY: 'test' },
      async () => new Response(null, { status: 503 }),
    )
  assert.equal((await r.json()).mode, 'rule')
  assert.equal((await handleCoach(request({ current: {}, previous: null }), {})).status, 400)
})
