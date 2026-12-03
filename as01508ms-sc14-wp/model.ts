export const kind = 'component'
import { init } from 'brepjs'
import { importGeometry } from '../src/import.ts'
import { speaker } from './geometry.ts'
await init()

/** Purchased speaker, in the Panda rev-A assembly datum. Fitted by hand. */
export default function build() {
  return importGeometry(speaker, { id: 'AS01508MS-SC14-WP', name: 'AS01508MS-SC14-WP', project: 'as01508ms-sc14-wp' })
}
