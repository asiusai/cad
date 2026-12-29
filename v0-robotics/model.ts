export const kind = 'assembly'
export const preview = true

import { colorShape, defineParams, type AnyShape } from 'brepjs'
import { copyItem } from '../src/bom.ts'
import { assembly, type Assembly } from '../src/assembly.ts'
import { box, common, compound, placed, type Pose } from '../src/geometry.ts'
import type { Components } from '../src/model.ts'
import { roboticsCompute } from '../compute/model.ts'
import v0Parts from '../v0/parts.ts'
import { lid, lighting, tray } from './case.ts'
import { cableCap, clampHardware, cradle, dataCable } from './dock.ts'
import { cameras, cameraY, computeSeats, upright } from './layout.ts'
import { indications } from './status-lights.ts'

export const params = defineParams({
  indication: { type: 'choice', label: 'Status lights', default: indications[0]!, options: indications },
})

type Camera = keyof typeof cameras

// Undo the v0 optical installation about each sensor datum. Keep the lens,
// holder, PCB and both pairs of screws registered as a single rigid assembly.
function atCamera(name: Camera, shape: AnyShape) {
  const cabin = name === 'Cabin'
  const { x, z } = cameras[name]
  using centered = placed(shape, {
    position: [-x, cabin ? 36.97582792445 : 23.204629026625, cabin ? -24.77347900381 : -15.05402301095],
    quaternion: [0, 0, 0, 1],
  })
  // Both rotations preserve camera X. The center camera looks out of the base.
  const angle = cabin ? -2 * Math.atan2(0.4461978131098113, 0.8949343616020239)
                     : -2 * Math.atan2(0.5224985647159511, 0.8526401643540907)
  const pose: Pose = { position: [x, cameraY, z], quaternion: [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)] }
  return placed(centered, pose)
}

// Keep the two seated tails of each stock cable. The free ribbon needs a new
// fold between these fixed ends and is left out of the installation geometry.
function flatCamera(name: Camera, members: Components) {
  const { Flex, ...rigid } = members
  const cable = Flex as AnyShape
  const cabin = name === 'Cabin'
  const { x } = cameras[name]
  using cameraEndZone = cabin ? box(12, 4, 3, [-6, -34, 30.5]) : box(12, 3, 3, [x - 6, -20.5, 20.8])
  using dragonEndZone = cabin ? box(3.2, 10.1, 0.6, [-39.85, 9.1, 45.1]) : box(16.2, 4.3, 0.55, [x - 8.1, -19.75, 45.05])
  using cameraEnd = common(cable, cameraEndZone)
  using dragonEnd = common(cable, dragonEndZone)
  using seatedEnd = atCamera(name, cameraEnd)
  using ends = compound([seatedEnd, dragonEnd])
  using bodies = assembly(rigid)
  using installed = atCamera(name, bodies)
  return assembly({
    ...(installed as ReturnType<typeof assembly>).cadParts,
    'Flex (connector ends)': copyItem(cable, colorShape(ends, [.718, .478, .141, 1])),
  })
}

export default function build(p = params.values) {
  using bottom = tray()
  using top = lid()
  using installed = roboticsCompute()
  using hardware = v0Parts(undefined, { length: 8, seat: 48.835584721160366 })
  // The v0 cameras are build steps, and their case inserts are in the v0 case. Here each camera keeps its two inserts.
  const original = (hardware.cadParts.Cameras as Assembly).cadParts as Record<Camera, Assembly>
  const inserts = hardware.cadParts['Case inserts'] as Components
  const withInserts = (name: Camera) => ({ ...original[name].cadParts, Insert1: inserts[`${name}Insert1`]!, Insert2: inserts[`${name}Insert2`]! })
  using road = flatCamera('Road', withInserts('Road'))
  using wide = flatCamera('Wide', withInserts('Wide'))
  using cabin = flatCamera('Cabin', withInserts('Cabin'))
  using roadWindows = lighting('Road', p.indication)
  using wideWindows = lighting('Wide', p.indication)
  using cabinWindows = lighting('Cabin', p.indication)
  const fasteners: Components = {
    ...Object.fromEntries([0, 1, 2, 3].map((i) => [`Insert${i}`, inserts[`CaseInsert${i}`]!])),
    ...(hardware.cadParts['Case fasteners'] as Components),
  }
  const relocated: Pose = { position: [computeSeats[1][0] - 34.9722870501, computeSeats[1][1] + 23.5940693025, 0], quaternion: [0, 0, 0, 1] }
  using insert = placed(fasteners.Insert1 as AnyShape, relocated)
  using screw = placed(fasteners.Screw1 as AnyShape, relocated)
  using enclosure = assembly({
    Case: { Tray: bottom, Lid: top },
    Cameras: { Road: road, Wide: wide, Cabin: cabin },
    Windows: { Road: roadWindows, Wide: wideWindows, Cabin: cabinWindows },
    Compute: installed, 'Case fasteners': { ...fasteners, Insert1: insert, Screw1: screw },
  })
  using standing = placed(enclosure, upright)
  using dock = cradle()
  using cap = cableCap()
  using cable = dataCable()
  using dockFasteners = clampHardware()
  return assembly({
    ...(standing as Assembly).cadParts,
    Dock: { Cradle: dock, 'Cable clamp': cap, 'USB-C harness plug': cable, 'Clamp fasteners': dockFasteners },
  })
}
