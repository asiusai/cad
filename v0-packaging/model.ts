export const kind = 'assembly'
export const preview = true
// V0 shipping pack: FEFCO 0427 box, three-piece corrugated insert, v0 rev B, OBD-C cable, two mounts, swab, card.
import { init, defineParams, type AnyShape } from 'brepjs'
import { assembly } from '../src/assembly.ts'
import { placed } from '../src/geometry.ts'
import device from '../v0-rev-b/model.ts'
import mount from '../mount/model.ts'
import mailer from './box.ts'
import { cradle, tray, topPad, flatBlanks } from './insert.ts'
import { cable, swab, card } from './accessories.ts'
import * as L from './layout.ts'

await init()

export const params = defineParams({
  lidAngle: { type: 'number', default: 110, min: 0, max: 180, unit: '°', description: 'Lid opening. 0 is closed.' },
  explode: { type: 'number', default: 30, min: 0, max: 80, unit: 'mm', description: 'Lift each layer out of the box. 0 shows the kit as packed.' },
  tubeWidth: { type: 'number', default: 17, min: 14, max: 18, unit: 'mm', description: 'Crush tube width. The device pocket gets the rest.' },
  flatBlanks: { type: 'boolean', default: false, description: 'Show the three insert blanks flat, with score grooves, for cutting.' },
})

const quarterZ: [number, number, number, number] = [0, 0, Math.SQRT1_2, Math.SQRT1_2]

/** Device rotated 180 degrees about Z: lens face to the hinge side, roof up, centred in the pocket. */
function packedDevice(tube: number) {
  const pocket = L.tray(tube)
  using v0 = device()
  return placed(v0, {
    position: [(L.cradle.x0 + L.cradle.x1) / 2, (pocket.pocket0 + pocket.pocket1) / 2 - (-L.device.yMax - L.device.yMin) / 2, L.pocketFloor - L.device.zMin],
    quaternion: [0, 0, 1, 0],
  })
}

/** Two mounts glass face to glass face: the lower one rails down. */
function mountStack() {
  using lower = mount()
  using flipped = placed(lower, { position: [0, 0, L.mounts.height], quaternion: [1, 0, 0, 0] })
  using upper = mount()
  return {
    'Mount 1': placed(flipped, { position: [L.mounts.x, L.mounts.y, 0], quaternion: quarterZ }),
    'Mount 2': placed(upper, { position: [L.mounts.x, L.mounts.y, L.mounts.height], quaternion: quarterZ }),
  }
}

export default function build(p = params.values) {
  if (p.flatBlanks) {
    const blanks = flatBlanks(p.tubeWidth)
    try { return assembly(blanks) }
    finally { Object.values(blanks).forEach(s => s[Symbol.dispose]()) }
  }
  // The assembly copies its inputs; release every intermediate shape afterwards.
  const owned: AnyShape[] = []
  const own = <S extends AnyShape>(shape: S) => { owned.push(shape); return shape }
  const lift = (shape: AnyShape, z: number) => z ? own(placed(own(shape), { position: [0, 0, z], quaternion: [0, 0, 0, 1] })) : own(shape)
  const e = p.explode
  try {
    const mounts = mountStack()
    return assembly({
      Box: own(mailer(p.lidAngle)),
      Insert: {
        'Cradle A': own(cradle()),
        'Tray B': lift(tray(p.tubeWidth), e),
        'Top pad C': lift(topPad(), 3 * e),
      },
      Device: lift(packedDevice(p.tubeWidth), 2 * e),
      Accessories: {
        'OBD-C cable': lift(cable(), 2 * e),
        'Mount 1': lift(mounts['Mount 1'], 2 * e),
        'Mount 2': lift(mounts['Mount 2'], 2 * e),
        'IPA swab': lift(swab(2 * L.mounts.height), 2 * e),
      },
      'Quick-start card': lift(card(), 3.3 * e),
    })
  } finally { owned.forEach(s => s[Symbol.dispose]()) }
}
