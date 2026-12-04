import { colorShape, type AnyShape, type Vec3 } from 'brepjs'
import { item } from '../src/bom.ts'
import { assembly } from '../src/assembly.ts'
import { box, clean, cut, cylinder, prism, union } from '../src/geometry.ts'
import { guide, panda, plug } from './layout.ts'

const finish: [number, number, number, number] = [0.105, 0.165, 0.19, 1]
const base = -16
const foot = plug.shoulder - plug.length
const clampBack = panda.y - 0.3
const clampFront = panda.y + 0.35
const clampDepth = 5.25
const screwSpacing = 21
const screwZ = -9.5
const adjustment = 2.5

function polygon(points: Vec3[], direction: Vec3) {
  return prism([[points.map((p, i) => ({ line: [p, points[(i + 1) % points.length]!] }))]], direction)
}

function alongX(x: number, width: number, yz: number[][]) {
  return polygon(yz.map(([y, z]) => [x, y!, z!]), [width, 0, 0])
}

function acrossY(y: number, depth: number, xz: number[][]) {
  return polygon(xz.map(([x, z]) => [x!, y, z!]), [0, depth, 0])
}

// The rear jaw stays fixed. The front jaw carries the cable ledge and slides vertically.
function rearJawPocket() {
  return box(plug.width + 0.4, 12, 17,
    [panda.x - plug.width / 2 - 0.2, panda.y - plug.depth / 2, base - 0.1])
}

export function cradle() {
  using parts = new DisposableStack()
  const stock = [parts.use(box(95, 8, 14, [-47.5, -24, base]))]
  const holes = [parts.use(rearJawPocket())]
  const add = (solid: ReturnType<typeof polygon>) => stock.push(parts.use(solid))

  // Four bolt holes on the rear mounting plane. The center stays open behind the fan.
  for (const sign of [-1, 1]) {
    const x = sign * 52.5
    add(acrossY(-27, 4, [[sign * 42, base], [sign * 54.5, base], [sign * 57, -13.5],
      [sign * 57, 14.5], [sign * 54.5, 17], [sign * 46, 17], [sign * 42, 4]]))
    for (const z of [-10, 11]) holes.push(parts.use(cylinder(2.25, 5, [x, -27.5, z], [0, 1, 0])))

    // Two seats establish Z0 independently of the USB connector.
    const x0 = sign < 0 ? -48.65 : 27
    add(alongX(x0, sign < 0 ? 19.15 : 21.65, [[-24, base], [14.5, base], [19, -11.5], [19, 0], [-24, 0]]))
    const cornerX = sign < 0 ? -48.65 : 30
    add(alongX(cornerX, sign < 0 ? 18.65 : 13.5, [[-18.65, -1], [-15.35, -1], [-15.35, 25], [-16.85, 29], [-18.65, 29]]))
    const frontX = sign < 0 ? -48.65 : 38
    add(alongX(frontX, 10.65, [[15.35, -1], [18.65, -1], [18.65, 29], [16.85, 29], [15.35, 25]]))
    for (const y of (sign < 0 ? [-18.65, 10.8] : [10.8])) {
      add(acrossY(y, 7.85, [[sign * 45.85, -1], [sign * 48.65, -1], [sign * 48.65, 29],
        [sign * 47.15, 29], [sign * 45.85, 25]]))
    }
  }

  add(alongX(guide.keyX - guide.keyWidth / 2, guide.keyWidth,
    [[-16, -1], [-13.9, -1], [-13.9, guide.keyTop - 3], [-15.5, guide.keyTop], [-16, guide.keyTop]]))
  // Upper ramp opens the latch on insertion. Pull the exposed tab toward +Y to release.
  const z = guide.latchSeat
  add(alongX(guide.latchX - guide.latchWidth / 2, guide.latchWidth, [
    [15.65, -1], [18.65, -1], [18.65, 1], [17.45, 4], [17.45, z + 6],
    [20, z + 8], [20, z + 10], [17.65, z + 10], [15.65, z + 6],
    [15.65, z + 4.4], [13.95, z + 1.1], [13.95, z], [15.65, z],
  ]))

  add(box(29, clampBack + 24, 15, [panda.x - 14.5, -24, base]))
  for (const x of [panda.x - screwSpacing / 2, panda.x + screwSpacing / 2]) {
    // M3 heat-set inserts, 4.0 mm pilot, 5.5 mm deep.
    holes.push(parts.use(cylinder(2, 5.6, [x, clampBack + 0.1, screwZ], [0, -1, 0])))
  }
  using joined = union(stock)
  using opened = cut(joined, ...holes)
  return colorShape(clean(opened), finish)
}

export function cableCap() {
  const jawBase = foot - 3.5
  using block = box(29, clampDepth, -3 - jawBase, [panda.x - 14.5, clampFront, jawBase])
  const shelfY = panda.y - plug.depth / 2 + 0.25
  using ledge = box(plug.width - 0.1, clampFront - shelfY + 1, foot - jawBase,
    [panda.x - (plug.width - 0.1) / 2, shelfY, jawBase])
  using jaw = union([block, ledge])
  using pocket = box(plug.width + 0.4, 12, 16, [panda.x - plug.width / 2 - 0.2, panda.y + plug.depth / 2 - 12, foot])
  using cableExit = box(6.6, 12, foot - jawBase + 0.2, [panda.x - 3.3, panda.y + 3.3 - 12, jawBase - 0.1])
  using parts = new DisposableStack()
  const slots = []
  for (const x of [panda.x - screwSpacing / 2, panda.x + screwSpacing / 2]) {
    const y = clampFront - 0.1, radius = 1.7
    const a = screwZ - adjustment, b = screwZ + adjustment
    slots.push(parts.use(prism([[[{ line: [[x - radius, y, a], [x - radius, y, b]] },
      { arc: [[x - radius, y, b], [x, y, b + radius], [x + radius, y, b]] },
      { line: [[x + radius, y, b], [x + radius, y, a]] },
      { arc: [[x + radius, y, a], [x, y, a - radius], [x - radius, y, a]] }]]], [0, clampDepth + 0.2, 0])))
  }
  using opened = cut(jaw, pocket, cableExit, ...slots)
  return colorShape(clean(opened), finish)
}

export function clampHardware() {
  using parts = new DisposableStack()
  const hardware: Record<string, AnyShape> = {}
  for (const [i, x] of [panda.x - screwSpacing / 2, panda.x + screwSpacing / 2].entries()) {
    const axis: Vec3 = [0, -1, 0], face = clampFront + clampDepth
    const washer = parts.use(cylinder(3.5, 0.5, [x, face + 0.5, screwZ], axis))
    const washerHole = parts.use(cylinder(1.6, 0.7, [x, face + 0.6, screwZ], axis))
    const ring = parts.use(cut(washer, washerHole))
    hardware['Washer ' + (i + 1)] = item(colorShape(ring, [.45, .47, .48, 1]), { id: 'm3-washer', name: 'M3 flat washer' })
    const shaft = parts.use(cylinder(1.5, 10, [x, face + 0.5, screwZ], axis))
    const head = parts.use(cylinder(2.75, 3, [x, face + 3.5, screwZ], axis))
    const bolt = parts.use(union([head, shaft]))
    const hex: Vec3[] = Array.from({ length: 6 }, (_, j) => {
      const t = j * Math.PI / 3, r = 2.5 / Math.sqrt(3)
      return [x + r * Math.cos(t), face + 3.6, screwZ + r * Math.sin(t)]
    })
    const drive = parts.use(polygon(hex, [0, -1.6, 0]))
    const screw = parts.use(cut(bolt, drive))
    hardware['Screw ' + (i + 1)] = item(colorShape(screw, [.15, .16, .17, 1]), { id: 'm3x10-shcs', name: 'M3 x 10 socket head screw' })
    const outer = parts.use(cylinder(2.25, 4, [x, clampBack, screwZ], axis))
    const bore = parts.use(cylinder(1.5, 4.2, [x, clampBack + 0.1, screwZ], axis))
    const insert = parts.use(cut(outer, bore))
    hardware['Insert ' + (i + 1)] = item(colorShape(insert, [.58, .36, .12, 1]), { id: 'm3-insert-4', name: 'M3 x 4 mm heat-set insert' })
  }
  return assembly(hardware)
}

// Nominal cable envelope for inspecting the clamp, shoulder and connector reach.
export function dataCable() {
  using body = box(plug.width, plug.depth, plug.length, [panda.x - plug.width / 2, panda.y - plug.depth / 2, foot])
  using cord = cylinder(2.2, 18, [panda.x, panda.y, foot - 18])
  const nose = (radius: number, z: number, length: number) => {
    const straight = 2.92
    const a: Vec3 = [panda.x - straight, panda.y - radius, z], b: Vec3 = [panda.x + straight, a[1], z]
    const c: Vec3 = [b[0], panda.y + radius, z], d: Vec3 = [a[0], c[1], z]
    return prism([[[{ line: [a, b] }, { arc: [b, [b[0] + radius, panda.y, z], c] },
      { line: [c, d] }, { arc: [d, [a[0] - radius, panda.y, z], a] }]]], [0, 0, length])
  }
  using metal = nose(1.2, plug.shoulder, plug.nose)
  using inside = nose(1.02, plug.shoulder - 0.1, plug.nose + 0.2)
  using shell = cut(metal, inside)
  using jacket = union([body, cord])
  return assembly({
    Overmold: colorShape(jacket, [.055, .055, .06, 1]),
    'Plug shell': colorShape(shell, [.66, .68, .69, 1]),
  })
}
