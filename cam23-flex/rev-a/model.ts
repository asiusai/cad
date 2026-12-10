export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from "../../src/import.ts"
import * as geometry from './geometry.ts'
await init()

export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "v0-cam23-flex-rev-a", name: "Cam2 and Cam3 flex rev A", project: "cam23-flex/rev-a", type: "pcb" }) }
export default function build() { return component('board') }
