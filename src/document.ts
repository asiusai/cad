import type { Component } from './model.ts'
import { billOfMaterials } from './bom.ts'

/** Engineering parts can exist without geometry. No stock, costs, or purchase records. */
export type Definition = {
  id: string
  name: string
  kind?: 'harness' | 'assembly' | 'component'
  project?: string
  description?: string
  unit?: string
  manufacturer?: string
  mpn?: string
  wiringStatus?: 'incomplete' | 'reference' | 'verified'
  drawing?: { source: string; sha256: string }
  components?: { part: Definition; quantity: number; note?: string }[]
}

export function documentProject(definition: Definition) {
  const active = new Set<Definition>()
  const visit = (part: Definition, id: string, quantity = 1, note?: string): Component => {
    if (!part.id || !part.name) throw Error('Parts need an id and name')
    if (active.has(part)) throw Error('Cyclic parts list: ' + part.id)
    if (!Number.isFinite(quantity) || quantity <= 0) throw Error('Invalid quantity: ' + part.id)
    active.add(part)
    try {
      // A part with components is a build step: Ops keeps it as a sub-assembly with its own BOM.
      return { id, name: part.name, quantity, note, project: part.project,
        ...(part.components ? { item: { id: part.id, name: part.name, project: part.project, type: part.kind || 'assembly', build: true as const },
          children: part.components.map((entry, index) => visit(entry.part, `${id}/${index}`, entry.quantity, entry.note)) }
          : { item: { id: part.id, name: part.name, project: part.project, unit: part.unit || 'pcs', type: part.kind || 'component' } }),
      }
    } finally { active.delete(part) }
  }
  const tree = [visit(definition, 'main')]
  return { tree, bom: billOfMaterials(tree, definition.id), description: definition.description,
    wiringStatus: definition.wiringStatus, drawing: definition.drawing }
}

/** A parts overview is explicit about missing wiring. It never invents electrical connections. */
export function documentSVG(definition: Definition): string {
  const { bom } = documentProject(definition)
  const escape = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!))
  const height = 145 + bom.length * 52
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}">
  <rect width="900" height="${height}" fill="#1b1d21"/>
  <g font-family="Arial,sans-serif"><text x="30" y="42" font-size="24" fill="#eef0f4">${escape(definition.name)}</text>
  <text x="30" y="76" font-size="15" fill="#b7beca">${definition.kind === 'harness' ? 'Assembly overview — pin-to-pin wiring is not yet documented' : 'Parts overview'}</text>
  ${bom.map((row, i) => `<g transform="translate(30 ${105+i*52})"><rect width="840" height="42" rx="5" fill="#242830" stroke="#414853"/><text x="15" y="27" font-size="16" fill="#e2e6ee">${escape(row.name)}</text><text x="820" y="27" text-anchor="end" font-size="16" fill="#bcc9db">${Number(row.quantity.toPrecision(8))} ${escape(row.unit || 'pcs')}</text></g>`).join('')}
  </g></svg>`
}
