import { assetUrl } from './assets'
import './terrainView.css'
import { anatomyNotes } from './anatomyNotes'
import { challenges } from './challenges'
import { outcome } from './evidence'
import type { Attempt, Run } from './model'
import { Arena } from './scene'
import type { Slot } from './settings'
import { traitFor } from './traitLab'
import {
  compareTerrains,
  comparisonSummary,
  courseGoal,
  explainRace,
  modelLinks,
  performanceMetric,
  terrainBaselines,
  type TerrainTrial,
} from './terrainLab'

function metric(trial: TerrainTrial, attempt: Attempt, label: string) {
  const value = performanceMetric(trial.race.settings, attempt)
  return `<span class="race-metric">
    <small aria-hidden="true">${label}</small>
    <strong>${value}</strong>
    <span class="${attempt.reached ? 'hit' : 'miss'}"><span aria-hidden="true">${attempt.reached ? 'Reached' : 'Missed'}</span><span class="sr">${outcome(attempt.reached)}</span></span>
  </span>`
}

// A private replay uses the same simulator frames and painter as the main arena.
// Nothing here calls the journal, game controls, or coach.
export function showTerrainLab(
  box: HTMLElement,
  run: Run,
  subject: Slot,
  part: number,
  start: number,
  back: () => void,
) {
  const s = run.settings,
    pair = challenges[s.challenge]
  const animal = pair[subject],
    other = subject === 'first' ? 'second' : 'first'
  const note = anatomyNotes[animal.id][part]
  const trait = traitFor(run, subject)
  const baselines = terrainBaselines(run)
  box.innerHTML = `<div class="terrain-head">
      <button class="quiet-button" id="back-anatomy">Back to anatomy</button>
      <span class="micro">RUN ${run.number} · HYPOTHETICAL</span>
    </div>
    <div class="terrain-title"><h3 tabindex="-1">Compare terrains</h3><strong>${courseGoal(s)}</strong></div>
    <div class="race-setup">
      <div class="race-focus">
        <img src="${assetUrl(animal.id + '.webp')}" alt="">
        <div><strong>${animal.name} · ${note.name}</strong>
        <p>${modelLinks[animal.id][part]}</p></div>
      </div>
      <div>
        <div class="an-scale"><label for="race-trait">${trait.name}</label>
          <output for="race-trait"></output></div>
        <input class="slider" id="race-trait" type="range" min="50" max="150" step="5" value="${start}">
        <div class="endpoints"><span>50%</span><button id="race-reset">Restore 100%</button><span>150%</span></div>
      </div>
    </div>
    <p class="race-question">Compare the ${animal.short.toLowerCase()} with its original 100% trial on each terrain. The ${pair[other].short.toLowerCase()} keeps the same traits.</p>
    <div class="terrain-table" role="group" aria-label="Race results by terrain">
      <div class="race-columns" aria-hidden="true"><span>Terrain</span><span>${animal.short} · 100%</span><span class="race-percent"></span><span>${pair[other].short} · 100%</span></div>
      ${pair.terrains
        .map(
          (t, i) => `<button class="race-row" data-race="${i}" aria-label="Watch race on ${t.name}">
        <span class="race-land"><b>${t.name}</b><span>Watch race</span></span>
        <span class="race-values" id="race-values-${i}"></span>
      </button>`,
        )
        .join('')}
    </div>
    <p id="race-summary" role="status" aria-atomic="true"></p>
    <section class="race-watch" aria-label="Terrain replay">
      <div class="terrain-head"><h4></h4><button class="quiet-button" id="play-race">Play race</button></div>
      <p id="race-explanation"></p>
      <div class="scene" style="background-image:url('${assetUrl(s.challenge + '.webp')}')"><canvas role="img"></canvas></div>
      <div class="race-key"><span><b class="stroke sq"></b>${pair.first.short}</span>
        <span><b class="stroke bt"></b>${pair.second.short}</span>
        <span><b class="stroke old"></b>100% paths</span>
      </div>
    </section>
    <p class="an-caption">Results are from this simulation. These trial races leave your progress and recorded run unchanged.</p>`
  const slider = box.querySelector<HTMLInputElement>('#race-trait')!
  const canvas = box.querySelector('canvas')!,
    arena = new Arena(canvas)
  const buttons = box.querySelectorAll<HTMLButtonElement>('[data-race]')
  const watch = box.querySelector<HTMLElement>('.race-watch')!
  const play = watch.querySelector('button')!
  let trials: TerrainTrial[] = [],
    selected = s.terrain,
    animation = 0,
    time = 0

  function stop() {
    cancelAnimationFrame(animation)
    animation = 0
  }
  function paint() {
    const { base, race } = trials[selected]
    arena.show({
      settings: race.settings,
      run: race,
      previous: slider.valueAsNumber === 100 ? null : base,
      time,
      forces: false,
    })
  }
  function select(index: number) {
    stop()
    selected = index
    const trial = trials[index]
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    const amount = slider.valueAsNumber
    const actual = traitFor(trial.race, subject)
    // For area and bat limits the profile is unchanged in settings, so apply
    // the percentage here. For pushes and speed, read the adjusted frames.
    const applied = actual.value * (pair.mode === 'flight' ? amount / 100 : 1)
    const units = applied.toFixed(applied < 1 ? 3 : 1) + ' ' + actual.unit
    watch.querySelector('h4')!.textContent = trial.terrain.name + ' · ' + trait.name + ' ' + units
    const explanation = trial.terrain.effect + ' ' + explainRace(trial, subject, amount)
    watch.querySelector('#race-explanation')!.textContent = explanation
    canvas.setAttribute('aria-label', trial.terrain.name + '. ' + explanation)
    watch.querySelector<HTMLElement>('.race-key span:last-child')!.hidden = amount === 100
    time = trial.race.duration
    paint()
    play.textContent = 'Play race'
  }
  function startRace() {
    stop()
    const duration = trials[selected].race.duration
    if (time >= duration) time = 0
    const beginning = performance.now() - time * 1000
    play.textContent = 'Pause'
    function tick(now: number) {
      time = Math.min(duration, Math.max(0, (now - beginning) / 1000))
      paint()
      if (time < duration) animation = requestAnimationFrame(tick)
      else {
        animation = 0
        play.textContent = 'Replay race'
      }
    }
    animation = requestAnimationFrame(tick)
  }
  function update() {
    const percent = slider.valueAsNumber
    slider.style.setProperty('--fill', percent - 50 + '%')
    slider.setAttribute('aria-valuetext', percent + '% of original ' + trait.name.toLowerCase())
    box.querySelector('output')!.textContent = percent + '%'
    const label = animal.short + ' · ' + percent + '%'
    box.querySelector('.race-percent')!.textContent = label
    trials = compareTerrains(baselines, subject, percent)
    trials.forEach((trial, i) => {
      const rival = trial.race.attempts[other]
      buttons[i].querySelector('.race-values')!.innerHTML =
        metric(trial, trial.original, animal.short + ' · 100%') +
        metric(trial, trial.changed, label) +
        metric(trial, rival, pair[other].short + ' · 100%')
      const describe = (a: Attempt) => outcome(a.reached) + ' at ' + performanceMetric(s, a)
      buttons[i].setAttribute(
        'aria-description',
        animal.short +
          ' at 100%. ' +
          describe(trial.original) +
          '. At ' +
          percent +
          '%. ' +
          describe(trial.changed) +
          '. ' +
          pair[other].short +
          '. ' +
          describe(rival),
      )
    })
    box.querySelector('#race-summary')!.textContent = comparisonSummary(trials, subject, percent)
    select(selected)
  }
  buttons.forEach(
    (button, index) =>
      (button.onclick = () => {
        select(index)
        watch.scrollIntoView({ block: 'nearest' })
        play.focus({ preventScroll: true })
        startRace()
      }),
  )
  play.onclick = () => {
    if (animation) {
      stop()
      play.textContent = 'Resume'
    } else startRace()
  }
  slider.oninput = update
  box.querySelector<HTMLButtonElement>('#race-reset')!.onclick = () => {
    slider.value = '100'
    update()
  }
  box.querySelector<HTMLButtonElement>('#back-anatomy')!.onclick = back
  update()
  box.querySelector('h3')!.focus({ preventScroll: true })
  return () => {
    stop()
    arena.dispose()
    box.replaceChildren()
  }
}
