// Corrugated insert: three rectangles, each with parallel scores only.
import { colorShape, type AnyShape } from 'brepjs'
import { box, cut, union } from '../src/geometry.ts'
import { item } from '../src/bom.ts'
import * as L from './layout.ts'

/** Brown corrugated board. */
export const kraft: [number, number, number, number] = [.74, .58, .38, 1]

const t = L.board

function solid(panels: [number, number, number, number, number, number][]) {
  const parts = panels.map(([x0, y0, z0, x1, y1, z1]) => box(x1 - x0, y1 - y0, z1 - z0, [x0, y0, z0]))
  try { return union(parts) }
  finally { parts.forEach(s => s[Symbol.dispose]()) }
}

/** A: base under the whole tray, end wall at the left box wall, divider to the accessory bay. */
export function cradle() {
  const { x0, x1 } = L.cradle, y0 = L.insertFront, y1 = L.insertBack
  const shape = solid([
    [x0, y0, 0, x1, y1, t],
    [x0, y0, 0, x0 + t, y1, L.padBottom],
    [x1 - t, y0, 0, x1, y1, L.padBottom],
  ])
  return item(colorShape(shape, kraft), { id: 'v0-pack-cradle', name: 'v0 pack cradle (A)', project: 'v0-packaging', type: 'other' })
}

/** B: device pocket floor and two closed crush tubes along the lens face and the back face. */
export function tray(tube: number) {
  const p = L.tray(tube), z0 = L.trayFloor, z1 = L.padBottom
  const side = (front: boolean): [number, number, number, number, number, number][] => {
    const outer0 = front ? p.front : p.back - t
    const inner0 = front ? p.pocket0 - t : p.pocket1
    const top0 = front ? p.front : p.pocket1
    const tab0 = front ? p.front + t : p.back - t - p.tab
    return [
      [p.x0, outer0, z0, p.x1, outer0 + t, z1],
      [p.x0, top0, z1 - t, p.x1, top0 + tube, z1],
      [p.x0, inner0, z0, p.x1, inner0 + t, z1],
      [p.x0, tab0, z0, p.x1, tab0 + p.tab, z0 + t],
    ]
  }
  const shape = solid([[p.x0, p.pocket0 - t, z0, p.x1, p.pocket1 + t, z0 + t], ...side(true), ...side(false)])
  return item(colorShape(shape, kraft), { id: 'v0-pack-tray', name: 'v0 pack tray (B)', project: 'v0-packaging', type: 'other' })
}

/** C: flat pad over the device and the bay, under the lid. */
export function topPad() {
  const p = L.topPad
  const shape = box(p.x1 - p.x0, p.y1 - p.y0, t, [p.x0, p.y0, L.padBottom])
  return item(colorShape(shape, kraft), { id: 'v0-pack-top-pad', name: 'v0 pack top pad (C)', project: 'v0-packaging', type: 'other' })
}

/** One flat blank with 1 mm wide, 0.8 mm deep score grooves across its width. */
function blank(panels: number[], width: number, at: [number, number]) {
  const length = panels.reduce((a, b) => a + b, 0)
  const plate = box(length, width, t, [at[0], at[1], 0])
  if (panels.length < 2) return plate
  const grooves: AnyShape[] = []
  let x = at[0]
  for (const panel of panels.slice(0, -1)) {
    x += panel
    grooves.push(box(1, width + 2, .8, [x - .5, at[1] - 1, t - .8]))
  }
  try { return cut(plate, ...grooves) }
  finally { plate[Symbol.dispose](); grooves.forEach(s => s[Symbol.dispose]()) }
}

/** The three blanks laid flat for cutting: A top left, C top right, B below. */
export function flatBlanks(tube: number): Record<string, AnyShape> {
  const b = L.blanks(tube)
  const cradleLength = b.cradle.panels.reduce((a, v) => a + v, 0)
  return {
    'Cradle A blank': item(colorShape(blank(b.cradle.panels, b.cradle.width, [0, 0]), kraft),
      { id: 'v0-pack-cradle', name: 'v0 pack cradle (A)', project: 'v0-packaging', type: 'other' }),
    'Top pad C blank': item(colorShape(blank([b.pad.length], b.pad.width, [cradleLength + 15, 0]), kraft),
      { id: 'v0-pack-top-pad', name: 'v0 pack top pad (C)', project: 'v0-packaging', type: 'other' }),
    'Tray B blank': item(colorShape(blank(b.tray.panels, b.tray.width, [0, b.cradle.width + 15]), kraft),
      { id: 'v0-pack-tray', name: 'v0 pack tray (B)', project: 'v0-packaging', type: 'other' }),
  }
}
