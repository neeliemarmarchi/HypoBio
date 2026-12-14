const colors = ['#ff83b0', '#ffda61', '#56e1fa', '#bf96ff', '#79efb6', '#ff995a']

// Launch a small fan from either end of the message, leaving the text legible.
export function burstConfetti(label: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !label.animate) return

  const burst = document.createElement('span')
  burst.className = 'confetti'
  burst.setAttribute('aria-hidden', 'true')
  label.append(burst)

  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const piece = document.createElement('i')
      piece.style.left = side === 1 ? '100%' : '0'
      piece.style.background = colors[(i + (side === 1 ? 2 : 0)) % colors.length]
      burst.append(piece)

      const reach = 18 + 5 * i
      const height = 17 + ((i * 13) % 36) + Math.random() * 6
      const spin = side * (160 + Math.random() * 260)
      // Sample a short arc. Gravity brings each piece back down as it fades.
      const frames = Array.from({ length: 13 }, (_, step) => {
        const t = step / 12
        const x = side * (6 + reach * (1 - (1 - t) ** 2))
        const y = -4 * height * t * (1 - t) + 14 * t
        return {
          transform: `translate(${x}px, ${y}px) rotate(${spin * t}deg) rotateX(${(200 + 32 * i) * t}deg)`,
          opacity: Math.min(1, (1 - t) * 3),
        }
      })
      piece.animate(frames, {
        duration: 680 + Math.random() * 190,
        delay: Math.random() * 55,
        fill: 'none',
      })
    }
  }
  window.setTimeout(() => burst.remove(), 950)
}
