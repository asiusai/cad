export const kind = 'assembly'
import { assembly } from '../src/assembly.ts'
import { placed } from '../src/geometry.ts'
import caseParts, { caseItems, fitCase } from './case.ts'
import hardware from './parts.ts'
import compute, { nativeParts as computeParts, part as computePart } from '../compute/model.ts'
export { source } from './case.ts'
export const labels = {
  "CameraSupportBottom": "Case bottom",
  "Chamfer11_top": "Case top",
  "G00002": "Fan and clip",
  "G00015": "Dragon",
  "G01476": "Heatsink",
  "G01477": "Panda Rev A",
  "G01402": "USB-C PCB",
  "G01361": "UFS storage",
  "USBCSpacer": "USB-C spacer",
  "DragonThermalPad": "Thermal pad",
  "Extrude105_left_led": "Left diffuser",
  "Extrude105_right_led": "Right diffuser"
}

export default function build() {
  using shells = caseParts()
  using components = hardware()
  using module = installedCompute()
  const { shell, groups } = fitCase(shells, components, caseItems.steps.a)
  using fitted = shell
  return assembly({ Case: fitted, Compute: module, ...groups })
}

export function part(name: string) {
  if ((computeParts as readonly string[]).includes(name)) return installedCompute(name)
  return ['CameraSupportBottom', 'Chamfer11_top', 'Extrude105_left_led', 'Extrude105_right_led', 'IRSheetRoad', 'IRSheetWide'].includes(name)
    ? caseParts(name) : hardware(name)
}

function installedCompute(name?: string) {
  using module = name ? computePart(name) : compute()
  return placed(module, { position: [0, 0, 0], quaternion: [1, 0, 0, 0] })
}
