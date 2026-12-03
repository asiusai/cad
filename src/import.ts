/** Purchased components and PCB snapshots only. Designed parts use brepjs operations. */
import { fromBREP, getFaces, colorFaces, as3D } from 'brepjs'
import { item, type Item } from './bom.ts'

export type Geometry = { brep: string; colors: number[][]; faces: number[]; source?: unknown }

export async function snapshot(data: Omit<Geometry, 'brep'> & { gzip: string }): Promise<Geometry> {
  const bytes = Uint8Array.from(atob(data.gzip), c => c.charCodeAt(0))
  const brep = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  return { brep, colors: data.colors, faces: data.faces, source: data.source }
}

/** Restore exact Component geometry and its per-face KiCad colors. */
export function importGeometry(data: Geometry, descriptor?: Item) {
  const result = fromBREP(data.brep)
  if (result.ok === false) throw Error(result.error.message)
  const board = as3D(result.value)
  const faces = getFaces(board)
  try {
    if (faces.length !== data.faces.length) throw Error('Component color data does not match its geometry')
    if (data.colors.some(rgba => rgba.length !== 4 || rgba.some(v => !Number.isFinite(v) || v < 0 || v > 1)) ||
      data.faces.some(index => !Number.isInteger(index) || index < 0 || index >= data.colors.length)) throw Error('Invalid Component color palette')
    for (let index = 0; index < data.colors.length; index++) {
      colorFaces(
        board,
        faces.filter((_, face) => data.faces[face] === index),
        data.colors[index] as [number, number, number, number],
      )
    }
    return descriptor ? item(board, descriptor) : board
  } catch (error) {
    board[Symbol.dispose]()
    throw error
  }
}
