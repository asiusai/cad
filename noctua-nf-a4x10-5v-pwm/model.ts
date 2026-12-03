export const kind = 'component'
import { importGeometry } from '../src/import.ts'
import * as geometry from './geometry.ts'
import { init as initializeGeometry } from 'brepjs'
await initializeGeometry()
export default function build() { return component("FanHardware") }

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "noctua-nf-a4x10-5v-pwm", name: "noctua-nf-a4x10-5v-pwm", project: "noctua-nf-a4x10-5v-pwm" }) }
