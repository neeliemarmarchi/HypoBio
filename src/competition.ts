import './competition.css'
import { ChevronDown, createElement, LockKeyhole, PawPrint, Trophy } from 'lucide'
import { availableAnimals, champion, loadSeries, newSeries, saveSeries, scoreRace, winsNeeded } from './championship'
import { setupComeback, type RaceSetup } from './comeback'
import { rewards } from './raceSpecies'
import { assetUrl } from './assets'
import { careerCase } from './careers'
import { openProfessions } from './professions'
import { ageProfiles, challenges, massLabels, terrainFor, type RaceAnimal } from './challenges'
import { burstConfetti } from './confetti'
import {
  drawCourse, eventNames, events, raceMeasurement, raceOutcome, racePredictions, raceVerdict, comebackCoach,
  techniqueFor, type Competitor, type EventKind,
} from './competitionRules'
import { outcome } from './evidence'
import { initializePhysics, simulateRace, type Recording } from './model'
import { Arena } from './scene'
import { slots, type Settings, type Slot } from './settings'

const icon = (shape: typeof Trophy) => {
  const svg = createElement(shape)
  svg.setAttribute('aria-hidden', 'true')
  return svg.outerHTML
}
const playerNames = { first: 'Player 1', second: 'Player 2' }
const ageOptions = Object.entries(ageProfiles).map(([value, { label }]) =>
  `<option value="${value}" ${value === 'adult' ? 'selected' : ''}>${label}</option>`).join('')
const massOptions = (animal: RaceAnimal) => Object.entries(massLabels(animal)).map(([value, label]) =>
  `<option value="${value}">${label}</option>`).join('')
const choose = (animal: RaceAnimal) => `<option value="${animal.id}">${animal.name}</option>`
const playerHeader = (slot: Slot) =>
  `<legend><span class="race-player ${slot}">${playerNames[slot]}</span></legend>`

export function mountCompetition(root: HTMLElement, back: () => void, celebrate: () => void) {
  let score = loadSeries()
  let roster = availableAnimals(score.titles)

  root.innerHTML = `
    <div class="race-head">
      <div>
        <button type="button" class="quiet-button" id="race-back">← Solo lab</button>
        <h1 id="competition-title" tabindex="-1">Two-player race</h1>
        <p>Win three races to become champion.</p>
      </div>
      <dl class="race-score" aria-label="Championship score" aria-live="polite">
        ${slots.map((slot) => `<div class="race-player ${slot}">
          <dt>${playerNames[slot]}</dt>
          <dd><span id="race-score-${slot}">0</span>
            <span class="race-paws" aria-hidden="true">${icon(PawPrint).repeat(winsNeeded)}</span>
          </dd>
        </div>`).join('')}
      </dl>
    </div>
    <p id="race-save-warning" role="status" hidden>Storage is off. Progress lasts until you close or refresh this tab.</p>

    <section class="panel race-draft" id="race-draft" aria-labelledby="race-draft-title">
      <h2 id="race-draft-title">Pick your animals</h2>
      <p>Player 1 picks first. Player 2 chooses a rival in the same event.</p>
      <div class="race-draft-grid">
        ${slots.map((slot) => `<fieldset class="race-card">
          ${playerHeader(slot)}
          <div class="portrait-grid" id="race-gallery-${slot}"></div>
          <select id="race-pick-${slot}" aria-label="${playerNames[slot]} animal">
            <option value="">Choose an animal</option>
          </select>
          <div id="race-preview-${slot}" hidden></div>
        </fieldset>`).join('')}
      </div>
      <div class="race-buttons">
        <button type="button" class="primary" id="race-draw" disabled>Draw a terrain</button>
        <p id="race-pick-hint" aria-live="polite"></p>
      </div>
      <details class="race-rewards">
        <summary>${icon(Trophy)}<span id="race-reward-hint"></span>${icon(ChevronDown)}</summary>
        <div id="race-rewards-list"></div>
        <p id="race-awards-total"></p>
      </details>
    </section>

    <section id="race-shuffle" class="panel" hidden aria-label="Drawing a terrain">
      <p class="micro" role="status">Drawing your terrain…</p>
      <div class="race-deck" aria-hidden="true" id="race-deck"></div>
      <button type="button" class="quiet-button" id="race-skip">Skip animation</button>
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
        <section class="race-tune" id="race-tune" aria-labelledby="race-tune-title">
          <h2 id="race-tune-title">Tune your animals</h2>
          <p id="race-hint"></p>
          <div id="race-players"></div>
          <label class="race-forecast">Who will win, and why?
            <select id="race-forecast" required>
              <option value="">Choose your prediction</option>
              ${Object.entries(racePredictions).map(([value, text]) =>
                `<option value="${value}">${text}</option>`).join('')}
            </select>
          </label>
          <div class="race-buttons">
            <button type="button" class="primary" id="race-start">Start race</button>
            <p id="race-note" role="status"></p>
          </div>
        </section>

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
          <p class="micro" id="race-standing"></p>
          <h2 id="race-result-title" tabindex="-1"></h2>
          <p id="race-result-reason" aria-live="polite"></p>
          <div class="race-result-grid" id="race-result-cards"></div>
          <p id="race-feedback"></p>
          <div id="race-unlock" hidden></div>
          <button type="button" class="quiet-button" id="race-adjust" hidden>Adjust settings</button>
          <div id="race-actions" hidden>
            <button type="button" class="primary" id="race-next">Next round</button>
            <button type="button" class="quiet-button" id="race-comeback">Try a comeback</button>
          </div>
          <fieldset id="race-practice" hidden>
            <legend id="race-practice-title"></legend>
            <p>Can you flip the result? This practice race won’t change the score.</p>
            <div class="race-card" id="race-edit"></div>
            <button type="button" class="quiet-button" id="race-cancel">Back to results</button>
          </fieldset>
          <p id="race-error" role="status"></p>
          <button type="button" class="coach-link job-link" id="race-career" aria-haspopup="dialog">Who uses this number?</button>
        </section>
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
  const forecast = get<HTMLSelectElement>('race-forecast')
  const draw = get<HTMLButtonElement>('race-draw')
  const start = get<HTMLButtonElement>('race-start')
  const replay = get<HTMLButtonElement>('race-replay')
  const redraft = get<HTMLButtonElement>('race-redraft')
  const backButton = get<HTMLButtonElement>('race-back')
  const arena = new Arena(get('race-canvas'))
  const tune = get('race-tune')
  const results = get('race-result')
  const next = get<HTMLButtonElement>('race-next')
  const comeback = get<HTMLButtonElement>('race-comeback')
  const practice = get<HTMLFieldSetElement>('race-practice')
  const shuffle = get('race-shuffle')
  let revealTimer = 0
  let scoredRace: RaceSetup | null = null
  let challenger: Slot | null = null
  let event: EventKind
  let animals: Record<Slot, RaceAnimal>
  let field: Settings
  let last: Recording | null = null
  let previous: Recording | null = null
  let frame = 0
  let busy = false
  let gameSession = 0

  const selected = (slot: Slot): Competitor | undefined =>
    roster.find(({ animal }) => animal.id === picks[slot].value)

  function displayScore() {
    for (const slot of slots) {
      const count = get('race-score-' + slot)
      count.textContent = String(score[slot])
      count.parentElement!.querySelectorAll('svg').forEach((paw, i) =>
        paw.classList.toggle('earned', i < score[slot]))
    }
  }

  function showRoster() {
    roster = availableAnimals(score.titles)
    const id = picks.first.value
    picks.first.innerHTML = '<option value="">Choose an animal</option>' + events.map((kind) =>
      `<optgroup label="${eventNames[kind]}">${roster.filter((item) => item.event === kind)
        .map(({ animal }) => choose(animal)).join('')}</optgroup>`).join('')
    picks.first.value = id
    const nextReward = rewards.find((reward) => reward.titles > score.titles)
    const remaining = nextReward ? nextReward.titles - score.titles : 0
    get('race-reward-hint').textContent = remaining
      ? `Next animal in ${remaining} championship${remaining === 1 ? '' : 's'}`
      : 'All five bonus animals unlocked'
    get('race-awards-total').textContent =
      `${score.titles} title${score.titles === 1 ? '' : 's'} earned. Both players can use unlocked animals in this browser.`
    get('race-rewards-list').innerHTML = rewards.map(({ animal, titles }) => {
      const locked = score.titles < titles
      return `<div class="${locked ? 'locked' : ''}">
        <img src="${assetUrl(animal.id + '.webp')}" alt="">
        <span>${locked ? icon(LockKeyhole) + ' ' + titles + (titles === 1 ? ' title' : ' titles') : animal.name}</span>
      </div>`
    }).join('')
    refreshDraft()
  }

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

  function gallery(slot: Slot, choices: Competitor[]) {
    const grid = get('race-gallery-' + slot)
    if (grid.dataset.ids !== choices.map(x => x.animal.id).join(',')) {
      grid.dataset.ids = choices.map(x => x.animal.id).join(',')
      grid.innerHTML = choices.map(({ animal, event }) =>
        `<button type="button" data-animal="${animal.id}" title="${eventNames[event]}">
          <img loading="lazy" src="${assetUrl(animal.id + '.webp')}" alt="">
          ${animal.name}</button>`).join('')
      grid.onclick = e => {
        const button = (e.target as HTMLElement).closest('button')
        if (!button) return
        picks[slot].value = button.dataset.animal!
        refreshDraft()
      }
      if (!choices.length) grid.textContent = 'Pick Player 1’s animal to see rivals.'
    }
    for (const card of Array.from(grid.querySelectorAll('button'))) {
      card.setAttribute('aria-pressed', String(card.dataset.animal === picks[slot].value))
    }
  }

  function refreshDraft() {
    const first = selected('first')
    const oldSecond = picks.second.value
    const eligible = roster.filter((item) => item.event === first?.event)
    picks.second.innerHTML = '<option value="">Choose an animal</option>' +
      eligible.map(({ animal }) => choose(animal)).join('')
    if (eligible.some(({ animal }) => animal.id === oldSecond)) picks.second.value = oldSecond
    picks.second.disabled = !first
    gallery('first', roster)
    gallery('second', eligible)
    draw.disabled = !first || !selected('second')
    get('race-pick-hint').textContent = first
      ? eventNames[first.event] + ' · ' + (draw.disabled ? 'Choose Player 2’s animal.' : 'Both players race on the same terrain.')
      : `${roster.length} animals available`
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
    const { label, min, max, step } = techniqueFor(event)
    const value = event === 'flight' ? field.speed : event === 'jump' ? field.angle : 100
    const id = 'race-' + slot
    return `<fieldset class="race-card">
      ${playerHeader(slot)}
      <div class="race-portrait">
        <img src="${assetUrl(animals[slot].id + '.webp')}" alt="">
        <strong>${animals[slot].name}</strong>
      </div>
      <div class="race-selects">
        <label for="${id}-age">Age<select id="${id}-age">${ageOptions}</select></label>
        <label for="${id}-sex">Body mass<select id="${id}-sex">${massOptions(animals[slot])}</select></label>
      </div>
      <div class="range-head">
        <label for="${id}-technique">${label}</label>
        <output id="${id}-value" for="${id}-technique"></output>
      </div>
      <input class="slider" type="range" id="${id}-technique"
        min="${min}" max="${max}" step="${step}" value="${value}" aria-describedby="race-hint">
      ${note ? `<details class="race-species-details"><summary>Species note ${icon(ChevronDown)}</summary>${fieldNote(note)}</details>` : ''}
    </fieldset>`
  }

  function setBusy(value: boolean) {
    busy = value
    get<HTMLButtonElement>('race-career').disabled = value
    forecast.disabled = value || !!challenger
    start.disabled = value || !!challenger || !forecast.value
    practice.disabled = value
    next.disabled = comeback.disabled = get<HTMLButtonElement>('race-adjust').disabled = value
    redraft.disabled = value
    replay.disabled = value || !last
    get('race-players').querySelectorAll('fieldset').forEach((card) => (card.disabled = value))
  }

  function awardRound(winner: Slot) {
    challenger = winner === 'first' ? 'second' : 'first'
    score = scoreRace(score, winner)
    get('race-save-warning').hidden = saveSeries(score)
    displayScore()
    const won = champion(score)
    next.textContent = won ? 'New championship' : 'Next round'
    comeback.textContent = playerNames[challenger] + ' · Try a comeback'
    const reward = won && rewards.find((item) => item.titles === score.titles)
    const unlock = get('race-unlock')
    unlock.hidden = !reward
    if (reward) {
      const { animal, note } = reward
      unlock.innerHTML = `<img src="${assetUrl(animal.id + '.webp')}" alt="">
        <strong>${animal.name} unlocked!</strong>
        <p>${note.fact} <a href="${note.source.url}" target="_blank" rel="noopener noreferrer">Source</a></p>`
    }
  }

  function renderResult(run: Recording, change: string) {
    const result = raceOutcome(run)
    const title = get('race-result-title')
    const winner = result === 'first' || result === 'second' ? result : null
    if (winner && !change) awardRound(winner)
    const won = champion(score)
    const standing = get('race-standing')
    const leader = score.first > score.second ? 'first' : 'second'
    const margin = `${Math.max(score.first, score.second)}–${Math.min(score.first, score.second)}`
    if (change) standing.textContent = 'Practice · Score unchanged'
    else if (!winner) standing.textContent = 'No point · Try again'
    else if (won) standing.textContent = `Final score · ${margin}`
    else if (score.first === score.second) standing.textContent = `Series tied ${margin}`
    else standing.textContent = `${playerNames[leader]} leads ${margin}`
    title.textContent = winner
      ? playerNames[winner] + ' wins with ' + animals[winner].name
      : result === 'tie' ? 'It’s a tie' : 'No winner this race'
    if (change && winner && winner === challenger) title.textContent = playerNames[winner] + ' made a comeback!'
    if (!change && won) title.innerHTML = `${icon(Trophy)} ${playerNames[won]} wins the championship!`
    const bothFinished = run.attempts.first.reached && run.attempts.second.reached
    get('race-result-reason').textContent = change || (winner
      ? bothFinished ? 'Both reached the goal. The faster finish wins.' : 'Only one animal reached the goal.'
      : result === 'tie' ? 'Both finished at the same time.' : 'Neither animal reached the goal.')
    get('race-result-cards').innerHTML = slots.map((slot) => `
      <div><strong class="race-player ${slot}">${playerNames[slot]} · ${animals[slot].name}</strong>
      <p>${outcome(run.attempts[slot].reached)}</p>
      <span>${raceMeasurement(run.attempts[slot], event)}</span>
      ${change && slot === challenger && previous
        ? `<small>Before · ${raceMeasurement(previous.attempts[slot], event)}</small>` : ''}</div>`).join('')
    get('race-feedback').textContent = change && challenger && previous
      ? 'Science coach · ' + comebackCoach(previous, run, challenger, event)
      : raceVerdict(run, forecast.value)
    const focus = winner ?? 'first'
    const record = careerCase(run, previous, { slot: focus, animal: animals[focus] })
    get('race-career').onclick = () => openProfessions(record.job, record, true)
    results.hidden = false
    results.classList.toggle('settled', !!challenger)
    tune.hidden = redraft.hidden = !!challenger
    get('race-adjust').hidden = !!challenger
    get('race-actions').hidden = !challenger
    practice.hidden = true
    comeback.hidden = !!change
    if (change) get('race-unlock').hidden = true
    title.focus({ preventScroll: true })
    results.scrollIntoView({ block: 'nearest' })
    if (winner && (!change || winner === challenger)) {
      celebrate()
      burstConfetti(title)
    }
  }

  function play(run: Recording, slow = false, change = '') {
    setBusy(true)
    get('race-state').textContent = slow ? 'Replay · ¼ speed' : 'Racing'
    get('race-note').textContent = slow ? 'Playing the recorded race.' : 'Recording both paths.'
    const trace = slow ? previous : last
    get('race-previous').hidden = !trace
    if (!slow && !change) results.hidden = true
    const scene = get('race-scene')
    const bounds = scene.getBoundingClientRect()
    if (bounds.bottom > window.innerHeight || bounds.top < 0) scene.scrollIntoView({ block: 'center' })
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
        renderResult(run, change)
      }
      setBusy(false)
    }
    frame = requestAnimationFrame(tick)
  }

  function reveal() {
    clearTimeout(revealTimer)
    shuffle.hidden = true
    match.hidden = false
    setBusy(false)
    paint()
    get('race-terrain-title').focus({ preventScroll: true })
    // Keep the drawing and Start race together on laptop screens.
    const terrain = get('race-terrain')
    const block = tune.getBoundingClientRect().bottom > window.innerHeight ? 'start' : 'nearest'
    terrain.scrollIntoView({ block })
  }

  get('race-skip').addEventListener('click', reveal)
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
    forecast.value = ''
    field = settings
    last = previous = null
    challenger = null
    scoredRace = null
    tune.hidden = redraft.hidden = false
    practice.hidden = get('race-unlock').hidden = true
    get('race-error').textContent = ''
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
    get('race-hint').textContent = 'Hypothetical settings · ' + techniqueFor(event).hint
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
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return reveal()
    // The draw is already fixed. Skipping the animation cannot change the course.
    get('race-deck').innerHTML = course.terrains.map((item) =>
      `<div style="--race-art:${background}">${item.name}</div>`).join('')
    shuffle.hidden = false
    get('race-skip').focus({ preventScroll: true })
    shuffle.scrollIntoView({ block: 'nearest' })
    revealTimer = window.setTimeout(reveal, 2000)
  })

  function pickAgain() {
    if (busy) return
    if (champion(score)) {
      score = newSeries(score.titles)
      displayScore()
      picks.first.value = picks.second.value = ''
      showRoster()
    }
    match.hidden = true
    draft.hidden = false
    picks.first.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  get('race-adjust').addEventListener('click', () => {
    tune.scrollIntoView({ block: 'start' })
    get('race-first-age').focus({ preventScroll: true })
  })
  redraft.addEventListener('click', pickAgain)
  next.addEventListener('click', pickAgain)
  comeback.addEventListener('click', () => {
    if (busy || !scoredRace || !challenger) return
    get('race-actions').hidden = true
    practice.hidden = false
    get('race-practice-title').textContent = `${playerNames[challenger]} · ${animals[challenger].name}`
    setupComeback(get('race-edit'), scoredRace, challenger, event, runRace)
    practice.scrollIntoView({ block: 'nearest' })
  })
  get('race-cancel').addEventListener('click', () => {
    practice.hidden = true
    get('race-actions').hidden = false
    comeback.focus()
  })
  get('race-players').addEventListener('input', () => {
    for (const slot of slots) updateTechnique(slot)
    if (last) get('race-note').textContent = 'Settings changed. Start a new race to test them.'
    else paint()
  })
  async function runRace(setup: RaceSetup, change = '') {
    if (busy || Boolean(challenger) !== Boolean(change)) return
    setBusy(true)
    const activeSession = gameSession
    try {
      await initializePhysics()
      if (activeSession !== gameSession) return
      if (!change) scoredRace = setup
      play(simulateRace(setup.settings, setup.lineup), false, change)
    } catch {
      if (activeSession !== gameSession) return
      get(change ? 'race-error' : 'race-note').textContent = 'The race could not start. Try again.'
      setBusy(false)
    }
  }
  forecast.addEventListener('change', () => { start.disabled = busy || !!challenger || !forecast.value })
  start.addEventListener('click', () => {
    if (!forecast.value) return
    void runRace({
      settings: readSettings(),
      lineup: {
        first: { animal: animals.first, technique: get<HTMLInputElement>('race-first-technique').valueAsNumber },
        second: { animal: animals.second, technique: get<HTMLInputElement>('race-second-technique').valueAsNumber },
      },
    })
  })
  replay.addEventListener('click', () => { if (last && !busy) play(last, true) })
  backButton.addEventListener('click', back)
  showRoster()
  displayScore()

  return {
    open() {
      root.hidden = false
      if (!match.hidden) paint()
      get('competition-title').focus()
    },
    close() {
      gameSession++
      if (!shuffle.hidden) {
        clearTimeout(revealTimer)
        shuffle.hidden = true
        draft.hidden = false
      }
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
