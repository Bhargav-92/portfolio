import type Phaser from 'phaser'
import { advance, distance, Navigation, type Point } from './navigation'

export class PlayerController {
  point: Point
  private direction = 0
  private route: Point[] = []
  private keys = new Set<string>()
  private axis = { x: 0, y: 0 }
  private elapsed = 0
  private goal = ''
  constructor(
    private nav: Navigation,
    private sprite: Phaser.GameObjects.Image,
    point: Point,
  ) {
    this.point = point
  }
  key(key: string, down: boolean) {
    if (down) this.keys.add(key)
    else this.keys.delete(key)
  }
  stick(x: number, y: number) {
    this.axis = { x, y }
  }
  stop() {
    this.keys.clear()
    this.axis = { x: 0, y: 0 }
    this.route = []
    this.goal = ''
  }
  visit(p: Point, id = '') {
    this.route = this.nav.route(this.point, p)
    this.goal = this.route.length ? id : ''
  }
  tick(dt: number, reduced: boolean) {
    const pressed = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
    const x = pressed('d', 'arrowright') - pressed('a', 'arrowleft') + this.axis.x
    const y = pressed('s', 'arrowdown') - pressed('w', 'arrowup') + this.axis.y
    const old = this.point,
      magnitude = Math.hypot(x, y)
    if (magnitude > 0.1) {
      this.route = []
      this.goal = ''
      this.point = this.nav.move(
        old,
        (x / Math.max(1, magnitude)) * 90 * dt,
        (y / Math.max(1, magnitude)) * 90 * dt,
      )
    } else this.point = advance(old, this.route, 103, dt)
    const dx = this.point.x - old.x,
      dy = this.point.y - old.y,
      walking = distance(old, this.point) > 0.01
    if (walking) this.direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
    this.elapsed += dt
    const frame = this.direction * 4 + (walking ? Math.floor(this.elapsed * 8) % 4 : 0)
    this.sprite
      .setFrame('walk-' + frame)
      .setPosition(this.point.x, this.point.y)
      .setDepth(this.point.y)
      .setScale(1, walking || reduced ? 1 : 1 + 0.014 * Math.sin(this.elapsed * 2.6))
    if (!this.route.length && this.goal) {
      const id = this.goal
      this.goal = ''
      return id
    }
    return ''
  }
}

const schedules: Record<string, Point[]> = {
  artisan: [
    { x: 274, y: 345 },
    { x: 322, y: 380 },
    { x: 248, y: 451 },
  ],
  gardener: [
    { x: 785, y: 293 },
    { x: 748, y: 320 },
    { x: 826, y: 250 },
  ],
  photographer: [
    { x: 369, y: 509 },
    { x: 396, y: 547 },
    { x: 346, y: 525 },
  ],
  neighbor: [
    { x: 689, y: 431 },
    { x: 660, y: 412 },
    { x: 689, y: 431 },
  ],
}
export class NPCController {
  point: Point
  private path: Point[] = []
  private index = 0
  private countdown = 2 + Math.random() * 4
  private phase = Math.random() * 6
  constructor(
    readonly id: string,
    point: Point,
    private nav: Navigation,
    readonly sprite: Phaser.GameObjects.Image,
  ) {
    this.point = point
  }
  tick(dt: number, reduced: boolean, player: Point) {
    this.phase += dt
    const patrol = schedules[this.id],
      chatting = distance(this.point, player) < 40
    if (patrol && !chatting && !reduced) {
      this.countdown -= dt
      if (!this.path.length && this.countdown <= 0) {
        this.index =
          this.id === 'gardener'
            ? Math.floor(Math.random() * patrol.length)
            : (this.index + 1) % patrol.length
        this.path = this.nav.route(this.point, patrol[this.index])
        this.countdown = 3 + Math.random() * 5
      }
      this.point = advance(this.point, this.path, 16, dt)
    }
    const walking = !chatting && this.path.length > 0 && !reduced
    const bob = reduced
      ? 0
      : walking
        ? Math.sin(this.phase * 12) * 1.2
        : Math.sin(this.phase * (chatting ? 3 : 1.8)) * 0.45
    this.sprite
      .setPosition(this.point.x, this.point.y + bob)
      .setDepth(this.point.y)
      .setAngle(walking ? Math.sin(this.phase * 9) * 2 : 0)
  }
}
