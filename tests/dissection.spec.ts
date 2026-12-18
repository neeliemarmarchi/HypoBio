import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

test('inspect a recorded flight and test either animal without changing the record', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Animal anatomy', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Animal anatomy' })
  await open.click()
  await expect(dialog).toContainText('Run an experiment')
  await expect(dialog.locator('.an-test')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(open).toBeDisabled()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  const snapshot = () => page.locator('#arena').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const before = await snapshot()
  await open.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toContainText('Both reached the goal.')
  await expect(dialog.locator('canvas')).toHaveCount(2)
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-bones.png') })
  await dialog.getByRole('button', { name: 'Muscles', exact: true }).focus()
  await page.keyboard.press('Space')
  await expect(dialog.locator('[data-layer=Muscles]')).toHaveAttribute('aria-pressed', 'true')
  const reveal = dialog.getByLabel('Reveal anatomy')
  await reveal.focus()
  await page.keyboard.press('Home')
  await expect(dialog.locator('[data-layer=Outside]')).toHaveAttribute('aria-pressed', 'true')
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageUp')
  await expect(reveal).toHaveValue('60')
  await dialog.getByRole('button', { name: 'Locate chest muscles' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog.locator('.second .an-note')).toContainText('pectoralis')
  const slider = dialog.locator('#trait-percent')
  await slider.focus()
  await page.keyboard.press('Home')
  const trial = dialog.locator('.an-trial-readout')
  await expect(trial).toContainText('Result changed · Missed in this simulation')
  await expect(trial).toContainText('below the zone')
  await page.keyboard.press('End')
  await expect(trial).toContainText('above the zone')
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-reveal.png') })
  await dialog.locator('[data-subject=second]').click()
  await expect(slider).toHaveValue('100')
  await expect(dialog).toContainText('Maximum wing force')
  await slider.press('Home')
  await expect(trial).toContainText('Result changed')
  await dialog.getByRole('button', { name: 'Restore' }).click()
  await expect(slider).toHaveValue('100')
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  expect(await snapshot()).toEqual(before)
  await expect(page.locator('#progress-count')).toHaveText('1/6')
  await page.locator('#target').press('End')
  await open.click()
  await expect(dialog).toContainText('centered at 4.25 m')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await open.click()
  await expect(dialog).toContainText('Both reached the goal.')
  expect(errors).toEqual([])
})

test('all twelve diagrams, anatomical labels and citations stay usable at 360 px', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  for (const id of ['forest', 'savanna', 'alpine', 'meadow', 'outback', 'river']) {
    await page.locator('[data-id=' + id + ']').click()
    if (id === 'savanna') {
      await page.getByRole('radio', { name: 'Both animals' }).check()
      await page.locator('#run').click()
      await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 8000 })
    }
    await page.locator('#open-dissection').click()
    const box = page.locator('#dissection')
    await expect(box.locator('.an-card')).toHaveCount(2)
    await expect(box.locator('.an-art canvas').last()).toBeVisible()
    if (id === 'savanna') {
      await expect(box).toContainText('Only the cheetah reached the goal.')
      await box.screenshot({ path: join(tmpdir(), 'hypo-an-mobile.png') })
      await box.locator('[data-subject=second]').click()
      await box.locator('#trait-percent').press('End')
      await expect(box.locator('.an-trial-readout')).toContainText(
        'Result changed · Reached in this simulation',
      )
    }
    const render = () =>
      box
        .locator('canvas')
        .evaluateAll((els) => els.map((el) => (el as HTMLCanvasElement).toDataURL()))
    const bones = await render()
    await box.locator('[data-layer=Muscles]').click()
    const muscle = await render()
    for (let k = 0; k < 2; k++) {
      expect(bones[k]).not.toEqual(muscle[k])
      const card = box.locator('.an-card').nth(k)
      for (let part = 0; part < 2; part++) {
        const pin = card.locator('.an-pin').nth(part)
        await pin.click()
        await expect(card.locator('.an-parts button').nth(part)).toHaveAttribute(
          'aria-pressed',
          'true',
        )
        await expect(card.locator('.an-note a')).toHaveAttribute('href', /^https:/)
        await expect(card.locator('.an-note p')).not.toBeEmpty()
      }
    }
    expect(await box.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBeTruthy()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy()
    await page.keyboard.press('Escape')
  }
  expect(errors).toEqual([])
})

test('diagram callouts remain inside each illustration panel', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  for (const id of ['forest', 'savanna', 'alpine', 'meadow', 'outback', 'river']) {
    await page.locator('[data-id=' + id + ']').click()
    await page.locator('#open-dissection').click()
    const pair = page.locator('.an-pair')
    await expect(pair.locator('canvas').last()).toBeVisible()
    for (const [width, height] of [
      [360, 640],
      [1150, 720],
    ]) {
      await page.setViewportSize({ width, height })
      const issues = await pair.locator('.an-pin').evaluateAll((pins) =>
        pins
          .filter((pin) => {
            const frame = pin.closest('.an-stage')!.getBoundingClientRect()
            const point = pin.getBoundingClientRect()
            return (
              point.left < frame.left ||
              point.top < frame.top ||
              point.right > frame.right ||
              point.bottom > frame.bottom
            )
          })
          .map((b) => b.getAttribute('aria-label')),
      )
      expect.soft(issues, id + ' at ' + width + 'px').toEqual([])
    }
    await page.locator('[data-layer=Muscles]').click()
    await pair.screenshot({ path: join(tmpdir(), 'hypo-muscles-' + id + '.png') })
    await page.keyboard.press('Escape')
  }
})
