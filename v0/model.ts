export const kind = 'assembly'
export const preview = true
// Asius v0: Panda rev B, USB-C rev B, GNSS shield board, and the rev B enclosure.
import { assembly } from '../src/assembly.ts'
import caseParts, { fitCase } from './case.ts'
import hardware from './parts.ts'
import { installedCompute, nativeParts as computeParts } from '../compute/model.ts'
import antenna, { boardTop } from './antenna.ts'
export { source } from './case.ts'
export const labels = {
  "CameraSupportBottom": "Case bottom",
  "Chamfer11_top": "Case top",
  "G00002": "Fan and clip",
  "G00015": "Dragon",
  "G01476": "Heatsink",
  "G01477": "Panda Rev B",
  "G01402": "USB-C PCB",
  "G01361": "UFS storage",
  "USBCSpacer": "USB-C spacer",
  "DragonThermalPad": "Thermal pad",
  "Extrude105_left_led": "Left diffuser",
  "Extrude105_right_led": "Right diffuser",
}

/** The two Dragon-side heatsink screws (M2 x 10 mm) clamp the GNSS antenna board and its H5/H6 spacers directly to the compute module. */
const antennaHeatsinkScrew = { length: 10, seat: boardTop }

export default function build() {
  using shells = caseParts()
  using components = hardware()
  using module = installedCompute(undefined, antennaHeatsinkScrew)
  using gnss = antenna()
  // Build steps: the case (shells, diffusers, inserts), the compute module, the GNSS antenna board, and the camera module.
  const { shell, groups } = fitCase(shells, components)
  using fitted = shell
  return assembly({ Case: fitted, Compute: module, 'GNSS antenna': gnss, ...groups })
}

export function part(name: string) {
  if ((computeParts as readonly string[]).includes(name)) return installedCompute(name, antennaHeatsinkScrew)
  if (['CameraSupportBottom', 'Chamfer11_top', 'Extrude105_left_led', 'Extrude105_right_led'].includes(name)) return caseParts(name)
  if (name === 'GNSS antenna') return antenna()
  return hardware(name)
}
