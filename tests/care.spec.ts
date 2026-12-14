import { test, expect } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { initialSettings } from '../src/settings'

const picture = (name: string) => join(tmpdir(), 'hypobio-care-' + name + '.png')
test('a miss offers optional care, and a visit does not change the recorded experiment', async ({
  page,
}) => {
  test.setTimeout(50000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const invite = page.locator('#open-care')
  await expect(invite).toBeHidden()
  await page.getByRole('radio', { name: 'Neither animal' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await expect(invite).toBeHidden()
  await page.locator('#target').press('End')
  await page.getByRole('radio', { name: 'Bat only' }).check()
  await page.locator('#run').click()
  await expect(invite).toBeVisible()
  await page.locator('.habitat').screenshot({ path: picture('offer') })
  const journal = () => page.evaluate(() => localStorage.getItem('hypolimits.journal.v1'))
  const record = await journal()
  const snapshot = () => page.locator('#arena').evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const prior = await snapshot()
  await invite.press('Enter')
  await expect(page).toHaveURL(/#forest\/care$/)
  await expect(page.getByRole('heading', { name: 'Animal Care', exact: true })).toBeFocused()
  await expect(page.locator('.care-record')).toContainText('3.75 m')
  await expect(page.locator('.care-tabs')).toBeHidden()
  await expect(page.locator('.care-signs button')).toHaveCount(3)
  await expect(page.locator('.care-options button')).toHaveCount(3)
  await page.screenshot({ path: picture('signs'), fullPage: true })
  await page.locator('.care-signs button').nth(1).press('Enter')
  await expect(page.locator('.care-signs button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.watch-care')).toBeHidden()
  await page.locator('.care-options button').filter({ hasText: 'short rest' }).click()
  await expect(page.locator('.care-feedback')).toContainText('Best fit')
  await page.locator('.care-options button').filter({ hasText: 'injury' }).press('Space')
  await expect(page.locator('.care-feedback')).toContainText('That fits')
  await page.locator('.watch-care').press('Enter')
  const play = page.locator('.care-play')
  await expect(play).toHaveText('Pause')
  await expect
    .poll(() =>
      page.locator('.care-transport progress').evaluate((e: HTMLProgressElement) => e.value),
    )
    .toBeGreaterThan(0.32)
  await play.press('Space')
  await expect(play).toHaveText('Resume')
  await page.screenshot({ path: picture('call'), fullPage: true })
  await play.click()
  for (const [i, tag] of ['exam', 'quiet', 'review'].entries()) {
    await expect(page.locator('#care-case')).toHaveAttribute('data-scene', tag, { timeout: 6500 })
    await expect
      .poll(() =>
        page.locator('.care-transport progress').evaluate((e: HTMLProgressElement) => e.value),
      )
      .toBeGreaterThan(i + 1.7)
    await page.locator('.care-stage').screenshot({ path: picture(tag) })
  }
  await expect(play).toHaveText('Replay care')
  await play.click()
  await expect(play).toHaveText('Pause')
  await page.getByRole('button', { name: 'Back to experiment' }).click()
  await expect(invite).toBeFocused()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete')
  await expect(page.locator('#trace-key')).toBeVisible()
  expect(await journal()).toBe(record)
  expect(await snapshot()).toEqual(prior)
  await page.goForward()
  await expect(page.locator('#animal-care')).toBeVisible()
  await page.goBack()
  await expect(invite).toBeVisible()
  await page.locator('#target').press('Home')
  await expect(invite).toBeHidden()
  expect(errors).toEqual([])
})

test('both animals, phone layout, saved runs, different cases and reduced motion', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 360, height: 790 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('#target').press('Home')
  await page.getByRole('radio', { name: 'Neither animal' }).check()
  await page.locator('#run').click()
  await page.locator('#open-care').click()
  await page.reload()
  await expect(page.locator('.care-tabs button')).toHaveCount(2)
  await page.locator('.care-tabs button').last().click()
  await expect(page.locator('.care-field h2')).toHaveText('Big brown bat')
  await expect(page.locator('.care-safety')).toContainText('medical help')
  await page.screenshot({ path: picture('phone'), fullPage: true })
  await page.locator('.care-options button').first().click()
  await page.locator('.watch-care').click()
  const play = page.locator('.care-play')
  await expect(play).toHaveText('Next step')
  await play.click()
  await expect(page.locator('#care-case')).toHaveAttribute('data-scene', 'exam')
  await page.screenshot({ path: picture('phone-exam'), fullPage: true })
  await play.click()
  await play.click()
  await expect(play).toHaveText('Replay care')
  await page.locator('.care-other').click()
  await expect(page.locator('.care-signs')).toContainText('Breathing slows')
  await page.locator('.care-tabs button').first().click()
  await page.locator('.care-options button').filter({ hasText: 'Steady' }).click()
  await expect(page.locator('.care-feedback')).toContainText('That fits')
  await page.locator('.watch-care').click()
  await expect(page.locator('#care-case')).toHaveAttribute('data-scene', 'observe')
  await page.setViewportSize({ width: 320, height: 710 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.keyboard.press('Escape')
  await expect(page.locator('#open-care')).toBeVisible()
  expect(errors).toEqual([])
})

test('care can be opened from saved misses across every habitat', async ({ page }) => {
  const ids = ['savanna', 'alpine', 'meadow', 'river', 'outback'] as const
  const records = Object.fromEntries(
    ids.map((id) => {
      const settings = {
        ...initialSettings(id),
        seconds: 1,
        ...(id === 'alpine' ? { distance: 12 } : {}),
      }
      return [
        id,
        { runs: 1, correct: 1, recent: [{ settings, prediction: 'neither', outcome: 'neither' }] },
      ]
    }),
  )
  await page.addInitScript(
    (data) => localStorage.setItem('hypolimits.journal.v1', JSON.stringify(data)),
    records,
  )
  await page.setViewportSize({ width: 320, height: 720 })
  for (const id of ids) {
    await page.goto('/#' + id)
    await page.locator('#open-care').click({ timeout: 4500 })
    await expect(page.locator('.care-tabs button')).toHaveCount(2)
    for (const k of [0, 1]) {
      await page.locator('.care-tabs button').nth(k).click()
      await page.locator('.care-options button').nth(k).click()
      await page.locator('.watch-care').click()
      await expect(page.locator('.care-caption')).not.toBeEmpty()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    }
  }
})
