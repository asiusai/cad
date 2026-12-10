export const kind = 'pcb'
import { importGeometry } from '../../../src/import.ts'
import * as geometry from './geometry.ts'
import { init as initializeGeometry } from 'brepjs'
await initializeGeometry()
export default function build() { return component("board") }

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "gnss-pcb-rev-a", name: "GNSS PCBA rev A", project: "gnss/pcb/rev-a", type: "pcb" }) }
