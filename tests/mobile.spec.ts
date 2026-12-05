import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
test('mobile touch exploration, joystick, building entrance and contact form', async ({ page }) => {
  await page.goto('/')
  const guide = page.getByRole('button', { name: 'Village guide' })
  await expect(guide).toBeEnabled()
  mkdirSync('test-results/views', { recursive: true })
  await page.screenshot({ path: 'test-results/views/village-mobile.png' })
  const current = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event('blur'))
      return JSON.parse(sessionStorage.getItem('mohalla-position') ?? 'null') as {
        x: number
        y: number
      }
    })
  const start = await current(),
    joy = await page.getByRole('group', { name: 'Movement joystick' }).boundingBox()
  expect(joy).toBeTruthy()
  const cx = joy!.x + joy!.width / 2,
    cy = joy!.y + joy!.height / 2
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: cx, y: cy }],
  })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: cx + 20, y: cy }],
  })
  await page.waitForTimeout(400)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const walked = await current()
  expect(walked.x).toBeGreaterThan(start.x + 4)
  const canvas = await page.locator('canvas').boundingBox()
  await page.touchscreen.tap(canvas!.x + canvas!.width * 0.72, canvas!.y + canvas!.height * 0.72)
  await page.waitForTimeout(450)
  const moved = await current()
  expect(moved.x).toBeGreaterThan(walked.x + 3)
  const conversation = page.getByRole('dialog')
  if (await conversation.isVisible())
    await conversation.getByRole('button', { name: 'Close dialogue' }).tap()
  await guide.tap()
  await page
    .locator('#guide')
    .getByRole('button', { name: /Village Post Office/ })
    .tap()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Village Post Office')
  await dialog.getByRole('button', { name: 'Open email draft' }).tap()
  expect(await dialog.locator('input:invalid').count()).toBe(2)
  await page.screenshot({ path: 'test-results/views/mobile-post-office.png' })
  await dialog.getByRole('button', { name: 'Close dialogue' }).tap()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})
