// Kit accessories in the bay and on the top pad.
import { colorShape, torus } from 'brepjs'
import { box, compound } from '../src/geometry.ts'
import { item } from '../src/bom.ts'
import * as L from './layout.ts'

const black: [number, number, number, number] = [.05, .05, .055, 1]
const white: [number, number, number, number] = [.93, .93, .9, 1]

/** 0.6 m OBD-C cable, coiled to the bay limit. The bundle is two cable diameters thick; both plugs lie in the coil. */
export function cable() {
  const c = L.coil, bundle = 2 * c.cable, major = c.outer / 2 - bundle / 2
  const plug = { length: 24, width: 12.4, height: 6.5 }
  const shape = compound([
    torus(major, bundle / 2, { at: [c.x, c.y, bundle / 2] }),
    box(plug.length, plug.width, plug.height, [c.x - plug.length / 2, c.y - plug.width / 2, 0]),
    box(plug.width, plug.length, plug.height, [c.x - plug.width / 2, c.y - plug.length / 2, plug.height]),
  ])
  return item(colorShape(shape, black), { id: 'OBD-C-short', name: 'OBD-C cable, 0.6 m', type: 'cable' })
}

/** Sachet on the stacked mounts. */
export function swab(z: number) {
  const s = L.swab
  const shape = box(s.width, s.length, s.thickness, [L.mounts.x - s.width / 2, L.mounts.y - s.length / 2, z])
  return item(colorShape(shape, white), { id: 'ipa-swab-70', name: 'Individually packed 70% IPA swab' })
}

/** Printed card on the top pad. */
export function card() {
  const c = L.card, x = (L.topPad.x0 + L.topPad.x1) / 2, y = (L.topPad.y0 + L.topPad.y1) / 2
  const shape = box(c.length, c.width, c.thickness, [x - c.length / 2, y - c.width / 2, L.padTop])
  return item(colorShape(shape, white), { id: 'v0-quick-start-card', name: 'v0 quick-start card', project: 'v0-packaging', type: 'other' })
}
