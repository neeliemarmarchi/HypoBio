import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { challengeIds, challenges } from '../src/challenges'
import { slots } from '../src/settings'

test('view both anatomical layers for every specimen without losing the outline', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  for (const id of challengeIds) {
    await page.locator('[data-id=' + id + ']').click()
    await page.locator('#open-dissection').click()
    for (const layer of ['Bones', 'Muscles']) {
      await page.locator('[data-layer=' + layer + ']').click()
      for (const k of slots) {
        const art = page.locator('.an-card.' + k + ' .an-art')
        await expect(art).toBeVisible()
        const specimen = challenges[id][k].id
        const output = await art.evaluate((el) => {
          const canvas = el.querySelector('canvas')!
          const image = el.querySelector('img')!
          const preview = document.createElement('canvas')
          preview.width = image.naturalWidth
          preview.height = image.naturalHeight
          const c = preview.getContext('2d')!
          c.fillStyle = '#182b29'
          c.fillRect(0, 0, preview.width, preview.height)
          c.drawImage(canvas, 0, 0, preview.width, preview.height)
          const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
          let colored = 0
          for (let i = 0; i < pixels.length; i += 40) {
            if (pixels[i + 3] > 160 && pixels[i] > 160) colored++
          }
          return { ratio: canvas.width / image.naturalWidth, colored, image: preview.toDataURL() }
        })
        expect(output.ratio).toBeGreaterThanOrEqual(2)
        expect(output.colored).toBeGreaterThan(250)
        if (process.env.ATLAS_PREVIEWS) {
          const { writeFile } = await import('node:fs/promises')
          await writeFile(
            join(tmpdir(), 'atlas-' + specimen + '-' + layer + '.png'),
            Buffer.from(output.image.split(',')[1], 'base64'),
          )
        }
      }
    }
    await page.keyboard.press('Escape')
  }
  expect(errors).toEqual([])
})

test('magnify, pan, switch layers, and return to the same trait test', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await page.locator('#open-dissection').click()
  await page.locator('#trait-percent').fill('75')
  const card = page.locator('.an-card.second')
  const detail = card.locator('.an-zoom')
  await detail.press('Enter')
  await expect(page.locator('.an-card.first')).toBeHidden()
  const view = card.locator('.an-art')
  const crop = () => view.locator('canvas').boundingBox()
  await expect(card.locator('.an-regions')).toBeVisible()
  const whole = await crop()
  await card.getByRole('button', { name: 'Thumb', exact: true }).click()
  await expect(card.locator('.an-detail p')).toContainText('Four elongated fingers')
  const mark = card.locator('.an-marker span')
  await expect(mark).toHaveText('Thumb')
  await card.getByRole('button', { name: 'Hide label' }).click()
  await expect(mark).toBeHidden()
  await card.getByRole('button', { name: 'Show label' }).click()
  await expect(mark).toBeVisible()
  const large = await crop()
  expect(large!.width).toBeGreaterThan(whole!.width * 1.5)
  await page.locator('#dissection').screenshot({ path: join(tmpdir(), 'atlas-thumb.png') })
  await view.press('ArrowLeft')
  expect((await crop())!.x).toBeGreaterThan(large!.x)
  const box = await view.boundingBox()
  const x = box!.x + box!.width / 2,
    y = box!.y + box!.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 50, y)
  await page.mouse.up()
  expect((await crop())!.x).toBeLessThan(large!.x)
  const region = await crop()
  await page.locator('[data-layer=Muscles]').click()
  await page.locator('#reveal-layer').fill('55')
  expect(await crop()).toEqual(region)
  expect(await view.locator('img').boundingBox()).toEqual(region)
  await detail.press('Space')
  await expect(page.locator('.an-card.first')).toBeVisible()
  await expect(page.locator('#trait-percent')).toHaveValue('75')
  await expect(page.locator('#reveal-layer')).toHaveValue('55')
  await expect(detail).toBeFocused()
  await page.locator('[data-layer=Bones]').click()
  await page.locator('.an-card.first .an-zoom').click()
  await page
    .locator('.an-card.first')
    .getByRole('button', { name: 'Wrist support', exact: true })
    .click()
  await expect(page.locator('.first .an-marker span')).toHaveText('Styliform cartilage')
  await page.locator('#dissection').screenshot({ path: join(tmpdir(), 'atlas-wrist.png') })
  await page.locator('[data-layer=Outside]').click()
  await expect(page.locator('.first .an-marker span')).toHaveText('Wrist edge')
  await page.setViewportSize({ width: 360, height: 780 })
  await expect(page.locator('.first .an-marker span')).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
})

test('named details fit at phone width for all twelve animals', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 })
  await page.goto('/')
  for (const id of challengeIds) {
    await page.locator('[data-id=' + id + ']').click()
    await page.locator('#open-dissection').click()
    const dialog = page.locator('#dissection')
    for (const k of slots) {
      const card = dialog.locator('.an-card.' + k)
      const zoom = card.locator('.an-zoom')
      await zoom.click()
      for (const part of await card.locator('.an-regions button').all()) {
        await part.click()
        await expect(part).toHaveAttribute('aria-pressed', 'true')
        if ((await part.getAttribute('data-region')) !== '0') {
          await expect(card.locator('.an-detail a')).toHaveAttribute('href', /^https:/)
          await expect(card.locator('.an-detail p')).not.toBeEmpty()
          const label = card.locator('.an-marker span')
          await expect(label).toBeVisible()
          expect(
            await label.evaluate((el) => {
              const a = el.getBoundingClientRect(),
                b = el.closest('.an-art')!.getBoundingClientRect()
              return a.left >= b.left && a.top >= b.top && a.right <= b.right && a.bottom <= b.bottom
            }),
          ).toBeTruthy()
        }
      }
      expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBeTruthy()
      if (id === 'outback' && k === 'second')
        await page.screenshot({ path: join(tmpdir(), 'atlas-emu-phone.png') })
      await zoom.click()
    }
    await page.keyboard.press('Escape')
  }
})
