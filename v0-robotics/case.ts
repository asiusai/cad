import { colorShape, type AnyShape, type Vec3 } from 'brepjs'
import { box, clean, compound, cone, cut, cylinder, placed, prism, union } from '../src/geometry.ts'
import { assembly } from '../src/assembly.ts'
import { blackPlastic } from '../src/materials.ts'
import { addStatusBar, indications, statusDiffuser } from './status-lights.ts'
import { computeOpenings } from '../v0/compute-openings.ts'
import { cameras, cameraY, caseFrame, computeSeats, floor, front, guide, panda, plug, rear, roof } from './layout.ts'

const wall = 2
const floorSkin = 2.3
const seam = 48.2
const seatTop = 43.612361
const screwSeat = 48.83558472116

// Clipped corners in plan leave the full height available at the optics.
function outline(z: number, height: number, inset = 0) {
  const x = 45.5 - inset, f = front + inset, r = rear - inset
  const corner = 4 - inset * (2 - Math.SQRT2)
  const points: Vec3[] = [
    [-x + corner, f, z], [x - corner, f, z], [x, f + corner, z], [x, r - corner, z],
    [x - corner, r, z], [-x + corner, r, z], [-x, r - corner, z], [-x, f + corner, z],
  ]
  return prism([[points.map((p, i) => ({ line: [p, points[(i + 1) % points.length]!] }))]], [0, 0, height])
}

function computeSeat(x: number, y: number) {
  const bottom = 37.832361
  // Cantilever from the adjacent wall. Leave the underside open for the Panda and heatsink.
  const alongY = x === computeSeats[0][0]
  const x0 = alongY ? x - 2.5 : x < 0 ? -44 : x - 3.1
  const width = alongY ? 5 : x < 0 ? x + 2.7 - x0 : 44 - x0
  using arm = box(width, alongY ? rear - 1 - (y - 3.1) : 6.2, seatTop - bottom, [x0, y - 3.1, bottom])
  using pilot = cylinder(1.5, 3.3, [x, y, seatTop - 3.2])
  using lead = cone(1.5, 1.65, 0.15, [x, y, seatTop - 0.15])
  return cut(arm, pilot, lead)
}

type Camera = keyof typeof cameras

// The driver board faces the opposite way. Rotate its features about Y to
// put the windows on the lid and preserve the IR component's lateral offset.
function windowFrame(shape: AnyShape, name: Camera) {
  return placed(shape, name === 'Cabin'
    ? { position: [0, 0, floor + roof], quaternion: [0, 1, 0, 0] }
    : { position: [0, 0, 0], quaternion: [0, 0, 0, 1] })
}

function addWindows(name: Camera, tools: DisposableStack, stock: AnyShape[], openings: AnyShape[]) {
  const x = cameras[name].x
  const z = name === 'Cabin' ? floor + roof - cameras[name].z : cameras[name].z
  const feature = (shape: AnyShape) => {
    using local = shape
    return tools.use(windowFrame(local, name))
  }
  // The driver board has no status lights in this enclosure: only its IR window opens in the lid.
  if (name !== 'Cabin') {
    const bank: AnyShape[] = [], slots: AnyShape[] = []
    addStatusBar(name, tools, bank, slots)
    for (const solid of bank) stock.push(tools.use(windowFrame(solid, name)))
    for (const solid of slots) openings.push(tools.use(windowFrame(solid, name)))
  }
  const irX = x + 0.22, irY = cameraY - 8.245
  // Separate the IR component from the four visible LEDs behind the diffuser.
  stock.push(feature(box(6.3, 6.3, z - 1.6 - (floor + 1), [irX - 3.15, irY - 3.15, floor + 1])))
  openings.push(feature(cylinder(1.6, 4, [irX, irY, floor - 0.1])))
  openings.push(feature(box(4.3, 4.3, z - floor, [irX - 2.15, irY - 2.15, floor + 1.75])))
}

// Full hexagons on two concentric hexagonal rings about the installed rotor axis.
export function fanGrille() {
  using tools = new DisposableStack()
  const holes: AnyShape[] = []
  const pitch = 6.6, radius = 5.55 / Math.sqrt(3)
  for (let q = -2; q <= 2; q++) {
    for (let r = Math.max(-2, -q - 2); r <= Math.min(2, 2 - q); r++) {
      const x = -0.020116 + pitch * (q + r / 2)
      const y = -0.02395702409930941 + pitch * Math.sqrt(3) / 2 * r
      const points: Vec3[] = Array.from({ length: 6 }, (_, i) => {
        const angle = (i + 0.5) * Math.PI / 3
        return [x + radius * Math.cos(angle), y + radius * Math.sin(angle), floor - 0.1]
      })
      holes.push(tools.use(prism([[points.map((p, i) => ({ line: [p, points[(i + 1) % 6]!] }))]], [0, 0, floorSkin + 0.2])))
    }
  }
  return compound(holes)
}

export function tray() {
  using outside = outline(floor, seam - floor)
  using cavity = outline(floor + floorSkin, seam - floor, wall)
  using shell = cut(outside, cavity)
  using tools = new DisposableStack()
  const stock = [shell]
  for (const [x, y] of computeSeats) stock.push(tools.use(computeSeat(x, y)))
  const openings = []
  for (const [name, { x, z }] of Object.entries(cameras) as [Camera, { x: number, z: number }][]) {
    const cabin = name === 'Cabin'
    for (const dx of [-10.1, 10.1]) {
      const px = x + dx, py = cameraY + (cabin ? -8.1 : 8.1)
      const top = cabin ? z - 1.60596 : z
      stock.push(tools.use(cylinder(2.6, top - floor - 1, [px, py, floor + 1])))
      openings.push(tools.use(cylinder(1.5, 3.7, [px, py, top - 3.6])))
      openings.push(tools.use(cylinder(1.1, 1.2, [px, py, top - 4.6])))
      openings.push(tools.use(cone(1.5, 1.7, 0.2, [px, py, top - 0.2])))
    }
    if (cabin) {
      // The posts straddle the inverted holder and the wide part of its lens.
      openings.push(tools.use(box(16.6, 16.6, 8, [-8.3, cameraY - 8.3, z - 9])))
      openings.push(tools.use(cylinder(11.1, z - 10 - floor - floorSkin, [x, cameraY, floor + floorSkin])))
      openings.push(tools.use(cone(10.2, 9.6, floorSkin + 0.2, [x, cameraY, floor - 0.1])))
      continue
    }
    addWindows(name, tools, stock, openings)
  }
  // Shallow exterior keyway and a relief for the plug shoulder at the recessed Panda port.
  using keyBacking = box(guide.keyWidth + 3, 1.5, guide.keyTop + 1.8,
    [guide.keyX - guide.keyWidth / 2 - 1.5, -13.1, 0.5])
  stock.push(tools.use(placed(keyBacking, caseFrame)))
  using groove = box(guide.keyWidth + 0.8, 2.5, guide.keyTop + 1.6,
    [guide.keyX - guide.keyWidth / 2 - 0.4, -16, -1])
  using shoulder = box(plug.width + 1, plug.depth + 1, 3,
    [panda.x - (plug.width + 1) / 2, panda.y - (plug.depth + 1) / 2, -1])
  openings.push(tools.use(placed(groove, caseFrame)), tools.use(placed(shoulder, caseFrame)))
  using joined = union(stock)
  using opened = cut(joined, ...openings)
  using grille = fanGrille()
  // Factory connector faces in the installed Dragon datum. Allow 0.6 mm around each housing.
  using usbLower = box(5, 15.7, 16.82, [42, 11.539, 26.765])
  using usbUpper = box(5, 15.7, 16.82, [42, -6.973, 26.815])
  using ethernet = box(5, 17.14, 14.5, [42, -26.446, 29.415])
  // Local rear-skin relief for the stacked shells and a separate exhaust above the jack row.
  using lowerPocket = box(19, 16.9, 2, [27.2, 10.96, 26.865])
  using upperPocket = box(19, 16.9, 2, [27.2, -7.56, 26.915])
  using exhaust = box(5, 16, 2, [42, -47, 32.68])
  using ports = compound([usbLower, usbUpper, ethernet, lowerPocket, upperPocket, exhaust])
  using complete = computeOpenings(opened, grille, ports)
  return colorShape(clean(complete), blackPlastic)
}

export function lid() {
  using outside = outline(seam, roof - seam)
  using inside = outline(seam - 0.1, roof - 2 - seam + 0.1, wall)
  using shell = cut(outside, inside)
  using tools = new DisposableStack()
  // The perimeter bears on the tray. Three internal tabs locate the lid with
  // 0.25 mm lateral clearance, clear of the camera boards and USB mouths.
  const stock = [shell], openings = []
  for (const x of [-43.25, 42.25]) {
    stock.push(tools.use(box(1, 8, 2.4, [x, -4, seam - 1.2])))
    stock.push(tools.use(box(1.5, 8, 1.2, [x < 0 ? x - 0.5 : x, -4, seam])))
  }
  stock.push(tools.use(box(12, 1, 2.4, [-6, rear - 3.25, seam - 1.2])))
  stock.push(tools.use(box(12, 1.5, 1.2, [-6, rear - 3.25, seam])))
  for (const [x, y] of computeSeats) {
    const bottom = x === computeSeats[1][0] ? seatTop : 45.11558482116
    stock.push(tools.use(cylinder(3, roof - bottom, [x, y, bottom])))
    openings.push(tools.use(cylinder(1.1, screwSeat - bottom + 0.2, [x, y, bottom - 0.1])))
    openings.push(tools.use(cylinder(2.05, roof - screwSeat + 0.1, [x, y, screwSeat])))
  }
  // The shorter road lens sits below the lid. Flare the opening from its full
  // barrel diameter to give it an unobstructed 40-degree half-angle.
  const road = cameras.Road
  const rimZ = road.z + 16
  const slope = Math.tan(40 * Math.PI / 180)
  const rimHeight = roof - 1 - rimZ
  stock.push(tools.use(cone(8.7, 8.7 + rimHeight * slope, rimHeight, [road.x, cameraY, rimZ])))
  const boreHeight = roof + 0.1 - (rimZ - 0.1)
  openings.push(tools.use(cone(7.4, 7.4 + boreHeight * slope, boreHeight, [road.x, cameraY, rimZ - 0.1])))

  // The removable lid must pass over the 21.4 mm shoulder of the wide lens.
  const wide = cameras.Wide
  stock.push(tools.use(cylinder(12.4, 2.2, [wide.x, cameraY, roof - 4])))
  openings.push(tools.use(cylinder(11.1, 2.2, [wide.x, cameraY, roof - 4.1])))
  openings.push(tools.use(cone(11.1, 11.7, 2.2, [wide.x, cameraY, roof - 2.1])))
  addWindows('Cabin', tools, stock, openings)
  using latchBacking = box(guide.latchWidth + 3, 1.4, 8, [guide.latchX - guide.latchWidth / 2 - 1.5, 12, guide.latchSeat - 1.5])
  stock.push(tools.use(placed(latchBacking, caseFrame)))
  using latchPocket = box(guide.latchWidth + 1, 2.4, 5.8, [guide.latchX - guide.latchWidth / 2 - 0.5, 13.6, guide.latchSeat - 0.25])
  openings.push(tools.use(placed(latchPocket, caseFrame)))
  using joined = union(stock)
  using opened = cut(joined, ...openings)
  return colorShape(clean(opened), blackPlastic)
}

export function lighting(name: Camera, indication = indications[0]!) {
  const x = cameras[name].x
  using filter = box(4, 4, 0.5, [x + 0.22 - 2, cameraY - 8.245 - 2, floor + 1.75])
  using window = colorShape(filter, [.078, .051, .063, 1])
  using diffuser = name === 'Cabin' ? undefined : statusDiffuser(name, indication)
  using sheets = assembly(diffuser ? { Diffuser: diffuser, 'IR window': window } : { 'IR window': window })
  return windowFrame(sheets, name)
}
