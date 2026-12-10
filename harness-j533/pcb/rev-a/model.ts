export const kind = 'pcb'
import { importGeometry } from '../../../src/import.ts'
import * as geometry from './geometry.ts'
import { init as initializeGeometry } from 'brepjs'
await initializeGeometry()
export default function build() { return component('HarnessPCB') }

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "harness-j533-pcb-rev-a", name: "J533 harness PCBA rev A", project: "harness-j533/pcb/rev-a", type: "pcb" }) }
