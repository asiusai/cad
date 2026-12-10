export const kind = 'pcb'
import { init, getSolids, getFaces, getFaceColor, colorFaces, getKernel, type AnyShape } from 'brepjs'
import { importGeometry } from "../../src/import.ts"
import { assembly } from '../../src/assembly.ts'
import { buildStep, item } from '../../src/bom.ts'
import { compound } from '../../src/geometry.ts'
import * as geometry from './geometry.ts'
await init()

/** Top of the board copper and mask in the KiCad export. Patch solids reach above it. */
const boardTop = 0.58

/** Keep the face colors of the export on a group of its solids. */
function group(source: AnyShape, solids: AnyShape[]) {
  const result = compound(solids)
  const colors = new Map<string, { rgba: [number, number, number, number]; faces: ReturnType<typeof getFaces> }>()
  for (const solid of solids) for (const face of getFaces(solid)) {
    const rgba = getFaceColor(source, face)
    if (!rgba) continue
    const key = JSON.stringify(rgba)
    if (!colors.has(key)) colors.set(key, { rgba: rgba as [number, number, number, number], faces: [] })
    colors.get(key)!.faces.push(face)
  }
  for (const { rgba, faces } of colors.values()) colorFaces(result, faces, rgba)
  return result
}

/** Build step: the PCBA (board and the U.FL connector J1) and the Bat Wireless BWGNSCNX25-25W4 patch, soldered on by hand.
 * The patch is a stock part of its own, so it is not part of the PCBA. */
export function component(name: keyof typeof geometry) {
  using exported = importGeometry(geometry[name])
  const solids = getSolids(exported)
  const top = (solid: AnyShape) => getKernel().boundingBox(solid.wrapped).max[2] > boardTop
  using pcb = item(group(exported, solids.filter(solid => !top(solid))), { id: 'v0-antenna', name: 'GNSS antenna PCBA rev A', project: 'antenna/rev-a', type: 'pcb' })
  using patch = item(group(exported, solids.filter(top)), { id: 'BWGNSCNX25-25W4', name: 'Bat Wireless BWGNSCNX25-25W4 GNSS patch', type: 'antenna' })
  return buildStep(assembly({ PCB: pcb, Patch: patch }), { id: 'v0-gnss', name: 'GNSS antenna', project: 'antenna/rev-a' })
}
export default function build() { return component('board') }
