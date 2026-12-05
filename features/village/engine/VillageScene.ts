import * as Phaser from 'phaser'
import { NPCController, PlayerController } from './actors'
import { placeScenery, paintTerrain } from './scenery'
import { Environment } from './environment'
import { Navigation, distance, type Point } from './navigation'
import { readPosition, savePosition, type Callbacks, type GameHandle } from './bridge'

type Obj = Phaser.Types.Tilemaps.TiledObject
const pos = (o: Obj): Point => ({ x: o.x ?? 0, y: o.y ?? 0 })
const movement = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']
const spawn = { x: 550, y: 421 }
class VillageScene extends Phaser.Scene {
  paused = false
  evening = false
  player?: PlayerController
  private nearest = ''
  private entrances = new Map<string, Point>()
  private npcs: NPCController[] = []
  private environment?: Environment
  private badge?: Phaser.GameObjects.Container
  private shadow?: Phaser.GameObjects.Ellipse
  private foliage: Phaser.GameObjects.Image[] = []
  private signs: Phaser.GameObjects.Container[] = []
  private sleepers: { sprite: Phaser.GameObjects.Image; scale: number }[] = []
  private elapsed = 0
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  constructor(private cb: Callbacks) {
    super('village')
  }
  preload() {
    this.load.on('progress', (n: number) => this.cb.progress(n))
    this.load.once('loaderror', () => this.cb.error())
    this.load.setPath('/assets/village/')
    this.load.atlas('village', 'sprites.png', 'sprites.json')
    this.load.image('terrain', 'terrain.png')
    this.load.tilemapTiledJSON('map', 'mohalla.tmj')
  }
  create() {
    const map = this.make.tilemap({ key: 'map' })
    const tiles = map.addTilesetImage('terrain', 'terrain')
    if (!tiles || !this.textures.exists('village')) {
      this.cb.error()
      return
    }
    paintTerrain(this, map)
    const objects = (key: string) => map.getObjectLayer(key)?.objects ?? []
    const nav = new Navigation(
      map.widthInPixels,
      map.heightInPixels,
      objects('Collision').map((o) => ({ ...pos(o), width: o.width ?? 0, height: o.height ?? 0 })),
    )
    const scenery = placeScenery(this, objects, (id) => this.visit(id))
    this.foliage = scenery.foliage
    this.signs = scenery.signs
    this.sleepers = scenery.sleepers
    for (const o of objects('Entrances')) this.entrances.set(o.name, pos(o))
    for (const o of objects('Villagers')) {
      const p = pos(o),
        sprite = this.add.image(p.x, p.y, 'village', o.name).setOrigin(0.5, 1).setDepth(p.y)
      this.add
        .ellipse(p.x, p.y - 1, 15, 4, 0x57452c, 0.2)
        .setDepth(-1)
        .setName('shadow-' + o.name)
      sprite.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.visit(o.name))
      this.npcs.push(new NPCController(o.name, p, nav, sprite))
    }
    const saved = readPosition(),
      p = saved && nav.free(saved) ? saved : spawn
    const actor = this.add.image(p.x, p.y, 'village', 'walk-0').setOrigin(0.5, 1)
    this.player = new PlayerController(nav, actor, p)
    this.shadow = this.add.ellipse(p.x, p.y, 16, 5, 0x4e3c28, 0.32)
    const plate = this.add.graphics().fillStyle(0x264e3f).fillRoundedRect(-15, -8, 30, 13, 3)
    plate.fillTriangle(-3, 5, 3, 5, 0, 8)
    const label = this.add
      .text(0, -1, 'YOU', {
        fontFamily: '"Press Start 2P",monospace',
        fontSize: '6px',
        resolution: 2,
        color: '#fff5cd',
      })
      .setOrigin(0.5)
    this.badge = this.add.container(p.x, p.y - 45, [plate, label]).setDepth(1950)
    this.environment = new Environment(
      this,
      scenery.lamps,
      scenery.windows,
      map.widthInPixels,
      map.heightInPixels,
    )
    this.applyNight(this.evening)
    const camera = this.cameras.main
    const resize = () => {
      camera.setZoom(
        Math.max(
          this.scale.width / map.widthInPixels,
          this.scale.height / map.heightInPixels,
          this.scale.width < 700 ? 1.32 : 1,
        ),
      )
      camera.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
    }
    resize()
    camera.startFollow(actor, true, 0.1, 0.1, 0, 75)
    camera.centerOn(p.x, p.y - 75)
    this.scale.on('resize', resize)
    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]) => {
        if (!this.paused && !hits.length) {
          const p = camera.getWorldPoint(pointer.x, pointer.y)
          this.player?.visit(p)
        }
      },
    )
    const keyboard = (event: KeyboardEvent) => {
      if (this.paused || event.altKey || event.ctrlKey || event.metaKey) return
      const el = event.target as HTMLElement | null
      if (el?.closest('input,textarea,select,dialog') || el?.isContentEditable) return
      const key = event.key.toLowerCase(),
        down = event.type === 'keydown'
      if (movement.includes(key)) {
        event.preventDefault()
        this.player?.key(key, down)
      } else if (key === 'e' && down && !event.repeat) {
        event.preventDefault()
        this.interact()
      }
    }
    const blur = () => {
      this.player?.stop()
      if (this.player) savePosition(this.player.point)
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('keyup', keyboard)
    window.addEventListener('blur', blur)
    window.addEventListener('pagehide', blur)
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.scale.off('resize', resize)
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      window.removeEventListener('blur', blur)
      window.removeEventListener('pagehide', blur)
      blur()
    })
    this.cb.ready()
  }
  visit(id: string) {
    if (this.paused || !this.player) return
    const npc = this.npcs.find((n) => n.id === id)
    const p = npc ? { x: npc.point.x, y: npc.point.y + 9 } : this.entrances.get(id)
    if (p) this.player.visit(p, id)
  }
  interact() {
    if (!this.paused && this.nearest) this.cb.open(this.nearest)
  }
  applyNight(value: boolean) {
    this.evening = value
    this.environment?.night(value)
  }
  update(_: number, delta: number) {
    if (!this.player || this.paused) return
    const dt = Math.min(delta / 1000, 0.12),
      reduced = this.reduced.matches
    this.elapsed += dt
    const arrival = this.player.tick(dt, reduced),
      p = this.player.point
    this.shadow?.setPosition(p.x, p.y - 1).setDepth(p.y - 0.1)
    this.badge?.setPosition(Math.round(p.x), Math.round(p.y - 45))
    let closest = '',
      range = 38
    const check = (id: string, target: Point) => {
      const d = distance(p, target)
      if (d < range) {
        closest = id
        range = d
      }
    }
    for (const [id, entrance] of this.entrances) check(id, entrance)
    for (const npc of this.npcs) {
      npc.tick(dt, reduced, p)
      check(npc.id, npc.point)
      const shade = this.children.getByName('shadow-' + npc.id) as Phaser.GameObjects.Ellipse
      shade.setPosition(npc.point.x, npc.point.y - 1).setDepth(npc.point.y - 0.2)
    }
    if (closest !== this.nearest) {
      this.nearest = closest
      this.cb.nearby(closest)
    }
    if (!reduced) {
      this.sleepers.forEach(({ sprite, scale }) =>
        sprite.setScale(scale, scale * (1 + 0.025 * Math.sin(this.elapsed * 1.8))),
      )
      this.foliage.forEach((tree, i) => tree.setAngle(0.18 * Math.sin(this.elapsed * 0.7 + i)))
      this.signs.forEach((sign, i) => sign.setAngle(0.28 * Math.sin(this.elapsed * 1.3 + i)))
    }
    this.environment?.tick(dt, reduced)
    if (arrival) {
      const target = this.npcs.find((n) => n.id === arrival)?.point ?? this.entrances.get(arrival)
      if (target && distance(p, target) < 45) this.cb.open(arrival)
      else if (target) this.visit(arrival)
    }
  }
}
export function startVillage(host: HTMLElement, cb: Callbacks, night: boolean): GameHandle {
  const scene = new VillageScene(cb)
  scene.evening = night
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: host,
    backgroundColor: '#a9bb64',
    scene,
    scale: { mode: Phaser.Scale.RESIZE, width: host.clientWidth, height: host.clientHeight },
    pixelArt: true,
    roundPixels: true,
    audio: { noAudio: true },
    banner: false,
    fps: { target: 60 },
    input: { keyboard: false, touch: { capture: false } },
  })
  const visibility = () => {
    if (document.hidden) {
      scene.player?.stop()
      game.loop.sleep()
    } else game.loop.wake()
  }
  document.addEventListener('visibilitychange', visibility)
  return {
    pause(value) {
      scene.paused = value
      if (value) scene.player?.stop()
    },
    night: (v) => scene.applyNight(v),
    stick: (x, y) => scene.player?.stick(x, y),
    interact: () => scene.interact(),
    visit: (id) => scene.visit(id),
    destroy() {
      document.removeEventListener('visibilitychange', visibility)
      if (scene.player) savePosition(scene.player.point)
      game.loop.wake()
      game.destroy(true)
    },
  }
}
