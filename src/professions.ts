import {
  ArrowLeft, ArrowUpRight, AudioLines, Binoculars, Bot, Camera, ChevronRight,
  createElement, Fish, Footprints, HeartPulse, MapPin, ScanSearch, Sun,
} from 'lucide'
import './professions.css'
import { assetUrl } from './assets'
import { jobs, professions, type Job } from './professionsData'
import type { FieldCase } from './careers'

const icons = {
  wildlife: Binoculars, recovery: HeartPulse, sound: AudioLines, motion: Footprints,
  city: Camera, data: ScanSearch, fish: Fish, movement: MapPin, welfare: Sun, robotics: Bot,
} satisfies Record<Job, typeof Binoculars>

function icon(shape: typeof Binoculars) {
  const svg = createElement(shape)
  svg.setAttribute('aria-hidden', 'true')
  return svg.outerHTML
}

// One optional dialog, whether entered from a result, the lab or Animal Care.
// A new visit starts fresh. Nothing here writes to the journal or changes a run.
export function openProfessions(suggested: Job, record?: FieldCase, direct = false) {
  const dialog = document.querySelector<HTMLDialogElement>('#professions-dialog')!
  const heading = dialog.querySelector<HTMLElement>('#professions-title')!
  const content = dialog.querySelector<HTMLElement>('#professions-content')!
  const back = dialog.querySelector<HTMLButtonElement>('#all-jobs')!
  let last = suggested
  let scroll = 0

  function page(title: string, markup: string) {
    heading.textContent = title
    content.innerHTML = markup
    dialog.scrollTop = 0
    if (dialog.open) heading.focus({ preventScroll: true })
  }

  function browse() {
    back.hidden = true
    const order = [suggested, ...jobs.filter(job => job !== suggested)]
    page('Who helps animals?', `
      <div class="job-intro">
        <p>Pick a job. What would you do with the clues?</p>
        <img src="${assetUrl('squirrel.webp')}" alt="">
      </div>
      <div class="job-grid">
        ${order.map(job => `
          <button type="button" class="job-card" data-job="${job}">
            <span class="job-icon">${icon(icons[job])}</span>
            <span>
              <strong>${professions[job].title}</strong>
              <span>${job === record?.job ? 'Use your result' : professions[job].mission}</span>
            </span>
            ${icon(ChevronRight)}
          </button>`).join('')}
      </div>`)
    for (const button of content.querySelectorAll<HTMLButtonElement>('[data-job]')) {
      button.onclick = () => {
        scroll = dialog.scrollTop
        show(button.dataset.job as Job)
      }
    }
  }

  function show(id: Job, useRun = record?.job === id) {
    last = id
    const job = professions[id]
    const relevant = record?.job === id
    const field = relevant && useRun ? record : undefined
    const puzzle = field?.puzzle ?? job.practice
    back.hidden = false
    page(job.title, `
      <div class="job-work">
        <span class="job-icon">${icon(icons[id])}</span>
        <p>${job.work}</p>
      </div>
      <div class="job-puzzle">
        <span class="micro">${field?.label ?? 'Practice case · Fictional data'}</span>
        <p>${puzzle.clue}</p>
        <fieldset>
          <legend>${puzzle.question}</legend>
          ${puzzle.choices.map((value, i) => `
            <button type="button" aria-pressed="false" class="job-choice">
              <span>${'ABC'[i]}</span>${value}
            </button>`).join('')}
        </fieldset>
        <div class="job-feedback" role="status" aria-atomic="true"></div>
      </div>
      <div class="job-links">
        ${relevant ? `<button class="coach-link" type="button">${field ? 'Try a practice case' : 'Use your result'}</button>` : ''}
        <a href="${job.url}" target="_blank" rel="noopener noreferrer">${job.source} ${icon(ArrowUpRight)}</a>
      </div>`)
    const choices = content.querySelectorAll<HTMLButtonElement>('.job-choice')
    const feedback = content.querySelector<HTMLElement>('.job-feedback')!
    choices.forEach((button, index) => {
      button.onclick = () => {
        choices.forEach(other => other.setAttribute('aria-pressed', String(other === button)))
        const right = index === puzzle.answer
        const response = right ? 'That fits the evidence.' : 'Look again. The best answer is ' + 'ABC'[puzzle.answer] + '.'
        feedback.innerHTML = `<strong>${response}</strong> ${puzzle.why}`
        feedback.scrollIntoView({ block: 'nearest' })
      }
    })
    const toggle = content.querySelector<HTMLButtonElement>('.job-links button')
    if (toggle) toggle.onclick = () => show(id, !field)
  }

  back.innerHTML = icon(ArrowLeft) + 'All professions'
  back.onclick = () => {
    browse()
    dialog.scrollTop = scroll
    content.querySelector<HTMLButtonElement>(`[data-job="${last}"]`)!.focus()
  }
  if (direct) show(suggested)
  else browse()
  dialog.showModal()
  dialog.scrollTop = 0
  dialog.onclose = () => {
    if (dialog.open) return
    content.replaceChildren()
    back.onclick = null
    dialog.onclose = null
  }
}
