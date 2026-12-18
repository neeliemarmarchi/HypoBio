import { createBudget, supportedNumbers } from './modelChecks'
import { coachEvidence, ruleCoach, type Comparison, type Observation } from '../src/evidence'
import { validPrediction, validSettings } from '../src/settings'
const spend = createBudget()
export type CoachEnv = { COACH_API_KEY?: string; COACH_ENDPOINT?: string; COACH_MODEL?: string }
const numeric = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
function validObservation(value: unknown): value is Observation {
  if (!value || typeof value !== 'object') return false
  const o = value as Observation
  if (
    !numeric(o.number, 1, 1000000) ||
    !Number.isInteger(o.number) ||
    !validPrediction(o.prediction)
  )
    return false
  if (!validSettings(o.settings)) return false
  return (
    [o.first, o.second].every(
      (f) =>
        f &&
        ['target', 'tree', 'ground', 'time', 'ledge'].includes(f.reason) &&
        typeof f.reached === 'boolean' &&
        (f.reason === 'target') === f.reached &&
        numeric(f.time, 0, 8.01) &&
        numeric(f.height, -1, 50) &&
        numeric(f.distance, -1, 100) &&
        numeric(f.peak, 0, 50) &&
        (f.glideRatio === null || numeric(f.glideRatio, -10000, 10000)) &&
        Object.keys(f).length === 7,
    ) && Object.keys(o).length === 5
  )
}
export async function handleCoach(
  request: Request,
  env: CoachEnv,
  callModel: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST')
    return new Response('Use POST', { status: 405, headers: { Allow: 'POST' } })
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return new Response('Origin mismatch', { status: 403 })
  const raw = await request.text()
  if (raw.length > 9000) return new Response('Run record too large', { status: 413 })
  let c: Comparison
  try {
    c = JSON.parse(raw)
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }
  if (
    !c ||
    Object.keys(c).length !== 2 ||
    !validObservation(c.current) ||
    (c.previous !== null &&
      (!validObservation(c.previous) ||
        c.previous.settings.challenge !== c.current.settings.challenge))
  )
    return new Response('Invalid run record', { status: 400 })
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  const fallback = (status: string) => Response.json({ mode: 'rule', status, ...ruleCoach(c) }, { headers })
  if (!env.COACH_API_KEY) return fallback('No model key configured.')
  if (!spend(request, headers)) return fallback('Model request limit reached.')
  try {
    const reply = await callModel(
      env.COACH_ENDPOINT || 'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + env.COACH_API_KEY,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: env.COACH_MODEL || 'gpt-4.1-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are a grades 6–8 science coach. Use only the supplied simulation records, model assumptions and cited facts. The reached flags are final. Use “Reached in this simulation” or “Missed in this simulation” if labeling a result. Compare the prediction with the measured outcome. Explain the change using at least two specific numbers with units. Use the challenge species names and only active controls. Distinguish observations from assumptions. Age and body mass select hypothetical individuals. Only quote numbers from active settings and observed measurements, rounded once to two decimal places. Suggest a direction of change without inventing a new value. If several causes fit, say so. Suggest exactly one condition to change next. Be concise. Return JSON with two strings: explanation (under 110 words) and next (one sentence). Never invent data or make claims about real animal limits.',
            },
            { role: 'user', content: JSON.stringify(coachEvidence(c)) },
          ],
          response_format: { type: 'json_object' },
        }),
      },
    )
    if (!reply.ok) return fallback('Model endpoint unavailable.')
    const data = await reply.json()
    const answer = JSON.parse(data.choices[0].message.content)
    if (
      typeof answer.explanation !== 'string' ||
      typeof answer.next !== 'string' ||
      !answer.explanation.trim() ||
      !answer.next.trim()
    )
      throw Error('Empty explanation')
    if (answer.explanation.length > 2200 || answer.next.length > 500 ||
      !supportedNumbers(c, answer.explanation + ' ' + answer.next))
      return fallback('Could not verify the model reply.')
    return Response.json({
      mode: 'ai',
      explanation: answer.explanation,
      next: answer.next,
    }, { headers })
  } catch {
    return fallback('Model endpoint unavailable.')
  }
}
