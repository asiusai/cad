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
export default function build() { return component('board') }

// Rev B has no EDL circuit. J1, J2 and J3 keep their rev A positions; the board ends 7.5 mm earlier on the J1 side.
// The export uses KiCad XY as (X, -Y). KiCad point (115, 107) is the origin of the saved v0 USB-C datum,
// which the rev A board, the USB-C spacer and the compute placement use.
const datum = [-115, 107] as const
// J3 (DRAGON-USB) in the rev B board: footprint origin and pad offsets, KiCad axes (Y down).
const j3 = [114.95, 105.68] as const
const signalPads = [
  [0, 0], [2.5, 0], [4.5, 0], [7, 0],
  [7.5, -1.5], [5.5, -1.5], [3.5, -1.5], [1.5, -1.5], [-0.5, -1.5],
  [0, -3.2], [2.5, -3.2], [4.5, -3.2], [7, -3.2],
]
const groundPads = [[-3.07, 2], [10.07, 2], [-3.07, -3.68], [10.07, -3.68]]
/** J3 pad centres in the saved board datum. */
const centre = ([x, y]: number[]) => [j3[0] + x! + datum[0], -(j3[1] + y!) + datum[1]]

/** Build step: the populated PCB and the 17 posts soldered into it. The board then goes on the Dragon. The export leaves out the J3 model. */
export function component(name: keyof typeof geometry) {
  using board = importGeometry(geometry[name], {
    id: 'v0-usb-c-pcba-rev-b', name: 'USB-C PCBA rev B', project: 'usb-c/pcb/rev-b', type: 'pcb',
  })
  using pcb = placed(board, { position: [datum[0], datum[1], 0], quaternion: [0, 0, 0, 1] })
  using signal = signalPin()
  using ground = groundPin()
  const instances: AnyShape[] = []
  const pins = (pin: AnyShape, pads: number[][], prefix: string, z: number) => Object.fromEntries(pads.map((pad, i) => {
    const [x, y] = centre(pad)
    const instance = placed(pin, { position: [x!, y!, z], quaternion: [0, 0, 0, 1] })
    instances.push(instance)
    return [prefix + (i + 1), instance]
  }))
  try {
    // The posts keep the rev A heights: the export uses the same Z datum (components seat at Z 0.995).
    return buildStep(assembly({
      PCB: pcb,
      'Signal pins': pins(signal, signalPads, 'P', 1.245),
      'Ground pins': pins(ground, groundPads, 'S', 0.995),
    }), { id: 'v0-usb-c-rev-b', name: 'USB-C board rev B', project: 'usb-c/pcb/rev-b' })
  } finally { instances.forEach(pin => pin[Symbol.dispose]()) }
}
