import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { Navigation, advance, distance, type Box } from '../features/village/engine/navigation'
import { eligible } from '../features/github/config'
import { collectPublicPages } from '../features/github/pagination'
import type { Repository } from '../features/github/schemas'
const map = JSON.parse(readFileSync('public/assets/village/mohalla.tmj', 'utf8'))
type ObjectLayer = { name: string; objects: (Box & { name: string })[] }
const objects = (name: string): ObjectLayer['objects'] =>
  map.layers.find((l: ObjectLayer) => l.name === name).objects
const nav = new Navigation(
  map.width * map.tilewidth,
  map.height * map.tileheight,
  objects('Collision'),
)
test('catalogue follows pagination, deduplicates updates and sorts every page', async () => {
  const requests: number[] = []
  const row = (name: string, updated_at: string) => ({ name, updated_at }) as Repository
  const rows = await collectPublicPages(async (page) => {
    requests.push(page)
    return page === 1
      ? { rows: [row('first', '2025'), row('second', '2023')], next: true }
      : { rows: [row('second', '2026'), row('third', '2024')], next: false }
  })
  expect(requests).toEqual([1, 2])
  expect(rows.map((r) => r.name)).toEqual(['second', 'first', 'third'])
})
test('every building and villager is reachable on continuous collision-free paths', () => {
  const spawn = { x: 550, y: 421 }
  for (const target of [
    ...objects('Entrances'),
    ...objects('Villagers').map((p) => ({ ...p, y: p.y + 9 })),
  ]) {
    const route = nav.route(spawn, target)
    expect(route.length, target.name).toBeGreaterThan(0)
    let position = spawn
    while (route.length) {
      position = advance(position, route, 103, 0.05)
      expect(nav.free(position), target.name).toBeTruthy()
    }
    expect(distance(position, target), target.name).toBeLessThan(14)
  }
})
test('solid footprints and map edges block movement', () => {
  for (const box of objects('Collision'))
    expect(nav.free({ x: box.x + box.width / 2, y: box.y + box.height / 2 })).toBeFalsy()
  const point = { x: 548, y: 394 },
    end = nav.move(point, 0, -100)
  expect(nav.free(end)).toBeTruthy()
  expect(end.y).toBe(point.y)
  expect(nav.free({ x: -1, y: 4 })).toBeFalsy()
})
test('portfolio exclusion and project endpoints', async ({ request }) => {
  expect(eligible('my-portfolio', [])).toBeFalsy()
  expect(eligible('website', ['personal-portfolio'])).toBeFalsy()
  const response = await request.get('/api/projects')
  expect(response.ok()).toBeTruthy()
  const list = (await response.json()).repositories as {
    name: string
    private: boolean
    updated_at: string
  }[]
  expect(list.length).toBeGreaterThan(0)
  expect(list.every((r) => !r.private && eligible(r.name, []))).toBeTruthy()
  expect(list.map((r) => r.updated_at)).toEqual(
    list
      .map((r) => r.updated_at)
      .sort()
      .reverse(),
  )
  const detail = await request.get('/api/projects/' + encodeURIComponent(list[0].name))
  expect(detail.ok()).toBeTruthy()
  expect((await detail.json()).languages).toBeInstanceOf(Array)
  expect((await request.get('/api/projects/portfolio')).status()).toBe(404)
  expect((await request.get('/bhargav-thakar-resume.pdf')).headers()['content-type']).toContain(
    'pdf',
  )
})
