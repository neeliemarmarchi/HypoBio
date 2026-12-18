import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

test('a selected structure leads to three terrain races with the same control animal', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await page.locator('[data-id=savanna]').click()
  await page.getByRole('radio', { name: 'Cheetah only' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 10000 })
  const snapshot = () => page.locator('#arena').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const path = await snapshot()
  await page.locator('#open-dissection').click()
  await page.getByRole('button', { name: 'Locate long hind legs' }).click()
  await page.getByRole('button', { name: 'Compare terrains for Cheetah' }).focus()
  await page.keyboard.press('Enter')
  const dialog = page.locator('#dissection'),
    rows = dialog.locator('.race-row')
  await expect(dialog.locator('.race-focus')).toContainText('Cheetah · Long hind legs')
  await expect(rows).toHaveCount(3)
  await expect(dialog.locator('#race-trait')).toHaveValue('120')
  await expect(rows.nth(0)).toContainText('3.43 s')
  await expect(rows.nth(1)).toContainText('46.23 m')
  await expect(rows.nth(2)).toContainText('3.74 s')
  await expect(dialog.locator('#race-summary')).toContainText(
    'Uphill trail changed from a miss to a success',
  )
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-compare.png') })
  await rows.nth(1).press('Enter')
  await expect(page.locator('#play-race')).toHaveText('Pause')
  await page.keyboard.press('Space')
  await expect(page.locator('#play-race')).toHaveText('Resume')
  await expect(page.locator('#race-explanation')).toContainText('1.77 m short')
  await page.locator('#play-race').click()
  await expect(page.locator('#play-race')).toHaveText('Replay race', { timeout: 7500 })
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-compare-sand.png') })
  await page.locator('#race-trait').press('ArrowRight')
  await expect(rows.nth(1)).toContainText('47.78 m')
  await page.keyboard.press('ArrowRight')
  await expect(rows.nth(1)).toContainText('3.94 s')
  await expect(page.locator('#race-summary')).toContainText('3 of 3')
  await page.locator('#race-reset').click()
  await expect(page.locator('#race-trait')).toHaveValue('100')
  await page.locator('#back-anatomy').click()
  await expect(page.getByRole('button', { name: 'Compare terrains for Cheetah' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Locate long hind legs' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.locator('[data-subject=second]').click()
  await page.locator('#trait-percent').press('End')
  await page.locator('.second .compare-terrain').click()
  await expect(page.locator('#race-trait')).toHaveValue('150')
  await page.locator('[data-race="2"]').click()
  await page.keyboard.press('Escape')
  expect(await snapshot()).toEqual(path)
  await expect(page.locator('#terrain')).toHaveValue('0')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await expect(page.locator('#progress-count')).toHaveText('1/6')
  expect(errors).toEqual([])
})

test('narrow terrain races respect the last run and fit the screen', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  await page.locator('#target').fill('4')
  await page.locator('#terrain').selectOption('2')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 8000 })
  await page.locator('#target').press('End')
  await page.locator('#open-dissection').click()
  await page.locator('.first .compare-terrain').click()
  const dialog = page.locator('#dissection')
  await expect(dialog.locator('.terrain-title')).toContainText('target at 4 m')
  await expect(dialog.locator('[data-race="2"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.locator('.race-watch h4')).toContainText('184.8 cm²')
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-compare-mobile.png') })
  await page.locator('#race-trait').press('End')
  await expect(dialog.locator('#race-summary')).toContainText(
    'Level forest changed from a success to a miss',
  )
  await expect(dialog.locator('#race-summary')).toContainText(
    'Low hollow changed from a miss to a success',
  )
  await dialog.locator('[data-race="0"]').click()
  await expect(dialog.locator('#race-explanation')).toContainText('above the target zone')
  await expect(dialog.locator('.race-watch canvas')).toBeInViewport()
  await dialog.screenshot({ path: join(tmpdir(), 'hypo-compare-flight.png') })
  expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#target')).toHaveValue('12')
  expect(errors).toEqual([])
})
