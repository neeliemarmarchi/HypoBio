import { ageProfiles, massLabels } from './challenges'
import { techniqueFor, type EventKind } from './competitionRules'
import type { RaceEntry } from './model'
import type { Settings, Slot } from './settings'

type Lineup = Record<Slot, RaceEntry>
export type RaceSetup = { settings: Settings; lineup: Lineup }

// Always start from the scored race. Switching the chosen trait discards any
// earlier edit, so a practice run can only differ by one input.
export function setupComeback(
  root: HTMLElement, original: RaceSetup, player: Slot, event: EventKind,
  race: (setup: RaceSetup, change: string) => void,
) {
  const { settings, lineup } = original
  const technique = techniqueFor(event)
  const entry = lineup[player]
  const ageKey = `${player}Age` as const
  const sexKey = `${player}Sex` as const
  const ages = Object.entries(ageProfiles).map(([id, profile]) => [id, profile.label])
  const profiles = Object.entries(massLabels(entry.animal))
  const unit = technique.unit === 'm/s' ? ' m/s' : technique.unit
  root.innerHTML = `
    <label>Change one setting
      <select id="come-trait">
        <option value="technique">${technique.label}</option>
        <option value="age">Age</option>
        <option value="sex">Body mass</option>
      </select>
    </label>
    <div id="come-value"></div>
    <button type="button" class="primary" id="come-run" disabled>Run comeback</button>`
  const trait = root.querySelector<HTMLSelectElement>('#come-trait')!
  const field = root.querySelector<HTMLElement>('#come-value')!
  const run = root.querySelector<HTMLButtonElement>('#come-run')!

  function showField() {
    const isSlider = trait.value === 'technique'
    const age = trait.value === 'age'
    const initial = isSlider ? String(entry.technique) : age ? settings[ageKey] : settings[sexKey]
    const choices = age ? ages : profiles
    const before = isSlider ? initial + unit : choices.find(([id]) => id === initial)![1]
    const { min, max, step } = technique
    field.innerHTML = `<div class="range-head"><label for="come-input">Started at ${before}</label>
        <output for="come-input" ${isSlider ? '' : 'hidden'}></output></div>` +
      (isSlider ? `<input class="slider" id="come-input" type="range" min="${min}" max="${max}" step="${step}">`
        : `<select id="come-input">${choices.map(([id, text]) => `<option value="${id}">${text}</option>`).join('')}</select>`)
    const input = field.querySelector<HTMLInputElement | HTMLSelectElement>('#come-input')!
    input.value = initial
    input.setAttribute('aria-label', 'New ' + trait.selectedOptions[0].text.toLowerCase())
    function update() {
      run.disabled = input.value === initial
      if (isSlider) {
        input.style.setProperty('--fill', (Number(input.value) - min) / (max - min) * 100 + '%')
        field.querySelector('output')!.textContent = input.value + unit
      }
    }
    input.oninput = update
    update()
    run.onclick = () => {
      if (input.value === initial) return
      const setup = { settings: { ...settings }, lineup: { ...lineup } }
      if (isSlider) setup.lineup[player] = { ...entry, technique: Number(input.value) }
      else if (age) setup.settings[ageKey] = input.value as Settings['firstAge']
      else setup.settings[sexKey] = input.value as Settings['firstSex']
      const after = isSlider ? input.value + unit : choices.find(([id]) => id === input.value)![1]
      race(setup, `${trait.selectedOptions[0].text} changed from ${before} to ${after}.`)
    }
  }
  trait.onchange = showField
  showField()
  trait.focus()
}
