import type { AnyShape, Result, Shapeable } from 'brepjs'
import type { Item, IdentifiedShape } from './bom.ts'

export type ShapeOutput = Shapeable | Result<AnyShape>
/** Named inspection shapes or nested groups. These never enter the default export. */
export interface Components {
  readonly [name: string]: ShapeOutput | Components
}
export interface Model<P> {
  default(params: P): ShapeOutput | Promise<ShapeOutput>
  components?(params: P): Components | Promise<Components>
}
export type Component = { id: string; name: string; children?: Component[]; item?: Item; quantity?: number; project?: string; note?: string }
export type Part = { id: string; name: string; shape: AnyShape }

/** Unwrap brepjs results and fluent shapes without importing a second WASM runtime. */
export function value(input: any): any {
  const seen = new Set<object>()
  while (input && typeof input === 'object' && (typeof input.ok === 'boolean' || input.__wrapped === true)) {
    if (seen.has(input)) throw Error('Cyclic shape result')
    seen.add(input)
    if (input.ok === false) throw Error(input.error?.message || 'Geometry operation failed')
    input = input.ok === true ? input.value : input.val
  }
  return input
}

const isShape = (item: any): item is AnyShape => !!item?.wrapped && typeof item[Symbol.dispose] === 'function'
const isShapeOutput = (item: any) => isShape(item) || item?.__wrapped === true || typeof item?.ok === 'boolean'
const isGroup = (item: any) => item !== null && typeof item === 'object' &&
  (Object.getPrototypeOf(item) === Object.prototype || Object.getPrototypeOf(item) === null)

/** Release each returned shape once; reused shapes from the current preview stay alive. */
export function disposeShapes(shapes: Iterable<AnyShape>, keep: Iterable<AnyShape> = []) {
  const retained = new Set(keep)
  for (const shape of new Set(shapes)) if (!retained.has(shape)) shape[Symbol.dispose]()
}

/** Build the model contract before meshing, so any later failure can release every returned shape. */
export async function buildModel<P>(project: Model<P>, params: P, name: string, previous: Iterable<AnyShape> = []) {
  const parts: Part[] = []
  const owned = new Set<AnyShape>()
  const leaf = (candidate: unknown, id: string, label: string, borrowed = false): Component => {
    let shape: AnyShape
    try {
      shape = value(candidate)
      if (!isShape(shape)) throw Error('must return a brepjs shape, fluent shape, or successful shape result')
    } catch (error) {
      throw Error(`${id === 'main' ? 'build()' : 'components' + id}: ${error instanceof Error ? error.message : error}`)
    }
    if (!borrowed) owned.add(shape)
    const children = (shape as AnyShape & { cadParts?: Components }).cadParts
    if (children) {
      const walk = (entries: Components, parent: string): Component[] => Object.entries(entries).map(([name, item]) => {
        const key = parent + '/' + encodeURIComponent(name)
        return isShapeOutput(item) ? leaf(item, key, name, true) : { id: key, name, children: walk(item as Components, key) }
      })
      return { id, name: label, children: walk(children, id), item: (shape as IdentifiedShape).cadItem }
    }
    parts.push({ id, name: label, shape })
    return { id, name: label, item: (shape as IdentifiedShape).cadItem }
  }
  try {
    if (typeof project.default !== 'function') throw Error('model.ts must export a default build function')
    const main = value(await project.default(params))
    const tree = [leaf(main, 'main', name)]
    if (project.components !== undefined) {
      if (typeof project.components !== 'function') throw Error('components must be a function')
      const active = new Set<object>()
      let failure: unknown
      const visit = (entries: unknown, parent = ''): Component[] => {
        if (isShapeOutput(entries)) {
          leaf(entries, parent, 'Invalid component group')
          throw Error(`components${parent}: expected a named object of shapes or groups`)
        }
        if (!isGroup(entries)) throw Error(`components${parent}: expected a named object of shapes or groups`)
        if (active.has(entries as object)) throw Error(`components${parent}: cyclic group`)
        active.add(entries as object)
        const nodes: Component[] = []
        try {
          for (const [label, item] of Object.entries(entries as Components)) {
            const id = parent + '/' + encodeURIComponent(label)
            // Continue collecting sibling shapes after errors, so cleanup owns all returned handles.
            try {
              if (!label.trim()) {
                if (isShapeOutput(item)) leaf(item, id, label)
                else visit(item, id)
                throw Error(`components${parent}: names must not be empty`)
              }
              nodes.push(isShapeOutput(item) ? leaf(item, id, label) : { id, name: label, children: visit(item, id) })
            } catch (error) {
              failure ??= error
            }
          }
        } finally {
          active.delete(entries as object)
        }
        return nodes
      }
      tree.push(...visit(await project.components(params)))
      if (failure) throw failure
    }
    return { main: main as AnyShape, parts, tree, owned }
  } catch (error) {
    disposeShapes(owned, previous)
    throw error
  }
}
