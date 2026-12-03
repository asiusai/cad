export const kind = 'component'
import { init } from 'brepjs'
import { importGeometry } from '../src/import.ts'
import { pin } from './geometry.ts'
await init()

/** Saved ground post, with the head underside at Z=0 and the stem toward negative Z. */
export default function build() {
  return importGeometry(pin, {
    id: '9022-0-00-15-00-00-33-0', name: 'Mill-Max 9022 ground pin', project: 'mill-max-9022',
  })
}
