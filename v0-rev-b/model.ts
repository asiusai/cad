export const kind = 'assembly'
export const preview = true
// V0 rev B: Panda rev B, USB-C rev B and the GNSS shield board. The roof keeps the v0 height. Shares every other part with v0.
import { assembly } from '../src/assembly.ts'
import { placed } from '../src/geometry.ts'
import caseParts, { caseItems, fitCase } from '../v0/case.ts'
import hardware from '../v0/parts.ts'
import { computeWithBoards } from '../compute/model.ts'
import { component as pandaRevB } from '../panda/rev-b/model.ts'
import { component as usbCRevB } from '../usb-c/pcb/rev-b/model.ts'
import antenna, { screwSeat, shield } from './antenna.ts'
export { source } from '../v0/case.ts'
export { labels } from '../v0/model.ts'

/** Panda rev B in the v0 frame: its bottom side faces the heatsink at Z=31.215584821160366.
 * KiCad X 59.955 and Y 47.52177 (rev B H1 and H2 on the heatsink screws) map to the v0 origin. */
const pandaPose = { position: [59.955, 47.52177, 31.215584821160366] as [number, number, number], quaternion: [0, 1, 0, 0] as [number, number, number, number] }

export default function build() {
  using shells = caseParts(undefined, shield)
  // M2 x 8 mm case screws through the lid posts, the shield board and the spacers. The seat is 2 mm above v0, so the tips stop 2 mm higher in the inserts.
  using components = hardware(undefined, { length: 8, seat: screwSeat })
  using module = computeWithBoards(() => {
    using board = pandaRevB('board')
    return placed(board, pandaPose)
  }, () => usbCRevB('board'))
  using gnss = antenna()
  // Build steps: the case (rev B shells, sheets, inserts), the compute module, the GNSS antenna board, and the camera module.
  const { shell, groups } = fitCase(shells, components, caseItems.steps.b)
  using fitted = shell
  return assembly({ Case: fitted, Compute: module, 'GNSS antenna': gnss, ...groups })
}
