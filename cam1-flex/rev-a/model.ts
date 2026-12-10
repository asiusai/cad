export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from '../../src/import.ts'
import { assembly } from '../../src/assembly.ts'
import { item } from '../../src/bom.ts'
import * as geometry from './geometry.ts'
await init()

export function component(name: keyof typeof geometry) {
  // The flat board and the installed flex are the same part.
  const descriptor = { id: 'v0-cam1-flex', name: 'Cam1 flex rev A', project: 'cam1-flex/rev-a', type: 'pcb' }
  const marks = name.replace('Flex', 'Polarity') as keyof typeof geometry
  if (name.endsWith('Flex') && marks in geometry) {
    using body = importGeometry(geometry[name])
    using ink = importGeometry(geometry[marks])
    return item(assembly({ flex: body, polarity: ink }), descriptor)
  }
  return importGeometry(geometry[name], descriptor)
}
export default function build() { return component('board') }
