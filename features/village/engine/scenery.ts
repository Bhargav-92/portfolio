import type Phaser from 'phaser'
import type { Point } from './navigation'
type Obj = Phaser.Types.Tilemaps.TiledObject
const pos = (o: Obj): Point => ({ x: o.x ?? 0, y: o.y ?? 0 })
const prop = (o: Obj, key: string) =>
  o.properties?.find((p: { name: string }) => p.name === key)?.value

// Paint the Tiled ground layer once. Actors, buildings and lights keep their own depths.
export function paintTerrain(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap) {
  const tiles = map.getLayer('Ground')
  const set = map.tilesets[0]
  const texture = scene.textures.createCanvas(
    'painted-ground',
    map.widthInPixels,
    map.heightInPixels,
  )
  if (!texture || !tiles || !set) throw new Error('Village ground is unavailable')
  const source = scene.textures.get('terrain').getSourceImage() as HTMLImageElement
  const size = map.tileWidth
  for (const row of tiles.data)
    for (const tile of row) {
      const n = tile.index - set.firstgid
      if (n >= 0)
        texture.context.drawImage(
          source,
          (n % set.columns) * size,
          Math.floor(n / set.columns) * size,
          size,
          size,
          tile.x * size,
          tile.y * size,
          size,
          size,
        )
    }
  const context = texture.context
  context.fillStyle = 'rgba(84,69,42,.22)'
  for (const layer of ['Decoration', 'Buildings']) {
    for (const o of map.getObjectLayer(layer)?.objects ?? []) {
      if (['pond', 'cat', 'fence', 'grasses'].includes(o.name)) continue
      const width = Number(prop(o, 'displayWidth')),
        p = pos(o)
      context.beginPath()
      context.ellipse(
        p.x + width * 0.07,
        p.y - 2,
        width * 0.415,
        Math.max(1.5, width * 0.0525),
        0,
        0,
        Math.PI * 2,
      )
      context.fill()
    }
  }
  texture.refresh()
  scene.add.image(0, 0, 'painted-ground').setOrigin(0).setDepth(-100)
}
function drawSign(scene: Phaser.Scene, x: number, y: number, title: string, central: boolean) {
  const size = central ? 8 : 7
  const text = scene.add
    .text(0, 0, title, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: size + 'px',
      color: central ? '#fff2cf' : '#fff1ca',
      resolution: 2,
    })
    .setOrigin(0.5)
  const w = Math.ceil(text.width) + 17,
    h = central ? 20 : 16
  const panel = scene.add.graphics()
  panel.fillStyle(0x53452b, 0.3).fillRect(-w / 2 + 2, -h / 2 + 3, w, h)
  panel.fillStyle(0x493b28).fillRect(-w / 2, -h / 2, w, h)
  panel.fillStyle(central ? 0x365543 : 0x795037).fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4)
  panel.fillStyle(central ? 0x96a378 : 0xc28b56).fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 1)
  for (const side of [-1, 1]) panel.fillStyle(0xe8c68a).fillRect(side * (w / 2 - 4), -1, 1, 2)
  const sign = scene.add.container(x, y, [panel, text]).setDepth(y + 5)
  return { sign, w, h }
}
export function placeScenery(
  scene: Phaser.Scene,
  objects: (name: string) => Obj[],
  visit: (id: string) => void,
) {
  const foliage: Phaser.GameObjects.Image[] = [],
    signs: Phaser.GameObjects.Container[] = []
  const sleepers: { sprite: Phaser.GameObjects.Image; scale: number }[] = []
  const lamps: Point[] = [],
    windows: Point[] = []
  for (const o of [...objects('Decoration'), ...objects('Buildings')]) {
    const { x, y } = pos(o),
      width = Number(prop(o, 'displayWidth'))
    const sprite = scene.add.image(x, y, 'village', o.name).setOrigin(0.5, 1)
    sprite.setScale(width / sprite.width).setDepth(y)
    if (['banyan', 'mango'].includes(o.name)) foliage.push(sprite)
    if (o.name === 'cat') sleepers.push({ sprite, scale: sprite.scaleY })
    if (o.name === 'lantern') lamps.push({ x, y: y - sprite.displayHeight * 0.76 })
    const id = String(prop(o, 'target') ?? '')
    if (!id) continue
    const central = id === 'chai'
    const sign = drawSign(
      scene,
      x,
      central ? y - sprite.displayHeight + 4 : y + 3,
      String(prop(o, 'label')),
      central,
    )
    sign.sign.setDepth(1860)
    signs.push(sign.sign)
    // The signs sit on the building facade and respond like their front doors.
    sign.sign
      .setSize(sign.w, sign.h)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => visit(id))
    sprite.setInteractive({ useHandCursor: true }).on('pointerdown', () => visit(id))
    windows.push(
      { x: x - width * 0.27, y: y - sprite.displayHeight * 0.32 },
      { x: x + width * 0.28, y: y - sprite.displayHeight * 0.32 },
    )
  }

  return { foliage, signs, lamps, windows, sleepers }
}
