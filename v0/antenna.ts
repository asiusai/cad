// GNSS antenna above the Dragon: a full two-layer 0.6 mm shield PCB that rests on the cabin camera flex, with a 25 x 25 x 4 mm patch.
// Notches in the board give access to the Dragon camera connectors J7, J16 and J14.
// The patch sets the roof rise. The mount-rail ribs of the lid rest on the board.
// The native PCB is kicad/antenna; this file places its export and sets the case envelope.
import { init } from 'brepjs'
import { box, cylinder, cone, compound, placed } from '../src/geometry.ts'
import { assembly } from '../src/assembly.ts'
import { component as antennaBoard } from '../antenna/rev-a/model.ts'
import buildSpacer, { params as spacerParams } from '../antenna/spacer/model.ts'
await init()

/** Dragon mounting holes. The four case screws pass through them. Index 1 (`[34.97, -23.59]`) is the 3.2 mm Ethernet tab hole. */
export const computeHoles: [number, number][] = [
  [19.010834, 24.47789897590065], [34.9722870501, -23.5940693025], [-38.989177, -24.5220030241], [-38.989177, 24.47789897590065],
]
/** Dragon heatsink screw holes (`H5` front-right 3.5 mm hole, `H6` NVMe hole). Two M2 x 10 mm screws fix the antenna board to the compute module here. */
export const heatsinkHoles: [number, number][] = [
  [19.0112, -24.52203102409931], [-30.1812, 15.899068975900692],
]
/** Installed Dragon board face on the windshield side. */
const dragonTop = 44.815584821160364
/** Top of the cabin camera flex and its printed polarity mark, which lie on the UFS module. The board rests on them. */
const flexTop = 47.978584821160375
/** Printed spacers (`antenna/spacer`) on the case screws, fitted by hand: they fill the gap from the Dragon to the board (about 3.16 mm). */
const spacerHeight = flexTop - dragonTop
export const boardBottom = dragonTop + spacerHeight
/** The KiCad export draws the 0.6 mm board with copper and mask from Z=-0.05 to 0.58, the patch adhesive from 0.615,
 * the ceramic top at 4.715 and the pin joint up to 5.015. Its bottom face sits on the spacers. */
const exportBottom = -0.05, exportTop = 0.58
export const boardTop = boardBottom + exportTop - exportBottom
/** Bat Wireless BWGNSCNX25-25W4: 25 x 25 x 4 mm (+-0.15, +-0.1) on 0.1 mm adhesive. The pin is 2.5 mm to +X of the centre,
 * clear of the UFS module and the cabin flex. */
export const patch = { size: 25, center: [1.8, 15.0] as [number, number], pin: [4.3, 15.0] as [number, number] }
export const patchTop = boardBottom - exportBottom + 4.715
export const jointTop = boardBottom - exportBottom + 5.015

/** Saved v0 base heights: floor of the side tracks, floor of the centre guide. */
const trackFloor = 48.80625881029645, guide = 52.12625881029645
/** 0.2 mm air above the patch and its pin joint (0.27 mm at nominal sizes), and 0.5 mm of plastic below the centre guide. */
const patchGap = 0.2, guideSkin = 0.5
/** The roof and the mount rails rise until the guide floor is `guideSkin` above the patch pocket. */
export const roofLift = patchTop + patchGap + guideSkin - guide
/** The rail ribs rest on the board and clamp it: the plastic below each side track fills the rise. */
export const railSkin = trackFloor + roofLift - boardTop
/** Case-screw head seat, 2 mm above the saved base seat. The M2 x 10 mm case screws reach the 2.78 mm insert depth. */
export const screwSeat = 48.835584721160366 + 2

/** Pocket in the roof over the patch (0.5 mm margin) and a deeper relief over the pin joint. The pocket starts at the board,
 * so it also cuts the rounded rear shoulder of the roof over the rear patch edge (1.0 mm of wall remains there). */
export const patchRelief = () => {
  const s = patch.size + 1, floor = boardTop + 0.05
  using pocket = box(s, s, patchTop + patchGap - floor, [patch.center[0] - s / 2, patch.center[1] - s / 2, floor])
  using joint = cylinder(1.5, jointTop + patchGap - floor, [patch.pin[0], patch.pin[1], floor])
  return compound([pocket, joint])
}

/** Blind internal relief in the right mount-rail rib for the M2 domed heatsink screw head on top of the antenna board at H5.
 * Stops 0.45 mm below the right mount track floor (Z=50.124) so the exterior track stays completely closed. H6 already has 2.54 mm of clear air. */
export const heatsinkScrewRelief = () => {
  const [x, y] = heatsinkHoles[0]!
  return cone(2.0, 1.0, trackFloor + roofLift - 0.45 - (boardTop - 0.1), [x, y, boardTop - 0.1])
}

/** Five printed spacers between the Dragon and the shield board:
 * - Four 3.5 mm press-fit spacers at the four regular Dragon mounting holes (H1, H2, H4 case holes and H5 heatsink hole).
 * - One flat spacer (pilotHeight 0) at the NVMe heatsink hole (H6).
 * - The 3.2 mm Ethernet tab hole (H3, computeHoles[1]) stays empty. */
const spacerPositions: { xy: [number, number]; pressFit: boolean }[] = [
  { xy: computeHoles[0]!, pressFit: true },
  { xy: computeHoles[2]!, pressFit: true },
  { xy: computeHoles[3]!, pressFit: true },
  { xy: heatsinkHoles[0]!, pressFit: true },
  { xy: heatsinkHoles[1]!, pressFit: false },
]
const spacerAt = ({ xy: [x, y], pressFit }: { xy: [number, number]; pressFit: boolean }) => buildSpacer(
  { ...spacerParams.values, height: spacerHeight, pilotHeight: pressFit ? spacerParams.values.pilotHeight : 0 },
  [x, y, dragonTop],
)

/** The KiCad export uses board coordinates (X, -Y). Board point (100, 100) is the v0 origin. */
export default function build() {
  using board = antennaBoard('board')
  using pcb = placed(board, { position: [-100, 100, boardBottom - exportBottom], quaternion: [0, 0, 0, 1] })
  const spacers = spacerPositions.map(spacerAt)
  try { return assembly({ PCB: pcb, Spacers: assembly(Object.fromEntries(spacers.map((s, i) => ['Spacer' + (i + 1), s]))) }) }
  finally { spacers.forEach(s => s[Symbol.dispose]()) }
}
