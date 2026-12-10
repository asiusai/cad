export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from '../../src/import.ts'
import { assembly } from '../../src/assembly.ts'
import { item } from '../../src/bom.ts'
import * as geometry from './geometry.ts'
await init()

// The flat board holds both flexes. Each installed flex is its own part.
const flexes: Record<string, { id: string; name: string }> = {
  Cam2Flex: { id: 'v0-cam2-flex', name: 'Cam2 flex rev B' }, Cam3Flex: { id: 'v0-cam3-flex', name: 'Cam3 flex rev B' },
}
export function component(name: keyof typeof geometry) {
  const descriptor = { project: 'cam23-flex/rev-b', type: 'pcb', ...(flexes[name] ?? { id: 'v0-cam23-flex', name: 'Cam2 and Cam3 flex rev B' }) }
  const marks = name.replace('Flex', 'Polarity') as keyof typeof geometry
  if (name.endsWith('Flex') && marks in geometry) {
    using body = importGeometry(geometry[name])
    using ink = importGeometry(geometry[marks])
    return item(assembly({ flex: body, polarity: ink }), descriptor)
  }
  return importGeometry(geometry[name], descriptor)
}
export default function build() { return component('board') }
