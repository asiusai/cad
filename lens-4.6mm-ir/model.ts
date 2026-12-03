export const kind = 'component'
import { importGeometry } from '../src/import.ts'
import * as geometry from './geometry.ts'
import { lensHousing, lensGlass } from '../src/materials.ts'
import { init as initializeGeometry } from 'brepjs'
await initializeGeometry()
export default function build() { return component("G01843") }

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry({ ...geometry[name], colors: [lensHousing, lensGlass] }, { id: "lens-4.6mm-ir", name: "lens-4.6mm-ir", project: "lens-4.6mm-ir" }) }
