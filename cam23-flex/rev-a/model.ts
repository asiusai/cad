export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from "../../src/import.ts"
import * as geometry from './geometry.ts'
await init()

export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "cam23-flex/rev-a" + (name === "board" ? "" : ":" + name), name: "cam23-flex/rev-a" + (name === "board" ? "" : "/" + name), project: "cam23-flex/rev-a" }) }
export default function build() { return component('board') }
