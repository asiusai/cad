export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from "../../src/import.ts"
import * as geometry from './geometry.ts'
await init()

export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: 'v0-panda', name: 'Panda rev B', project: 'panda/rev-b', type: 'pcb' }) }
export default function build() { return component('board') }
