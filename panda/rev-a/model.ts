export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from "../../src/import.ts"
import * as geometry from './geometry.ts'
import { assembly } from '../../src/assembly.ts'
import speaker from '../../as01508ms-sc14-wp/model.ts'
await init()
export function component(name: keyof typeof geometry) {
  using pcb = importGeometry(geometry[name], { id: 'panda/rev-a:pcb', name: 'Panda rev-A PCBA', project: 'panda/rev-a' })
  using fittedSpeaker = speaker()
  return assembly({ PCB: pcb, Speaker: fittedSpeaker })
}
export default function build() { return component("board") }
