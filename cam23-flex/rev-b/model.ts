export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from '../../src/import.ts'
import { assembly } from '../../src/assembly.ts'
import { item } from '../../src/bom.ts'
import * as geometry from './geometry.ts'
await init()

export function component(name: keyof typeof geometry) {
  const project = 'cam23-flex/rev-b'
  const descriptor = { id: project + (name === 'board' ? '' : ':' + name), name: project + (name === 'board' ? '' : '/' + name), project }
  const marks = name.replace('Flex', 'Polarity') as keyof typeof geometry
  if (name.endsWith('Flex') && marks in geometry) {
    using body = importGeometry(geometry[name])
    using ink = importGeometry(geometry[marks])
    return item(assembly({ flex: body, polarity: ink }), descriptor)
  }
  return importGeometry(geometry[name], descriptor)
}
export default function build() { return component('board') }
