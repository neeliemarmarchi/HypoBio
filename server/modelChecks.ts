import type { Comparison } from '../src/evidence'
import { activeSliders, slots } from '../src/settings'

// A guard for numeric literals, not a check of causal claims or units.
export function supportedNumbers(c: Comparison, text: string) {
  const allowed = new Set<number>()
  for (const run of [c.current, c.previous]) {
    if (!run) continue
    for (const key of activeSliders(run.settings.challenge)) allowed.add(run.settings[key])
    for (const slot of slots) {
      const a = run[slot]
      for (const n of [a.height, a.time, a.distance, a.peak, a.glideRatio]) {
        if (n === null) continue
        allowed.add(n)
        allowed.add(Number(n.toFixed(2)))
      }
    }
  }
  const normalized = text.normalize('NFKC').replaceAll('−', '-')
  if (/\d,\d/.test(normalized) || /\p{N}/u.test(normalized.replace(/\d/g, ''))) return false
  const numbers = normalized.match(/[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/gi) ?? []
  return numbers.every(n => allowed.has(Number(n)))
}

// Limit paid requests only. Bound both per-session use and total calls even
// if cookies are refused. Counters are local to a running worker instance.
export function createBudget() {
  const sessions = new Map<string, number>()
  let until = 0
  let calls = 0
  return (request: Request, headers: Headers, now = Date.now()) => {
    if (now >= until) {
      sessions.clear()
      calls = 0
      until = now + 3600000
    }
    if (calls >= 300) return false
    const id = request.headers.get('cookie')?.match(/(?:^|;\s*)hypobioCoach=([\da-f-]{36})(?:;|$)/)?.[1]
    const known = id && sessions.has(id)
    const key = known ? id : crypto.randomUUID()
    const used = sessions.get(key) ?? 0
    if (used >= 10) return false
    calls++
    sessions.set(key, used + 1)
    if (!known) {
      const secure = request.url.startsWith('https:') ? '; Secure' : ''
      headers.set('Set-Cookie', 'hypobioCoach=' + key + '; Path=/api/coach; HttpOnly; SameSite=Strict' + secure)
    }
    return true
  }
}
