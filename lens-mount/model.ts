export const kind = 'component'
import { importGeometry } from '../src/import.ts'
import * as geometry from './geometry.ts'
import { box, cylinder, shape, colorShape, init } from 'brepjs'

await init()

// Existing metal holder: measured 15.9 mm body, with the original ears and barrel.
// Z0 is the PCB back face; the holder contacts its front at Z1.6.
export default function build() {
  using blank = shape(box(15.9, 15.9, 7, { at: [0, 0, 5.1] })).fuseAll([box(20, 4, 7, { at: [0, 0, 5.1] }), cylinder(2, 7, { at: [-10, 0, 1.6] }), cylinder(2, 7, { at: [10, 0, 1.6] }), cylinder(7.75, 3, { at: [0, 0, 8.6] })]).val
  return colorShape(shape(blank).cutAll([box(14.5, 14.5, 5.5, { at: [0, 0, 4.35] }), cylinder(6, 10, { at: [0, 0, 1.6] }), cylinder(1, 7, { at: [-10, 0, 1.6] }), cylinder(1, 7, { at: [10, 0, 1.6] })]).val, '#292b2d')
}

/** Reuse a saved PCB or purchased instance in its original datum. */
export function component(name: keyof typeof geometry) { return importGeometry(geometry[name], { id: "lens-mount", name: "lens-mount", project: "lens-mount" }) }
