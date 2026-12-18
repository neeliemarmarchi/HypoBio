import { assetUrl } from './assets'
import './care.css'
import { createIcons, HeartPulse, Eye, ShieldCheck, Play } from 'lucide'
import { challenges, terrainFor } from './challenges'
import type { Run } from './model'
import { slots, type Slot } from './settings'
import { careCase, careSources, type CareCase } from './careCases'
import { openProfessions } from './professions'
import { careArt } from './careArt'

const icons = () =>
  createIcons({
    nameAttr: 'data-care-icon',
    icons: { HeartPulse, Eye, ShieldCheck, Play },
    attrs: { 'aria-hidden': 'true' },
  })

// The player can pause, inspect any stage or replay without rerunning the experiment.
function movie(root: HTMLElement, patient: CareCase, paint: ReturnType<typeof careArt>) {
  const steps = patient.steps
  const list = root.querySelector<HTMLElement>('.care-steps')!
  const status = root.querySelector<HTMLElement>('.care-caption')!
  const transport = root.querySelector<HTMLButtonElement>('.care-play')!
  const timeline = root.querySelector<HTMLProgressElement>('progress')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = 4000
  let frame = 0,
    stage = -1,
    elapsed = 0,
    start = 0,
    playing = false
  list.innerHTML = steps
    .map((step, i) => `<button type="button"><b>${i + 1}</b> ${step.title}</button>`)
    .join('')
  const buttons = Array.from(list.querySelectorAll('button'))

  function render() {
    const i = Math.min(Math.floor(elapsed / duration), steps.length - 1)
    if (stage !== i) {
      stage = i
      buttons.forEach((button, n) => {
        button.setAttribute('aria-current', String(n === stage))
        button.classList.toggle('past', n < stage)
      })
      root.dataset.scene = steps[i].scene
      status.innerHTML = `<strong>${steps[i].title}</strong>${steps[i].detail}`
    }
    timeline.value = elapsed / duration
    paint(i, reduced.matches ? 0.85 : elapsed / duration - i)
  }
  function stop() {
    cancelAnimationFrame(frame)
    playing = false
  }
  function label() {
    root.querySelector<HTMLButtonElement>('#care-profession')!.hidden = playing
    transport.textContent =
      elapsed >= duration * steps.length
        ? 'Replay care'
        : reduced.matches
          ? 'Next step'
          : playing
            ? 'Pause'
            : 'Resume'
  }
  function tick(now: number) {
    elapsed = Math.min(duration * steps.length, Math.max(0, now - start))
    render()
    if (elapsed >= duration * steps.length) {
      stop()
      label()
    } else frame = requestAnimationFrame(tick)
  }
  function play() {
    start = performance.now() - elapsed
    playing = true
    frame = requestAnimationFrame(tick)
  }
  function seek(i: number, auto = false) {
    stop()
    elapsed = i * duration
    if (reduced.matches && i === steps.length - 1) elapsed = steps.length * duration
    render()
    if (auto && !reduced.matches) play()
    label()
  }
  buttons.forEach((button, i) => (button.onclick = () => seek(i, playing)))
  transport.onclick = () => {
    if (elapsed >= duration * steps.length) return seek(0, true)
    if (reduced.matches) return seek(stage + 1)
    if (playing) stop()
    else play()
    label()
  }
  const adjust = () => seek(stage)
  reduced.addEventListener('change', adjust)
  seek(0, true)
  return () => {
    stop()
    reduced.removeEventListener('change', adjust)
  }
}

function caseView(root: HTMLElement, patient: CareCase, other: () => void, leave: () => void) {
  const bat = patient.animal.id === 'bat'
  root.innerHTML = `
    <div class="care-grid">
      <section class="panel care-field">
        <div class="care-subhead">
          <h2>${patient.animal.name}</h2>
          <span class="micro">Case illustration</span>
        </div>
        <div class="care-stage">
          <canvas width="1600" height="800" role="img" aria-label="Illustrated body regions of the ${patient.animal.name.toLowerCase()}"></canvas>
        </div>
        <div class="care-observe">
          <h3><i data-care-icon="eye"></i>Symptoms &amp; signs</h3>
          <div class="care-signs">${patient.signs.map(([, sign], i) => `<button aria-pressed="${i === 0}"><b>${i + 1}</b>${sign}</button>`).join('')}</div>
        </div>
        <div class="care-player" hidden>
          <div class="care-transport"><button class="replay care-play"></button><progress max="4" value="0" aria-label="Care animation"></progress></div>
          <div class="care-caption" role="status" aria-atomic="true"></div>
        </div>
      </section>
      <section class="panel care-question">
        <div class="care-quiz">
          <div class="care-record"><span class="micro">From your run</span>
            <p>${patient.observation}</p>
          </div>
          <h2>Which scenario fits best?</h2>
          <p>Use the three signs to make a guess.</p>
          <div class="care-options">
            ${patient.options.map(({ label }, i) => `<button><b>${String.fromCharCode(65 + i)}</b>${label}</button>`).join('')}
          </div>
          <div class="care-feedback" role="status" aria-atomic="true"></div>
          <button class="primary watch-care" hidden><i data-care-icon="play"></i>Watch care</button>
        </div>
        <div class="care-plan" hidden>
          <span class="micro">${patient.answer === 'injury' ? 'Wildlife clinic' : 'Field observation'}</span>
          <h2>${patient.answer === 'injury' ? 'How the team helps' : 'Care from a distance'}</h2>
          <div class="care-steps"></div>
          <p>Illustrated sequence. Real care can take much longer.</p>
          <button class="primary care-done">Return to run</button>
        </div>
        <button class="coach-link care-other">Try another case for this animal</button>
      </section>
    </div>
    <aside class="care-safety"><i data-care-icon="shield-check"></i><div>
      <strong>In real life, keep your distance.</strong> Never touch or feed wild animals. Tell an adult and ask them to contact a licensed wildlife rehabilitator if the animal may be hurt.
      ${bat ? 'If you may have touched a bat, tell an adult and get medical help right away.' : ''}
      <div><button type="button" id="care-profession" class="coach-link job-link" aria-haspopup="dialog">Who helps an injured animal?</button></div>
      <div><a href="${careSources.clinic}" target="_blank" rel="noreferrer">Illinois Wildlife Medical Clinic</a>
      <a href="${bat ? careSources.bats : careSources.help}" target="_blank" rel="noreferrer">${bat ? 'CDC bat safety' : 'Wildlife Center of Virginia'}</a></div>
    </div></aside>`
  icons()
  const get = <T extends HTMLElement = HTMLElement>(name: string) =>
    root.querySelector<T>('.care-' + name)!
  const paint = careArt(root.querySelector('canvas')!, patient)
  const signs = get('signs').querySelectorAll('button')
  const options = get('options').querySelectorAll('button')
  const feedback = get('feedback')
  const watch = root.querySelector<HTMLButtonElement>('.watch-care')!
  let dispose = () => {}
  signs.forEach(
    (button, i) =>
      (button.onclick = () => {
        signs.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)))
        paint(-1, 0, i)
      }),
  )
  options.forEach(
    (button, i) =>
      (button.onclick = () => {
        const guess = patient.options[i]
        const correct = guess.id === patient.answer
        const best = patient.options.find((o) => o.id === patient.answer)!
        options.forEach((b, k) => {
          b.setAttribute('aria-pressed', String(i === k))
          b.classList.toggle('best', patient.options[k] === best)
        })
        feedback.innerHTML = `<strong>${correct ? 'That fits the signs!' : 'Best fit — ' + best.label}</strong><p>${patient.why}</p>`
        watch.hidden = false
        if (matchMedia('(max-width:760px)').matches) watch.scrollIntoView({ block: 'nearest' })
      }),
  )
  const job = root.querySelector<HTMLButtonElement>('#care-profession')!
  job.onclick = () => openProfessions('recovery', undefined, true)
  get('other').onclick = other
  get('done').onclick = leave
  watch.onclick = () => {
    get('observe').hidden = get('quiz').hidden = true
    get('player').hidden = get('plan').hidden = false
    dispose = movie(root, patient, paint)
    get('play').focus({ preventScroll: true })
    get('field').scrollIntoView({ block: 'nearest' })
    if (matchMedia('(max-width:760px)').matches) get('field').scrollIntoView({ block: 'start' })
  }
  return () => dispose()
}

export function openCare(page: HTMLElement, run: Run, leave: () => void) {
  const pair = challenges[run.settings.challenge]
  const missed = slots.filter((k) => !run.attempts[k].reached)
  page.style.setProperty('--habitat', `url('${assetUrl(run.settings.challenge + '.webp')}')`)
  page.innerHTML = `
    <div class="care-bar">
      <span class="micro">${pair.title} / ${terrainFor(run.settings).name} / Run ${run.number}</span>
      <button class="replay" id="care-back">Back to experiment</button>
    </div>
    <div class="care-heading">
      <div><h1 tabindex="-1"><i data-care-icon="heart-pulse"></i>Animal Care</h1>
        <p>These signs are fictional. A missed goal alone can’t tell us if an animal is hurt.</p>
      </div>
      <div class="care-tabs" role="group" aria-label="Choose an animal" ${missed.length < 2 ? 'hidden' : ''}>
        ${missed.map((k) => `<button><img src="${assetUrl(pair[k].id + '.webp')}" alt="">${pair[k].short}</button>`).join('')}
      </div>
    </div>
    <div id="care-case"></div>`
  icons()
  const title = page.querySelector('h1')!
  const container = page.querySelector<HTMLElement>('#care-case')!
  const tabs = page.querySelectorAll<HTMLButtonElement>('.care-tabs button')
  const variations = { first: 0, second: 0 }
  let dispose = () => {}
  function show(slot: Slot) {
    dispose()
    const patient = careCase(run, slot, variations[slot])!
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(missed[i] === slot)))
    dispose = caseView(
      container,
      patient,
      () => {
        variations[slot] = (variations[slot] + 1) % 3
        show(slot)
        title.focus({ preventScroll: true })
        window.scrollTo(0, 0)
      },
      leave,
    )
  }
  page.querySelector<HTMLButtonElement>('#care-back')!.onclick = leave
  tabs.forEach((button, i) => (button.onclick = () => show(missed[i])))
  show(missed[0])
  title.focus({ preventScroll: true })
  window.scrollTo(0, 0)
  return () => {
    dispose()
    page.replaceChildren()
  }
}
