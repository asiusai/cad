export const kind = 'part'
import { init, defineParams } from 'brepjs'
import { finish, prism } from '../../src/geometry.ts'
import { component } from '../pcb/rev-b/model.ts'
import { SpacerThickness_profiles } from './profiles.ts'
import { blackPlastic } from '../../src/materials.ts'
import { item } from '../../src/bom.ts'

await init()

export const source = { file: 'hardware/freecad/v0-usb-c/v0-usb-c.FCStd', sha256: '3fb1b7c27e6da23c166e5f682fe4f2c5c9a612df3deeaf70b45713d041615b26' }
export const nativeParts = ['PCB', 'USBCSpacer']
export const params = defineParams({
  thickness: { type: 'number', default: 0.4, min: 0.1, max: 3, unit: 'mm' },
})

/** The printed spacer under the USB-C board. Rev A and rev B use the same spacer. */
export const spacerItem = { id: 'v0-usb-c-spacer', name: 'USB-C spacer', project: 'usb-c/spacer', type: '3dprint' }
export default function build(p = params.values) {
  return item(finish(prism(SpacerThickness_profiles, [0, 0, -p.thickness]), {
    refine: true, color: blackPlastic,
  }), spacerItem)
}

export function components() { return { 'usb-c': component('board') } }

export function part(name: string, p = params.values) {
  if (name === 'PCB') return component('board')
  if (name === 'USBCSpacer') return build(p)
  throw Error('Unknown part: ' + name)
}
