export const kind = 'part'
import { box, cylinder, drawRectangle, shape, defineParams, init, colorShape } from 'brepjs'
import { prism, compound } from '../src/geometry.ts'
import { blackPlastic } from '../src/materials.ts'
import { component as camera } from '../cam/rev-b/model.ts'
import lensMount from '../lens-mount/model.ts'
import * as lettering from './profiles.ts'
import type { Components } from '../src/model.ts'
await init()

export const params = defineParams({
  width: { type: 'number', default: 28.9 },
  depth: { type: 'number', default: 24.75 },
  height: { type: 'number', default: 12.6 },
  lensShiftX: { type: 'number', default: 0.15 },
  lensShiftY: { type: 'number', default: 0.1 },
  clearance: { type: 'number', default: 0 },
})

export default function build(p = params.values) {
  const extra = 2 * p.clearance
  using blank = box(p.width, p.depth, p.height, { at: [0, 0, p.height / 2] })
  using holderPocket = drawRectangle(15.9 + extra, 15.9 + extra)
    .sketchOnPlane('XY', [p.lensShiftX, p.lensShiftY, 4]).extrude(p.height)
  using earRelief = drawRectangle(24.4 + extra, 4.4 + extra)
    .sketchOnPlane('XY', [p.lensShiftX, p.lensShiftY, 4]).extrude(p.height)
  using pcbPocket = drawRectangle(24.1 + extra, 19.95 + extra)
    .sketchOnPlane('XY', p.height - 1.9).extrude(p.height)
  using bore = cylinder(8.1, p.height + 2, { at: [p.lensShiftX, p.lensShiftY, -1] })
  // Preserve the saved arrow and FLEX engraving as editable analytic outlines.
  const marks = Object.entries(lettering).filter(([name]) => name.endsWith('_profiles')).map(([name, profiles]) => {
    using solid = prism(profiles, name === 'FlexMark_0_profiles' ? [0, 0, 1.6] : [0, name === 'FlexMark_5_profiles' ? -1.6 : 1.6, 0])
    return shape(solid).translate([0, name === 'FlexMark_0_profiles' ? 0 : (24.75-p.depth)/2, p.height-12.6]).val
  })
  try {
    using engraving = compound(marks)
    return colorShape(shape(blank).cutAll([holderPocket, earRelief, pcbPocket, bore, engraving]).val, blackPlastic)
  } finally { marks.forEach(mark => mark[Symbol.dispose]()) }
}

export function components(p = params.values): Components {
  using pcb = camera()
  using mount = lensMount()
  return { Camera: {
    'Cam PCB': shape(pcb).rotateX(180).translate([0, 0, p.height]).val,
    'Lens mount': shape(mount).rotateX(180).translate([p.lensShiftX, p.lensShiftY, p.height]).val,
  } }
}
