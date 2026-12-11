// FEFCO 0427 mailer box, 150 x 122 x 63 mm inner. Simplified: square folds, rolled double side walls as one 2T wall.
import { colorShape, type AnyShape } from 'brepjs'
import { box as block, compound, cut, prism, placed, union } from '../src/geometry.ts'
import { polygon } from '../src/sketch.ts'
import { item } from '../src/bom.ts'
import * as L from './layout.ts'

export const boxBoard: [number, number, number, number] = [.66, .5, .32, 1]

const { length: l, width: w, height: h, board: T } = L.box

/** Outer size with the lid closed. */
export const outer = { length: l + 4 * T, width: w + 2 * T, height: h + 2 * T }

function body() {
  using outside = block(l + 4 * T, w + 2 * T, h + T, [-2 * T, -T, -T])
  using inside = block(l, w, h + 1, [0, 0, 0])
  return cut(outside, inside)
}

/** Lid panel, the front tuck flap inside the front wall, and the two ears inside the side walls. Closed position. */
function closedLid() {
  const ear = (x: number) => {
    const d = L.box.earDepth
    const points = [[x, 8, h], [x, w - 8, h], [x, w - 20, h - d], [x, 20, h - d]]
    return prism([[polygon(points)]], [T, 0, 0])
  }
  const parts: AnyShape[] = [
    block(l + 4 * T, w + 2 * T, T, [-2 * T, -T, h]),
    block(l - 2 * T - 2, T, L.box.tuckDepth, [T + 1, 0, h - L.box.tuckDepth]),
    ear(0),
    ear(l - T),
  ]
  try { return union(parts) }
  finally { parts.forEach(s => s[Symbol.dispose]()) }
}

/** The lid turns about its back top edge. 0 degrees is closed. */
function lid(degrees: number) {
  using closed = closedLid()
  const a = -degrees * Math.PI / 180
  const pivot = [0, w + T, h + T]
  // Rotation about X: p' = R (p - pivot) + pivot.
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const position: [number, number, number] = [0, pivot[1]! - (c * pivot[1]! - s * pivot[2]!), pivot[2]! - (s * pivot[1]! + c * pivot[2]!)]
  return placed(closed, { position, quaternion: [Math.sin(a / 2), 0, 0, Math.cos(a / 2)] })
}

export default function mailer(lidAngle: number) {
  // Separate solids: the lid only touches the body at the hinge.
  const shape = compound([body(), lid(lidAngle)])
  return item(colorShape(shape, boxBoard), {
    id: 'box-0427-150x122x63', name: 'Corrugated box with lid, FEFCO 0427, 150 x 122 x 63 mm inner', project: 'v0-packaging', type: 'other',
  })
}
