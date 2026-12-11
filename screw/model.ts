export const kind = 'component'
import { init, defineParams, interpolateCurve, wire, face, extrude, unwrap, sphere, colorShape, type Vec3 } from 'brepjs'
import { cylinder, cone, union, cut, common } from '../src/geometry.ts'
import { item } from '../src/bom.ts'
await init()

export const params = defineParams({
  diameter: { type: 'number', default: 2, min: 1, max: 12, unit: 'mm' },
  length: { type: 'number', default: 6, min: 1, max: 80, unit: 'mm' },
  head: { type: 'choice', default: 'domed', options: ['domed', 'countersunk'] },
  headDiameter: { type: 'number', default: 3.5, min: 1, max: 24, unit: 'mm' },
  headHeight: { type: 'number', default: 1.1, min: .2, max: 10, unit: 'mm' },
})

/** T6 envelope: countersunk length includes the head; domed length is measured under the head. Threads are simplified. */
export default function build(p = params.values) {
  if (p.headDiameter < p.diameter) throw Error('Head diameter must be at least the shaft diameter')
  if (!['domed', 'countersunk'].includes(p.head)) throw Error('Use a domed or countersunk head')
  const shaftLength = p.length - (p.head === 'countersunk' ? p.headHeight : 0)
  if (shaftLength <= 0) throw Error('Screw length must exceed countersunk head height')
  using shaft = cylinder(p.diameter / 2, shaftLength, [0, 0, -shaftLength])
  using head = p.head === 'countersunk'
    ? cone(p.diameter / 2, p.headDiameter / 2, p.headHeight)
    : domedHead(p.headDiameter / 2, p.headHeight)
  using blank = union([shaft, head])
  // Match the native compute_mount_screws.py six-lobe display profile.
  const depth = Math.min(.71, p.headHeight * .8)
  const points: Vec3[] = Array.from({ length: 96 }, (_, i) => {
    const angle = i * Math.PI / 48
    const radius = .70 + .15 * Math.cos(6 * angle)
    return [radius * Math.cos(angle), radius * Math.sin(angle), p.headHeight - depth]
  })
  using curve = unwrap(interpolateCurve(points, { periodic: true }))
  using outline = unwrap(wire([curve]))
  using profile = unwrap(face(outline))
  using drive = unwrap(extrude(profile, [0, 0, depth + .01]))
  const size = `M${p.diameter}x${p.length}-${p.head}-d${p.headDiameter}-h${p.headHeight}`
  return item(colorShape(cut(blank, drive), [.09, .098, .106, 1]), {
    id: stocked[size] ?? `screw-${size.toLowerCase()}-t6`,
    name: `M${p.diameter} × ${p.length} mm T6 ${p.head}`, project: 'screw', type: 'screw',
  })
}
/** Ops part IDs of the stocked screws. Other sizes get an ID from their dimensions. */
const stocked: Record<string, string> = {
  'M2x4-countersunk-d4-h1': 'screw-m2-t6-4mm',
  'M2x6-domed-d3.5-h1.1': 'screw-m2-t6-6mm',
  'M2x8-domed-d3.5-h1.1': 'screw-m2-t6-8mm',
  'M2x10-domed-d3.5-h1.1': 'screw-m2-t6-10mm',
}

function domedHead(radius: number, height: number) {
  const sphereRadius = (radius * radius + height * height) / (2 * height)
  using cap = sphere(sphereRadius, { at: [0, 0, height - sphereRadius] })
  using envelope = cylinder(radius, height)
  return common(cap, envelope)
}
