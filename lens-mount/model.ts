export const kind = 'component'
import { importGeometry } from '../src/import.ts'
import * as geometry from './geometry.ts'
import { box, cone, cylinder, drawRoundedRectangle, drawCircle, shape, colorShape, init } from 'brepjs'
import { item } from '../src/bom.ts'

await init()

// Purchased metal M12 holder, measured on Andonstar microscope photos (2026-12-09) and with calipers (body 15.9 mm).
// Z0 is the PCB back face; the holder contact face sits on the PCB front at Z1.6. Ears point along X.
export const holder = {
  body: 15.9, bodyTop: 15.62, bodyHeight: 6.74, bodyRadius: 0.6, // 1.2 degree draft per side
  cavity: 14.5, cavityRadius: 0.25, cavityDepth: 5.5,
  earWidth: 4, earHeight: 6.4, holePitch: 20, holeMinor: 1.6, holeChamfer: 3.1, // tapped M2 ears
  barrel: 15.24, barrelHeight: 3.02, barrelChamfer: 0.35,
  bore: 11.46, boreTopChamfer: 12.6, boreFloorChamfer: 12.7, // M12 x 0.5 minor diameter
  setScrewHeight: 1.35, // radial tapped M2 hole above the body top; side not verified
}

/** The purchased holder. The same part sits on every camera. */
export const holderItem = { id: 'cam-lens-holder', name: 'M12 lens holder', project: 'lens-mount' }

export default function build() {
  const h = holder, z0 = 1.6, zTop = z0 + h.bodyHeight, zEnd = zTop + h.barrelHeight
  using body = drawRoundedRectangle(h.body, h.body, h.bodyRadius).sketchOnPlane('XY', z0)
    .loftWith(drawRoundedRectangle(h.bodyTop, h.bodyTop, h.bodyRadius - (h.body - h.bodyTop) / 2).sketchOnPlane('XY', zTop), { ruled: true })
  const ear = (s: number) => {
    using end = drawCircle(h.earWidth / 2).translate(s * h.holePitch / 2, 0).sketchOnPlane('XY', z0).extrude(h.earHeight)
    return shape(box(h.holePitch / 2 - 7, h.earWidth, h.earHeight, { at: [s * (h.holePitch / 2 + 7) / 2, 0, z0 + h.earHeight / 2] })).fuse(end).val
  }
  using earR = ear(1), earL = ear(-1)
  using barrel = shape(cylinder(h.barrel / 2, h.barrelHeight - h.barrelChamfer, { at: [0, 0, zTop - 0.01] }))
    .fuse(cone(h.barrel / 2, h.barrel / 2 - h.barrelChamfer, h.barrelChamfer, { at: [0, 0, zEnd - h.barrelChamfer] })).val
  using blank = shape(body).fuseAll([earR, earL, barrel]).val
  using cavity = drawRoundedRectangle(h.cavity, h.cavity, h.cavityRadius).sketchOnPlane('XY', z0 - 0.01).extrude(h.cavityDepth + 0.01)
  const floorChamfer = (h.boreFloorChamfer - h.bore) / 2, topChamfer = (h.boreTopChamfer - h.bore) / 2
  const tools = [cavity,
    cylinder(h.bore / 2, zEnd - z0 + 1, { at: [0, 0, z0] }),
    cone(h.boreFloorChamfer / 2, h.bore / 2, floorChamfer, { at: [0, 0, z0 + h.cavityDepth] }),
    cone(h.bore / 2, h.boreTopChamfer / 2, topChamfer, { at: [0, 0, zEnd - topChamfer] }),
    cylinder(h.holeMinor / 2, h.barrel, { at: [0, 0, zTop + h.setScrewHeight], axis: [0, 1, 0] }),
  ]
  for (const s of [-1, 1]) {
    const chamfer = (h.holeChamfer - h.holeMinor) / 2
    tools.push(cylinder(h.holeMinor / 2, h.earHeight + 1, { at: [s * h.holePitch / 2, 0, z0 - 0.5] }))
    tools.push(cone(h.holeChamfer / 2, h.holeMinor / 2, chamfer, { at: [s * h.holePitch / 2, 0, z0] }))
  }
  try { return item(colorShape(shape(blank).cutAll(tools).val, '#292b2d'), holderItem) }
  finally { tools.slice(1).forEach(t => t[Symbol.dispose]()) }
}

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], holderItem) }
