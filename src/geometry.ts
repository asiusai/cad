/** Exact sketch helpers for migrated designs. All dimensions use millimeters. */
import * as cad from 'brepjs'
import type { AnyShape, Edge, Vec3, OcctWasmAdapter } from 'brepjs'
import { assembly, type Assembly } from './assembly.ts'
import type { Components } from './model.ts'
import { copyItem } from './bom.ts'

export type Curve = { line?: Vec3[]; arc?: Vec3[]; circle?: [Vec3, Vec3, number];
  ellipse?: [Vec3, Vec3, Vec3, number, number]; spline?: { poles: Vec3[]; weights: number[];
  knots: number[]; multiplicities: number[]; degree: number; periodic: boolean; range: number[] } }
export type Pose = { position: Vec3; quaternion: [number, number, number, number] }
export const take = cad.unwrap

export function edge(data: Curve): Edge {
  if (data.line) return cad.line(data.line[0]!, data.line[1]!)
  if (data.arc) return cad.threePointArc(data.arc[0]!, data.arc[1]!, data.arc[2]!)
  if (data.circle) {
    const [at, axis, radius] = data.circle
    return cad.circle(radius, { at, axis })
  }
  if (data.ellipse) {
    const [at, axis, xDir, major, minor] = data.ellipse
    return take(cad.ellipse(major, minor, { at, axis, xDir }))
  }
  const s = data.spline!
  const adapter = cad.getKernel() as OcctWasmAdapter
  const kernel = adapter.retainedKernelOwner as unknown as {
    makeBSplineEdge(poles: number[], weights: number[], knots: number[], multiplicities: number[], degree: number, periodic: boolean): number
  }
  if (!kernel?.makeBSplineEdge) throw Error('Exact spline profiles require the pinned occt-wasm kernel')
  let result = cad.createEdge(adapter.adoptShape(kernel.makeBSplineEdge(s.poles.flat(), s.weights, s.knots, s.multiplicities, s.degree, s.periodic)))
  const [start, end] = adapter.curveParameters(result.wrapped)
  if (s.range[0]! > start + 1e-10) {
    const [discard, kept] = adapter.curveSplit(result.wrapped, s.range[0]!)
    cad.castShape(discard)[Symbol.dispose]()
    result[Symbol.dispose]()
    result = cad.createEdge(kept)
  }
  if (s.range[1]! < end - 1e-10) {
    const [kept, discard] = adapter.curveSplit(result.wrapped, s.range[1]!)
    cad.castShape(discard)[Symbol.dispose]()
    result[Symbol.dispose]()
    result = cad.createEdge(kept)
  }
  return result
}

export function wire(curves: Curve[]) {
  const edges = curves.map(edge)
  try {
    // Native wires can list disconnected edges before their connecting segments.
    // Feed the kernel one continuous chain; never accept a silently shortened wire.
    const pending = edges.slice(1), ordered = [edges[0]!]
    let end = cad.curveEndPoint(edges[0]!)
    while (pending.length) {
      const near = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]!)) < 1e-6
      const index = pending.findIndex(e => near(end, cad.curveStartPoint(e)) || near(end, cad.curveEndPoint(e)))
      if (index < 0) throw Error('Sketch edges do not form one connected wire')
      const next = pending.splice(index, 1)[0]!
      end = near(end, cad.curveStartPoint(next)) ? cad.curveEndPoint(next) : cad.curveStartPoint(next)
      ordered.push(next)
    }
    const result = take(cad.wire(ordered))
    if (cad.getEdges(result).length !== edges.length) { result[Symbol.dispose](); throw Error('Kernel omitted sketch edges') }
    return result
  }
  finally { edges.forEach(e => e[Symbol.dispose]()) }
}

export function profile(loops: Curve[][]) {
  const wires = loops.map(wire)
  try { return take(cad.face(wires[0]!, wires.slice(1))) }
  finally { wires.forEach(w => w[Symbol.dispose]()) }
}

export function prism(profiles: Curve[][][], vector: Vec3) {
  const solids = profiles.map(loops => {
    using face = profile(loops)
    return take(cad.extrude(face, vector))
  })
  try { return union(solids) }
  finally { solids.forEach(s => s[Symbol.dispose]()) }
}

/** Bottom corner placement, matching FreeCAD primitives. */
export function box(w: number, d: number, h: number, at: Vec3 = [0, 0, 0]) {
  using stock = cad.box(w, d, h)
  return cad.translate(stock, at)
}
export const cylinder = (r: number, h: number, at: Vec3 = [0, 0, 0], axis: Vec3 = [0, 0, 1]) => cad.cylinder(r, h, { at, axis })
export const cone = (r1: number, r2: number, h: number, at: Vec3 = [0, 0, 0], axis: Vec3 = [0, 0, 1]) => cad.cone(r1, r2, h, { at, axis })
export const copy = (s: AnyShape): AnyShape => copyItem(s, (s as Assembly).cadParts ? assembly((s as Assembly).cadParts) : cad.translate(s, [0, 0, 0]))
export const compound = (items: AnyShape[]) => cad.compound(items)
export const cut = (base: AnyShape, ...tools: AnyShape[]) => take(cad.cutAll(base as any, tools.flatMap(tool => cad.getSolids(tool)) as any, { simplify: false, unsafe: true }))
export const common = (a: AnyShape, b: AnyShape) => take(cad.intersect(a as any, b as any, { simplify: false, unsafe: true }))
export function commonAll(items: AnyShape[]) {
  let result = copy(items[0]!)
  try {
    for (const item of items.slice(1)) {
      const next = common(result, item); result[Symbol.dispose](); result = next
    }
    return result
  } catch (error) { result[Symbol.dispose](); throw error }
}
export function translated(tool: AnyShape, position: Vec3) {
  try { return move(tool, position) } finally { tool[Symbol.dispose]() }
}
export function addTool(base: AnyShape, tool: AnyShape) {
  try { return union([base, tool]) } finally { tool[Symbol.dispose]() }
}
export function subtractTool(base: AnyShape, tool: AnyShape) {
  try { return cut(base, tool) } finally { tool[Symbol.dispose]() }
}
export function union(items: AnyShape[]) {
  if (!items.length) return cad.compound([])
  let result = copy(items[0]!)
  try {
    for (const item of items.slice(1)) {
      const next = take(cad.fuse(result as any, item as any, { simplify: false, unsafe: true }))
      result[Symbol.dispose]()
      result = next
    }
    return result
  } catch (error) { result[Symbol.dispose](); throw error }
}
export const clean = (s: AnyShape) => take(cad.simplify(s))
export const repair = (s: AnyShape) => take(cad.fixShape(s))
export const move = (s: AnyShape, p: Vec3) => cad.translate(s, p)
export const mirror = (s: AnyShape, at: Vec3, normal: Vec3) => cad.mirror(s, { at, normal })
export const matrix = (s: AnyShape, m: number[][]) => take(cad.applyMatrix(s, m as any))

/** XYZW quaternion; rotate first, then translate. Rigid transforms retain face colors. */
export function placed(s: AnyShape, pose: Pose): AnyShape {
  if ((s as Assembly).cadParts) {
    const temporary: AnyShape[] = []
    const visit = (parts: Components): Components => Object.fromEntries(Object.entries(parts).map(([name, item]) => {
      if ((item as AnyShape).wrapped) {
        const result = placed(item as AnyShape, pose)
        temporary.push(result)
        return [name, result]
      }
      return [name, visit(item as Components)]
    }))
    try { return copyItem(s, assembly(visit((s as Assembly).cadParts))) }
    finally { temporary.forEach(s => s[Symbol.dispose]()) }
  }
  const { position, quaternion: q } = pose
  const length = Math.hypot(q[0], q[1], q[2])
  if (length < 1e-15) return copyItem(s, cad.translate(s, position))
  return copyItem(s, cad.locate(s, [
    { type: 'rotate', angle: 2 * Math.atan2(length, q[3]) * 180 / Math.PI, axis: q.slice(0, 3).map(v => v / length) as Vec3 },
    { type: 'translate', v: position },
  ]))
}

/** Apply feature finishing steps, releasing their intermediate handles. */
export function finish(shape: AnyShape, options: { refine?: boolean; placement?: Pose; color?: number[] } = {}) {
  let result = shape
  try {
    if (options.refine) {
      const next = clean(result); result[Symbol.dispose](); result = next
    }
    if (options.placement) {
      const next = placed(result, options.placement); result[Symbol.dispose](); result = next
    }
    if (options.color) cad.colorShape(result, options.color as [number, number, number, number])
    return result
  } catch (error) { result[Symbol.dispose](); throw error }
}

export function signature(e: Edge) {
  const kernel = cad.getKernel(), bounds = kernel.boundingBox(e.wrapped)
  return [...bounds.min, ...bounds.max, kernel.length(e.wrapped)]
}

/** Geometry-based selectors survive changes in kernel edge numbering. */
export function selectEdges(s: AnyShape, expected: number[][], curves?: Curve[]) {
  const all = cad.getEdges(s), chosen: Edge[] = []
  const signatures = new Map(all.map(e => [e, signature(e)]))
  try {
    for (const [index, target] of expected.entries()) {
      const matches = all.filter(e => signatures.get(e)!.every((v, i) => Math.abs(v - target[i]!) < 1e-4))
      if (matches.length === 1) { chosen.push(matches[0]!); continue }
      if (curves?.[index]) {
        using original = edge(curves[index]!)
        const kernel = cad.getKernel(), length = kernel.length(original.wrapped)
        const pieces = all.filter(e => kernel.length(e.wrapped) <= length + 1e-5 && [0, .25, .5, .75, 1].every(t => {
          using point = cad.vertex(cad.curvePointAt(e, t))
          return kernel.distance(original.wrapped, point.wrapped).value < 1e-6
        }))
        if (Math.abs(pieces.reduce((sum, e) => sum + kernel.length(e.wrapped), 0) - length) < 1e-5) {
          chosen.push(...pieces); continue
        }
      }
      throw Error(`Edge ${index}: expected one match, found ${matches.length}`)
    }
    return chosen
  } catch (error) { throw error }
}
export function round(s: AnyShape, radius: number, expected: number[][], curves?: Curve[]) {
  const edges = selectEdges(s, expected, curves)
  return take(cad.fillet(s as any, edges, radius))
}
export function bevel(s: AnyShape, radius: number, expected: number[][], curves?: Curve[]) {
  const edges = selectEdges(s, expected, curves)
  using result = take(cad.chamfer(s as any, edges, radius))
  return repair(result)
}
export function loft(sections: Curve[][], ruled = true) {
  const wires = sections.map(wire)
  try { return take(cad.loft(wires, { ruled })) }
  finally { wires.forEach(w => w[Symbol.dispose]()) }
}
export function revolve(loops: Curve[][], at: Vec3, axis: Vec3, degrees = 360) {
  using section = profile(loops)
  return take(cad.revolve(section, { at, axis, angle: degrees * Math.PI / 180 }))
}
