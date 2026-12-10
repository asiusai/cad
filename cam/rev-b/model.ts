export const kind = 'pcb'
import { importGeometry } from '../../src/import.ts'
import { placed } from '../../src/geometry.ts'
import * as geometry from './geometry.ts'
import { init as initializeGeometry } from 'brepjs'
await initializeGeometry()
export default function build() { return component() }

/** Center the native board at the lens axis while preserving its installed Z datum. */
export function component() {
  using board = importGeometry(geometry.board, { id: 'v0-cam', name: 'Camera PCBA rev B', project: 'cam/rev-b', type: 'pcb' })
  return placed(board, { position: [-114, 110, 0], quaternion: [0, 0, 0, 1] })
}
