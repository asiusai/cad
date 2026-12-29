export const kind = 'assembly'
export const preview = true
// V0 rev B: Panda rev B, USB-C rev B and the GNSS shield board. The roof rises 1.32 mm over the patch. Shares every other part with v0.
import { assembly } from '../src/assembly.ts'
import { placed } from '../src/geometry.ts'
import caseParts, { caseItems, fitCase } from '../v0/case.ts'
import hardware from '../v0/parts.ts'
import { computeWithBoards, nativeParts as computeParts, part as computePart } from '../compute/model.ts'
import { component as pandaRevB } from '../hat/rev-b/model.ts'
import { component as usbCRevB } from '../usb-c/pcb/rev-b/model.ts'
import antenna, { screwSeat, shield } from './antenna.ts'
import { labels as v0Labels } from '../v0/model.ts'
export { source } from '../v0/case.ts'
export const labels = { ...v0Labels, G01477: 'Panda Rev B' }

/** Panda rev B in the v0 frame: its bottom side faces the heatsink at Z=31.215584821160366.
 * KiCad X 59.955 and Y 47.52177 (rev B H1 and H2 on the heatsink screws) map to the v0 origin. */
const pandaPose = { position: [59.955, 47.52177, 31.215584821160366] as [number, number, number], quaternion: [0, 1, 0, 0] as [number, number, number, number] }

function installedPanda() {
  using board = pandaRevB('board')
  return placed(board, pandaPose)
}

export default function build() {
  using shells = caseParts(undefined, shield)
  // M2 x 10 mm case screws through the lid posts, the shield board and the spacers. The seat is 2 mm above v0, so the tips reach the v0 depth.
  using components = hardware(undefined, { length: 10, seat: screwSeat })
  using module = computeWithBoards(installedPanda, () => usbCRevB('board'))
  using gnss = antenna()
  // Build steps: the case (rev B shells, sheets, inserts), the compute module, the GNSS antenna board, and the camera module.
  const { shell, groups } = fitCase(shells, components, caseItems.steps.b)
  using fitted = shell
  return assembly({ Case: fitted, Compute: module, 'GNSS antenna': gnss, ...groups })
}

export function part(name: string) {
  if (name === 'G01477') {
    using panda = installedPanda()
    return assembly({ G01477: panda })
  }
  if (name === 'G01402') {
    using board = usbCRevB('board')
    using usb = placed(board, { position: [35.10000000000001, 4.4417689759008345, 43.21558482116036], quaternion: [0.7071067811865476, -0.7071067811865475, 0.0, 0.0] })
    return assembly({ G01402: usb })
  }
  if ((computeParts as readonly string[]).includes(name)) {
    using module = computePart(name)
    return placed(module, { position: [0, 0, 0], quaternion: [1, 0, 0, 0] })
  }
  if (['CameraSupportBottom', 'Chamfer11_top', 'Extrude105_left_led', 'Extrude105_right_led'].includes(name)) return caseParts(name, shield)
  if (name === 'GNSS antenna') return antenna()
  return hardware(name, { length: 10, seat: screwSeat })
}
