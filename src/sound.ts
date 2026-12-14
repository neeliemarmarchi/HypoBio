// Synthesize a tiny rising bubble once, then reuse it for each interaction.
function makeBubble(context: AudioContext) {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * 0.082), rate)
  const samples = buffer.getChannelData(0)
  let phase = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const pitch = 330 + 650 * (1 - Math.exp(-t / 0.025))
    phase += (2 * Math.PI * pitch) / rate
    // A soft attack, a little sparkle at the start and a quick fade to silence.
    const attack = Math.min(1, t / 0.002)
    const fade = Math.exp(-t / 0.021) * (1 - (i / (samples.length - 1)) ** 2)
    const sparkle = 0.18 * Math.exp(-t / 0.009) * Math.sin(2.1 * phase)
    samples[i] = 0.2 * attack * fade * (Math.sin(phase) + sparkle)
  }
  return buffer
}

// Two soft, ascending notes. Together they peak well below the button pop.
function makeChime(context: AudioContext) {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * 0.32), rate)
  const samples = buffer.getChannelData(0)
  function note(start: number, frequency: number, volume: number) {
    const offset = Math.round(start * rate)
    for (let i = offset; i < samples.length; i++) {
      const t = (i - offset) / rate
      const phase = 2 * Math.PI * frequency * t
      const attack = Math.min(1, t / 0.006)
      const fade = Math.exp(-t / 0.058) * Math.max(0, 1 - (t / 0.21) ** 2)
      samples[i] += volume * attack * fade * (Math.sin(phase) + 0.1 * Math.sin(2 * phase))
    }
  }
  note(0, 523.25, 0.068)
  note(0.105, 783.99, 0.054)
  return buffer
}

export function installSounds(toggle: HTMLButtonElement) {
  if (!window.AudioContext) return
  const key = 'hypobio.sound'
  let enabled = true
  try {
    enabled = localStorage.getItem(key) !== 'off'
  } catch {
    // The session toggle also works without browser storage.
  }
  function updateToggle() {
    toggle.setAttribute('aria-pressed', String(enabled))
    toggle.title = enabled ? 'Mute sound effects' : 'Turn on sound effects'
  }
  updateToggle()
  toggle.hidden = false

  let context: AudioContext | undefined
  let bubble: AudioBuffer | undefined
  let chime: AudioBuffer | undefined
  let request = 0
  async function play(effect: 'bubble' | 'chime', speed = 1) {
    if (!enabled) return
    const id = ++request
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' })
      if (context.state !== 'running') await context.resume()
      // Drop stale taps if a suspended device took a while to wake up.
      if (!enabled || id !== request) return
      const sound = context.createBufferSource()
      sound.buffer =
        effect === 'bubble' ? (bubble ??= makeBubble(context)) : (chime ??= makeChime(context))
      sound.playbackRate.value = speed
      sound.connect(context.destination)
      sound.start()
    } catch {
      // A blocked audio device must never interrupt a game action.
    }
  }
  const pop = (speed = 1) => play('bubble', speed)

  let repeating = false
  toggle.addEventListener('click', () => {
    if (repeating) return
    enabled = !enabled
    updateToggle()
    try {
      localStorage.setItem(key, enabled ? 'on' : 'off')
    } catch {
      // Keep the preference for this session.
    }
    if (enabled) void pop()
  })

  // Only the first key press should pop when someone holds down an arrow or Enter.
  function trackKey(event: Event) {
    repeating = event instanceof KeyboardEvent && event.type === 'keydown' && event.repeat
  }
  document.addEventListener('keydown', trackKey, true)
  document.addEventListener('keyup', trackKey, true)
  document.addEventListener('pointerdown', trackKey, true)

  // Capture before game handlers can disable or replace a control, including in dialogs.
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target
      if (repeating || !(target instanceof Element)) return
      if (target instanceof HTMLDialogElement) return void pop(0.87)
      const control = target.closest('button, summary, a[href]')
      if (!control || control === toggle || control.matches(':disabled')) return
      void pop(control.matches('.close, details[open] > summary') ? 0.87 : 1)
    },
    true,
  )

  // Native change events fire once for a label + input and at the end of a slider drag.
  document.addEventListener(
    'change',
    ({ target }) => {
      if (repeating) return
      if (target instanceof HTMLSelectElement || target instanceof HTMLInputElement) {
        if (!target.matches(':disabled')) void pop(target.type === 'range' ? 0.93 : 1.08)
      }
    },
    true,
  )
  document.addEventListener(
    'cancel',
    ({ target }) => {
      if (target instanceof HTMLDialogElement) void pop(0.87)
    },
    true,
  )
  return { celebrate: () => void play('chime') }
}
