export const kind = 'pcb'
import { init, colorShape, type AnyShape, type Vec3 } from 'brepjs'
import { importGeometry } from '../../src/import.ts'
import { assembly } from '../../src/assembly.ts'
import { item } from '../../src/bom.ts'
import { box, prism, revolve, union, clean, placed, type Curve } from '../../src/geometry.ts'
import * as geometry from './geometry.ts'
await init()

const descriptor = { id: 'v0-cam1-flex-rev-b', name: 'Cam1 flex rev B', project: 'cam1-flex/rev-b', type: 'pcb' }

const flexAmber: [number, number, number, number] = [0.7176470588235294, 0.47843137254901963, 0.1411764705882353, 1]
const stiffenerAmber: [number, number, number, number] = [0.52, 0.31, 0.07, 1]
const enigGold: [number, number, number, number] = [0.83, 0.68, 0.21, 1]
const silkWhite: [number, number, number, number] = [0.97, 0.97, 0.955, 1]

const polyLoop = (pts: Vec3[]): Curve[] =>
  pts.map((a, i) => ({ line: [a, pts[(i + 1) % pts.length]!] }))

const slabXY = (pts: [number, number][], z0: number, dz: number) =>
  prism([[polyLoop(pts.map(([x, y]) => [x, y, z0] as Vec3))]], [0, 0, dz])

/** Build a 180-degree folded crease roll connecting two parallel Z layers along a 45-degree crease.
 * Crease runs from (cx - hw, cy + hw) to (cx + hw, cy - hw) along unit axis (1/sqrt2, -1/sqrt2, 0).
 * Offset dir (+1 for +X/+Y side, -1 for -X/-Y side) picks which side of the crease the roll bulges toward. */
function foldCrease(cx: number, cy: number, hw: number, zLow: number, t: number, bulgeSign: 1 | -1) {
  // Cross-section lies in the plane perpendicular to the crease axis a = (1,-1,0)/sqrt2.
  // Normal in XY pointing toward (+X, +Y) is u = (1, 1, 0)/sqrt2.
  // At the start point P0 = (cx - hw, cy + hw), revolve a thin rectangle (radial thickness t,
  // axial length 2*hw*sqrt(2)) by 180 degrees around the crease centerline at Z = zLow + t!
  const s2 = Math.SQRT1_2
  const ax: Vec3 = [s2, -s2, 0]
  const u: Vec3 = [bulgeSign * s2, bulgeSign * s2, 0]
  const p0: Vec3 = [cx - hw, cy + hw, 0]
  const p1: Vec3 = [cx + hw, cy - hw, 0]
  const zAxis = zLow + t
  // Rectangle on the zLow slab face extending along the crease from p0 to p1, thickness t (from zLow to zLow + t).
  // Wait: revolving a radial strip [zLow..zLow+t] by 180 deg around zAxis = zLow + t sweeps a zero-inner-radius
  // half-cylinder of radius t connecting the lower slab [zLow..zLow+t] directly to the upper slab [zLow+t..zLow+2t]!
  // Use a slight inner clearance rIn = 0.01 so OCCT revolve has no degenerate axis edge.
  const rIn = 0.01
  const pts: Vec3[] = [
    [p0[0], p0[1], zLow],
    [p1[0], p1[1], zLow],
    [p1[0], p1[1], zAxis - rIn],
    [p0[0], p0[1], zAxis - rIn],
  ]
  // Check right-hand revolve angle so the arc bulges in +u (outside the crease line):
  // For axis a = (s2,-s2,0) and initial radial vector r0 = (0,0,-1):
  //   a x r0 = (s2,-s2,0) x (0,0,-1) = (s2, s2, 0) = +u (for bulgeSign=+1)!
  // So +180 deg sweeps from (0,0,-1) through (+s2,+s2,0) to (0,0,+1) (bulgeSign=+1),
  // and -180 deg sweeps through (-s2,-s2,0) (bulgeSign=-1).
  return revolve([polyLoop(pts)], [p0[0], p0[1], zAxis], ax, bulgeSign * 180)
}

/** Build the installed 3D straight cam1-flex rev B routed cleanly past the H6 NVMe spacer
 * and under the GNSS shield board via 3 crisp 45-degree folds (111.0 mm exact centerline). */
function buildInstalledFlex() {
  const t = 0.11
  const wJ1 = 9.6
  const wBody = 7.0
  const hw = wBody / 2 // 3.5 mm
  const wJ2 = 11.5
  const yJ1 = 14.11900297590069
  const xTip = -36.901
  const xLoop = -41.05
  const zJ1Bot = 45.351 // mid = 45.406
  const zTopHiBot = 47.645 // mid = 47.700 (top face 47.755, 0.22 mm clear below antenna boardBottom 47.979)
  const zTopLoBot = zTopHiBot - t // 47.535 (mid = 47.590, 0.465 mm clear above J7 47.07)

  // Three 45-degree fold centers on top of Dragon (all turn +/-X <-> +/-Y cleanly):
  //   Fold 1 (-37.0, +14.119): +X -> -Y (inside J14 antenna notch; right edge X=-33.5 clears H6 spacer -32.43 by +1.07 mm!)
  //   Fold 2 (-37.0, -14.500): -Y -> +X (open left->front channel; clears H2 by +4.27 mm, L2 by +4.1 mm, J16 by +3.4 mm!)
  //   Fold 3 (  0.0, -14.500): +X -> -Y (aligns directly on Driver camera X=0 centerline!)
  const x1 = -37.0
  const y2 = -14.5

  // Front S-drop parameters (clears Case top sloped roof by +0.46 mm, J7 by +0.35 mm, Dragon PCB by +1.05 mm;
  // nominal installed centerline = 109.5 mm, giving 1.5 mm hand-fold allowance for the 111.0 mm flat cable):
  const yBend = -27.2
  const R1 = 1.8
  const R2 = 2.0
  const th = 86.0 * Math.PI / 180 // steep drop angle downward from -Y
  const eyY = 0.6018150, eyZ = 0.7986355 // Driver cam local +Y (out of CN1)
  const alpha = Math.atan2(eyZ, eyY) // 53.00 deg
  const yTip = -33.264, zTip = 30.929 // Driver CN1 seated tip centerline
  const zDropMid = zTopLoBot + t / 2 // 47.590

  // Solve Lm (straight middle drop) and Llow (straight CN1 entry) exactly:
  const dY1 = -R1 * Math.sin(th), dZ1 = -R1 * (1 - Math.cos(th))
  const dY2 = -R2 * (Math.sin(th) - Math.sin(alpha)), dZ2 = -R2 * (Math.cos(alpha) - Math.cos(th))
  const rhsY = yTip - (yBend + dY1 + dY2)
  const rhsZ = zTip - (zDropMid + dZ1 + dZ2)
  const a11 = -Math.cos(th), a12 = -Math.cos(alpha)
  const a21 = -Math.sin(th), a22 = -Math.sin(alpha)
  const det = a11 * a22 - a12 * a21
  const Lm = (rhsY * a22 - a12 * rhsZ) / det
  const Llow = (a11 * rhsZ - rhsY * a21) / det

  const parts: AnyShape[] = []
  const extras: AnyShape[] = []
  try {
    // 1. J1 flat tail in Dragon J14 (X = -41.05 .. -36.901, 9.6 mm wide -> tapers to 7.0 mm at loop exit)
    const j1Tail = box(xTip - xLoop, wJ1, t, [xLoop, yJ1 - wJ1 / 2, zJ1Bot])
    parts.push(j1Tail)

    // 2. 180-degree upward return loop at X = -41.05 (revolve around Y axis at Z = (zJ1Bot + t/2 + zTopHiBot + t/2)/2)
    const zLoopCenter = (zJ1Bot + zTopHiBot + t) / 2
    // Cross-section at X = xLoop, Z = [zJ1Bot, zJ1Bot + t], Y = [yJ1 - wBody/2, yJ1 + wBody/2] (7.0 mm loop width,
    // plus tiny transition flange on lower flat side already covered by j1Tail; use 7.0 mm around loop so Fold 1 clears cleanly,
    // with a 1.0 mm linear taper inside J1 straight exit from X=-39.751..-41.05!).
    // Wait: replace j1Tail with exact tapered outline (9.6 mm for X=-39.751..-36.901, taper 9.6->7.0 over X=-41.05..-39.751)!
    parts.pop()![Symbol.dispose]()
    const j1Tapered = slabXY([
      [xTip, yJ1 - wJ1 / 2],
      [xTip, yJ1 + wJ1 / 2],
      [-39.751, yJ1 + wJ1 / 2],
      [xLoop, yJ1 + hw],
      [xLoop, yJ1 - hw],
      [-39.751, yJ1 - wJ1 / 2],
    ], zJ1Bot, t)
    parts.push(j1Tapered)

    // Revolving rectangle in YZ plane at X = xLoop around axis [0, 1, 0] at (xLoop, yJ1, zLoopCenter) by +180 deg:
    // Axis (0,1,0) x radial (0,0,-1) = (-1, 0, 0) = -X_world -> bulges toward -X (X = -42.25, 1.25 mm clear of -43.5 wall)!
    const loopRect: Vec3[] = [
      [xLoop, yJ1 - hw, zJ1Bot],
      [xLoop, yJ1 + hw, zJ1Bot],
      [xLoop, yJ1 + hw, zJ1Bot + t],
      [xLoop, yJ1 - hw, zJ1Bot + t],
    ]
    const loop180 = revolve([polyLoop(loopRect)], [xLoop, yJ1, zLoopCenter], [0, 1, 0], 180)
    parts.push(loop180)

    // 3. Leg 1 (+X on top plane Z = zTopHiBot): X = xLoop to Fold 1 crease at (x1, yJ1)
    const leg1 = slabXY([
      [xLoop, yJ1 - hw],
      [x1 + hw, yJ1 - hw],
      [x1 - hw, yJ1 + hw],
      [xLoop, yJ1 + hw],
    ], zTopHiBot, t)
    parts.push(leg1)

    // Fold 1 crease roll (+X -> -Y, bulges toward (+X, +Y) = +1)
    parts.push(foldCrease(x1, yJ1, hw, zTopLoBot, t, 1))

    // 4. Leg 2 (-Y along open left channel X = [-40.5, -33.5], Z = zTopLoBot): Fold 1 -> Fold 2
    const leg2 = slabXY([
      [x1 - hw, yJ1 + hw],
      [x1 + hw, yJ1 - hw],
      [x1 + hw, y2 - hw],
      [x1 - hw, y2 + hw],
    ], zTopLoBot, t)
    parts.push(leg2)

    // Fold 2 crease roll (-Y -> +X, bulges toward (-X, -Y) = -1)
    parts.push(foldCrease(x1, y2, hw, zTopLoBot, t, -1))

    // 5. Leg 3 (+X along open front channel Y = [-18.0, -11.0], Z = zTopHiBot): Fold 2 -> Fold 3
    const leg3 = slabXY([
      [x1 - hw, y2 + hw],
      [0 - hw, y2 + hw],
      [0 + hw, y2 - hw],
      [x1 + hw, y2 - hw],
    ], zTopHiBot, t)
    parts.push(leg3)

    // Fold 3 crease roll (+X -> -Y, bulges toward (+X, +Y) = +1)
    parts.push(foldCrease(0, y2, hw, zTopLoBot, t, 1))

    // 6. Leg 4 (-Y along X = [-3.5, +3.5], Z = zTopLoBot): Fold 3 -> yBend (-28.0)
    const leg4 = slabXY([
      [-hw, y2 + hw],
      [+hw, y2 - hw],
      [+hw, yBend],
      [-hw, yBend],
    ], zTopLoBot, t)
    parts.push(leg4)

    // 7. Front S-drop: Arc 1 (R1 = 2.5, 0..th, 7.0 mm wide) -> tapered flat middle leg Lm (7.0 -> 11.5 mm)
    //    -> Arc 2 (R2 = 2.0, th..alpha, 11.5 mm wide) -> straight CN1 entry Llow (11.5 mm wide)
    // Arc 1 center: (0, yBend, zDropMid - R1). Axis (+1, 0, 0): (+1,0,0) x (0,0,+1) = (0,-1,0) = -Y -> positive angle sweeps toward -Y and -Z!
    const zC1 = zDropMid - R1
    const arc1Rect: Vec3[] = [
      [-hw, yBend, zDropMid - t / 2],
      [+hw, yBend, zDropMid - t / 2],
      [+hw, yBend, zDropMid + t / 2],
      [-hw, yBend, zDropMid + t / 2],
    ]
    const arc1 = revolve([polyLoop(arc1Rect)], [0, yBend, zC1], [1, 0, 0], th * 180 / Math.PI)
    parts.push(arc1)

    // Straight middle leg Lm along tangent tM = (0, -cos th, -sin th), outward normal nM = (0, -sin th, +cos th)
    const p1Y = yBend + dY1, p1Z = zDropMid + dZ1
    const tMY = -Math.cos(th), tMZ = -Math.sin(th)
    const nMY = -Math.sin(th), nMZ = Math.cos(th)
    const p2Y = p1Y + Lm * tMY, p2Z = p1Z + Lm * tMZ
    // Taper smoothly from wBody (7.0 mm) to wJ2 (11.5 mm) over the first 3.0 mm of Lm, then straight 11.5 mm!
    const tTaper = Math.min(3.0, Lm)
    const ptY = p1Y + tTaper * tMY, ptZ = p1Z + tTaper * tMZ
    const hw2 = wJ2 / 2
    const midPts: Vec3[] = [
      [-hw, p1Y - (t / 2) * nMY, p1Z - (t / 2) * nMZ],
      [+hw, p1Y - (t / 2) * nMY, p1Z - (t / 2) * nMZ],
      [+hw2, ptY - (t / 2) * nMY, ptZ - (t / 2) * nMZ],
      [+hw2, p2Y - (t / 2) * nMY, p2Z - (t / 2) * nMZ],
      [-hw2, p2Y - (t / 2) * nMY, p2Z - (t / 2) * nMZ],
      [-hw2, ptY - (t / 2) * nMY, ptZ - (t / 2) * nMZ],
    ]
    const midLeg = prism([[polyLoop(midPts)]], [0, t * nMY, t * nMZ])
    parts.push(midLeg)

    // Arc 2: center offset by +R2 * nM from P2 (curves BACK from th to alpha, so center is on the +nM / front side!)
    // At P2, radial vector from center C2 to P2 is -nM.
    // Axis (-1, 0, 0): (-1,0,0) x (-nM) = (0, -nMZ, +nMY) = (0, -cos th, -sin th) = +tM!
    // So positive angle (th - alpha) around (-1, 0, 0) sweeps forward along +tM from angle th to angle alpha!
    const c2Y = p2Y + R2 * nMY, c2Z = p2Z + R2 * nMZ
    const arc2Rect: Vec3[] = [
      [-hw2, p2Y - (t / 2) * nMY, p2Z - (t / 2) * nMZ],
      [+hw2, p2Y - (t / 2) * nMY, p2Z - (t / 2) * nMZ],
      [+hw2, p2Y + (t / 2) * nMY, p2Z + (t / 2) * nMZ],
      [-hw2, p2Y + (t / 2) * nMY, p2Z + (t / 2) * nMZ],
    ]
    const arc2 = revolve([polyLoop(arc2Rect)], [0, c2Y, c2Z], [-1, 0, 0], (th - alpha) * 180 / Math.PI)
    parts.push(arc2)

    // Straight CN1 entry leg Llow along (-eyY, -eyZ) with normal nA = (-sin alpha, +cos alpha) = (-eyZ, +eyY) = -local_Z_cam!
    const nAY = -eyZ, nAZ = eyY
    const p3Y = p2Y + dY2, p3Z = p2Z + dZ2
    const lowPts: Vec3[] = [
      [-hw2, p3Y - (t / 2) * nAY, p3Z - (t / 2) * nAZ],
      [+hw2, p3Y - (t / 2) * nAY, p3Z - (t / 2) * nAZ],
      [+hw2, yTip - (t / 2) * nAY, zTip - (t / 2) * nAZ],
      [-hw2, yTip - (t / 2) * nAY, zTip - (t / 2) * nAZ],
    ]
    const lowLeg = prism([[polyLoop(lowPts)]], [0, t * nAY, t * nAZ])
    parts.push(lowLeg)

    const body = union(parts)
    colorShape(body, flexAmber)
    extras.push(body)

    // 8. Top PI stiffeners (pit_0.10 on J1 +Z face, pit_0.225 on J2 +nA = -local_Z_cam face)
    const j1Stiff = box(2.85, wJ1, 0.09, [-39.751, yJ1 - wJ1 / 2, zJ1Bot + t])
    const s2Len = 2.5
    const s2Pts: Vec3[] = [
      [-hw2, yTip + s2Len * eyY + (t / 2) * nAY, zTip + s2Len * eyZ + (t / 2) * nAZ],
      [+hw2, yTip + s2Len * eyY + (t / 2) * nAY, zTip + s2Len * eyZ + (t / 2) * nAZ],
      [+hw2, yTip + (t / 2) * nAY, zTip + (t / 2) * nAZ],
      [-hw2, yTip + (t / 2) * nAY, zTip + (t / 2) * nAZ],
    ]
    const j2Stiff = prism([[polyLoop(s2Pts)]], [0, 0.19 * nAY, 0.19 * nAZ])
    const stiffeners = union([j1Stiff, j2Stiff])
    j1Stiff[Symbol.dispose](); j2Stiff[Symbol.dispose]()
    colorShape(stiffeners, stiffenerAmber)
    extras.push(stiffeners)

    // 9. ENIG gold contact bands (B.Cu bottom face at J1 and B.Cu +local_Z_cam face at J2)
    const j1Gold = box(1.75, 9.3, 0.015, [xTip - 1.75, yJ1 - 4.65, zJ1Bot - 0.015])
    const g2Pts: Vec3[] = [
      [-5.4, yTip + 1.6 * eyY - (t / 2) * nAY, zTip + 1.6 * eyZ - (t / 2) * nAZ],
      [+5.4, yTip + 1.6 * eyY - (t / 2) * nAY, zTip + 1.6 * eyZ - (t / 2) * nAZ],
      [+5.4, yTip + 0.2 * eyY - (t / 2) * nAY, zTip + 0.2 * eyZ - (t / 2) * nAZ],
      [-5.4, yTip + 0.2 * eyY - (t / 2) * nAY, zTip + 0.2 * eyZ - (t / 2) * nAZ],
    ]
    const j2Gold = prism([[polyLoop(g2Pts)]], [0, -0.015 * nAY, -0.015 * nAZ])
    const contacts = union([j1Gold, j2Gold])
    j1Gold[Symbol.dispose](); j2Gold[Symbol.dispose]()
    colorShape(contacts, enigGold)
    extras.push(contacts)

    // 10. Polarity marks ('+' and '-') on visible faces at J1 (Leg 1) and J2 (lowLeg)
    // J1 on top plane: '-' at +Y (Y=16.7), '+' at -Y (Y=11.5), X = -39.5
    const mJ1Minus = box(0.18, 1.0, 0.015, [-39.59, yJ1 + 2.1, zTopHiBot + t])
    const mJ1PlusH = box(1.0, 0.18, 0.015, [-40.0, yJ1 - 2.69, zTopHiBot + t])
    const mJ1PlusV = box(0.18, 1.0, 0.015, [-39.59, yJ1 - 3.1, zTopHiBot + t])
    // J2 on visible back face (+nA) 4.0 mm above CN1 tip: '+' at X=-4.8, '-' at X=+4.8
    const dPol = 4.0
    const pPolY = yTip + dPol * eyY + (t / 2) * nAY
    const pPolZ = zTip + dPol * eyZ + (t / 2) * nAZ
    const bar = (cx: number, dx: number, dy: number) => prism([[polyLoop([
      [cx - dx / 2, pPolY - (dy / 2) * eyY, pPolZ - (dy / 2) * eyZ],
      [cx + dx / 2, pPolY - (dy / 2) * eyY, pPolZ - (dy / 2) * eyZ],
      [cx + dx / 2, pPolY + (dy / 2) * eyY, pPolZ + (dy / 2) * eyZ],
      [cx - dx / 2, pPolY + (dy / 2) * eyY, pPolZ + (dy / 2) * eyZ],
    ])]], [0, 0.015 * nAY, 0.015 * nAZ])
    const mJ2PlusH = bar(-4.8, 1.0, 0.18)
    const mJ2PlusV = bar(-4.8, 0.18, 1.0)
    const mJ2Minus = bar(+4.8, 1.0, 0.18)
    const marks = [mJ1Minus, mJ1PlusH, mJ1PlusV, mJ2PlusH, mJ2PlusV, mJ2Minus]
    const polarity = union(marks)
    marks.forEach(s => s[Symbol.dispose]())
    colorShape(polarity, silkWhite)
    extras.push(polarity)

    return item(assembly({ flex: body, stiffeners, contacts, polarity }), descriptor)
  } finally {
    parts.forEach(s => s[Symbol.dispose]())
    extras.forEach(s => s[Symbol.dispose]())
  }
}

export function component(name: keyof typeof geometry | 'Cam1Flex') {
  if (name === 'Cam1Flex') return buildInstalledFlex()
  return importGeometry(geometry[name], descriptor)
}
export default function build() { return component('board') }
