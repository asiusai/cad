import { colorFaces, colorShape, getFaces, getKernel, type AnyShape } from 'brepjs'
import { box, union } from '../src/geometry.ts'
import { cameras, cameraY, floor, roof } from './layout.ts'

type Bar = keyof typeof cameras
type Tint = [number, number, number, number]
export const indications = ['Calibration at 62.5%', 'Normal operation', 'Engaged', 'System fault', 'Lights off']
export const unlit: Tint = [.22, .24, .25, 1]

const colors: Record<string, Tint> = {
  'Normal operation': [.015, .18, 1, 1],
  Engaged: [.015, .85, .045, 1],
  'System fault': [.95, .015, .008, 1],
  'Lights off': unlit,
}

// LED1 through LED4 on each rev B board, referred to the lens axis.
const packages = [-6.75, -2.25, 2.25, 6.75]
const slotZ = (name: Bar) => floor + (name === 'Cabin' ? 2.1 : 2.45)

export function addStatusBar(name: Bar, tools: DisposableStack, stock: AnyShape[], openings: AnyShape[]) {
  const x = cameras[name].x
  const z = name === 'Cabin' ? floor + roof - cameras[name].z : cameras[name].z
  const top = z - 1.25
  const bottom = floor + 1.8
  stock.push(tools.use(box(23.8, 10.4, top - bottom, [x - 11.9, cameraY - 5.2, bottom])))

  // Provide clearance for the flex connector along the near edge of the camera board.
  openings.push(tools.use(box(15, 2, 1, [x - 7.5, cameraY + 4.4, z - 1.8])))

  // Slide the stock diffuser in from the center before installing the cameras.
  // The slot opens above the inner floor. The far end locates the sheet.
  const slotStart = name === 'Road' ? x - 10.65 : x - 12
  if (name === 'Cabin') {
    // Load the lid sheet lengthwise from the compute bay, between the two lenses.
    openings.push(tools.use(box(21.3, 10.1, 1.3, [x - 10.65, cameraY - 4.65, slotZ(name)])))
  } else {
    openings.push(tools.use(box(22.65, 9.3, 1.3, [slotStart, cameraY - 4.65, slotZ(name)])))
  }
  for (const offset of packages) {
    openings.push(tools.use(box(3.55, 5.6, top - floor + .2, [x + offset - 1.775, cameraY - 2.8, floor - .1])))
  }
}

export function statusDiffuser(name: Bar, indication: string) {
  const x = cameras[name].x
  const sheetZ = slotZ(name) + .1
  // Keep the 21 x 9 x 1 mm sheet one physical solid. Divide its face for the CAD light preview.
  const edges = [-10.5, -4.5, 0, 4.5, 10.5]
  using pieces = new DisposableStack()
  const strips = packages.map((_, i) => pieces.use(box(edges[i + 1]! - edges[i]!, 9, 1,
    [x + edges[i]!, cameraY - 4.5, sheetZ])))
  const sheet = colorShape(union(strips), unlit)
  const faces = getFaces(sheet)
  for (const [i, offset] of packages.entries()) {
    // The agent fills CAM3 (Wide), then CAM2 (Road). Each board starts with package 4.
    const segment = (name === 'Wide' ? 0 : 4) + (4 - i)
    let color = colors[indication] ?? unlit
    if (indication === indications[0]) {
      // The four front LEDs each average one adjacent pair of the eight status LEDs.
      const level = name === 'Cabin' ? Math.min(1, Math.max(0, (5 - 2 * i) / 2)) : Number(segment <= 5)
      // Calibration is cyan: orange means driver attention.
      if (level > 0) color = [.008 * level, .7 * level, .7 * level, 1]
    }
    const front = faces.filter(face => {
      const { min, max } = getKernel().boundingBox(face.wrapped)
      return Math.abs(max[2] - sheetZ) < .001 && min[0] < x + offset && x + offset < max[0]
    })
    colorFaces(sheet, front, color)
  }
  return sheet
}
