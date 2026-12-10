import type { AnyShape } from 'brepjs'
import type { Component } from './model.ts'

/** A physical item. The ID is the Ops part ID. `type` is the Ops part type when a sync creates the part.
 * `build` marks a build step: an assembly that the workshop builds from the items inside it. */
export type Item = { id: string; name: string; project?: string; source?: string; unit?: string; type?: string; build?: true }
export type BomRow = Item & { quantity: number; role: 'Part' | 'Reference'; instances: string[] }
export type IdentifiedShape = AnyShape & { cadItem?: Item }

/** Ops part IDs: letters, digits, dots, hyphens, and underscores. */
export const PART_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/

/** Identify a purchased or made item. It can contain many solids but counts as one item. */
export function item<S extends AnyShape>(shape: S, descriptor: Item): S {
  if (!descriptor.id || !descriptor.name) throw Error('BOM items need an id and name')
  ;(shape as IdentifiedShape).cadItem = descriptor
  return shape
}

/** Identify a build step. The flat BOM lists the items inside it; the multi-level BOM gives the step its own BOM. */
export function buildStep<S extends AnyShape>(shape: S, descriptor: Omit<Item, 'build' | 'unit'>): S {
  if (!(shape as AnyShape & { cadParts?: unknown }).cadParts) throw Error('A build step needs an assembly: ' + descriptor.id)
  return item(shape, { ...descriptor, build: true })
}

export function copyItem<S extends AnyShape>(source: AnyShape, target: S): S {
  const descriptor = (source as IdentifiedShape).cadItem
  return descriptor ? item(target, descriptor) : target
}

const positive = (quantity: number) => {
  if (!Number.isFinite(quantity) || quantity <= 0) throw Error('BOM quantities must be positive')
  return quantity
}

/** Count physical leaf instances, regardless of viewport visibility. Build steps show their items. References remain separate. */
export function billOfMaterials(tree: Component[], project: string): BomRow[] {
  const rows = new Map<string, BomRow>()
  const visit = (node: Component, role: BomRow['role'], parents: string[], multiplier = 1) => {
    const path = [...parents, node.name]
    const quantity = positive(multiplier * (node.quantity ?? 1))
    if (node.children && (!node.item || node.item.build)) {
      node.children.forEach(child => visit(child, role, path, quantity))
      return
    }
    const descriptor = node.item || { id: project + ':' + node.name, name: node.name, project }
    const key = role + ':' + descriptor.id
    let row = rows.get(key)
    if (!row) { row = { ...descriptor, role, quantity: 0, instances: [] }; rows.set(key, row) }
    if ((row.unit || 'pcs') !== (descriptor.unit || 'pcs')) throw Error('Conflicting BOM units: ' + descriptor.id)
    row.quantity += quantity
    row.instances.push(path.join(' / '))
  }
  tree.forEach(root => visit(root, root.id === 'main' ? 'Part' : 'Reference', []))
  return [...rows.values()].sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name))
}

export function bomCSV(rows: BomRow[]): string {
  const cell = (value: string | number) => {
    let text = String(value)
    if (/^[=+@\-\t\r]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  return [['Part', 'Quantity', 'Role', 'Project', 'Source', 'Instances', 'Unit'],
    ...rows.map(row => [row.name, row.quantity, row.role, row.project || '', row.source || '', row.instances.join('; '), row.unit || 'pcs'])]
    .map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

export type BomLine = { id: string; quantity: number; note?: string }
export type BomStep = { id: string; name: string; lines: BomLine[] }
export type BomPart = { id: string; name: string; unit: string; type: string; project?: string }
/** A multi-level BOM: each build step with its direct items and steps, per one unit of the step.
 * `problems` names shapes without an item and items without a valid Ops part ID, by path. Their lines are left out. */
export type BomLevels = { root: string; steps: BomStep[]; parts: BomPart[]; problems: string[] }

/** Multi-level BOM of the main tree. Inspection references stay out.
 * The root is the main node when it is a build step, else `root` (for example the Ops assembly of a model project). */
export function bomLevels(tree: Component[], root?: Omit<Item, 'build' | 'unit'>): BomLevels {
  const main = tree.find(node => node.id === 'main')
  if (!main) throw Error('The model has no main tree')
  if (main.item?.build && root && root.id !== main.item.id) throw Error(`The project root is ${main.item.id}, not ${root.id}`)
  if (root && !PART_ID.test(root.id)) throw Error('Invalid Ops part ID: ' + root.id)
  const top: Item = main.item?.build ? main.item : root ? { ...root, build: true } : (() => { throw Error('Name the root assembly of the project') })()
  const steps = new Map<string, BomStep>()
  const parts = new Map<string, BomPart>()
  const problems: string[] = []
  const definePart = (descriptor: Item) => {
    const part: BomPart = { id: descriptor.id, name: descriptor.name, unit: descriptor.unit || 'pcs', type: descriptor.type || (descriptor.build ? 'assembly' : 'component'),
      ...(descriptor.project ? { project: descriptor.project } : {}) }
    const known = parts.get(part.id)
    if (known && known.unit !== part.unit) throw Error('Conflicting BOM units: ' + part.id)
    if (!known) parts.set(part.id, part)
  }
  const defineStep = (descriptor: Item, children: Component[] | undefined, path: string[]) => {
    if (!children?.length) throw Error('Build step has no items: ' + descriptor.id)
    definePart(descriptor)
    const lines = new Map<string, { quantity: number; notes: Set<string> }>()
    const collect = (node: Component, multiplier: number, parents: string[]) => {
      const quantity = positive(multiplier * (node.quantity ?? 1))
      const here = [...parents, node.name]
      if (node.item && !PART_ID.test(node.item.id)) problems.push(`${here.join(' / ')}: invalid Ops part ID ${node.item.id}`)
      else if (node.item) {
        if (node.item.id === descriptor.id) throw Error('Build step contains itself: ' + descriptor.id)
        const line = lines.get(node.item.id) ?? { quantity: 0, notes: new Set<string>() }
        line.quantity += quantity
        if (node.note) line.notes.add(node.note)
        lines.set(node.item.id, line)
        if (node.item.build) defineStep(node.item, node.children, here)
        else definePart(node.item)
      } else if (node.children) node.children.forEach(child => collect(child, quantity, here))
      else problems.push(`${here.join(' / ')}: no item`)
    }
    children.forEach(child => collect(child, 1, path))
    const step: BomStep = { id: descriptor.id, name: descriptor.name, lines: [...lines].sort(([a], [b]) => a.localeCompare(b))
      .map(([id, line]) => ({ id, quantity: Number(line.quantity.toPrecision(12)), ...(line.notes.size ? { note: [...line.notes].join('; ') } : {}) })) }
    const known = steps.get(step.id)
    if (known && JSON.stringify(known) !== JSON.stringify(step)) throw Error('Build step has different items in two places: ' + step.id)
    steps.set(step.id, step)
  }
  // A main node that is one item (a purchased part project) is the only line of the root.
  defineStep(top, main.item?.build ? main.children : main.item ? [main] : main.children ?? [main], [main.name])
  return { root: top.id, steps: [...steps.values()], parts: [...parts.values()].sort((a, b) => a.id.localeCompare(b.id)), problems }
}
