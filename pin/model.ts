export const kind = 'component'
import { init, colorShape } from 'brepjs'
import { cylinder } from '../src/geometry.ts'
import { item } from '../src/bom.ts'
await init()

/** Generic straight pin envelope. Cut to fit; top at Z=0, shaft toward negative Z. */
export default function build() {
  return item(colorShape(cylinder(.254, 3.68, [0, 0, -3.68]), [.6784313725490196, .7098039215686275, .7411764705882353, 1]), {
    id: 'pin', name: 'Pin', project: 'pin',
  })
}
