export const kind = 'part'
import { init, defineParams, type AnyShape, type Vec3 } from 'brepjs'
import { cylinder, cone, union, cut, clean, finish } from '../../src/geometry.ts'
import { blackPlastic } from '../../src/materials.ts'
import { item } from '../../src/bom.ts'

await init()

/** Printed M2 spacer between the Dragon and the GNSS shield board of v0. Five sit between the boards (H1, H2, H4, H5, H6). */
export const spacerItem = { id: 'v0-antenna-spacer', name: 'Antenna board spacer', project: 'antenna/spacer', type: '3dprint' }
/** The height fills the gap from the Dragon to the top of the cabin camera flex (`v0/antenna.ts`).
 * The pilot stub press-fits into the four 3.5 mm Dragon mounting holes (H1, H2, H4 case holes and H5 heatsink hole).
 * Use pilotHeight 0 (flat spacer) at the H6 NVMe heatsink hole. Leave the H3 3.2 mm Ethernet tab hole empty.
 * Print the press-fit spacers upside down (X180, flat 4.5 mm face on bed, pilot pointing up), no supports, `wall_generator: arachne`
 * so the 3.68 mm pilot over the 2.22 mm bore slices as two concentric ~0.38-0.39 mm walls in ASA. */
export const params = defineParams({
  height: { type: 'number', default: 3.16, min: 1, max: 10, unit: 'mm' },
  outer: { type: 'number', default: 4.5, min: 3, max: 8, unit: 'mm' },
  inner: { type: 'number', default: 2.22, min: 2, max: 3, unit: 'mm' },
  pilotOuter: { type: 'number', default: 3.68, min: 2.5, max: 5, unit: 'mm' },
  pilotHeight: { type: 'number', default: 1.4, min: 0, max: 2, unit: 'mm' },
  pilotChamfer: { type: 'number', default: 0.2, min: 0, max: 0.5, unit: 'mm' },
})

export default function build(p = params.values, at: Vec3 = [0, 0, 0]) {
  using tube = cylinder(p.outer / 2, p.height, at)
  const parts: AnyShape[] = [tube]
  const extra: AnyShape[] = []
  if (p.pilotHeight > 0) {
    const chamfer = Math.min(p.pilotChamfer, p.pilotHeight)
    const straight = p.pilotHeight - chamfer
    if (straight > 0) {
      const pilot = cylinder(p.pilotOuter / 2, straight + 0.1, [at[0], at[1], at[2] - straight])
      parts.push(pilot); extra.push(pilot)
    }
    if (chamfer > 0) {
      const tip = cone((p.pilotOuter - 0.28) / 2, p.pilotOuter / 2, chamfer, [at[0], at[1], at[2] - p.pilotHeight])
      parts.push(tip); extra.push(tip)
    }
  }
  const fused = parts.length > 1 ? union(parts) : null
  try {
    using bore = cylinder(p.inner / 2, p.height + p.pilotHeight + 0.4, [at[0], at[1], at[2] - p.pilotHeight - 0.2])
    using hollowed = cut(fused ?? tube, bore)
    return item(finish(clean(hollowed), { color: blackPlastic }), spacerItem)
  } finally {
    fused?.[Symbol.dispose]()
    extra.forEach(s => s[Symbol.dispose]())
  }
}
