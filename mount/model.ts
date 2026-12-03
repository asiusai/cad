export const kind = 'part'
export const preview = true
import { init, type Vec3 } from 'brepjs'
import { cut, finish, loft, mirror, prism, union, type Curve } from '../src/geometry.ts'
import { extrude, filletWhere, rounded } from '../src/sketch.ts'
import { blackPlastic } from '../src/materials.ts'
import { item } from '../src/bom.ts'
import * as sections from './profiles.ts'

await init()

export const source = {
  url: 'https://github.com/commaai/hardware/blob/2a1c8baebdbccf937731bdd3cc22957316d3c5dd/comma_four/mount/four_mount.stl',
  sha256: '02ef764ff3999c55d04b14d86235b5765d00fe8589be21f0bd5870abb743c630',
}

// Glass face at Z=0. Official STL coordinates: (X,Y,Z) = (y+5.45,27.83029938-z,x).
const dimensions = { width: 56, depth: 30, cornerRadius: 6, plateThickness: 1.95, edgeRadius: .5 }

/** An analytic section with separate corner radii on the inside and outside of a rail. */
function profile([z, left, right, halfDepth, inner, outer]: sections.Section): Curve[] {
  inner = inner < .01 ? 0 : inner
  outer = outer < .01 ? 0 : outer
  const scale = Math.min(1, (right - left) / Math.max(inner + outer, 1e-9))
  inner *= scale; outer *= scale
  const result: Curve[] = []
  const corners = [
    [right - outer, halfDepth - outer, outer, 0],
    [left + inner, halfDepth - inner, inner, 90],
    [left + inner, -halfDepth + inner, inner, 180],
    [right - outer, -halfDepth + outer, outer, 270],
  ]
  const arcPoint = ([x, y, radius]: number[], degrees: number): Vec3 =>
    [x! + radius! * Math.cos(degrees * Math.PI / 180), y! + radius! * Math.sin(degrees * Math.PI / 180), z]
  corners.forEach((corner, index) => {
    const previous = corners[(index + 3) % 4]!
    const before = arcPoint(previous, previous[3]! + 90), start = arcPoint(corner, corner[3]!)
    if (Math.hypot(...start.map((value, i) => value - before[i]!)) > 1e-7) result.push({ line: [before, start] })
    if (corner[2]! > 1e-7) result.push({ arc: [start, arcPoint(corner, corner[3]! + 45), arcPoint(corner, corner[3]! + 90)] })
  })
  return result
}

function feature(rows: sections.Section[]) { return loft(rows.map(profile)) }

function latchProfile([z, left, right, halfDepth]: sections.Section): Curve[] {
  const radius = (right - left) / 2, end = halfDepth - radius
  return [
    { line: [[left, -end, z], [left, end, z]] },
    { arc: [[left, end, z], [0, halfDepth, z], [right, end, z]] },
    { line: [[right, end, z], [right, -end, z]] },
    { arc: [[right, -end, z], [0, -halfDepth, z], [left, -end, z]] },
  ]
}

export default function build() {
  const p = dimensions
  using blank = extrude(rounded(p.width, p.depth, p.cornerRadius), 0, p.plateThickness)
  using plate = filletWhere(blank, p.edgeRadius, bounds => Math.abs(bounds.min[2] - p.plateThickness) < 1e-6)
  using lowerOpening = feature(sections.lowerOpening)
  using upperOpening = feature(sections.upperOpening)
  using opening = union([lowerOpening, upperOpening])
  using oppositeOpening = mirror(opening, [0, 0, 0], [1, 0, 0])
  using base = cut(plate, opening, oppositeOpening)
  using stem = feature(sections.railStem)
  using capBlank = feature(sections.railCap)
  const endAtFour = sections.railCap[0]![3] - .5
  const endSlope = 1 - Math.tan(3 * Math.PI / 180)
  const endProfile = (sign: number): Curve[] => {
    const points: Vec3[] = [[10, sign * (endAtFour - .5 * endSlope), 3.5],
      [10, sign * (endAtFour + .5 * endSlope), 4.5], [10, sign * 12, 4.5], [10, sign * 12, 3.5]]
    return points.map((point, index) => ({ line: [point, points[(index + 1) % points.length]!] }))
  }
  // The overhanging rail ends have 0.5 mm lead-in chamfers. The stem stays full-width.
  using frontLead = prism([[endProfile(1)]], [sections.railStem[0]![1] - 10, 0, 0])
  using rearLead = prism([[endProfile(-1)]], [sections.railStem[0]![1] - 10, 0, 0])
  using cap = cut(capBlank, frontLead, rearLead)
  using rail = union([stem, cap])
  using oppositeRail = mirror(rail, [0, 0, 0], [1, 0, 0])
  using latch = loft(sections.latch.map(latchProfile))
  using complete = union([base, rail, oppositeRail, latch])
  return item(finish(complete, { refine: true, color: blackPlastic }), {
    id: 'mount', name: 'mount', project: 'mount',
  })
}
