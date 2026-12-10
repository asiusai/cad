// GNSS antenna above the Dragon: a full two-layer 0.6 mm shield PCB that rests on the cabin camera flex, with a 25 x 25 x 4 mm patch.
// Notches in the board give access to the Dragon camera connectors J7, J16 and J14.
// The patch sets the roof rise. The mount-rail ribs of the lid rest on the board.
// The native PCB is kicad/antenna; this file places its export and sets the case envelope.
import { init, colorShape } from 'brepjs'
import { box, cylinder, cut, compound, placed } from '../src/geometry.ts'
import { assembly } from '../src/assembly.ts'
import { item } from '../src/bom.ts'
import { computeHoles, type Shield } from '../v0/case.ts'
import { component as antennaBoard } from '../antenna/rev-a/model.ts'
import bottom from './bottom.ts'
await init()

/** Installed Dragon board face on the windshield side. */
const dragonTop = 44.815584821160364
/** Top of the cabin camera flex and its printed polarity mark, which lie on the UFS module. The board rests on them. */
const flexTop = 47.978584821160375
/** Round spacers on the case screws, fitted by hand: they fill the gap from the Dragon to the board (about 3.15 mm). */
export const spacer = { height: flexTop - dragonTop, outer: 4.5, inner: 2.3 }
export const boardBottom = dragonTop + spacer.height
/** The KiCad export draws the 0.6 mm board with copper and mask from Z=-0.05 to 0.58, the patch adhesive from 0.615,
 * the ceramic top at 4.715 and the pin joint up to 5.015. Its bottom face sits on the spacers. */
const exportBottom = -0.05, exportTop = 0.58
export const boardTop = boardBottom + exportTop - exportBottom
/** Bat Wireless BWGNSCNX25-25W4: 25 x 25 x 4 mm (+-0.15, +-0.1) on 0.1 mm adhesive. The pin is 2.5 mm to +X of the centre,
 * clear of the UFS module and the cabin flex. */
export const patch = { size: 25, center: [1.8, 15.0] as [number, number], pin: [4.3, 15.0] as [number, number] }
export const patchTop = boardBottom - exportBottom + 4.715
export const jointTop = boardBottom - exportBottom + 5.015

/** Saved v0 heights: inside of the roof, floor of the side tracks, floor of the centre guide. */
const inside = 50.926258810296446, trackFloor = 48.80625881029645, guide = 52.12625881029645
/** 0.2 mm air above the patch and its pin joint (0.27 mm at nominal sizes), and 0.5 mm of plastic below the centre guide. */
const patchGap = 0.2, guideSkin = 0.5
/** The roof and the mount rails rise until the guide floor is `guideSkin` above the patch pocket. */
export const roofLift = patchTop + patchGap + guideSkin - guide
/** The rail ribs rest on the board and clamp it: the plastic below each side track fills the rise. */
export const railSkin = trackFloor + roofLift - boardTop
/** Case-screw head seat, 2 mm above v0. An M2 x 10 mm screw tip would reach the v0 depth; the M2 x 8 mm screw goes 0.78 mm into the insert. */
export const screwSeat = 48.835584721160366 + 2

/** Pocket in the roof over the patch (0.5 mm margin) and a deeper relief over the pin joint. The pocket starts at the board,
 * so it also cuts the rounded rear shoulder of the roof over the rear patch edge (1.0 mm of wall remains there). */
export const patchRelief = () => {
  const s = patch.size + 1, floor = boardTop + 0.05
  using pocket = box(s, s, patchTop + patchGap - floor, [patch.center[0] - s / 2, patch.center[1] - s / 2, floor])
  using joint = cylinder(1.5, jointTop + patchGap - floor, [patch.pin[0], patch.pin[1], floor])
  return compound([pocket, joint])
}
export const shield: Shield = { roofLift, railSkin, postBottom: boardTop, screwSeat, patchPad: () => null, patchRelief, bottom }

const brass = [0.78, 0.66, 0.36, 1]
/** One loose M2 spacer between the Dragon and the shield board. */
function spacerAt([x, y]: [number, number]) {
  using tube = cylinder(spacer.outer / 2, spacer.height, [x, y, dragonTop])
  using bore = cylinder(spacer.inner / 2, spacer.height + 0.2, [x, y, dragonTop - 0.1])
  const shape = cut(tube, bore)
  return item(colorShape(shape, brass), { id: 'spacer-m2-3.15', name: 'Spacer M2 x 3.15 mm' })
}

/** The KiCad export uses board coordinates (X, -Y). Board point (100, 100) is the v0 origin. */
export default function build() {
  using board = antennaBoard('board')
  using pcb = placed(board, { position: [-100, 100, boardBottom - exportBottom], quaternion: [0, 0, 0, 1] })
  const spacers = computeHoles.map(spacerAt)
  try { return assembly({ PCB: pcb, Spacers: assembly(Object.fromEntries(spacers.map((s, i) => ['Spacer' + (i + 1), s]))) }) }
  finally { spacers.forEach(s => s[Symbol.dispose]()) }
}
