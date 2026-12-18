import { assetUrl } from './assets'
import './dissection.css'
import { drawAnatomy, type Layer } from './anatomyArt'
import { anatomyNotes } from './anatomyNotes'
import { mountDetail } from './anatomyDetail'
import { poses } from './landmarks'
import { challenges, terrainFor } from './challenges'
import { outcome } from './evidence'
import { testTrait, type Run } from './model'
import { slots, type Settings, type Slot } from './settings'
import { measurement, resultSummary, traitFor } from './traitLab'
import { showTerrainLab } from './terrainView'

function specimen(s: Settings, k: Slot, run: Run | null) {
  const animal = challenges[s.challenge][k],
    notes = anatomyNotes[animal.id],
    a = run?.attempts[k]
  return `<article class="an-card ${k}" aria-label="${animal.name} anatomy">
    <div class="an-heading">
      <h3>${animal.name}</h3>
      <button type="button" class="an-zoom quiet-button" aria-expanded="false">Close-up</button>
    </div>
    ${
      a
        ? `<div class="an-record"><b class="${a.reached ? 'hit' : 'miss'}">${outcome(a.reached)}</b>
      <span>${measurement(s, a)}</span></div>`
        : ''
    }
    <div class="an-stage">
      <div class="an-art" role="group">
        <img draggable="false" alt="${animal.name} in motion" src="${assetUrl(animal.id + '.webp')}">
        <div class="an-overlay"><canvas aria-hidden="true"></canvas></div>
        <div class="an-cut"></div>
        ${notes.map((n, i) => `<button type="button" class="an-pin" data-part="${i}" aria-label="Locate ${n.name.toLowerCase()}"><span>${i + 1}</span></button>`).join('')}
      </div>
    </div>
    <div class="an-parts">${notes.map((n, i) => `<button data-part="${i}"><span>${i + 1}</span>${n.name}</button>`).join('')}</div>
    <div class="an-note"><p aria-live="polite"></p>
      <div class="an-note-actions"><a target="_blank" rel="noopener noreferrer">View source</a>
      ${run ? `<button class="quiet-button compare-terrain" aria-label="Compare terrains for ${animal.name}">Compare terrains</button>` : ''}
      </div>
    </div>
    <div class="an-detail" hidden></div>
  </article>`
}

// Pulse the numbers and their matching labels without moving the anatomical pointers.
function pulseNumbers(container: HTMLElement, part?: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const button of container.querySelectorAll<HTMLElement>('[data-part]')) {
    const index = Number(button.dataset.part)
    if (part !== undefined && part !== index) continue
    const number = button.querySelector('span')!
    for (const animation of number.getAnimations()) animation.cancel()
    number.animate(
      [
        { transform: 'scale(1)', boxShadow: '0 0 0 0 transparent' },
        { transform: 'scale(1.18)', boxShadow: '0 0 0 3px var(--halo)', offset: 0.35 },
        { transform: 'scale(1)', boxShadow: '0 0 0 8px transparent' },
      ],
      { duration: 520, delay: part === undefined ? index * 190 : 0, easing: 'ease-out' },
    )
  }
}

function mountSpecimen(card: HTMLElement, s: Settings, k: Slot) {
  const id = challenges[s.challenge][k].id,
    notes = anatomyNotes[id]
  const art = card.querySelector<HTMLElement>('.an-art')!
  const image = art.querySelector('img')!,
    canvas = art.querySelector('canvas')!
  const buttons = card.querySelectorAll<HTMLButtonElement>('[data-part]')
  let layer: Layer = 'Bones'
  const updateLabel = mountDetail(card, challenges[s.challenge][k])

  function selectPart(part: number) {
    const n = notes[part]
    for (const b of buttons) b.setAttribute('aria-pressed', String(Number(b.dataset.part) === part))
    card.querySelector('.an-note p')!.textContent = n.text
    const source = card.querySelector<HTMLAnchorElement>('.an-note a')!
    source.href = n.url
    source.title = n.source
    source.setAttribute(
      'aria-label',
      'Source for ' + n.name + ' · ' + n.source + ' (opens in a new tab)',
    )
  }
  for (const b of buttons)
    b.onclick = () => {
      const part = Number(b.dataset.part)
      selectPart(part)
      pulseNumbers(card, part)
    }
  selectPart(0)
  function placeArt() {
    const width = image.naturalWidth,
      height = image.naturalHeight
    art.style.setProperty('--aspect', String(width / height))
    art.querySelectorAll<HTMLElement>('.an-pin').forEach((p, i) => {
      const [x, y, dx, dy] = poses[id].pins[i]
      p.style.left = 'calc(' + (x / width) * 100 + '% + ' + dx + 'px)'
      p.style.top = 'calc(' + (y / height) * 100 + '% + ' + dy + 'px)'
      p.style.setProperty('--length', Math.hypot(dx, dy) + 'px')
      p.style.setProperty('--angle', Math.atan2(-dy, -dx) + 'rad')
    })
    drawAnatomy(canvas, image, id, layer)
    art.hidden = false
    pulseNumbers(card)
  }
  art.hidden = true
  if (image.naturalWidth) placeArt()
  else image.onload = placeArt
  function draw(next: Layer) {
    if (next === layer) return
    layer = next
    if (image.naturalWidth) drawAnatomy(canvas, image, id, layer)
  }
  return { draw, updateLabel }
}

function mountTrial(box: HTMLElement, run: Run) {
  const pair = challenges[run.settings.challenge]
  box.innerHTML = `<div class="an-test-head">
    <h3>Test one trait</h3><span class="micro">HYPOTHETICAL</span>
    <button class="quiet-button" id="restore-trial">Restore</button>
  </div>
  <div class="an-test-grid">
    <div>
      <div class="an-switch" role="group" aria-label="Animal to test">
        ${slots.map((k) => `<button data-subject="${k}">${pair[k].short}</button>`).join('')}
      </div>
      <div class="an-scale"><label for="trait-percent"></label><output for="trait-percent"></output></div>
      <input class="slider" id="trait-percent" type="range" min="50" max="150" step="5" value="100">
      <div class="endpoints" aria-hidden="true"><span>50%</span><span>Recorded</span><span>150%</span></div>
    </div>
    <div class="an-trial-readout">
      <p></p>
      <div role="status" aria-live="polite" aria-atomic="true"></div>
    </div>
  </div>`
  const slider = box.querySelector('input')!,
    buttons = box.querySelectorAll<HTMLButtonElement>('[data-subject]')
  let k: Slot = 'first'
  function update() {
    const percent = slider.valueAsNumber,
      trait = traitFor(run, k)
    const value =
      ((trait.value * percent) / 100).toFixed(trait.value < 1 ? 3 : 1) + ' ' + trait.unit
    slider.style.setProperty('--fill', percent - 50 + '%')
    slider.setAttribute('aria-valuetext', percent + '% of recorded value, ' + value)
    box.querySelector('output')!.textContent = percent + '% · ' + value
    const original = run.attempts[k]
    const attempt = percent === 100 ? original : testTrait(run, k, percent)
    const changed = attempt.reached !== original.reached
    const status = percent === 100 ? 'Recorded' : changed ? 'Result changed' : 'Same result'
    box.querySelector('[role=status]')!.innerHTML =
      `<b class="${attempt.reached ? 'hit' : 'miss'}">${status} · ${outcome(attempt.reached)}</b><span>${measurement(run.settings, attempt)}</span>`
  }
  function choose(slot: Slot) {
    k = slot
    const trait = traitFor(run, k)
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.subject === k))
    box.querySelector('label')!.textContent = trait.name
    box.querySelector('p')!.textContent = trait.hint
    slider.value = '100'
    update()
  }
  for (const b of buttons) b.onclick = () => choose(b.dataset.subject as Slot)
  box.querySelector<HTMLButtonElement>('#restore-trial')!.onclick = () => choose(k)
  slider.oninput = update
  choose('first')
  return (subject: Slot) =>
    subject === k && slider.valueAsNumber !== 100 ? slider.valueAsNumber : 120
}

export function openDissection(dialog: HTMLDialogElement, draft: Settings, run: Run | null) {
  const s = run?.settings ?? draft,
    content = dialog.querySelector<HTMLElement>('#anatomy')!
  const summary = run ? resultSummary(run) : null
  content.innerHTML = `<div class="an-inspect"><div class="an-intro">
    ${
      run && summary
        ? `<span class="micro">LAST RUN ${run.number} · ${terrainFor(s).name.toUpperCase()}</span>
       <p><strong>${summary.title}</strong> ${summary.text}</p>`
        : '<p>Choose a layer, then select a number to explore a body part. Run an experiment to test that animal on all three terrains.</p>'
    }
    </div>
    <div class="an-toolbar">
      <div class="an-switch" role="group" aria-label="Anatomy layer">
        ${['Outside', 'Muscles', 'Bones'].map((name) => `<button data-layer="${name}">${name}</button>`).join('')}
      </div>
      <label class="an-reveal">Reveal <input id="reveal-layer" class="slider" type="range" min="0" max="100" value="100" aria-label="Reveal anatomy"><output for="reveal-layer"></output></label>
    </div>
    <div class="an-pair">${slots.map((k) => specimen(s, k, run)).join('')}</div>
    ${run ? '<section class="an-test" aria-label="Hypothetical trait test"></section>' : ''}
    <p class="an-caption">Illustrations show selected structures in approximate positions. Pale strands on the muscle layer are tendons. The model uses whole-body motion and forces. ${run ? 'Trait tests leave your recorded run and progress unchanged.' : ''}</p>
    </div><section class="an-terrains" aria-label="Terrain comparison" hidden></section>`
  const drawings = slots.map((k) =>
    mountSpecimen(content.querySelector<HTMLElement>('.an-card.' + k)!, s, k),
  )
  const slider = content.querySelector<HTMLInputElement>('#reveal-layer')!
  const buttons = content.querySelectorAll<HTMLButtonElement>('[data-layer]')
  let layer: Layer = 'Bones'
  let visibleLayer: Layer | 'Outside' = layer
  function reveal() {
    const amount = slider.valueAsNumber
    const active = amount === 0 ? 'Outside' : layer
    if (active !== visibleLayer) pulseNumbers(content)
    visibleLayer = active
    content.style.setProperty('--reveal', amount + '%')
    for (const drawing of drawings) drawing.updateLabel(layer, amount)
    content.classList.toggle('split', amount > 0 && amount < 100)
    slider.setAttribute('aria-valuetext', amount + '% ' + layer.toLowerCase())
    content.querySelector('output')!.textContent = amount + '%'
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.layer === active))
  }
  for (const b of buttons)
    b.onclick = () => {
      const next = b.dataset.layer
      if (next === 'Bones' || next === 'Muscles') {
        layer = next
        for (const drawing of drawings) drawing.draw(next)
      }
      slider.value = next === 'Outside' ? '0' : '100'
      reveal()
    }
  slider.oninput = reveal
  reveal()
  if (run) {
    const startingPercent = mountTrial(content.querySelector('.an-test')!, run)
    const inspect = content.querySelector<HTMLElement>('.an-inspect')!
    const lab = content.querySelector<HTMLElement>('.an-terrains')!
    let dispose: (() => void) | undefined
    for (const k of slots) {
      const card = inspect.querySelector<HTMLElement>('.an-card.' + k)!
      const button = card.querySelector<HTMLButtonElement>('.compare-terrain')!
      button.onclick = () => {
        const part = card.querySelector<HTMLElement>('.an-pin[aria-pressed=true]')!
        const before = dialog.scrollTop
        inspect.hidden = true
        lab.hidden = false
        dispose = showTerrainLab(lab, run, k, Number(part.dataset.part), startingPercent(k), () => {
          dispose?.()
          dispose = undefined
          lab.hidden = true
          inspect.hidden = false
          dialog.scrollTop = before
          button.focus({ preventScroll: true })
        })
        dialog.scrollTop = 0
      }
    }
    dialog.addEventListener('close', () => dispose?.(), { once: true })
  }
  dialog.showModal()
  dialog.scrollTop = 0
}
