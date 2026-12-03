import { expect, test } from 'bun:test'
import { documentProject, documentSVG, type Definition } from './document.ts'
import { bomCSV } from './bom.ts'

test('document assemblies multiply quantities and retain units and source links', () => {
  const wire: Definition = { id: 'wire', name: 'Wire', unit: 'm', project: 'components/wire' }
  const connector: Definition = { id: 'plug', name: 'Plug', components: [{ part: wire, quantity: .25 }] }
  const definition: Definition = { id: 'harness', name: 'Harness', kind: 'harness', wiringStatus: 'incomplete', components: [
    { part: connector, quantity: 3 }, { part: wire, quantity: 1.5 },
  ] }
  const { bom, tree } = documentProject(definition)
  expect(bom).toHaveLength(1)
  expect(bom[0]).toMatchObject({ quantity: 2.25, unit: 'm', project: 'components/wire', role: 'Part' })
  expect(tree[0]!.children![0]!.quantity).toBe(3)
  expect(bomCSV(bom)).toContain('"2.25"')
  expect(bomCSV(bom)).toContain('"m"')
  expect(documentSVG(definition)).toContain('pin-to-pin wiring is not yet documented')
})

test('document definitions reject cycles, invalid quantities and mixed units', () => {
  const part: Definition = { id: 'a', name: 'A', components: [] }
  part.components!.push({ part, quantity: 1 })
  expect(() => documentProject(part)).toThrow('Cyclic')
  part.components = [{ part: { id: 'b', name: 'B' }, quantity: 0 }]
  expect(() => documentProject(part)).toThrow('Invalid quantity')
  part.components = ['m', 'pcs'].map(unit => ({ part: { id: 'b', name: 'B', unit }, quantity: 1 }))
  expect(() => documentProject(part)).toThrow('Conflicting BOM units')
})

test('every harness retains its shared BOM parts without empty project links', async () => {
  const root = new URL('../', import.meta.url).pathname
  const parts = new Map<string, Definition>()
  for (const entry of new Bun.Glob('components/*/part.ts').scanSync(root)) {
    const part: Definition = (await import(root + entry)).default
    expect(part.project).toBeUndefined()
    parts.set(part.id, part)
  }
  const entries = [...new Bun.Glob('harnesses/*/project.ts').scanSync(root)]
  expect(entries.length).toBe(44)
  for (const entry of entries) {
    const definition: Definition = (await import(root + entry)).default
    expect(definition.kind).toBe('harness')
    expect(definition.wiringStatus).toBe(entry.includes('/obd-ii/') ? 'incomplete' : 'reference')
    if (definition.wiringStatus === 'reference') {
      expect(definition.drawing?.source).toStartWith('https://github.com/commaai/hardware/blob/')
      expect(await Bun.file(root + entry.replace('project.ts', 'schematic.svg')).exists()).toBe(true)
    }
    const { bom } = documentProject(definition)
    expect(bom.length).toBeGreaterThan(0)
    for (const row of bom) {
      expect(row.role).toBe('Part')
      const part = parts.get(row.id)
      expect(part).toBeDefined()
      expect(row.name).toBe(part!.name)
      expect(row.unit).toBe(part!.unit)
      expect(row.project).toBeUndefined()
    }
  }
})
