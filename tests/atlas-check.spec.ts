import { expect, test } from '@playwright/test'
import { poses } from '../src/landmarks'

test('joint chains fit the original artwork from head to tail', async ({ page }) => {
  await page.goto('/')
  for (const [name, p] of Object.entries(poses)) {
    const gaps = await page.evaluate(
      async ([name, p]) => {
        const img = new Image()
        img.src = '/' + name + '.webp'
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        const alpha = ctx.getImageData(0, 0, c.width, c.height).data
        const bad = []
        for (const path of [
          ...p.limbs,
          p.spine,
          p.tail ?? [],
          ...(p.fingers ?? []),
          [p.skull[0], p.skull[1]],
        ]) {
          for (let j = 1; j < path.length; j++) {
            const [x, y] = path[j - 1],
              [u, v] = path[j]
            for (let k = 0; k <= 10; k++) {
              const a = Math.round(x + ((u - x) * k) / 10),
                b = Math.round(y + ((v - y) * k) / 10)
              if (alpha[(b * c.width + a) * 4 + 3] < 96) bad.push([a, b])
            }
          }
        }
        return bad
      },
      [name, p] as const,
    )
    expect.soft(gaps, name).toEqual([])
  }
})
