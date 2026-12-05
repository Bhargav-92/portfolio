import type { Point } from './navigation'
export type GameHandle = {
  pause(value: boolean): void
  night(value: boolean): void
  stick(x: number, y: number): void
  interact(): void
  visit(id: string): void
  destroy(): void
}
export type Callbacks = {
  progress(n: number): void
  ready(): void
  nearby(id: string): void
  open(id: string): void
  error(): void
}
export function readPosition(): Point | null {
  try {
    const p = JSON.parse(sessionStorage.getItem('mohalla-position') ?? 'null')
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null
  } catch {
    return null
  }
}
export function savePosition(p: Point) {
  try {
    sessionStorage.setItem('mohalla-position', JSON.stringify({ x: p.x, y: p.y }))
  } catch {}
}
