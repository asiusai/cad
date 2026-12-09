// Panda rev B changes in the v0 bottom shell: the LS1 speaker pocket and its sound opening, and the MIC1 sound port.
import type { AnyShape } from 'brepjs'
import { box, cylinder, union, cut, clean } from '../src/geometry.ts'
import { rounded, extrude, chamferWhere } from '../src/sketch.ts'

/** Saved v0 floor below the Panda: outer face, inner face, and the Panda top side (it faces the floor). */
const floorOuter = 25.714384820081522, floorInner = 28.014384820081522, pandaFace = 31.215584821160366 - 1.6
/** CMS-160903-18S-X8: 16 x 9 x 3.0 mm, front window 13.6 x 6.6 mm. The springs press the body onto the floor. */
const speaker = { x: 0, y: 23.75, width: 16, depth: 9, height: 3.0 }
/** Pocket: 0.2 mm side clearance, 0.9 mm floor at the speaker front face. Walls 1.2 mm, 0.2 mm below the Panda. */
const pocket = { clearance: 0.2, wall: 1.2, floor: floorOuter + 0.9, gap: 0.2, lead: 0.2 }
/** Sound opening inside the speaker window; the 1.2 mm front rim of the speaker seals on the pocket floor. */
const opening = { width: 12, depth: 5, radius: 1 }
/** MIC1 (ZTS6872SE, bottom port): 0.6 mm PCB hole at the rev B position. The rev A hole was at (16.735, 27.062). */
const mic = { x: -31.645, y: 26.824, hole: 0.6, collar: 1.3 }
const micA = { x: 16.735, y: 27.06176897590069 }
/** Saved rev A speaker features: 17.6 x 8.6 mm frame around a 15.2 x 6.2 mm pocket, 10 x 4 mm opening. */
const frameA = { x0: -8.8, y0: 19.21676897590069, x1: 8.8, y1: 27.816768975900686 }

export const speakerFloor = pocket.floor
export const speakerFloorPlastic = pocket.floor - floorOuter

export default function bottom(shell: AnyShape) {
  const w = speaker.width + 2 * pocket.clearance, d = speaker.depth + 2 * pocket.clearance
  const top = pandaFace - pocket.gap
  // Close the rev A pocket, its sound opening and the rev A microphone hole with solid floor.
  using closeSpeaker = box(frameA.x1 - frameA.x0, frameA.y1 - frameA.y0, floorInner - floorOuter, [frameA.x0, frameA.y0, floorOuter])
  using closeMic = cylinder(0.65, floorInner - floorOuter, [micA.x, micA.y, floorOuter])
  using frameStock = box(w + 2 * pocket.wall, d + 2 * pocket.wall, top - floorInner, [speaker.x - w / 2 - pocket.wall, speaker.y - d / 2 - pocket.wall, floorInner])
  using collar = cylinder(mic.collar, top - floorInner, [mic.x, mic.y, floorInner])
  using filled = union([shell, closeSpeaker, closeMic, frameStock, collar])
  using pocketTool = box(w, d, top + 1 - pocket.floor, [speaker.x - w / 2, speaker.y - d / 2, pocket.floor])
  using soundTool = extrude(rounded(opening.width, opening.depth, opening.radius, speaker.x, speaker.y), floorOuter - 1, pocket.floor - floorOuter + 1.01)
  using micTool = cylinder(mic.hole, top + 1 - (floorOuter - 1), [mic.x, mic.y, floorOuter - 1])
  using opened = cut(filled, pocketTool, soundTool, micTool)
  using cleaned = clean(opened)
  // 0.2 mm lead-in on the top inner edges of the pocket walls.
  return chamferWhere(cleaned, pocket.lead, ({ min, max }) => Math.abs(min[2]! - top) < 1e-6 && Math.abs(max[2]! - top) < 1e-6
    && min[0]! > speaker.x - w / 2 - 1e-6 && max[0]! < speaker.x + w / 2 + 1e-6 && min[1]! > speaker.y - d / 2 - 1e-6 && max[1]! < speaker.y + d / 2 + 1e-6, 4)
}
