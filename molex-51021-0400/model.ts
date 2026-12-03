export const kind = 'assembly'
import { init } from 'brepjs'
import { importGeometry } from '../src/import.ts'
import { assembly } from '../src/assembly.ts'
import { placed } from '../src/geometry.ts'
import contact from '../molex-50079-8100/model.ts'
import { housing } from './geometry.ts'
await init()

/** Cable plug: one purchased housing and four separately crimped contacts, at 1.25 mm pitch. */
export default function build() {
  using shell = importGeometry(housing, {
    id: '0510210400', name: 'Molex 51021-0400 housing', project: 'molex-51021-0400',
    source: 'https://www.molex.com/en-us/products/part-detail/510210400',
  })
  using terminal = contact()
  using c1 = placed(terminal, { position: [-1.875, 0, 0], quaternion: [0, 0, 0, 1] })
  using c2 = placed(terminal, { position: [-.625, 0, 0], quaternion: [0, 0, 0, 1] })
  using c3 = placed(terminal, { position: [.625, 0, 0], quaternion: [0, 0, 0, 1] })
  using c4 = placed(terminal, { position: [1.875, 0, 0], quaternion: [0, 0, 0, 1] })
  return assembly({ Housing: shell, Contacts: { Contact1: c1, Contact2: c2, Contact3: c3, Contact4: c4 } })
}
