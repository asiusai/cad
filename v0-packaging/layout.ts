// V0 shipping pack layout in millimetres.
// Origin: inner front-left corner of the box floor. X: box length, Y: front (lid tuck) to back (hinge), Z: up.

/** FEFCO 0427 box: inner size from the supplier listing, single-wall board. */
export const box = { length: 150, width: 122, height: 63, board: 3, tuckDepth: 25, earDepth: 25 }

/** Insert board: B-flute. */
export const board = 3

/** Device envelope of v0 rev B in its own frame (roof and mount rails at +Z, lens face at -Y). */
export const device = { xMin: -46.17, xMax: 46.17, yMin: -49.34, yMax: 32.26, zMin: 1.46, zMax: 54.25 }
export const deviceHeight = device.zMax - device.zMin

/** Device pocket length between the cradle walls. */
export const pocketLength = 94

/** The lid ears hang inside the side walls and the tuck flap inside the front wall. The insert stays clear of them. */
export const insertX = box.board
export const insertFront = box.board
export const insertBack = box.width - 1

/** Insert heights: cradle base, tray base, device, then the top pad. */
export const trayFloor = board
export const pocketFloor = 2 * board
export const padBottom = pocketFloor + deviceHeight
export const padTop = padBottom + board

export const cradle = { x0: insertX, x1: insertX + pocketLength + 2 * board, width: insertBack - insertFront }
export const bay = { x0: cradle.x1, x1: box.length }

export function tray(tube: number) {
  const pocketWidth = cradle.width - 2 * tube
  return {
    tube, pocketWidth,
    x0: cradle.x0 + board + .5, x1: cradle.x1 - board - .5,
    front: insertFront, back: insertBack,
    pocket0: insertFront + tube, pocket1: insertFront + tube + pocketWidth,
    /** Tab under each tube, 1 mm short of the inner wall. */
    tab: tube - 2 * board - 1,
  }
}

/** Top pad: clear of the lid ears and the tuck flap by 1 mm. */
export const topPad = { x0: box.board + 1, x1: box.length - box.board - 1, y0: insertFront + 1, y1: insertBack - 1 }

/** Quick-start card on the top pad. A6 does not fit between the lid ears. */
export const card = { length: 140, width: 100, thickness: .3 }

/** Accessories on the bay floor. */
export const coil = { outer: 44, cable: 4, x: bay.x0 + 2 + 22, y: 2 + 22 }
export const mounts = { x: coil.x, y: 83, plate: 1.95, height: 6 }
export const swab = { length: 65, width: 32, thickness: 2.5 }

/** Developed blank lengths along the board centreline. */
export function blanks(tube: number) {
  const t = tray(tube), h = board / 2
  const wallA = padBottom - h
  const cradlePanels = [wallA, pocketLength + board, wallA]
  // Both tube walls run from the tray floor centre line to the tube top centre line.
  const outer = (padBottom - h) - (trayFloor + h)
  const top = tube - board
  const inner = outer
  const tab = t.tab + h
  const base = t.pocketWidth + board
  return {
    cradle: { panels: cradlePanels, width: cradle.width },
    tray: { panels: [tab, outer, top, inner, base, inner, top, outer, tab], width: t.x1 - t.x0 },
    pad: { length: topPad.x1 - topPad.x0, width: topPad.y1 - topPad.y0 },
  }
}
