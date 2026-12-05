import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdirSync } from 'node:fs'
import { buildings } from '../features/portfolio/places'
const output = 'test-results/views'
async function clickFromSpawn(page: Page, x: number, y: number) {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Village guide' })).toBeEnabled()
  const canvas = page.locator('canvas'),
    b = (await canvas.boundingBox())!
  const zoom = Math.max(b.width / 1120, b.height / 672, 1)
  const clamp = (v: number, max: number) => Math.max(0, Math.min(v, max))
  const left = clamp(550 - b.width / (2 * zoom), 1120 - b.width / zoom)
  const top = clamp(421 - 75 - b.height / (2 * zoom), 672 - b.height / zoom)
  await canvas.click({ position: { x: (x - left) * zoom, y: (y - top) * zoom } })
}
for (const [name, x, y, url] of [
  ['GitHub', 656, 371, 'https://github.com/Bhargav-92'],
  ['LinkedIn', 626, 416, 'https://www.linkedin.com/in/bhargav-thakar-378700220'],
  ['X / Twitter', 452, 399, 'https://twitter.com/tkrbhargav'],
] as const) {
  test('clicking the ' + name + ' villager walks to the verified social link', async ({ page }) => {
    await clickFromSpawn(page, x, y)
    await expect(
      page.getByRole('dialog').getByRole('link', { name: 'Visit ' + name }),
    ).toHaveAttribute('href', url)
  })
}
test('clicking a building opens its section and supports GitHub error recovery', async ({
  page,
}) => {
  let attempts = 0
  await page.route('**/api/projects', (route) => {
    attempts++
    return route.fulfill(
      attempts === 1
        ? { status: 429, json: { message: 'GitHub request limit reached.' } }
        : { status: 200, json: { repositories: [], stale: false, fetchedAt: Date.now() } },
    )
  })
  await clickFromSpawn(page, 855, 158)
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Innovation Workshop' })).toBeVisible()
  await expect(dialog.getByRole('alert')).toContainText('limit')
  await dialog.getByRole('button', { name: 'Try again' }).click()
  await expect(dialog).toContainText('No eligible public repositories are available.')
})
async function position(page: Page) {
  return page.evaluate(() => {
    window.dispatchEvent(new Event('blur'))
    return JSON.parse(sessionStorage.getItem('mohalla-position') ?? 'null') as {
      x: number
      y: number
    }
  })
}
test('desktop exploration, settings, six destinations and position restoration', async ({
  page,
}) => {
  test.setTimeout(130000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const guide = page.getByRole('button', { name: 'Village guide' })
  await expect(guide).toBeEnabled()
  await expect(page.getByRole('button', { name: /E Chai Pe Charcha Chowk/ })).toBeVisible()
  mkdirSync(output, { recursive: true })
  await page.screenshot({ path: output + '/village-desktop.png' })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog')).toContainText('Kem cho')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.keyboard.press('Escape')
  const old = await position(page)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(360)
  await page.keyboard.up('ArrowRight')
  expect((await position(page)).x).toBeGreaterThan(old.x + 5)
  await page.getByRole('button', { name: 'Switch to night' }).click()
  await page.screenshot({ path: output + '/village-night.png' })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Switch to day' })).toBeVisible()
  await expect(guide).toBeEnabled()
  await page.getByRole('button', { name: 'Switch to day' }).click()
  await page.getByRole('button', { name: 'Enable sound' }).click()
  await expect(page.getByRole('button', { name: 'Mute sound' })).toBeVisible()
  for (const [id, [name]] of Object.entries(buildings)) {
    await guide.click()
    await page
      .locator('#guide')
      .getByRole('button', { name: new RegExp('^' + name) })
      .click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible({ timeout: 25000 })
    if (id === 'projects') await expect(dialog.locator('.project').first()).toBeVisible()
    if (id === 'contact') expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    const before = await position(page)
    await page.keyboard.down('w')
    await page.waitForTimeout(150)
    await page.keyboard.up('w')
    expect(await position(page)).toEqual(before)
    await page.keyboard.press('Escape')
  }
  const previous = await position(page)
  await page.getByRole('link', { name: 'Quick Portfolio', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bhargav Thakar', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Return to village' }).click()
  await expect(guide).toBeEnabled()
  expect(await position(page)).toEqual(previous)
  expect(errors).toEqual([])
})
test('quick portfolio serves HTML, searchable projects, safe README and résumé', async ({
  page,
  request,
}) => {
  await page.goto('/portfolio')
  await expect(page.getByRole('heading', { name: 'Bhargav Thakar', exact: true })).toBeVisible()
  const search = page.getByRole('textbox', { name: 'Search projects' })
  await search.fill('improbable-no-match')
  await expect(page.getByText('No projects match these filters.')).toBeVisible()
  await search.fill('')
  await page.getByRole('combobox', { name: 'Sort projects' }).selectOption('name')
  await page.getByRole('button', { name: 'README & details' }).first().click()
  await expect(page.locator('.readme').first()).toBeVisible()
  await page.getByRole('combobox', { name: 'Primary language' }).selectOption({ index: 1 })
  await expect(page.locator('.project').first()).toBeVisible()
  expect(await page.locator('canvas').count()).toBe(0)
  expect(await (await request.get('/portfolio')).text()).toContain('Auranics Solution')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})
