export const kind = 'component'
import { init, type Vec3 } from 'brepjs'
import { cylinder, cut, finish } from '../src/geometry.ts'
import { item } from '../src/bom.ts'

await init()

export const descriptor = {
  id: 'threaded-insert-m2-3-3.2', name: 'M2 heat-set insert - OD3.2 × 3 mm', project: 'm2-insert',
}

// Purchased insert envelope, matching the native assembly. Thread and knurl are simplified.
export function component(at: Vec3 = [0, 0, 0]) {
  using body = cylinder(1.6, 3, at)
  using bore = cylinder(1, 3, at)
  return item(finish(cut(body, bore), { color: [.7215686275, .5490196078, .2509803922, 1] }), descriptor)
}

export default function build() { return component() }
