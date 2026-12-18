import { anatomyNotes } from './anatomyNotes'
import type { Layer } from './anatomyArt'
import type { Animal } from './challenges'
import { poses, type Point } from './landmarks'

type Id = Animal['id']
// The three names describe the same location on each reveal layer.
type Target = [number, number, string, string, string] // x, y, bones, muscles, outside
const targets: Record<Id, [Target, Target]> = {
  squirrel: [
    [311, 155, 'Gliding membrane', 'Gliding membrane', 'Gliding membrane'],
    [274, 96, 'Styliform cartilage', 'Styliform cartilage', 'Wrist edge'],
  ],
  bat: [
    [170, 143, 'Finger bones', 'Wing finger', 'Wing finger'],
    [342, 240, 'Rib cage', 'Pectoralis', 'Chest'],
  ],
  cheetah: [
    [226, 36, 'Lumbar spine', 'Back muscles', 'Lower back'],
    [156, 59, 'Femur', 'Thigh muscles', 'Thigh'],
  ],
  gazelle: [
    [156, 130, 'Femur', 'Thigh muscles', 'Thigh'],
    [48, 211, 'Paired toes', 'Toe tendons', 'Split hoof'],
  ],
  leopard: [
    [167, 69, 'Femur', 'Thigh muscles', 'Thigh'],
    [82, 62, 'Tail vertebrae', 'Tail muscles', 'Tail'],
  ],
  bharal: [
    [146, 113, 'Femur', 'Thigh muscles', 'Thigh'],
    [413, 188, 'Paired toes', 'Toe tendons', 'Hoof'],
  ],
  fox: [
    [331, 87, 'Humerus', 'Upper arm', 'Foreleg'],
    [93, 149, 'Toe bones', 'Toe tendons', 'Paw'],
  ],
  hare: [
    [154, 120, 'Femur', 'Thigh muscles', 'Thigh'],
    [60, 155, 'Metatarsals', 'Foot tendons', 'Hind foot'],
  ],
  kangaroo: [
    [206, 254, 'Ankle', 'Ankle tendons', 'Ankle'],
    [264, 308, 'Long fourth toe', 'Toe tendon', 'Hind foot'],
  ],
  emu: [
    [261, 220, 'Tibiotarsus', 'Calf muscles', 'Lower leg'],
    [389, 311, 'Toe bones', 'Toe tendons', 'Toes'],
  ],
  jaguar: [
    [315, 81, 'Humerus', 'Upper arm', 'Foreleg'],
    [387, 114, 'Toe bones', 'Toe tendons', 'Paw'],
  ],
  capybara: [
    [361, 141, 'Toe bones', 'Toe tendons', 'Webbed foot'],
    [423, 46, 'Nasal opening', 'Muzzle', 'Nostril'],
  ],
}
type Region = { target: Target; name: string; center: Point; span: number; text: string; url: string }
type Focus = [string, number, number, number]

// A window in the same native coordinates as the drawing. The last number is
// the short side of the view, so the feature still fits after rotating a phone.
const windows: Record<Id, [Focus, Focus]> = {
  squirrel: [
    ['Membrane', 316, 163, 223],
    ['Wrist support', 286, 95, 146],
  ],
  bat: [
    ['Wing fingers', 155, 113, 258],
    ['Flight muscles', 341, 223, 154],
  ],
  cheetah: [
    ['Spine', 226, 49, 123],
    ['Hind leg', 125, 78, 139],
  ],
  gazelle: [
    ['Hind leg', 138, 133, 145],
    ['Split hoof', 64, 196, 87],
  ],
  leopard: [
    ['Hind leg', 136, 94, 137],
    ['Tail', 84, 57, 118],
  ],
  bharal: [
    ['Hip & knee', 140, 107, 133],
    ['Hoof', 400, 174, 96],
  ],
  fox: [
    ['Foreleg', 346, 87, 123],
    ['Hind paw', 106, 133, 87],
  ],
  hare: [
    ['Thigh', 144, 102, 147],
    ['Hind foot', 52, 164, 115],
  ],
  kangaroo: [
    ['Ankle', 223, 222, 156],
    ['Hind foot', 246, 282, 123],
  ],
  emu: [
    ['Calf', 252, 225, 144],
    ['Three toes', 372, 301, 124],
  ],
  jaguar: [
    ['Foreleg', 315, 83, 120],
    ['Paw', 380, 109, 91],
  ],
  capybara: [
    ['Webbed foot', 350, 136, 113],
    ['Nostrils', 403, 46, 118],
  ],
}

const extras: Partial<Record<Id, Region>> = {
  bat: {
    name: 'Thumb',
    target: [260, 75, 'Thumb', 'Thumb', 'Thumb'],
    center: [244, 90],
    span: 113,
    text: 'The thumb is the short, free digit at the wrist. Four elongated fingers support the wing. Two run close together along the front edge.',
    url: 'https://www.si.edu/spotlight/bats/batfacts',
  },
  cheetah: {
    name: 'Shoulder blade',
    target: [320, 30, 'Scapula', 'Shoulder muscles', 'Shoulder'],
    center: [318, 38],
    span: 95,
    text: 'The broad shoulder blade, or scapula, can slide along the rib cage. This motion adds reach to a stride.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3077521/',
  },
  emu: {
    name: 'Small wing',
    target: [290, 149, 'Humerus', 'Wing muscles', 'Wing under feathers'],
    center: [288, 153],
    span: 114,
    text: 'An emu has a tiny wing tucked under its feathers. Look for the short upper arm and two forearm bones above the ribs.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5168868/',
  },
  kangaroo: {
    name: 'Calf',
    target: [259, 184, 'Tibia', 'Calf muscles', 'Calf'],
    center: [253, 180],
    span: 161,
    text: 'Follow the red calf muscle down to the pale tendon. As the kangaroo lands, this tendon stretches and stores energy for the next hop.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2408984/',
  },
  hare: {
    name: 'Ankle',
    target: [84, 138, 'Ankle joint', 'Ankle tendons', 'Ankle'],
    center: [90, 138],
    span: 109,
    text: 'Look for the bend between the lower leg and the long foot. Tendons carry the pull of the leg muscles across this ankle joint.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2100287/',
  },
  gazelle: {
    name: 'Horn core',
    target: [375, 47, 'Horn core', 'Horn', 'Horn'],
    center: [371, 50],
    span: 122,
    text: 'The horn has a bony core connected to the skull. A tough outer sheath of keratin covers it.',
    url: 'https://animaldiversity.org/collections/mammal_anatomy/horns_and_antlers/',
  },
  bharal: {
    name: 'Horn core',
    target: [335, 12, 'Horn core', 'Horn', 'Horn'],
    center: [351, 42],
    span: 143,
    text: 'Trace the curve from the skull into the horn. The bony core sits inside a sheath made of keratin.',
    url: 'https://animaldiversity.org/collections/mammal_anatomy/horns_and_antlers/',
  },
  capybara: {
    name: 'Hind foot',
    target: [30, 207, 'Toe bones', 'Toe tendons', 'Hind foot'],
    center: [53, 185],
    span: 122,
    text: 'Compare the feet. A capybara has three toes on each hind foot and four on each front foot, with skin between the toes.',
    url: 'https://buffalozoo.org/animal/capybara/',
  },
}

export function regionsFor(id: Id) {
  const {
    skull: [eye, , back, depth],
    ribs: [center, rx],
  } = poses[id]
  const bird = id === 'emu'
  const regions: Region[] = [
    {
      name: 'Head',
      target: [...eye, 'Eye socket', 'Eye', 'Eye'],
      center: eye,
      span: Math.max(back * 2.9, depth * 2.1),
      text: bird
        ? 'Look for the large eye socket above the two halves of the beak. Follow the neck up to the back of the skull.'
        : 'Find the eye socket, then follow the lower jaw, or mandible, back to its joint. Switch to Muscles to see where the cheek muscles lie.',
      url: bird
        ? 'https://people.fmarion.edu/tbarbeau/Barbeau%20Birds%20Page%20Bird%20Anatomy.htm'
        : 'https://naturalhistory.si.edu/education/teaching-resources/featured-collections/how-read-mammal-skull',
    },
    {
      name: 'Chest',
      target: [...center, 'Rib cage', 'Chest muscles', 'Chest'],
      center,
      span: rx * 2.52,
      text: 'Follow the ribs from the backbone around the chest. Together they form a cage that protects the heart and lungs. Only selected ribs are drawn.',
      url: 'https://www.canr.msu.edu/animal_science/uploads/files/4H1656_AnimalScienceAnywhere-Bones.pdf#page=4',
    },
  ]
  windows[id].forEach(([name, x, y, span], i) => {
    const { text, url } = anatomyNotes[id][i]
    regions.push({ name, target: targets[id][i], center: [x, y], span, text, url })
  })
  const extra = extras[id]
  if (extra) regions.push(extra)
  return regions
}

// Enlarge the existing comparison in place. Both layers share one transform,
// while the reveal boundary stays fixed to the visible window.
export function mountDetail(card: HTMLElement, animal: Animal) {
  const inspect = card.closest<HTMLElement>('.an-inspect')!
  const dialog = card.closest('dialog')!
  const button = card.querySelector<HTMLButtonElement>('.an-zoom')!
  const art = card.querySelector<HTMLElement>('.an-art')!
  const img = art.querySelector('img')!
  const controls = card.querySelector<HTMLElement>('.an-detail')!
  const regions = regionsFor(animal.id)
  const mark = document.createElement('span')
  mark.className = 'an-marker'
  mark.hidden = true
  mark.innerHTML = '<span></span>'
  art.append(mark)
  let labelOn = true
  let layer: Layer = 'Bones',
    amount = 100
  let point: Point = [0, 0]
  controls.innerHTML = `<div role="group" aria-label="Magnify a region" class="an-regions">
    ${['Whole animal', ...regions.map((r) => r.name)].map((name, i) => `<button type="button" data-region="${i}">${name}</button>`).join('')}
    </div><p aria-live="polite"></p><a target="_blank" rel="noopener noreferrer">View source</a><button type="button" class="an-toggle-label coach-link">Hide label</button>`
  const choices = controls.querySelectorAll<HTMLButtonElement>('[data-region]')
  const toggle = controls.querySelector<HTMLButtonElement>('.an-toggle-label')!
  toggle.onclick = () => {
    labelOn = !labelOn
    toggle.textContent = labelOn ? 'Hide label' : 'Show label'
    label()
  }
  const note = controls.querySelector('p')!
  const source = controls.querySelector('a')!
  let selected: Region | undefined
  let before = 0
  let offset: Point = [0, 0]
  let drag: Point | undefined
  const observer = new ResizeObserver(() => {
    offset = [0, 0]
    place()
  })

  function label() {
    const [x, y] = point,
      width = art.clientWidth,
      height = art.clientHeight
    mark.hidden = !selected || !labelOn || x < 3 || y < 3 || x > width - 3 || y > height - 3
    if (!selected || mark.hidden) return
    const [, , bone, muscle, outside] = selected.target
    const name = x > (width * amount) / 100 ? outside : layer === 'Bones' ? bone : muscle
    const text = mark.firstElementChild as HTMLElement
    text.textContent = name
    mark.style.left = x + 'px'
    mark.style.top = y + 'px'
    // Lead away from the joint rather than putting the name directly over it.
    const dy = y < height * 0.4 ? 42 : -42
    const shift =
      selected.name === 'Wrist support' ? -1 : x < width * 0.5 || selected.name === 'Thumb' ? 1 : -1
    const dx = shift * Math.min(width * 0.23, 104)
    mark.classList.toggle('below', dy > 0)
    const left = Math.max(8 - x, Math.min(dx - text.offsetWidth / 2, width - x - text.offsetWidth - 8))
    text.style.left = left + 'px'
    const lead = left + text.offsetWidth / 2
    mark.style.setProperty('--lead-length', Math.hypot(lead, dy) + 'px')
    mark.style.setProperty('--lead-angle', Math.atan2(dy, lead) + 'rad')
  }
  function place() {
    if (!card.classList.contains('enlarged') || !img.naturalWidth) return
    const width = art.clientWidth,
      height = art.clientHeight
    const w = img.naturalWidth,
      h = img.naturalHeight
    const fit = Math.min(width / w, height / h) * 0.94
    const scale = selected ? Math.max(fit, Math.min(width, height) / selected.span) : fit
    const [x, y] = selected?.center ?? [w / 2, h / 2]
    // Keep the selected feature near the center while avoiding empty edges.
    const clamp = (origin: number, frame: number, extent: number) => {
      if (extent <= frame) return (frame - extent) / 2
      return Math.max(frame - extent, Math.min(0, origin))
    }
    const left = clamp(width / 2 - x * scale + offset[0], width, w * scale)
    const top = clamp(height / 2 - y * scale + offset[1], height, h * scale)
    art.style.setProperty('--crop-width', w * scale + 'px')
    art.style.setProperty('--crop-height', h * scale + 'px')
    art.style.setProperty('--crop-left', left + 'px')
    art.style.setProperty('--crop-top', top + 'px')
    offset = [left - width / 2 + x * scale, top - height / 2 + y * scale]
    if (selected) point = [left + selected.target[0] * scale, top + selected.target[1] * scale]
    label()
  }
  function choose(index: number) {
    selected = regions[index - 1]
    offset = [0, 0]
    choices.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
    art.classList.toggle('magnified', !!selected)
    if (selected) {
      art.tabIndex = 0
      art.setAttribute(
        'aria-label',
        animal.name + ' · ' + selected.name + '. Drag or use the arrow keys to pan.',
      )
      source.href = selected.url
      source.setAttribute('aria-label', 'Source for ' + selected.name + ' (opens in a new tab)')
    } else {
      art.removeAttribute('tabindex')
      art.removeAttribute('aria-label')
    }
    note.textContent =
      selected?.text ??
      'Choose a region to magnify it. Drag the close-up or use the arrow keys to look around.'
    toggle.hidden = source.hidden = !selected
    mark.hidden = true
    place()
  }
  choices.forEach((el, i) => (el.onclick = () => choose(i)))
  function pan(dx: number, dy: number) {
    offset = [offset[0] + dx, offset[1] + dy]
    place()
  }
  art.onpointerdown = (e) => {
    if (!selected || !e.isPrimary || e.button !== 0) return
    art.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  art.onpointermove = (e) => {
    if (!drag || !art.hasPointerCapture(e.pointerId)) return
    pan(e.clientX - drag[0], e.clientY - drag[1])
    drag = [e.clientX, e.clientY]
  }
  art.onlostpointercapture = () => {
    drag = undefined
  }
  art.onkeydown = (e) => {
    if (!selected) return
    const step: Record<string, Point> = {
      ArrowLeft: [36, 0],
      ArrowRight: [-36, 0],
      ArrowUp: [0, 36],
      ArrowDown: [0, -36],
    }
    if (step[e.key]) {
      e.preventDefault()
      pan(...step[e.key])
    }
  }
  button.onclick = () => {
    const open = !card.classList.contains('enlarged')
    if (open) before = dialog.scrollTop
    inspect.classList.toggle('exploring', open)
    card.classList.toggle('enlarged', open)
    button.setAttribute('aria-expanded', String(open))
    button.textContent = open ? 'Back to pair' : 'Close-up'
    controls.hidden = !open
    choose(0)
    if (open) observer.observe(art)
    else observer.disconnect()
    dialog.scrollTop = open ? 0 : before
    button.focus({ preventScroll: true })
  }
  dialog.addEventListener('close', () => observer.disconnect(), { once: true })
  return (next: Layer, percent: number) => {
    layer = next
    amount = percent
    if (selected) label()
  }
}
