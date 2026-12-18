import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { initialSettings } from '../src/settings'
import { challenges, challengeIds } from '../src/challenges'
import { dietFacts } from '../src/fieldFacts'

test('Diet and traits follows the current pair without changing an experiment', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  const link = page.getByRole('button', { name: 'Diet and traits' })
  const guide = page.getByRole('dialog', { name: 'Field guide' })
  for (const id of challengeIds) {
    await page.locator(`[data-id="${id}"]`).click()
    const choice = page.getByRole('radio', { name: 'Both animals' })
    await choice.check()
    await expect(guide).toBeHidden()
    await link.press('Enter')
    await expect(guide.getByText('What do they eat in the wild?')).toBeVisible()
    await expect(guide.getByText('Age and body mass', { exact: true })).toBeVisible()
    const { first, second } = challenges[id]
    for (const animal of [first, second]) {
      const diet = dietFacts[animal.id]
      const note = guide.locator('p').filter({ hasText: diet.text })
      await expect(note.getByRole('link')).toHaveAttribute('href', diet.url)
    }
    expect(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(link).toBeFocused()
    await expect(choice).toBeChecked()
  }
  await expect(page.locator('#progress-count')).toHaveText('0/6')
})

test('the career question stays optional and updates after a new run', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  const hint = page.locator('#solo-career')
  const note = page.locator('#professions-dialog')
  await expect(hint).toBeHidden()
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(hint).toBeVisible()
  await expect(note).toBeHidden()
  await hint.press('Enter')
  await expect(note).toContainText('Wildlife biologist')
  await expect(note).toContainText('3.75 m')
  await page.keyboard.press('Escape')
  await expect(hint).toBeFocused()
  await page.locator('#advanced summary').click()
  await page.locator('#mass').fill('1.5')
  await page.getByRole('radio', { name: 'Bat only' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete')
  await expect(note).toBeHidden()
  await hint.press('Space')
  await expect(note).toContainText('3.75 m and 2.00 m')
  await note.getByRole('button', { name: 'B No' }).click()
  await expect(note.locator('.job-feedback')).toContainText('175 cm')
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.locator('[data-id=alpine]').click()
  await expect(hint).toBeHidden()
})

test('Run guides the player to a prediction and keeps it during setup', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/')
  await page.locator('#run').click()
  await expect(page.getByRole('radio', { name: 'Squirrel only' })).toBeFocused()
  const bat = page.getByRole('radio', { name: 'Bat only' })
  await bat.check()
  await page.locator('#target').fill('4.5')
  await page.locator('#terrain').selectOption('1')
  await expect(bat).toBeChecked()
  await page.locator('#run').press('Enter')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await page.locator('#target').fill('5')
  await expect(bat).not.toBeChecked()
})

test('a missing game script shows a reload option instead of inactive controls', async ({ page }) => {
  await page.route('**/src/main.ts*', route => route.abort(), { times: 1 })
  await page.goto('/#alpine')
  await expect(page.locator('#lab')).toBeHidden()
  await expect(page.locator('#retry')).toBeVisible({ timeout: 12000 })
  await page.locator('#retry').click()
  await expect(page).toHaveURL(/\?play=\d+#alpine$/)
  await expect(page.locator('#title')).toHaveText('Ravine leap')
  await expect(page.locator('#startup')).toBeHidden()
})

test('the running jaguar stays visible at desktop and phone sizes and matches the tab icon', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const icon = '/jaguar-run.svg'
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', icon)
  for (const width of [1440, 360, 320]) {
    await page.setViewportSize({ width, height: 780 })
    for (const image of [page.locator('.brand img'), page.locator('footer img')]) {
      await expect(image).toBeVisible()
      await expect(image).toHaveAttribute('src', icon)
      expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
    expect(await page.locator('.topbar').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    )
    await page
      .locator('.topbar')
      .screenshot({ path: join(tmpdir(), 'hypobio-header-' + width + '.png') })
  }
  await page.setViewportSize({ width: 384, height: 384 })
  await page.goto(icon)
  await page.screenshot({ path: join(tmpdir(), 'hypobio-icon.png') })
  await page.setViewportSize({ width: 16, height: 16 })
  await page.screenshot({ path: join(tmpdir(), 'hypobio-favicon.png') })
})

test('HypoBio displays the new name and restores an existing save', async ({ page }) => {
  const settings = initialSettings('forest')
  const recent = [{ settings, prediction: 'both', outcome: 'both' }]
  await page.addInitScript(
    (save) => {
      localStorage.setItem('hypolimits.journal.v1', JSON.stringify(save))
    },
    { forest: { runs: 1, correct: 1, recent } },
  )
  await page.goto('/')
  await expect(page).toHaveTitle('HypoBio · Forest flight')
  await expect(page.getByRole('link', { name: 'HypoBio home' })).toHaveText('HypoBio')
  await expect(page.locator('footer')).toContainText('HypoBio')
  await expect(page.locator('#progress-count')).toHaveText('1/6')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
})

test('keyboard experiment, rerun, comparison, explanation and recorded replay', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Forest flight' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#run-help')).toHaveText('Choose a prediction to launch.')
  await page.screenshot({ path: join(tmpdir(), 'hypobio-desktop.png'), fullPage: true })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Field guide' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Field guide' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('radio', { name: 'Squirrel only' }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Both animals' })).toBeChecked()
  await page.locator('#run').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#squirrel-result')).toContainText('Reached in this simulation')
  await expect(page.locator('#bat-result')).toContainText('Reached in this simulation')
  const before = await page.locator('#arena').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await page.locator('#replay').click()
  await expect(page.locator('#arena-status')).toContainText('¼ speed')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 15000 })
  expect(await page.locator('#arena').evaluate((c: HTMLCanvasElement) => c.toDataURL())).toEqual(
    before,
  )
  await page.locator('#target').focus()
  for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowRight')
  await expect(page.locator('#target-out')).toHaveText('8.00 m')
  await page.getByRole('radio', { name: 'Bat only' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#squirrel-result')).toContainText('Missed in this simulation')
  await expect(page.locator('#bat-result')).toContainText('Reached in this simulation')
  await expect(page.locator('#trace-key')).toBeVisible()
  await page.getByRole('button', { name: 'Why did this happen?' }).click()
  await page.getByRole('radio', { name: 'Target height' }).check()
  await page.getByRole('radio', { name: /at the tree/ }).check()
  await page.locator('#explain-first button').click()
  await expect(page.locator('#coach-content')).toContainText('RULE-BASED EXPLANATION')
  await expect(page.locator('#coach-content')).toContainText('4.25 to 8.00 m')
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})
test('360 px layout, keyboard advanced controls, mass and area, arrows and reset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await expect(page.locator('#run-help')).toHaveText('Choose a prediction to launch.')
  await page.screenshot({ path: join(tmpdir(), 'hypobio-mobile.png'), fullPage: true })
  await page.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#mass')).toBeVisible()
  await page.locator('#size').focus()
  await page.keyboard.press('End')
  await expect(page.locator('#traits')).toContainText('741.6 g · Membrane area 616.0 cm²')
  await page.locator('#mass').focus()
  await page.keyboard.press('End')
  await expect(page.locator('#traits')).toContainText('1483.2 g · Membrane area 616.0 cm²')
  await page.locator('#reset').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#traits')).toContainText('92.7 g · Membrane area 154.0 cm²')
  await page.locator('#forces').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#force-key')).toBeVisible()
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#squirrel-result')).toContainText('Reached in this simulation')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
})

test('play all six challenges, compare individual profiles, and restore progress across reloads', async ({
  page,
}) => {
  test.setTimeout(85000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const ids = ['forest', 'savanna', 'alpine', 'meadow', 'outback', 'river']
  for (const [index, id] of ids.entries()) {
    await page.locator(`[data-id="${id}"]`).click()
    await expect(page.locator('#run-help')).toHaveText('Choose a prediction to launch.')
    await expect(page.locator('#cards img')).toHaveCount(2)
    await expect
      .poll(() =>
        page
          .locator('#cards img')
          .evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0)),
      )
      .toBeTruthy()
    await expect(page.locator('#terrain option')).toHaveCount(3)
    if (id === 'savanna') {
      const before = await page.locator('#first-values').innerText()
      await page.getByLabel('Cheetah body mass').selectOption('female')
      await expect(page.locator('#first-values')).not.toHaveText(before)
      await page.getByLabel('Gazelle age').selectOption('juvenile')
      await expect(page.locator('#second-values')).toContainText('72%')
    }
    if (id === 'meadow') await page.locator('#terrain').selectOption('2')
    await page.locator('#arena').screenshot({ path: join(tmpdir(), 'hypo-' + id + '.png') })
    await page.getByRole('radio', { name: 'Both animals' }).check()
    await page.locator('#run').click()
    await expect(page.locator('#arena-status')).toContainText('Run 1 complete', { timeout: 10000 })
    await expect(page.locator('#progress-count')).toHaveText(index + 1 + '/6')
    await expect(page.locator('.result strong')).toHaveCount(2)
    await expect(page.locator('#fact-source')).toHaveAttribute('href', /^https:/)
    await page.locator('#coach').click()
    await page.locator('#explain-first input').first().check()
    await page.locator('#explain-first button').click()
    await expect(page.locator('#coach-content')).toContainText('RULE-BASED EXPLANATION')
    await page.keyboard.press('Escape')
  }
  await page.locator('#terrain').selectOption('2')
  await page.getByRole('radio', { name: 'Both animals' }).check()
  await page.locator('#run').click()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete', { timeout: 8000 })
  await page.reload()
  await expect(page.locator('#arena-status')).toContainText('Run 2 complete')
  await expect(page.locator('#trace-key')).toBeVisible()
  await expect(page.locator('#terrain')).toHaveValue('2')
  await expect(page.locator('#progress-count')).toHaveText('6/6')
  await page.locator('#open-progress').click()
  await expect(page.locator('#progress-content')).toContainText('7 runs')
  await page.locator('[data-open=savanna]').click()
  await expect(page.getByLabel('Cheetah body mass')).toHaveValue('female')
  await expect(page.getByLabel('Gazelle age')).toHaveValue('juvenile')
  await expect(page.locator('#arena-status')).toContainText('Run 1 complete')
  await expect(page.locator('#trace-key')).toBeHidden()
  await page.locator('#advanced summary').click()
  await page.locator('#reset').click()
  await expect(page.getByLabel('Gazelle age')).toHaveValue('adult')
  await expect(page.getByLabel('Cheetah body mass')).toHaveValue('reference')
  await expect(page.locator('#progress-count')).toHaveText('6/6')
  expect(errors).toEqual([])
})
test('narrow-screen selectors and progress dialog stay on screen for every pair', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  for (const id of ['forest', 'savanna', 'alpine', 'meadow', 'outback', 'river']) {
    await page.locator(`[data-id="${id}"]`).focus()
    await page.keyboard.press('Enter')
    await page.locator('#firstAge').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.locator('#terrain').selectOption('1')
    await page.locator('summary').click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.locator('#open-progress').click()
  await expect(page.getByRole('dialog', { name: 'My progress' })).toBeVisible()
  expect(
    await page.locator('#progress-dialog').evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBe(true)
})
