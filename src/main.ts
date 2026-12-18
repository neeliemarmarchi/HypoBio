import { assetUrl } from './assets'
import './style.css'
import {
  createIcons,
  BookOpen,
  BriefcaseBusiness,
  Trees,
  SlidersHorizontal,
  RotateCcw,
  Settings2,
  ChevronDown,
  MoveUpRight,
  Play,
  Sparkles,
  Lightbulb,
  X,
  ChartNoAxesColumn,
  Bone,
  Palette,
  Check,
  Volume2,
  VolumeX,
  CircleCheck,
  HeartPulse,
} from 'lucide'
import { installPalette } from './palette'
import { installSounds } from './sound'
import { burstConfetti } from './confetti'
import { Arena } from './scene'
import { initializePhysics, simulate, type Run } from './model'
import { assumptions, sources, measurements } from './science'
import { dietFacts } from './fieldFacts'
import {
  challenges,
  challengeIds,
  ageProfiles,
  massLabels,
  challengeFacts,
  profile,
  terrainFor,
  profileAssumptions,
  modelNotes,
  questionFor,
  type ChallengeId,
} from './challenges'
import {
  activeSliders,
  initialSettings,
  labelFor,
  predictionNames,
  ranges,
  slots,
  settingInfo,
  type RangeKey,
  type Settings,
  type Prediction,
  type Slot,
} from './settings'
import {
  type Comparison,
  outcome,
  relevantFact,
  ruleCoach,
  summarize,
  observedWinner,
  formatMass,
  changes,
} from './evidence'
import { askFirst } from './reflection'
import { challengeHash, sharedSettings } from './share'
import { meters, zoneRange, flightReading } from './measurements'
import { clearGameData, loadJournal, record, recordCheck, saveJournal } from './progress'
import { openDissection } from './dissection'
import { openCare } from './care'
import { mountCompetition } from './competition'
import { careerCase } from './careers'
import { openProfessions } from './professions'
import { jobFor } from './professionsData'

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}
const announce = (message: string) => {
  element('announce').textContent = message
}
const arena = new Arena(element('arena'))
const playButton = element<HTMLButtonElement>('run')
const replayButton = element<HTMLButtonElement>('replay')
const predictionWin = element('prediction-win')
const professions = element<HTMLDialogElement>('professions-dialog')
const guide = element<HTMLDialogElement>('guide-dialog')
const coach = element<HTMLDialogElement>('coach-dialog')
const progress = element<HTMLDialogElement>('progress-dialog')
const dissection = element<HTMLDialogElement>('dissection')
const care = element('animal-care')
const careButton = element<HTMLButtonElement>('open-care')
const gameTitle = document.title
let closeCase: (() => void) | undefined
let labScroll = 0
const journal = loadJournal()
let canSave = true
let settings = initialSettings('forest')
let prediction: Prediction | null = null
let current: Run | null = null
let previous: Run | null = null
let phase: 'ready' | 'running' | 'complete' | 'replay' = 'ready'
let time = 0
let coachRequest = 0
let forceArrows = false

createIcons({
  icons: {
    BookOpen,
    BriefcaseBusiness,
    Trees,
    SlidersHorizontal,
    RotateCcw,
    Settings2,
    ChevronDown,
    MoveUpRight,
    Play,
    Sparkles,
    Lightbulb,
    X,
    ChartNoAxesColumn,
    Bone,
    Palette,
    Check,
    Volume2,
    VolumeX,
    CircleCheck,
    HeartPulse,
  },
  attrs: { 'aria-hidden': 'true' },
})
installPalette(element('palette-picker'))
const sounds = installSounds(element<HTMLButtonElement>('sound-toggle'))
const lab = element('lab')
const competitionPage = element('competition')
const competitionButton = element<HTMLButtonElement>('open-competition')
let competitionScroll = 0
let competition: ReturnType<typeof mountCompetition> | undefined

function returnToLab() {
  competition?.close()
  document.title = gameTitle
  lab.hidden = false
  window.scrollTo(0, competitionScroll)
  competitionButton.focus({ preventScroll: true })
}

competitionButton.addEventListener('click', () => {
  competitionScroll = window.scrollY
  competition ??= mountCompetition(competitionPage, returnToLab, () => sounds?.celebrate())
  document.title = 'Two-player race · HypoBio'
  lab.hidden = true
  competition.open()
  window.scrollTo(0, 0)
})
for (const dialog of [guide, coach, progress, dissection, professions]) {
  dialog.querySelector('.close')!.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
}

function rangeMarkup(k: RangeKey) {
  const [min, max, step] = ranges(settings.challenge)[k],
    { unit } = settingInfo[k]
  return `<div class="range-block"><div class="range-head"><label for="${k}" class="range-label">${labelFor(settings.challenge, k)}</label><output for="${k}" id="${k}-out"></output></div>
 <input type="range" class="slider" id="${k}" min="${min}" max="${max}" step="${step}" value="${settings[k]}">
 <div class="endpoints" aria-hidden="true"><span>${min} ${unit}</span><span id="${k}-basis" class="basis"></span><span>${max} ${unit}</span></div></div>`
}
function profileMarkup(k: Slot) {
  const animal = challenges[settings.challenge][k]
  return `<article class="species-card ${k}">
 <div class="specimen"><img class="animal-art" src="${assetUrl(animal.id + '.webp')}" alt="">
 <div><span class="type-tag"><b></b>${animal.movement.toUpperCase()}</span><h3>${animal.name}</h3><p class="latin">${animal.latin}</p></div></div>
 <div class="profile-controls">
 <label>Age<select aria-label="${animal.short} age" id="${k}Age">${Object.entries(ageProfiles)
   .map(([value, a]) => `<option value="${value}">${a.label}</option>`)
   .join('')}</select></label>
 <label>Body mass<select aria-label="${animal.short} body mass" id="${k}Sex">${Object.entries(massLabels(animal))
   .map(([value, label]) => `<option value="${value}">${label}</option>`)
   .join('')}</select></label></div>
 <div class="model-values" id="${k}-values"></div><div class="result" id="${animal.id}-result"></div></article>`
}
function renderControls() {
  const id = settings.challenge,
    pair = challenges[id],
    bounds = ranges(id)
  for (const k of activeSliders(id)) {
    const input = element<HTMLInputElement>(k),
      value = settings[k]
    input.value = String(value)
    const formatted =
      (k === 'size' || k === 'mass' || k === 'target'
        ? value.toFixed(2)
        : Number.isInteger(value)
          ? value.toFixed(1)
          : String(value)) +
      ' ' +
      settingInfo[k].unit
    element(k + '-out').textContent = formatted
    const hypothetical =
      id !== 'forest' ||
      k === 'target' ||
      k === 'wind' ||
      (k === 'speed' &&
        (value < measurements.launchSpeed.min || value > measurements.launchSpeed.max)) ||
      ((k === 'size' || k === 'mass') && value !== 1)
    element(k + '-basis').textContent = hypothetical ? 'Hypothetical' : ''
    input.setAttribute('aria-valuetext', formatted + (hypothetical ? ', hypothetical' : ''))
    input.style.setProperty(
      '--fill',
      (100 * (value - bounds[k][0])) / (bounds[k][1] - bounds[k][0]) + '%',
    )
  }
  element<HTMLSelectElement>('terrain').value = String(settings.terrain)
  element('terrain-effect').textContent = terrainFor(settings).effect
  element('question').textContent = questionFor(settings)
  element('zone').hidden = id !== 'forest'
  element('zone').textContent = id === 'forest' ? 'Target zone ' + zoneRange(settings.target) : ''
  element('arena').setAttribute(
    'aria-label',
    element('question').textContent + ' Both animals start on the left. ' + element('zone').textContent,
  )
  for (const k of slots) {
    const t = profile(settings, k)
    element<HTMLSelectElement>(k + 'Age').value = settings[`${k}Age`]
    element<HTMLSelectElement>(k + 'Sex').value = settings[`${k}Sex`]
    element(k + '-values').textContent =
      `${formatMass(t.massKg)} · ${Math.round(t.effort * 100)}% effort`
  }
  const t = profile(settings, 'first')
  element('traits').hidden = id !== 'forest'
  element('traits').textContent =
    id === 'forest'
      ? `Resulting squirrel mass ${(t.massKg * 1000).toFixed(1)} g · Membrane area ${(t.areaM2 * 10000).toFixed(1)} cm²`
      : ''
  element('evidence-label').textContent =
    id === 'forest'
      ? 'The starting squirrel mass and estimated membrane area come from research. Changed traits, wind and terrain effects are hypothetical.'
      : 'The masses, speeds and terrain effects in this experiment are hypothetical.'
  element('extra-hint').textContent =
    id === 'forest'
      ? 'Positive wind blows toward the target.'
      : pair.mode === 'jump'
        ? 'A steeper takeoff changes height and forward speed.'
        : 'Both animals have the same time limit.'
}
function busy() {
  return phase === 'running' || phase === 'replay'
}
function paint() {
  const visible = phase !== 'ready' ? current : null
  const history = phase === 'ready' ? current : previous
  arena.show({
    settings: visible?.settings ?? settings,
    run: visible,
    previous: history,
    time,
    forces: forceArrows,
  })
  element('trace-key').hidden = !history
  element('verdict').hidden = phase !== 'complete'
}
function refresh() {
  const locked = busy()
  lab.classList.toggle('has-run', !!current)
  const step = element<HTMLButtonElement>('raise-target')
  const standard = { ...initialSettings('forest'), target: 4.25 }
  const first = settings.challenge === 'forest' && !changes(standard, settings).length
  const second = settings.challenge === 'forest' && !changes({ ...standard, target: 4.5 }, settings).length
  const started = current && !changes(standard, current.settings).length
  const finished = current && previous && !changes(standard, previous.settings).length &&
    !changes({ ...standard, target: 4.5 }, current.settings).length
  element('first-flight').hidden = !((first && (!current || started)) || (second && (started || finished)))
  step.disabled = locked || !first || !started
  step.textContent = second ? '2. Predict at 4.50 m' : '2. Raise to 4.50 m'
  element('first-flight').dataset.step = finished && second ? '3' : started ? '2' : '1'
  element('first-flight').lastElementChild!.textContent = finished && second ? '3. Explain the difference' : '3. Explain'
  element('care-invite').hidden =
    phase !== 'complete' || !current || slots.every((slot) => current!.attempts[slot].reached)
  // Only show feedback for the prediction that belongs to the displayed run.
  predictionWin.hidden =
    phase !== 'complete' ||
    !current ||
    (prediction !== null && prediction !== current.prediction) ||
    observedWinner(summarize(current)) !== current.prediction
  if (predictionWin.hidden) predictionWin.querySelector('.confetti')?.remove()
  playButton.disabled = locked
  playButton.querySelector('span')!.textContent =
    phase === 'running' ? 'Running…' : 'Run experiment'
  competitionButton.disabled = locked
  element<HTMLButtonElement>('open-professions').disabled = locked
  replayButton.disabled = !current || locked
  element<HTMLFieldSetElement>('prediction').disabled = locked
  element<HTMLButtonElement>('open-progress').disabled = locked
  lab
    .querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLButtonElement
    >('.slider,select,.challenge,#reset,#coach,#open-dissection')
    .forEach((el) => (el.disabled = locked))
  element('arena-status').innerHTML =
    '<b></b>' +
    {
      ready: 'Ready',
      running: 'In motion',
      replay: 'Replay · ¼ speed',
      complete: 'Run ' + current?.number + ' complete',
    }[phase]
  element('run-help').textContent = locked
    ? phase === 'replay'
      ? 'Playing the recorded run at ¼ speed.'
      : 'Recording both paths.'
    : !prediction
      ? 'Choose a prediction to launch.'
      : current && phase === 'complete'
        ? 'Change a condition to try again.'
        : 'Your prediction is set.'
  if (current && !locked)
    element('profile-run').textContent =
      (phase === 'ready' ? 'LAST RUN ' : 'RUN ') + String(current.number).padStart(2, '0')
  paint()
}
function showResults(run: Run) {
  const o = summarize(run),
    observed = observedWinner(o),
    correct = observed === o.prediction,
    pair = challenges[run.settings.challenge],
    names = predictionNames(run.settings.challenge)
  const missed = slots.filter((slot) => !run.attempts[slot].reached)
  element('care-prompt').textContent =
    missed.length === 1
      ? 'Check on the ' + pair[missed[0]].short.toLowerCase()
      : 'Check on both animals'
  const readings = { first: '', second: '' }
  for (const k of slots) {
    const f = run.attempts[k]
    const metric =
      pair.mode === 'flight'
        ? flightReading(f, run.settings.target)
        : pair.mode === 'jump'
          ? `${f.distance.toFixed(2)} m across · ${meters(Math.max(f.height, 0))} high`
          : `${Math.min(run.settings.distance, f.distance).toFixed(2)} m covered`
    readings[k] = pair.mode === 'flight' ? metric : `${f.time.toFixed(2)} s · ${metric}`
    element(pair[k].id + '-result').innerHTML =
      `<strong class="${f.reached ? '' : 'miss'}">${outcome(f.reached)}</strong><small>${f.time.toFixed(2)} s · ${metric}</small>`
  }
  element('quick-results').innerHTML = slots
    .map(
      (k) =>
        `<div><strong>${pair[k].short}</strong><span class="${o[k].reached ? 'success' : 'failure'}">${o[k].reached ? 'Reached' : 'Missed'}</span>
         <small>${readings[k]}</small></div>`,
    )
    .join('')
  element('insight').hidden = false
  const fact = relevantFact(o)
  element('fact').textContent = fact.text
  const source = element<HTMLAnchorElement>('fact-source')
  source.href = fact.url
  source.textContent = fact.source
  element('prediction-feedback').textContent = correct
    ? 'Your prediction matched. ' + names[observed] + '.'
    : 'You predicted “' + names[o.prediction] + '.” Result — ' + names[observed] + '.'
  announce(
    `Run ${run.number}. ${pair.first.short}: ${outcome(o.first.reached)}. ${pair.second.short}: ${outcome(o.second.reached)}. Prediction: ${names[o.prediction]}. Observed: ${names[observed]}.` +
      (correct ? ' Correct prediction!' : '') +
      (missed.length ? ' Animal Care is available.' : ''),
  )
  return correct
}
function play(run: Run, replay = false) {
  phase = replay ? 'replay' : 'running'
  time = 0
  refresh()
  if (matchMedia('(max-width:760px)').matches || element('scene').getBoundingClientRect().top < 0)
    element('scene').scrollIntoView({ block: 'center' })
  const start = performance.now()
  function tick(now: number) {
    time = Math.min(run.duration, ((now - start) / 1000) * (replay ? 0.25 : 1))
    paint()
    if (time < run.duration) {
      requestAnimationFrame(tick)
      return
    }
    let celebrate = false
    if (!replay) {
      record(journal, run, previous === null)
      history.replaceState(null, '', '#' + settings.challenge)
      canSave = saveJournal(journal)
      updateProgress()
      celebrate = showResults(run)
    }
    phase = changes(run.settings, settings).length ? 'ready' : 'complete'
    if (replay) announce('Slow-motion replay complete.')
    refresh()
    // A restored result or a slow replay can display the badge, but only a new run earns the burst.
    if (celebrate) {
      sounds?.celebrate()
      burstConfetti(predictionWin.querySelector('strong')!)
    }
  }
  requestAnimationFrame(tick)
}
playButton.addEventListener('click', () => {
  if (busy()) return
  if (!prediction) {
    element('prediction').scrollIntoView({ block: 'center' })
    element('choices').querySelector('input')!.focus({ preventScroll: true })
    announce('Choose a prediction, then run the experiment.')
    return
  }
  const id = settings.challenge,
    pair = challenges[id]
  const run = simulate(settings, prediction, journal[id].runs + 1)
  // A shared link starts a separate comparison on this device.
  previous = current
  current = run
  coachRequest++
  element('insight').hidden = true
  for (const k of slots) element(pair[k].id + '-result').replaceChildren()
  element('profile-run').textContent = 'RUN ' + String(run.number).padStart(2, '0')
  play(run)
})
replayButton.addEventListener('click', () => {
  if (current && !busy()) play(current, true)
})
function exploreJobs(direct: boolean) {
  if (busy()) return
  const record = current && phase === 'complete' ? careerCase(current, previous) : undefined
  openProfessions(jobFor[settings.challenge], record, direct)
}
element('open-professions').onclick = () => exploreJobs(false)
element('solo-career').onclick = () => exploreJobs(true)
element('open-dissection').addEventListener('click', () => {
  if (!busy()) openDissection(dissection, settings, current)
})

// Keep the lab mounted so returning from care preserves its exact run, paths and controls.
function showCare(push: boolean) {
  if (closeCase || !current || phase !== 'complete' || element('care-invite').hidden) return
  if (push) history.pushState({ fromLab: true }, '', '#' + settings.challenge + '/care')
  labScroll = window.scrollY
  document.title = 'Animal Care · HypoBio'
  element('lab').hidden = true
  care.hidden = false
  closeCase = openCare(care, current, leaveCare)
}
function showLab() {
  if (!closeCase) return
  closeCase()
  closeCase = undefined
  document.title = gameTitle
  care.hidden = true
  element('lab').hidden = false
  window.scrollTo(0, labScroll)
  careButton.focus({ preventScroll: true })
}
function leaveCare() {
  if (history.state?.fromLab) history.back()
  else {
    history.replaceState(null, '', '#' + settings.challenge)
    showLab()
  }
}
careButton.onclick = () => showCare(true)
window.addEventListener('popstate', () => {
  if (!competitionPage.hidden) returnToLab()
  if (location.hash === '#' + settings.challenge + '/care') showCare(false)
  else showLab()
})
document.addEventListener('keydown', (e) => {
  if (
    e.key === 'Escape' &&
    closeCase &&
    !document.querySelector('dialog[open]') &&
    !element('palette-picker').contains(e.target as Node)
  )
    leaveCare()
})
element('choices').addEventListener('change', (e) => {
  prediction = (e.target as HTMLInputElement).value as Prediction
  refresh()
})
function editSettings(reset = false) {
  // Keep a fresh prediction if the player chooses it before adjusting a slider.
  element('share-status').textContent = ''
  history.replaceState(null, '', '#' + settings.challenge)
  if (reset || (phase === 'complete' && prediction === current?.prediction)) {
    prediction = null
    element('choices').querySelectorAll('input').forEach((r) => (r.checked = false))
  }
  phase = 'ready'
  time = 0
  renderControls()
  refresh()
}
element('raise-target').addEventListener('click', () => {
  settings.target = 4.5
  editSettings()
  element('choices').querySelector('input')!.focus()
  announce('Target raised to 4.50 meters. Make another prediction.')
})
element('copy-challenge').addEventListener('click', async () => {
  const url = new URL(location.href)
  url.search = ''
  url.hash = challengeHash(settings)
  history.replaceState(null, '', url)
  try {
    await navigator.clipboard.writeText(url.href)
    element('share-status').textContent = 'Settings copied'
  } catch {
    element('share-status').textContent = 'Copy the link from the address bar.'
  }
})
element('reset').addEventListener('click', () => {
  settings = initialSettings(settings.challenge)
  editSettings(true)
  announce('Starting conditions restored. Choose a prediction.')
})
element<HTMLInputElement>('forces').addEventListener('change', (e) => {
  forceArrows = (e.target as HTMLInputElement).checked
  element('force-key').hidden = !forceArrows
  paint()
})
element('terrain').addEventListener('change', (e) => {
  settings.terrain = Number((e.target as HTMLSelectElement).value)
  editSettings()
})
element('cards').addEventListener('change', (e) => {
  const input = e.target as HTMLSelectElement
  for (const k of slots) {
    if (input.id === k + 'Sex') settings[`${k}Sex`] = input.value as Settings['firstSex']
    if (input.id === k + 'Age') settings[`${k}Age`] = input.value as keyof typeof ageProfiles
  }
  editSettings()
})

element('challenges').innerHTML = challengeIds
  .map((id) => {
    const pair = challenges[id]
    return `<button class="challenge" data-id="${id}" style="--scene:url('${assetUrl(id + '.webp')}')" aria-pressed="false">
 <span class="region">${pair.region}</span><strong>${pair.title}</strong><span class="done" hidden aria-label="Completed">✓</span></button>`
  })
  .join('')
function updateProgress() {
  const completed = challengeIds.filter((id) => journal[id].runs > 0).length
  element('progress-count').textContent = completed + '/' + challengeIds.length
  for (const id of challengeIds) {
    const button = document.querySelector<HTMLButtonElement>(`.challenge[data-id="${id}"]`)!
    button.setAttribute('aria-pressed', String(id === settings.challenge))
    button.querySelector<HTMLElement>('.done')!.hidden = !journal[id].runs
  }
}
function progressView() {
  const entries = Object.values(journal)
  const count = entries.filter((e) => e.runs > 0).length
  const total = entries.reduce((n, e) => n + e.runs, 0),
    correct = entries.reduce((n, e) => n + e.correct, 0)
  const tried = entries.reduce((n, e) => n + (e.checks?.tried ?? 0), 0)
  const right = entries.reduce((n, e) => n + (e.checks?.correct ?? 0), 0)
  element('progress-content').innerHTML =
    `<div class="stats"><strong>${count} of 6 challenges</strong><span>${total} runs · ${correct} correct predictions</span></div>
 <p>Explanation checks · ${right} of ${tried} correct on the first try</p>
 <progress value="${count}" max="6" aria-label="Challenges completed"></progress>
 <p class="save-note">${canSave ? 'Saved in this browser.' : 'Browser storage is unavailable. Progress lasts for this visit.'} A completed run counts even if your prediction was off. Replays don’t count.</p>
 <div class="journal">${challengeIds
   .map((id) => {
     const entry = journal[id],
       pair = challenges[id],
       names = predictionNames(id)
     const latest = entry.recent[0]
     const past = entry.recent[1]
     return `<button data-open="${id}"><img alt="" src="${assetUrl(id + '.webp')}"><span><strong>${pair.title}</strong> · ${pair.region}<small>${entry.runs ? `${entry.runs} ${entry.runs === 1 ? 'run' : 'runs'} · ${entry.correct} correct` : 'Ready to try'}</small>
  ${latest ? `<small>Last run · ${terrainFor(latest.settings).name}<br>Predicted ${names[latest.prediction]} · Observed ${names[latest.outcome]}${past ? `<br>Previous · ${terrainFor(past.settings).name} · ${names[past.outcome]}` : ''}</small>` : ''}</span></button>`
   })
   .join('')}</div>`
}
function confirmClear(open: boolean) {
  element('confirm-clear').hidden = !open
  element('clear-data').hidden = open
  element('erase-status').textContent = ''
}
element('clear-data').onclick = () => {
  confirmClear(true)
  element('cancel-clear').focus()
}
element('cancel-clear').onclick = () => {
  confirmClear(false)
  element('clear-data').focus()
}
element('erase').onclick = () => {
  try {
    clearGameData()
    history.replaceState(null, '', '#forest')
    location.reload()
  } catch {
    element('erase-status').textContent = 'Storage is blocked. Close this tab and clear site data in the browser.'
  }
}
element('open-progress').addEventListener('click', () => {
  confirmClear(false)
  progressView()
  progress.showModal()
})
element('progress-content').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-open]')
  if (!button) return
  progress.close()
  openChallenge(button.dataset.open as ChallengeId)
  element('title').scrollIntoView({ block: 'start' })
})
element('challenges').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-id]')
  if (btn && !busy() && settings.challenge !== btn.dataset.id)
    openChallenge(btn.dataset.id as ChallengeId)
})
function openChallenge(id: ChallengeId, shared: Settings | null = null) {
  element('share-status').textContent = shared ? 'Shared settings loaded' : ''
  if (!competitionPage.hidden) returnToLab()
  showLab()
  const pair = challenges[id],
    entry = journal[id]
  const restore = (index: number) => {
    const saved = entry.recent[index]
    return saved
      ? simulate(saved.settings, saved.prediction, entry.runs - index)
      : null
  }
  current = shared ? null : restore(0)
  previous = shared || entry.recent[0]?.fresh ? null : restore(1)
  settings = { ...(shared ?? current?.settings ?? initialSettings(id)) }
  if (id === 'forest' && !shared && !current) settings.target = 4.25
  prediction = null
  coachRequest++
  time = current?.duration ?? 0
  phase = current ? 'complete' : 'ready'
  const names = predictionNames(id)
  history.replaceState(null, '', shared ? challengeHash(shared) : '#' + id)
  element('title').textContent = pair.title
  element('place').textContent = pair.place.toUpperCase()
  element('challenge-label').textContent =
    'CHALLENGE ' + String(challengeIds.indexOf(id) + 1).padStart(2, '0')
  element('habitat-title').textContent = id === 'forest' ? 'Forest arena' : pair.place

  element('scene').style.backgroundImage = `url('${assetUrl(id + '.webp')}')`
  element('legend-first').textContent = pair.first.short
  element('legend-second').textContent = pair.second.short
  element('force-key').innerHTML =
    pair.mode === 'jump'
      ? '<span class="gravity">↓ Gravity</span> Gravity acts after takeoff.'
      : pair.mode === 'flight'
        ? '<span class="gravity">Gravity</span><span class="lift">Lift</span><span class="drag">Drag</span>'
        : '<span class="gravity">Gravity</span><span class="lift">' +
          (pair.mode === 'swim' ? 'Buoyancy' : 'Support') +
          '</span><span class="drag">Resistance</span><span class="drive">Push</span>'
  element('choices').innerHTML = Object.entries(names)
    .map(
      ([value, label]) =>
        `<label class="choice"><input type="radio" name="prediction" value="${value}"><span>${label}</span></label>`,
    )
    .join('')
  element('terrain').innerHTML = pair.terrains
    .map((t, i) => `<option value="${i}">${t.name}</option>`)
    .join('')
  element('cards').innerHTML = slots.map(profileMarkup).join('')
  const sliders = activeSliders(id)
  element('target-control').innerHTML = rangeMarkup(sliders[0])
  element('extra-sliders').innerHTML = sliders.slice(1).map(rangeMarkup).join('')
  element<HTMLDetailsElement>('advanced').open = false
  element('reset').lastChild!.textContent =
    id === 'forest' ? 'Reset to real-animal baseline' : 'Reset starting conditions'
  element('profile-run').textContent = 'TWO SPECIES'
  element('insight').hidden = true
  for (const k of sliders)
    element(k).addEventListener('input', (e) => {
      settings[k] = Number((e.target as HTMLInputElement).value)
      editSettings()
    })
  if (current) showResults(current)
  updateProgress()
  renderControls()
  refresh()
}
const sourceLink = (s: { title: string; url: string }) =>
  `<a href="${s.url}" target="_blank" rel="noreferrer">${s.title}</a>`
const formattedMeasurements = [
  ['Field glide ratio', '1.98 m forward per meter down', measurements.glideRatio],
  ['Mean launch height', '9.8 m', measurements.launchHeight],
  ['Observed horizontal distances', '3.2–45 m', measurements.gapRange],
  ['Launch speed', '5.4 m/s mean, 3.3–8.4 m/s observed', measurements.launchSpeed],
  ['Squirrel mass reference', '92.7 g', measurements.squirrelMass],
  ['Estimated membrane area', '154 cm²', measurements.wingAreaEstimate],
  ['Big brown bat reference', '14–16 g adult means', measurements.batMassRange],
] as const
function openGuide(profilesOnly = false) {
  const id = settings.challenge,
    pair = challenges[id]
  const biology = challengeFacts(id)
  const profileSection = `<h3>What do they eat in the wild?</h3>${slots
    .map((k) => {
      const diet = dietFacts[pair[k].id]
      return `<p>${diet.text} ${sourceLink(diet)}</p>`
    })
    .join('')}
 <h3>Age and body mass</h3>${profileAssumptions.map((t) => `<p>${t}</p>`).join('')}
 <dl>${slots
   .map((k) => {
     const a = pair[k]
     return `<dt>${a.name} · adult examples</dt><dd>Reference ${formatMass(a.referenceKg)} · ${massLabels(a).female} ${formatMass(a.femaleKg)} · ${massLabels(a).male} ${formatMass(a.maleKg)}</dd>`
   })
   .join(
     '',
   )}</dl><p>Each preset represents one example animal. Real individuals vary. The game uses body mass, size and effort to calculate movement.</p>`
  element('guide-content').innerHTML = profilesOnly
    ? profileSection
    : `
 <h3>${pair.title}</h3><p>${questionFor(settings)}</p>
 <ol><li>Pick a terrain, age and body mass. Predict which animals will reach the goal.</li>
 <li>Run the experiment. Change one condition and make a new prediction.</li>
 <li>Compare the faint traces with the new paths. Slow replay uses the recorded positions at quarter speed.</li>
 <li>Choose “Why did this happen?” Pick the measurement that supports your explanation. The science coach checks your answer with rules for the recorded runs.</li>
 <li>Open Animal anatomy. Select a layer and tap a number to learn how a body part helps movement. After a run, choose Compare terrains under either animal. Move the slider, then select Watch race to see how the same change works in each environment. These tests leave your record unchanged.</li>
 <li>After a miss, choose Animal Care below the arena. Inspect the three fictional signs, choose the best explanation and watch how the animal is cared for. A missed goal alone cannot establish an injury.</li></ol>
 <h3>How the simulation works</h3><p>${modelNotes(id)}</p>
 <p>Pictures are enlarged for visibility. Equal paths can overlap. ${pair.mode === 'sprint' || pair.mode === 'swim' ? 'The two lanes show the same course. Dots mark half-second intervals.' : 'Arrows show forces acting on each body.'}</p>
 ${
   id === 'forest'
     ? `<p>Target height is the center of a 1.1 m tall landing zone. The animal scores when its small contact circle touches the band. The displayed height marks the center of that circle. Both animals start at the same horizontal speed. Ground contact or hitting another part of the tree ends the attempt.</p>
 <h3>Field measurements</h3><dl>${formattedMeasurements.map(([title, value, m]) => `<dt>${title} · ${value}</dt><dd>${m.note} ${sourceLink(m.source)}</dd>`).join('')}</dl>
 <ul>${assumptions.map((a) => '<li>' + a + '</li>').join('')}</ul>`
     : '<p>Individual masses, speeds, age and terrain effects are hypothetical. Try changing one variable to test its effect on the model.</p>'
 }
 ${profileSection}
 <h3>Field notes</h3><ul>${biology.map((f) => `<li>${f.text} ${sourceLink({ title: f.source, url: f.url })}</li>`).join('')}</ul><p>${sourceLink(sources.rapier)}</p>
 <h3>Keyboard controls</h3><p>Use Tab to move, arrow keys to choose options and adjust sliders, and Space or Enter on buttons. Escape closes this guide.</p>`
  guide.showModal()
  guide.scrollTop = 0
}
element('open-guide').addEventListener('click', () => openGuide())
element('why-profiles').addEventListener('click', () => openGuide(true))
function coachView(
  label: string,
  explanation: string,
  next?: string,
  source?: ReturnType<typeof relevantFact>,
  feedback?: string,
) {
  const content = element('coach-content')
  content.replaceChildren()
  function add(tag: string, text: string, cls = '') {
    const el = document.createElement(tag)
    el.textContent = text
    el.className = cls
    content.append(el)
  }
  add('span', label, 'mode-label')
  if (feedback) add('p', feedback, 'reflection-feedback')
  add('p', explanation)
  coach.scrollTop = 0
  if (next) {
    add('h3', 'Test next')
    add('p', next)
  }
  if (source) {
    add('h3', 'Field evidence')
    add('p', source.text)
    const link = document.createElement('a')
    link.textContent = source.source
    link.href = source.url
    link.target = '_blank'
    link.rel = 'noreferrer'
    content.append(link)
  }
}
element('coach').addEventListener('click', () => {
  if (!current || phase !== 'complete') return
  const comparison = { current: summarize(current), previous: previous ? summarize(previous) : null }
  const entry = journal[current.settings.challenge]
  const requestId = ++coachRequest
  coach.showModal()
  coach.scrollTop = 0
  askFirst(element('coach-content'), comparison, (correct, feedback) => {
    if (requestId !== coachRequest) return
    recordCheck(entry, correct)
    canSave = saveJournal(journal)
    void explain(comparison, feedback, requestId)
  })
})

async function explain(comparison: Comparison, feedback: string, requestId: number) {
  const current = comparison.current
  coachView('RUN ' + current.number, 'Comparing the recorded attempts…')
  let answer
  try {
    if (import.meta.env.VITE_COACH_MODE !== 'model') {
      answer = { ...ruleCoach(comparison), mode: 'rule' }
    } else {
      const response = await fetch(assetUrl('api/coach'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(comparison),
        signal: AbortSignal.timeout(16000),
      })
      if (!response.ok) throw Error()
      answer = await response.json()
      if (
        !['ai', 'rule'].includes(answer.mode) ||
        typeof answer.explanation !== 'string' ||
        typeof answer.next !== 'string'
      )
        throw Error()
    }
  } catch {
    answer = { ...ruleCoach(comparison), mode: 'rule', status: 'Model endpoint unavailable.' }
  }
  if (requestId !== coachRequest) return
  coachView(
    (answer.mode === 'ai' ? 'AI SCIENCE COACH' : 'RULE-BASED EXPLANATION · EXPERT SYSTEM') +
      ' · RUN ' +
      current.number,
    answer.explanation,
    answer.next,
    relevantFact(comparison.current),
    feedback,
  )
  if (coach.open) coach.querySelector<HTMLButtonElement>('.close')!.focus({ preventScroll: true })
}
window.addEventListener('hashchange', () => {
  const shared = sharedSettings(location.hash)
  if (!shared) return
  if (busy()) location.reload()
  else openChallenge(shared.challenge, shared)
})
const requested = location.hash.slice(1).split(/[/?]/)[0] as ChallengeId
const restoreCare = location.hash === '#' + requested + '/care'
initializePhysics()
  .then(() => {
    document.documentElement.removeAttribute('data-starting')
    openChallenge(challengeIds.includes(requested) ? requested : 'forest', sharedSettings(location.hash))
    if (restoreCare && !element('care-invite').hidden) {
      history.replaceState(null, '', '#' + settings.challenge + '/care')
      showCare(false)
    }
  })
  .catch((error) => {
    console.error('HypoBio could not start', error)
    document.documentElement.setAttribute('data-starting', '')
    element('startup-message').textContent =
      'The game couldn’t start. Try reloading or open this link in a browser with WebAssembly enabled.'
    element('retry').hidden = false
  })
