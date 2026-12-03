export const kind = 'part'
import { init, defineParams } from 'brepjs'
import { finish, prism } from '../../src/geometry.ts'
import { component } from '../pcb/rev-a/model.ts'
import { SpacerThickness_profiles } from './profiles.ts'
import { blackPlastic } from '../../src/materials.ts'

await init()

export const source = { file: 'hardware/freecad/v0-usb-c/v0-usb-c.FCStd', sha256: '3fb1b7c27e6da23c166e5f682fe4f2c5c9a612df3deeaf70b45713d041615b26' }
export const nativeParts = ['PCB', 'USBCSpacer']
export const params = defineParams({
  thickness: { type: 'number', default: 0.4, min: 0.1, max: 3, unit: 'mm' },
})

export default function build(p = params.values) {
  return finish(prism(SpacerThickness_profiles, [0, 0, -p.thickness]), {
    refine: true, color: blackPlastic,
  })
}

export function components() { return { 'usb-c': component('PCB') } }

export function part(name: string, p = params.values) {
  if (name === 'PCB') return component('PCB')
  if (name === 'USBCSpacer') return build(p)
  throw Error('Unknown part: ' + name)
}
