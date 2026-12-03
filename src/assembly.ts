import { compound, translate, getFaces, getFaceColor, getShapeColor, colorFaces, type AnyShape } from 'brepjs'
import { value, type Components } from './model.ts'
import { copyItem } from './bom.ts'

export type Assembly = AnyShape & { cadParts: Components }

/** A named assembly is both an exportable shape and a selectable part tree. */
export function assembly(parts: Components): Assembly {
  const leaves: AnyShape[] = []
  const copy = (entries: Components): Components => Object.fromEntries(Object.entries(entries).map(([name, item]) => {
    const shape = value(item)
    if (shape?.wrapped) {
      const child = copyItem(shape, (shape as Assembly).cadParts ? assembly((shape as Assembly).cadParts) : translate(shape, [0, 0, 0]))
      leaves.push(child)
      return [name, child]
    }
    return [name, copy(shape)]
  }))
  try {
    const tree = copy(parts)
    const result = compound(leaves) as Assembly
    result.cadParts = tree
    // Compounds do not inherit brepjs face attributes automatically.
    for (const leaf of leaves) {
      const faces = getFaces(leaf)
      {
        const colors = new Map<string, { rgba: any; faces: typeof faces }>()
        for (const face of faces) {
          const rgba = getFaceColor(leaf, face) ?? getShapeColor(leaf)
          if (!rgba) continue
          const key = JSON.stringify(rgba)
          if (!colors.has(key)) colors.set(key, { rgba, faces: [] })
          colors.get(key)!.faces.push(face)
        }
        for (const group of colors.values()) colorFaces(result, group.faces, group.rgba)
      }
    }
    const dispose = result[Symbol.dispose].bind(result)
    let disposed = false
    result[Symbol.dispose] = () => {
      if (disposed) return
      disposed = true
      leaves.forEach(s => s[Symbol.dispose]())
      dispose()
    }
    return result
  } catch (error) { leaves.forEach(s => s[Symbol.dispose]()); throw error }
}

/** Cache shared features within one build; returned assemblies own separate handles. */
export class Design {
  private shapes = new Set<AnyShape>()
  feature(name: string, build: () => AnyShape) {
    let result: AnyShape | undefined
    return () => {
      if (result) return result
      try {
        result = build()
        this.shapes.add(result)
        return result
      } catch (error) { throw Error(`${name}: ${error instanceof Error ? error.message : error}`, { cause: error }) }
    }
  }
  [Symbol.dispose]() {
    for (const shape of this.shapes) shape[Symbol.dispose]()
    this.shapes.clear()
  }
}
