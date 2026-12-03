export const kind = 'pcb'
import { init, defineParams } from 'brepjs'
import { assembly } from '../src/assembly.ts'
import { importGeometry } from '../src/import.ts'
import { item } from '../src/bom.ts'
import * as geometry from './geometry.ts'
await init()

export const source = { file: 'hardware/freecad/v0-dragon-q6a/v0-dragon-q6a.FCStd', sha256: '8383039ab49e238b681c9fd3787eb3d2586d77c3e3929bb70be039f7b440807d' }
export const nativeParts = ['G00015']
export const params = defineParams({
  factoryComponents: {
    type: 'boolean', default: false,
    description: 'Fit the USB-A ports, Ethernet, NVMe, AUX, HDMI, RTC, and PoE parts removed for Asius.',
  },
})

export default function build(p = params.values) {
  using board = importGeometry(geometry.base)
  if (!p.factoryComponents) return assembly({ 'dragon-q6a': board })
  using removed = importGeometry(geometry.factoryComponents)
  return assembly({ 'dragon-q6a': board, 'factory-components': removed })
}

/** Default populated board in the original assembly datum. */
export function component(name: 'G00015') {
  if (name !== 'G00015') throw Error('Unknown Dragon component: ' + name)
  return item(build(), { id: 'dragon-q6a', name: 'dragon-q6a', project: 'dragon-q6a' })
}
export function part(name: 'G00015', p = params.values) {
  if (name !== 'G00015') throw Error('Unknown Dragon part: ' + name)
  return build(p)
}
