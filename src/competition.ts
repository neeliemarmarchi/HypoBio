import './competition.css'
import { assetUrl } from './assets'
import { ageProfiles, challenges, sexProfiles, terrainFor, type RaceAnimal } from './challenges'
import { burstConfetti } from './confetti'
import {
  competitors, drawCourse, eventNames, events, raceMeasurement, raceOutcome,
  techniqueFor, type Competitor, type EventKind,
} from './competitionRules'
import { outcome } from './evidence'
import { initializePhysics, simulateRace, type Recording } from './model'
import { Arena } from './scene'
import { slots, type Settings, type Slot } from './settings'

const playerNames = { first: 'Player 1', second: 'Player 2' }
const ageOptions = Object.entries(ageProfiles).map(([value, { label }]) =>
  `<option value="${value}" ${value === 'adult' ? 'selected' : ''}>${label}</option>`).join('')
const sexOptions = Object.entries(sexProfiles).map(([value, label]) =>
  `<option value="${value}">${label}</option>`).join('')
const choose = (animal: RaceAnimal) => `<option value="${animal.id}">${animal.name}</option>`
const playerHeader = (slot: Slot) =>
  `<legend><span class="race-player ${slot}">${playerNames[slot]}</span></legend>`

export function mountCompetition(root: HTMLElement, back: () => void, celebrate: () => void) {
  root.innerHTML = `
    <div class="race-head">
      <div>
        <button type="button" class="quiet-button" id="race-back">← Solo lab</button>
        <h1 id="competition-title" tabindex="-1">Two-player race</h1>
        <p>Pick an animal each, draw a shared terrain, then tune your settings and race.</p>
      </div>
      <dl class="race-score" aria-label="Session wins">
        <div><dt class="race-player first">Player 1 wins</dt><dd id="race-score-first">0</dd></div>
        <div><dt class="race-player second">Player 2 wins</dt><dd id="race-score-second">0</dd></div>
      </dl>
    </div>

    <section class="panel race-draft" id="race-draft" aria-labelledby="race-draft-title">
      <h2 id="race-draft-title">Pick your animals</h2>
      <p>Choose from ${competitors.length} animals. Player 1’s choice sets the event, and Player 2 picks an animal that can compete in it.</p>
      <div class="race-draft-grid">
        ${slots.map((slot) => `<fieldset class="race-card">
          ${playerHeader(slot)}
          <label for="race-pick-${slot}">Animal</label>
          <select id="race-pick-${slot}" aria-label="${playerNames[slot]} animal">
            <option value="">Choose an animal</option>
          </select>
          <div id="race-preview-${slot}" hidden></div>
        </fieldset>`).join('')}
      </div>
      <div class="race-buttons">
        <button type="button" class="primary" id="race-draw" disabled>Draw a terrain</button>
        <p id="race-pick-hint" aria-live="polite">Choose Player 1’s animal to see eligible opponents.</p>
      </div>
    </section>

    <section id="race-match" hidden aria-labelledby="race-terrain-title">
      <div class="panel race-terrain" id="race-terrain">
        <div>
          <p id="race-difficulty" class="micro"></p>
          <h2 id="race-terrain-title" tabindex="-1"></h2>
          <p id="race-terrain-effect"></p>
          <p id="race-goal"></p>
        </div>
        <button type="button" class="quiet-button" id="race-redraft">Change animals or draw again</button>
      </div>

      <div class="race-layout">
        <section class="race-tune" aria-labelledby="race-tune-title">
          <h2 id="race-tune-title">Tune your animals</h2>
          <p>Age, body profile and technique are hypothetical settings.</p>
          <div id="race-players"></div>
          <div class="race-buttons">
            <button type="button" class="primary" id="race-start">Start race</button>
            <p id="race-note" role="status"></p>
          </div>
        </section>

        <div class="race-play">
          <section class="panel race-arena" aria-labelledby="race-arena-title">
            <div class="panel-head">
              <h2 id="race-arena-title"></h2>
              <span id="race-state" class="status">Ready</span>
            </div>
            <div class="scene" id="race-scene">
              <canvas id="race-canvas" role="img" aria-label="The two animals’ paths in the shared arena"></canvas>
            </div>
            <div class="arena-footer race-arena-footer">
              <div class="legends">
                <span><b class="stroke sq"></b><span id="race-legend-first"></span></span>
                <span><b class="stroke bt"></b><span id="race-legend-second"></span></span>
                <span id="race-previous" hidden><b class="stroke old"></b>Previous race</span>
              </div>
              <button type="button" class="replay" id="race-replay" disabled>Slow replay</button>
            </div>
          </section>
          <section class="panel race-result" id="race-result" hidden aria-labelledby="race-result-title">
            <h2 id="race-result-title" tabindex="-1"></h2>
            <p id="race-result-reason" aria-live="polite"></p>
            <div class="race-result-grid" id="race-result-cards"></div>
            <p class="race-next">Try changing one player’s setting. Keep the terrain and the other player’s settings fixed so you can compare the paths.</p>
          </section>
        </div>
      </div>
    </section>`

  function get<T extends HTMLElement = HTMLElement>(id: string) {
    return root.querySelector<T>('#' + id)!
  }

  const draft = get('race-draft')
  const match = get('race-match')
  const picks = {
    first: get<HTMLSelectElement>('race-pick-first'),
    second: get<HTMLSelectElement>('race-pick-second'),
  }
  const draw = get<HTMLButtonElement>('race-draw')
  const start = get<HTMLButtonElement>('race-start')
  const replay = get<HTMLButtonElement>('race-replay')
  const redraft = get<HTMLButtonElement>('race-redraft')
  const backButton = get<HTMLButtonElement>('race-back')
  const arena = new Arena(get('race-canvas'))
  const scores = { first: 0, second: 0 }
  let event: EventKind
  let animals: Record<Slot, RaceAnimal>
  let field: Settings
  let last: Recording | null = null
  let previous: Recording | null = null
  let frame = 0
  let busy = false
  let gameSession = 0

  const selected = (slot: Slot): Competitor | undefined =>
    competitors.find(({ animal }) => animal.id === picks[slot].value)

  picks.first.insertAdjacentHTML('beforeend', events.map((kind) =>
    `<optgroup label="${eventNames[kind]}">${competitors.filter((item) => item.event === kind)
      .map(({ animal }) => choose(animal)).join('')}</optgroup>`).join(''))

  function portrait(animal: RaceAnimal) {
    return `<img src="${assetUrl(animal.id + '.webp')}" alt=""><div>
      <strong>${animal.name}</strong><i>${animal.latin}</i><small>${animal.movement}</small>
    </div>`
  }

  function fieldNote(note: Competitor['note']) {
    if (!note) return ''
    return `<div class="race-field-note">
      <strong>${note.status}</strong>
      <small>${note.habitat}</small>
      <p>${note.fact}</p>
      <a href="${note.source.url}" target="_blank" rel="noopener noreferrer">${note.source.name}</a>
    </div>`
  }

  function refreshDraft() {
    const first = selected('first')
    const oldSecond = picks.second.value
    const eligible = competitors.filter((item) => item.event === first?.event)
    picks.second.innerHTML = '<option value="">Choose an animal</option>' +
      eligible.map(({ animal }) => choose(animal)).join('')
    if (eligible.some(({ animal }) => animal.id === oldSecond)) picks.second.value = oldSecond
    picks.second.disabled = !first
    draw.disabled = !first || !selected('second')
    get('race-pick-hint').textContent = first
      ? eventNames[first.event] + ' · ' + (draw.disabled ? 'Choose Player 2’s animal.' : 'Three difficulty levels are possible.')
      : 'Choose Player 1’s animal to see eligible opponents.'
    for (const slot of slots) {
      const selection = selected(slot)
      const preview = get('race-preview-' + slot)
      preview.hidden = !selection
      preview.innerHTML = selection
        ? `<div class="race-portrait">${portrait(selection.animal)}</div>${fieldNote(selection.note)}`
        : ''
    }
  }

  function paint(run = last, time = run?.duration ?? 0, trace = previous) {
    const settings = run?.settings ?? readSettings()
    arena.show({ settings, animals, run, previous: trace, time, forces: false })
  }

  function readSettings(): Settings {
    return {
      ...field,
      firstAge: get<HTMLSelectElement>('race-first-age').value as Settings['firstAge'],
      secondAge: get<HTMLSelectElement>('race-second-age').value as Settings['secondAge'],
      firstSex: get<HTMLSelectElement>('race-first-sex').value as Settings['firstSex'],
      secondSex: get<HTMLSelectElement>('race-second-sex').value as Settings['secondSex'],
    }
  }

  function updateTechnique(slot: Slot) {
    const slider = get<HTMLInputElement>('race-' + slot + '-technique')
    const { min, max, unit } = techniqueFor(event)
    const fill = ((slider.valueAsNumber - min) / (max - min)) * 100
    slider.style.setProperty('--fill', fill + '%')
    get('race-' + slot + '-value').textContent = slider.value + (unit === 'm/s' ? ' ' : '') + unit
  }

  function playerControls(slot: Slot, note: Competitor['note']) {
    const { label, min, max, step, hint } = techniqueFor(event)
    const value = event === 'flight' ? field.speed : event === 'jump' ? field.angle : 100
    const id = 'race-' + slot
    return `<fieldset class="race-card">
      ${playerHeader(slot)}
      <div class="race-portrait">${portrait(animals[slot])}</div>
      <div class="race-selects">
        <label for="${id}-age">Age<select id="${id}-age">${ageOptions}</select></label>
        <label for="${id}-sex">Body profile<select id="${id}-sex">${sexOptions}</select></label>
      </div>
      <div class="range-head">
        <label for="${id}-technique">${label}</label>
        <output id="${id}-value" for="${id}-technique"></output>
      </div>
      <input class="slider" type="range" id="${id}-technique"
        min="${min}" max="${max}" step="${step}" value="${value}" aria-describedby="${id}-hint">
      <small id="${id}-hint">${hint}</small>
      ${note ? `<details class="race-species-details"><summary>Species note</summary>${fieldNote(note)}</details>` : ''}
    </fieldset>`
  }

  function setBusy(value: boolean) {
    busy = value
    start.disabled = value
    redraft.disabled = value
    replay.disabled = value || !last
    get('race-players').querySelectorAll('fieldset').forEach((card) => (card.disabled = value))
  }

  function renderResult(run: Recording) {
    const result = raceOutcome(run)
    const title = get('race-result-title')
    const winner = result === 'first' || result === 'second' ? result : null
    title.textContent = winner
      ? playerNames[winner] + ' wins with ' + animals[winner].name
      : result === 'tie' ? 'It’s a tie' : 'No winner this race'
    const bothFinished = run.attempts.first.reached && run.attempts.second.reached
    get('race-result-reason').textContent = winner
      ? bothFinished ? 'Both reached the goal. The faster finish wins.' : 'Only one animal reached the goal.'
      : result === 'tie' ? 'Both reached the goal in the same recorded time.' : 'Neither animal reached the goal.'
    get('race-result-cards').innerHTML = slots.map((slot) => `
      <div><strong class="race-player ${slot}">${playerNames[slot]} · ${animals[slot].name}</strong>
      <p>${outcome(run.attempts[slot].reached)}</p>
      <span>${raceMeasurement(run.attempts[slot], event)}</span></div>`).join('')
    get('race-result').hidden = false
    if (winner) {
      get('race-score-' + winner).textContent = String(++scores[winner])
      celebrate()
      burstConfetti(title)
    }
    title.focus({ preventScroll: true })
  }

  function play(run: Recording, slow = false) {
    setBusy(true)
    get('race-state').textContent = slow ? 'Replay · ¼ speed' : 'Racing'
    get('race-note').textContent = slow ? 'Playing the recorded race.' : 'Recording both paths.'
    const trace = slow ? previous : last
    get('race-previous').hidden = !trace
    if (!slow) get('race-result').hidden = true
    if (get('race-scene').getBoundingClientRect().bottom > window.innerHeight)
      get('race-scene').scrollIntoView({ block: 'center' })
    const started = performance.now()
    function tick(now: number) {
      const time = Math.min(run.duration, (now - started) / (slow ? 4000 : 1000))
      paint(run, time, trace)
      if (time < run.duration) {
        frame = requestAnimationFrame(tick)
        return
      }
      frame = 0
      get('race-state').textContent = 'Race complete'
      get('race-note').textContent = ''
      if (!slow) {
        previous = last
        last = run
        renderResult(run)
      }
      setBusy(false)
    }
    frame = requestAnimationFrame(tick)
  }

  picks.first.addEventListener('change', refreshDraft)
  picks.second.addEventListener('change', refreshDraft)
  draw.addEventListener('click', () => {
    const first = selected('first')
    const second = selected('second')
    if (!first || !second || first.event !== second.event) return
    animals = { first: first.animal, second: second.animal }
    event = first.event
    const { settings, difficulty } = drawCourse(event)
    const terrain = terrainFor(settings)
    const course = challenges[settings.challenge]
    const background = `url('${assetUrl(settings.challenge + '.webp')}')`
    field = settings
    last = previous = null
    get('race-terrain').style.setProperty('--race-art', background)
    get('race-scene').style.backgroundImage = background
    get('race-difficulty').textContent = difficulty + ' · ' + eventNames[event]
    get('race-terrain-title').textContent = terrain.name
    get('race-terrain-effect').textContent = terrain.effect
    get('race-goal').textContent = event === 'flight'
      ? `Shared target · ${settings.target} m high across a ${settings.gap} m gap`
      : event === 'jump' ? `Shared gap · ${settings.distance} m`
        : `Shared finish · ${settings.distance} m in ${settings.seconds} s`
    get('race-arena-title').textContent = course.place
    get('race-players').innerHTML =
      playerControls('first', first.note) + playerControls('second', second.note)
    for (const slot of slots) {
      updateTechnique(slot)
      get('race-legend-' + slot).textContent = playerNames[slot] + ' · ' + animals[slot].short
    }
    get('race-result').hidden = true
    get('race-previous').hidden = true
    get('race-state').textContent = 'Ready'
    get('race-note').textContent = ''
    draft.hidden = true
    match.hidden = false
    setBusy(false)
    paint()
    get('race-terrain-title').focus()
  })
  redraft.addEventListener('click', () => {
    match.hidden = true
    draft.hidden = false
    picks.first.focus()
  })
  get('race-players').addEventListener('input', () => {
    for (const slot of slots) updateTechnique(slot)
    if (last) get('race-note').textContent = 'Settings changed. Start a new race to test them.'
    else paint()
  })
  start.addEventListener('click', async () => {
    if (busy) return
    setBusy(true)
    const activeSession = gameSession
    try {
      await initializePhysics()
      if (activeSession !== gameSession) return
      play(simulateRace(readSettings(), {
        first: { animal: animals.first, technique: get<HTMLInputElement>('race-first-technique').valueAsNumber },
        second: { animal: animals.second, technique: get<HTMLInputElement>('race-second-technique').valueAsNumber },
      }))
    } catch {
      if (activeSession !== gameSession) return
      get('race-note').textContent = 'The race could not start. Try again.'
      setBusy(false)
    }
  })
  replay.addEventListener('click', () => { if (last && !busy) play(last, true) })
  backButton.addEventListener('click', back)
  refreshDraft()

  return {
    open() {
      root.hidden = false
      if (!match.hidden) paint()
      get('competition-title').focus()
    },
    close() {
      gameSession++
      cancelAnimationFrame(frame)
      frame = 0
      if (busy) {
        get('race-result').hidden = !last
        get('race-state').textContent = last ? 'Race complete' : 'Ready'
        get('race-note').textContent = ''
        get('race-previous').hidden = !previous
        setBusy(false)
      }
      root.hidden = true
    },
  }
}
