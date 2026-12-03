import type { AnyShape } from 'brepjs'
import type { Component } from './model.ts'

export type Item = { id: string; name: string; project?: string; source?: string; unit?: string }
export type BomRow = Item & { quantity: number; role: 'Part' | 'Reference'; instances: string[] }
export type IdentifiedShape = AnyShape & { cadItem?: Item }

/** Identify a physical item. Assemblies can contain many solids but count as one purchased item. */
export function item<S extends AnyShape>(shape: S, descriptor: Item): S {
  if (!descriptor.id || !descriptor.name) throw Error('BOM items need an id and name')
  ;(shape as IdentifiedShape).cadItem = descriptor
  return shape
}

export function copyItem<S extends AnyShape>(source: AnyShape, target: S): S {
  const descriptor = (source as IdentifiedShape).cadItem
  return descriptor ? item(target, descriptor) : target
}

/** Count physical leaf instances, regardless of viewport visibility. References remain separate. */
export function billOfMaterials(tree: Component[], project: string): BomRow[] {
  const rows = new Map<string, BomRow>()
  const visit = (node: Component, role: BomRow['role'], parents: string[], multiplier = 1) => {
    const path = [...parents, node.name]
    const quantity = multiplier * (node.quantity ?? 1)
    if (!Number.isFinite(quantity) || quantity <= 0) throw Error('BOM quantities must be positive')
    if (node.children && !node.item) {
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
