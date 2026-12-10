export const kind = 'pcb'
import { init } from 'brepjs'
import { importGeometry } from '../../../src/import.ts'
import { placed } from '../../../src/geometry.ts'
import * as geometry from './geometry.ts'
await init()

export default function build() { return component('PCB') }

/** Keep the enclosure's saved board origin while using the corrected native connector placements. */
export function component(name: 'PCB' | 'board') {
  const board = importGeometry(geometry.board, { id: 'harness-box-pcb-rev-a', name: 'Harness box PCBA rev A', project: 'harness-box/pcb/rev-a', type: 'pcb' })
  if (name === 'board') return board
  if (name !== 'PCB') { board[Symbol.dispose](); throw Error('Unknown PCB component: ' + name) }
  try { return placed(board, { position: [-110.05, 111.3, 0], quaternion: [0, 0, 0, 1] }) }
  finally { board[Symbol.dispose]() }
}
