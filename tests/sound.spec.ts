import { test, expect, type Page } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

// Observe real Web Audio playback without substituting a fake context or speaker.
async function measurePops(page: Page) {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (!this.buffer) return
      const root = document.documentElement
      const samples = this.buffer.getChannelData(0)
      const peak = samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
      root.dataset.pops = String(Number(root.dataset.pops ?? 0) + 1)
      root.dataset.sound = JSON.stringify({
        state: this.context.state,
        peak,
        duration: this.buffer.duration / this.playbackRate.value,
      })
    }
  })
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  return async (count: number) =>
    expect
      .poll(() => page.evaluate(() => Number(document.documentElement.dataset.pops ?? 0)))
      .toBe(count)
}

test('one short pop per control activation, including keyboard actions and a slider drag', async ({
  page,
}) => {
  const pops = await measurePops(page)
  const toggle = page.getByRole('button', { name: 'Sound effects' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(toggle.locator('svg:visible')).toHaveCount(1)
  await page.locator('#open-guide').hover()
  await pops(0)
  await page.locator('#open-guide').press('Enter')
  await pops(1)
  const sound = await page.evaluate(() => JSON.parse(document.documentElement.dataset.sound!))
  expect(sound.state).toBe('running')
  expect(sound.peak).toBeGreaterThan(0.08)
  expect(sound.peak).toBeLessThan(0.25)
  expect(sound.duration).toBeGreaterThan(0.05)
  expect(sound.duration).toBeLessThan(0.1)
  await page.keyboard.press('Escape')
  await pops(2)
  await page.locator('.choice span').first().click()
  await pops(3)
  await page.locator('#terrain').selectOption('1')
  await pops(4)
  await page.locator('.switch-row').click()
  await pops(5)
  const slider = page.locator('#target')
  await slider.scrollIntoViewIfNeeded()
  const rect = (await slider.boundingBox())!
  const y = rect.y + rect.height / 2
  await page.mouse.move(rect.x + rect.width * 0.3, y)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.65, y, { steps: 12 })
  await pops(5)
  await page.mouse.up()
  await pops(6)
  await slider.focus()
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  await pops(7)
  await page.locator('#open-dissection').click()
  await page.locator('[data-layer=Muscles]').click()
  await pops(9)
})

test('mute persists across reloads and unmuting previews the pop', async ({ page }) => {
  const pops = await measurePops(page)
  const toggle = page.locator('#sound-toggle')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(toggle.locator('svg:visible')).toHaveCount(1)
  await page.locator('#advanced summary').click()
  await pops(0)
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.locator('[data-id=savanna]').click()
  await page.locator('#firstAge').selectOption('juvenile')
  await pops(0)
  await toggle.press('Space')
  await pops(1)
  await page.locator('#firstAge').selectOption('adult')
  await pops(2)
  for (const width of [1440, 880, 761, 360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(toggle).toBeInViewport()
    await page
      .locator('.topbar')
      .screenshot({ path: join(tmpdir(), 'hypobio-sound-' + width + '.png') })
    expect(
      await page.locator('.topbar').evaluate((bar) => bar.scrollWidth <= bar.clientWidth),
    ).toBe(true)
  }
})

test('a browser without audio can still use every game control', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await page.goto('/')
  await expect(page.locator('#run-help')).toContainText('Choose a prediction')
  await expect(page.locator('#sound-toggle')).toBeHidden()
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await expect(page.locator('#run')).toBeEnabled()
  await page.locator('#open-dissection').click()
  await expect(page.locator('#dissection')).toBeVisible()
})

test('only a new correct prediction gets a quiet chime and a local confetti burst', async ({
  page,
}) => {
  const sounds = await measurePops(page)
  const badge = page.locator('#prediction-win')
  const burst = badge.locator('.confetti')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(badge).toBeHidden()
  await expect(burst).toHaveCount(1)
  await expect(badge).toBeInViewport()
  await expect(page.locator('#announce')).toContainText('Correct prediction!')
  await sounds(3)
  const chime = await page.evaluate(() => JSON.parse(document.documentElement.dataset.sound!))
  expect(chime.duration).toBeCloseTo(0.32, 2)
  expect(chime.peak).toBeGreaterThan(0.03)
  expect(chime.peak).toBeLessThan(0.085)
  await page.locator('.habitat').screenshot({ path: join(tmpdir(), 'hypobio-confetti.png') })
  await expect(burst).toHaveCount(0, { timeout: 1700 })
  await expect(badge).toBeVisible()
  await page.locator('#replay').click()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 15000 })
  await sounds(4)
  await expect(burst).toHaveCount(0)
  await page.reload()
  await expect(badge).toBeVisible()
  await expect(burst).toHaveCount(0)
  await sounds(0)
  await page.getByRole('radio', { name: 'Bat only' }).check()
  await expect(badge).toBeHidden()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete')
  await expect(badge).toBeHidden()
  await expect(burst).toHaveCount(0)
  await sounds(2)
})

test('muting keeps the confetti, and reduced motion keeps only the feedback and sound', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const sounds = await measurePops(page)
  await page.locator('#sound-toggle').click()
  await page.locator('#target').press('Home')
  await page.getByRole('radio', { name: 'Neither animal' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#prediction-win .confetti')).toHaveCount(1)
  await expect(page.locator('#prediction-win')).toBeInViewport()
  await page.locator('.habitat').screenshot({ path: join(tmpdir(), 'hypobio-confetti-mobile.png') })
  await sounds(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#sound-toggle').click()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete')
  await expect(page.locator('#prediction-win')).toBeVisible()
  await expect(page.locator('.confetti')).toHaveCount(0)
  await sounds(3)
})
