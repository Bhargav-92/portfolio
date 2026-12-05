export type Point = { x: number; y: number }
export type Box = Point & { width: number; height: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]
export class Navigation {
  private step = 8
  private columns: number
  private rows: number
  private cells: Uint8Array
  constructor(
    readonly width: number,
    readonly height: number,
    readonly solids: Box[],
  ) {
    this.columns = Math.floor(width / this.step)
    this.rows = Math.floor(height / this.step)
    this.cells = Uint8Array.from({ length: this.columns * this.rows }, (_, i) =>
      Number(this.free(this.point(i))),
    )
  }
  free(p: Point) {
    return (
      p.x >= 5 &&
      p.y >= 5 &&
      p.x < this.width - 5 &&
      p.y < this.height - 5 &&
      !this.solids.some(
        (r) =>
          p.x >= r.x - 4 && p.x <= r.x + r.width + 4 && p.y >= r.y - 3 && p.y <= r.y + r.height + 3,
      )
    )
  }
  private point(i: number): Point {
    return {
      x: ((i % this.columns) + 0.5) * this.step,
      y: (Math.floor(i / this.columns) + 0.5) * this.step,
    }
  }
  clear(a: Point, b: Point) {
    const n = Math.max(1, Math.ceil(distance(a, b) / 3))
    for (let i = 1; i <= n; i++)
      if (!this.free({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }))
        return false
    return true
  }
  move(from: Point, dx: number, dy: number) {
    const px = { x: from.x + dx, y: from.y }
    const x = this.clear(from, px) ? px.x : from.x
    const py = { x, y: from.y + dy }
    return this.clear({ x, y: from.y }, py) ? py : { x, y: from.y }
  }
  private nearest(p: Point, visible: boolean) {
    let best = -1,
      score = Infinity
    for (let i = 0; i < this.cells.length; i++) {
      if (!this.cells[i]) continue
      const cell = this.point(i),
        d = (cell.x - p.x) ** 2 + (cell.y - p.y) ** 2
      if (d < score && (!visible || this.clear(p, cell))) {
        best = i
        score = d
      }
    }
    return best
  }
  route(start: Point, end: Point): Point[] {
    if (this.free(end) && this.clear(start, end)) return [end]
    const a = this.nearest(start, true),
      b = this.nearest(end, this.free(end))
    if (a < 0 || b < 0) return []
    const previous = new Int32Array(this.cells.length).fill(-1),
      queue = [a]
    previous[a] = a
    for (let head = 0; head < queue.length && previous[b] < 0; head++) {
      const current = queue[head],
        col = current % this.columns,
        row = Math.floor(current / this.columns)
      for (const [dx, dy] of steps) {
        const x = col + dx,
          y = row + dy,
          i = y * this.columns + x
        if (
          x < 0 ||
          y < 0 ||
          x >= this.columns ||
          y >= this.rows ||
          !this.cells[i] ||
          previous[i] >= 0
        )
          continue
        if (
          dx &&
          dy &&
          (!this.cells[row * this.columns + x] || !this.cells[y * this.columns + col])
        )
          continue
        previous[i] = current
        queue.push(i)
      }
    }
    if (previous[b] < 0) return []
    const reverse: Point[] = []
    for (let i = b; i !== a; i = previous[i]) reverse.push(this.point(i))
    reverse.push(this.point(a))
    const path = reverse.reverse()
    if (this.free(end) && this.clear(path[path.length - 1], end)) path.push(end)
    const result: Point[] = []
    let anchor = start
    for (let i = 0; i < path.length; i++) {
      if (i + 1 < path.length && this.clear(anchor, path[i + 1])) continue
      if (!this.clear(anchor, path[i])) return []
      anchor = path[i]
      result.push(anchor)
    }
    return result
  }
}
export function advance(from: Point, route: Point[], speed: number, dt: number): Point {
  let remaining = speed * dt,
    current = from
  while (route.length && remaining > 0) {
    const next = route[0],
      d = distance(next, current)
    if (d > remaining)
      return {
        x: current.x + ((next.x - current.x) * remaining) / d,
        y: current.y + ((next.y - current.y) * remaining) / d,
      }
    current = route.shift()!
    remaining -= d
  }
  return current
}
