import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const picture = (name: string) => join(tmpdir(), 'hypobio-theme-' + name + '.png')

test('the palette changes in place, works by keyboard and survives reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  await expect(page.locator('.tagline')).toHaveText('Remix nature. Test the limits.')
  await expect(page.locator('#advanced summary')).toHaveText('Advanced controls')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  const toggle = page.getByRole('button', { name: 'Color palette' })
  const menu = page.getByRole('radiogroup', { name: 'Color palette' })
  await toggle.press('Enter')
  await expect(menu.getByRole('radio')).toHaveCount(4)
  await expect(menu.getByRole('radio', { name: 'Green & black' })).toBeFocused()
  const colors = new Set<string>()
  for (const key of ['forest', 'blue', 'pink', 'teal']) {
    if (key !== 'forest') await page.keyboard.press('ArrowDown')
    await expect(menu.locator(':checked')).toHaveValue(key)
    await expect(page.locator('html')).toHaveAttribute('data-palette', key)
    colors.add(await page.locator('#run').evaluate((el) => getComputedStyle(el).backgroundColor))
    await page.screenshot({ path: picture(key), fullPage: true })
  }
  expect(colors.size).toBe(4)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(toggle).toBeFocused()
  await expect(page.getByRole('radio', { name: 'Both animals' })).toBeChecked()
  await page.reload()
  await toggle.click()
  await expect(menu.getByRole('radio', { name: 'Teal & orange' })).toBeChecked()
  await menu.getByRole('radio', { name: 'Pink & white' }).check()
  await page.locator('.intro h1').click()
  await expect(menu).toBeHidden()
  await page.getByRole('button', { name: 'Animal anatomy' }).click()
  await page.locator('#dissection').screenshot({ path: picture('bones') })
})

test('the color choices and sound button fit on narrow screens', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  await page.evaluate(() => document.fonts.ready)
  const toggle = page.locator('#palette-toggle')
  for (const width of [921, 761, 491, 411, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 780 })
    await toggle.click()
    await expect(page.locator('#palette-menu')).toBeInViewport({ ratio: 1 })
    const sound = (await page.locator('#sound-toggle').boundingBox())!
    const palette = (await toggle.boundingBox())!
    expect(Math.abs(palette.y - sound.y)).toBeLessThan(2)
    expect(palette.x).toBeGreaterThanOrEqual(sound.x + sound.width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page
      .locator('#palette-menu input')
      .nth(width % 4)
      .check()
    await page.screenshot({ path: picture('phone-' + width) })
    await toggle.click()
    await expect(page.locator('#palette-menu')).toBeHidden()
  }
})

test('the two anatomy numbers pulse in order on each layer and honor reduced motion', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Animal anatomy' }).click()
  await expect(page.locator('#dissection .lucide-bone')).toBeVisible()
  await expect(page.locator('.second .an-pin').first()).toBeVisible()
  const pins = page.locator('.an-pin > span')
  const timings = () =>
    pins.evaluateAll((numbers) =>
      numbers.flatMap((number) =>
        number.getAnimations().map((animation) => animation.effect!.getTiming().delay),
      ),
    )
  for (const layer of ['Outside', 'Muscles', 'Bones']) {
    await page.locator('[data-layer=' + layer + ']').press('Space')
    expect(await timings()).toEqual([0, 190, 0, 190])
  }
  await pins.last().locator('..').press('Enter')
  await expect(page.locator('.second .an-pin').last()).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#open-dissection').click()
  await page.locator('[data-layer=Muscles]').click()
  await expect(pins).toHaveCount(4)
  expect(await timings()).toEqual([])
})
