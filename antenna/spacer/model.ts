export const kind = 'part'
import { init, defineParams, type Vec3 } from 'brepjs'
import { cylinder, cut, finish } from '../../src/geometry.ts'
import { blackPlastic } from '../../src/materials.ts'
import { item } from '../../src/bom.ts'

await init()

/** Printed M2 spacer between the Dragon and the GNSS shield board of v0 rev B. Four sit on the case screws. */
export const spacerItem = { id: 'v0-antenna-spacer', name: 'Antenna board spacer', project: 'antenna/spacer', type: '3dprint' }
/** The height fills the gap from the Dragon to the top of the cabin camera flex (`v0-rev-b/antenna.ts`). */
export const params = defineParams({
  height: { type: 'number', default: 3.16, min: 1, max: 10, unit: 'mm' },
  outer: { type: 'number', default: 4.5, min: 3, max: 8, unit: 'mm' },
  inner: { type: 'number', default: 2.3, min: 2, max: 3, unit: 'mm' },
})

export default function build(p = params.values, at: Vec3 = [0, 0, 0]) {
  using tube = cylinder(p.outer / 2, p.height, at)
  using bore = cylinder(p.inner / 2, p.height + 0.2, [at[0], at[1], at[2] - 0.1])
  return item(finish(cut(tube, bore), { color: blackPlastic }), spacerItem)
}
