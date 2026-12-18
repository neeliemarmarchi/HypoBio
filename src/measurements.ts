import { model } from './science'
import type { Attempt } from './model'

// Keep the solver's full precision until a value is shown.
export const meters = (value: number) => value.toFixed(2) + ' m'
export const zoneRange = (center: number) =>
  (center - model.targetHalfHeight).toFixed(2) + ' to ' + meters(center + model.targetHalfHeight)

export function flightReading(a: Pick<Attempt, 'reason' | 'height' | 'distance'>, center: number) {
  if (a.reason === 'ground') return 'hit the ground after ' + meters(a.distance)
  if (a.reason === 'time') return 'ran out of time after ' + meters(a.distance)
  const upper = a.height > center
  const delta = a.height - (center + (upper ? 1 : -1) * model.targetHalfHeight)
  const cm = Math.abs(delta) * 100
  const amount = cm < 0.5 ? 'less than 1' : String(Math.round(cm))
  const margin = delta === 0 ? 'on' : amount + ' cm ' + (delta < 0 ? 'below' : 'above')
  return meters(a.height) + ', ' + margin + ' the ' + (upper ? 'upper' : 'lower') + ' edge'
}
