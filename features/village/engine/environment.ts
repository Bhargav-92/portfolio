import type Phaser from 'phaser'
import type { Point } from './navigation'

export class Environment {
  private paint: Phaser.GameObjects.Graphics
  private glow: Phaser.GameObjects.Graphics
  private wash: Phaser.GameObjects.Rectangle
  private evening = false
  private time = 0
  constructor(
    scene: Phaser.Scene,
    private lamps: Point[],
    private windows: Point[],
    width: number,
    height: number,
  ) {
    this.paint = scene.add.graphics().setDepth(1600)
    this.wash = scene.add
      .rectangle(0, 0, width, height, 0x102555, 0.65)
      .setOrigin(0)
      .setDepth(1800)
      .setVisible(false)
    this.glow = scene.add.graphics().setDepth(1850)
  }
  night(value: boolean) {
    this.evening = value
    this.wash.setVisible(value)
  }
  tick(dt: number, reduced: boolean) {
    if (!reduced) this.time += dt
    const t = this.time,
      g = this.paint
    g.clear()
    for (let i = 0; i < 3; i++) {
      const h = (t * 8 + i * 7) % 24,
        x = 548 + Math.sin(h / 4 + i) * 2
      g.lineStyle(1, 0xfff4dd, 0.7 - h / 42)
        .beginPath()
        .moveTo(x, 330 - h)
        .lineTo(x + 2, 327 - h)
        .lineTo(x + 1, 325 - h)
        .strokePath()
    }
    for (let i = 0; i < 6; i++) {
      const x = 283 + ((i * 23) % 72),
        y = 557 + ((i * 11) % 31)
      g.lineStyle(1, 0xc3efe0, 0.5)
        .beginPath()
        .moveTo(x, y)
        .lineTo(x + 3 + Math.sin(t * 2 + i) * 2, y)
        .strokePath()
    }
    if (!this.evening) {
      for (let i = 0; i < 4; i++) {
        const x = ((t * (9 + i) + 95 + i * 312) % 1140) - 10,
          y = 65 + Math.sin(t * 0.35 + i) * 14 + i * 33
        const wing = Math.sin(t * 6 + i) > 0 ? -2 : 1
        g.lineStyle(1.4, 0x4f5140, 0.85)
          .beginPath()
          .moveTo(x - 4, y + wing)
          .lineTo(x, y + 1)
          .lineTo(x + 4, y + wing)
          .strokePath()
      }
      for (let i = 0; i < 6; i++) {
        const x = 250 + i * 117 + 8 * Math.sin(t + i),
          y = 415 + (i % 3) * 57 + 4 * Math.cos(t * 1.4 + i)
        g.fillStyle(i % 2 ? 0xe99045 : 0xf7e2a7).fillRect(x, y, Math.sin(t * 7) > 0 ? 3 : 1, 2)
      }
    }
    const light = this.glow
    light.clear()
    if (!this.evening) return
    for (const p of [...this.lamps, ...this.windows]) {
      for (const [r, a] of [
        [15, 0.055],
        [9, 0.1],
        [5, 0.19],
        [2, 0.88],
      ])
        light.fillStyle(0xffbd55, a).fillCircle(p.x, p.y, r)
    }
    for (let i = 0; i < 22; i++) {
      const x = 45 + ((i * 139) % 1020) + Math.sin(t * 0.6 + i) * 4,
        y = 180 + ((i * 31) % 426) + Math.cos(t * 0.8 + i) * 3
      light.fillStyle(0xffea83, 0.45 + 0.4 * Math.sin(t + i)).fillRect(x, y, 2, 2)
    }
  }
}
