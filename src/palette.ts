export function installPalette(picker: HTMLElement) {
  const toggle = picker.querySelector('button')!
  const menu = picker.querySelector<HTMLElement>('#palette-menu')!
  const options = Array.from(menu.querySelectorAll('input'))
  const root = document.documentElement
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!

  function apply(option: HTMLInputElement) {
    option.checked = true
    root.dataset.palette = option.value
    themeColor.content = getComputedStyle(root).getPropertyValue('--header').trim()
  }
  apply(options.find((option) => option.value === root.dataset.palette) ?? options[0])

  for (const option of options) {
    option.addEventListener('change', () => {
      apply(option)
      try {
        localStorage.setItem('hypobio.palette', option.value)
      } catch {
        // Keep this selection for the current visit.
      }
    })
  }

  function setOpen(open: boolean) {
    menu.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) menu.querySelector<HTMLInputElement>('input:checked')!.focus({ preventScroll: true })
  }

  toggle.addEventListener('click', () => setOpen(menu.hidden))
  picker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setOpen(false)
      toggle.focus()
    }
  })
  function dismiss(event: Event) {
    if (!menu.hidden && !picker.contains(event.target as Node)) setOpen(false)
  }
  document.addEventListener('click', dismiss)
  document.addEventListener('focusin', dismiss)
}
