export const kind = 'pcb'
import { importGeometry } from '../../../src/import.ts'
import { assembly } from '../../../src/assembly.ts'
import { buildStep } from '../../../src/bom.ts'
import { placed } from '../../../src/geometry.ts'
import signalPin from '../../../pin/model.ts'
import groundPin from '../../../mill-max-9022/model.ts'
import * as geometry from './geometry.ts'
import { init, type AnyShape } from 'brepjs'
await init()
export default function build() { return component('PCB') }

// J3 pad centers in the saved board datum.
const signalPositions = [
  [-0.05, 1.32], [2.45, 1.32], [4.45, 1.32], [6.95, 1.32],
  [7.45, 2.82], [5.45, 2.82], [3.45, 2.82], [1.45, 2.82], [-0.55, 2.82],
  [-0.05, 4.52], [2.45, 4.52], [4.45, 4.52], [6.95, 4.52],
]
const groundPositions = [[-3.12, -0.68], [10.02, -0.68], [-3.12, 5], [10.02, 5]]

/** Build step: the populated PCB and the 17 posts soldered into it. The board then goes on the Dragon. */
export function component(name: keyof typeof geometry) {
  using pcb = importGeometry(geometry[name], {
    id: 'v0-usb-c-pcba', name: 'USB-C PCBA rev A', project: 'usb-c/pcb/rev-a', type: 'pcb',
  })
  using signal = signalPin()
  using ground = groundPin()
  const instances: AnyShape[] = []
  const pins = (pin: AnyShape, positions: number[][], prefix: string, z: number) => Object.fromEntries(positions.map(([x, y], i) => {
    const instance = placed(pin, { position: [x, y, z], quaternion: [0, 0, 0, 1] })
    instances.push(instance)
    return [prefix + (i + 1), instance]
  }))
  try {
    return buildStep(assembly({
      PCB: pcb,
      'Signal pins': pins(signal, signalPositions, 'P', 1.245),
      'Ground pins': pins(ground, groundPositions, 'S', 0.995),
    }), { id: 'v0-usb-c', name: 'USB-C board rev A', project: 'usb-c/pcb/rev-a' })
  } finally { instances.forEach(pin => pin[Symbol.dispose]()) }
}
