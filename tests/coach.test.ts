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
  new Request('https://lab.test/api/coach', { method: 'POST', headers: { origin: 'https://lab.test' }, body: JSON.stringify(data) })
test('no-key coach explains the actual measured difference and proposes one condition', async () => {
  const c = records(),
    response = await handleCoach(request(c), {})
  const a = await response.json()
  assert.equal(a.mode, 'rule')
  assert.match(a.explanation, /4.00 to 8.00 m/)
  assert.match(a.explanation, /Bat only/)
  assert.match(a.explanation, /3.75 m/)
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
                'The target moved from 4 m to 8 m. The squirrel arrived at 3.75 m on both runs.',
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

test('coach rejects missing or foreign origins before a paid call', async () => {
  for (const origin of ['', 'https://other.test']) {
    const req = request(records())
    if (origin) req.headers.set('origin', origin)
    else req.headers.delete('origin')
    assert.equal((await handleCoach(req, { COACH_API_KEY: 'x' })).status, 403)
  }
})

test('invented numbers in either field fall back, and the eleventh call stays local', async () => {
  const c = records()
  let calls = 0, cookie = ''
  for (let i = 0; i < 11; i++) {
    const req = request(c)
    if (cookie) req.headers.set('cookie', cookie)
    const res = await handleCoach(req, { COACH_API_KEY: 'test' }, async () => {
      calls++
      const answer = {
        explanation: i === 0 ? 'It flew 999 m.' : 'It arrived at 3.75 m.',
        next: i === 1 ? 'Set it to 9.99 m.' : 'Lower the target.',
      }
      return Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] })
    })
    if (!cookie) cookie = res.headers.get('set-cookie')!.split(';')[0]
    const reply = await res.json()
    assert.equal(reply.mode, i < 2 || i === 10 ? 'rule' : 'ai')
  }
  assert.equal(calls, 10)
})

test('a single click moves the lower edge past the same glide', () => {
  const previous = summarize(simulate({ ...baseline, target: 4.25 }, 'both'))
  const current = summarize(simulate({ ...baseline, target: 4.50 }, 'second', 2))
  const a = ruleCoach({ current: previous, previous: null })
  assert.match(a.explanation, /reached the zone \(3.75 m, 5 cm above the lower edge/)
  assert.match(a.next, /one click to 4.50 m/)
  const b = ruleCoach({ current, previous })
  assert.match(b.explanation, /missed the zone \(3.75 m, 20 cm below the lower edge/)
  assert.match(b.next, /3.75 m/)
})

test('explanations distinguish target, mass, both and neither, and the two suggested targets work only for their own squirrel', () => {
  const previous = summarize(simulate({ ...baseline, target: 4.25 }, 'both'))
  const compare = (target: number, mass: number) => ruleCoach({
    previous, current: summarize(simulate({ ...baseline, target, mass }, 'second', 2)),
  })
  const normal = compare(4.5, 1)
  const heavy = compare(4.25, 1.5)
  assert.match(normal.explanation, /changed target height/)
  assert.match(heavy.explanation, /changed squirrel mass multiplier/)
  assert.match(compare(4.5, 1.5).explanation, /Several changes/)
  assert.match(compare(4.25, 1).explanation, /repeated the same conditions/)
  for (const [weight, advice] of [[1, normal], [1.5, heavy]] as const) {
    const target = Number(advice.next.match(/height to ([\d.]+) m/)![1])
    for (const mass of [1, 1.5]) {
      const run = simulate({ ...baseline, target, mass }, 'both')
      assert.equal(run.attempts.first.reached, weight === mass)
    }
  }
})
