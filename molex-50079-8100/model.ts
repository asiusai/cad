export const kind = 'component'
import { init, colorShape } from 'brepjs'
import { box, cylinder, union, cut } from '../src/geometry.ts'
import { item } from '../src/bom.ts'
await init()

export const source = {
  url: 'https://www.molex.com/content/dam/molex/molex-dot-com/products/automated/en-us/salesdrawingpdf/500/50079/500798000_sd.pdf?inline=',
  accuracy: 'Simplified formed contact in its crimped state. Spring and crimp details are approximate.',
}

/** 3.3 mm contact envelope, in the 51021 housing datum; the mating end points toward -Y. */
export default function build() {
  using shell = box(.5, 1.8, .75, [-.25, -1.15, -.7])
  using opening = box(.34, 1.82, .5, [-.17, -1.16, -.6])
  using socket = cut(shell, opening)
  using barrel = cylinder(.45, 1.5, [0, .65, -.25], [0, 1, 0])
  using wire = cylinder(.32, 1.52, [0, .64, -.25], [0, 1, 0])
  using crimp = cut(barrel, wire)
  using latch = box(.2, .45, .2, [-.1, -.1, .05])
  return item(colorShape(union([socket, crimp, latch]), [.72, .74, .76, 1]), {
    id: '0500798100', name: 'Molex 50079-8100 contact', project: 'molex-50079-8100', source: source.url,
  })
}
