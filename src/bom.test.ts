import { expect, test } from 'bun:test'
import { init, box } from 'brepjs'
import { item, buildStep, billOfMaterials, bomCSV, bomLevels } from './bom.ts'
import { documentProject, type Definition } from './document.ts'
import { buildModel, disposeShapes } from './model.ts'
import { assembly } from './assembly.ts'
import { copy, placed } from './geometry.ts'
import { previewKey } from './preview-cache.ts'
import { meshSTL } from './mesh.ts'

await init()

test('BOM counts placed physical items and separates inspection references', async () => {
  using stock = item(box(1, 2, 3), { id: 'screw:M2x4-T6', name: 'M2x4 T6', project: 'screw' })
  const built = await buildModel({ default() {
    using a = copy(stock)
    using b = placed(stock, { position: [10, 0, 0], quaternion: [0, 0, 0, 1] })
    return assembly({ First: a, Nested: { Second: b } })
  }, components: () => ({ Reference: copy(stock) }) }, {}, 'fixture')
  try {
    const rows = billOfMaterials(built.tree, 'fixture')
    expect(rows.map(row => [row.role, row.quantity, row.project])).toEqual([['Part', 2, 'screw'], ['Reference', 1, 'screw']])
    expect(rows[0]!.instances).toEqual(['fixture / First', 'fixture / Nested / Second'])
    expect(bomCSV(rows)).toContain('"M2x4 T6","2","Part","screw"')
  } finally { disposeShapes(built.owned) }
})

test('build steps keep the flat BOM and give each step its own BOM; purchased assemblies stay one item', async () => {
  using screwShape = item(box(1, 1, 1), { id: 'screw-m2-t6-6mm', name: 'M2 x 6 mm' })
  using boardShape = box(2, 2, 2)
  using connector = box(1, 1, 3)
  const built = await buildModel({ default() {
    // A purchased board with two solids counts as one item.
    using board = item(assembly({ PCB: copy(boardShape), Connector: placed(connector, { position: [5, 0, 0], quaternion: [0, 0, 0, 1] }) }), { id: 'dragon-q6a-8gb', name: 'Dragon' })
    const camera = (x: number) => buildStep(assembly({ PCB: placed(boardShape, { position: [x, 9, 0], quaternion: [0, 0, 0, 1] }), Screws: {
      A: placed(screwShape, { position: [x, 12, 0], quaternion: [0, 0, 0, 1] }), B: placed(screwShape, { position: [x + 2, 12, 0], quaternion: [0, 0, 0, 1] }) } }),
    { id: 'v0-cam-road', name: 'Road camera' })
    using road = camera(0)
    using spare = camera(20)
    using module = buildStep(assembly({ Road: road, Spare: spare }), { id: 'v0-cam-module', name: 'Camera module' })
    return assembly({ Board: board, Cameras: module, Loose: placed(screwShape, { position: [0, 30, 0], quaternion: [0, 0, 0, 1] }), Bare: box(1, 1, 1) })
  } }, {}, 'fixture')
  try {
    const flat = billOfMaterials(built.tree, 'fixture')
    expect(flat.map(row => [row.id, row.quantity])).toEqual([['fixture:Bare', 1], ['dragon-q6a-8gb', 1], ['screw-m2-t6-6mm', 5], ['fixture:PCB', 2]])
    const levels = bomLevels(built.tree, { id: 'asius-v0', name: 'Asius v0' })
    expect(levels.root).toBe('asius-v0')
    expect(levels.steps).toEqual([
      { id: 'v0-cam-road', name: 'Road camera', lines: [{ id: 'screw-m2-t6-6mm', quantity: 2 }] },
      { id: 'v0-cam-module', name: 'Camera module', lines: [{ id: 'v0-cam-road', quantity: 2 }] },
      { id: 'asius-v0', name: 'Asius v0', lines: [{ id: 'dragon-q6a-8gb', quantity: 1 }, { id: 'screw-m2-t6-6mm', quantity: 1 }, { id: 'v0-cam-module', quantity: 1 }] },
    ])
    expect(levels.parts.map(part => [part.id, part.type])).toEqual([
      ['asius-v0', 'assembly'], ['dragon-q6a-8gb', 'component'], ['screw-m2-t6-6mm', 'component'], ['v0-cam-module', 'assembly'], ['v0-cam-road', 'assembly'],
    ])
    expect(levels.problems).toEqual(['fixture / Cameras / Road / PCB: no item', 'fixture / Cameras / Spare / PCB: no item', 'fixture / Bare: no item'])
    expect(() => bomLevels(built.tree)).toThrow('root assembly')
  } finally { disposeShapes(built.owned) }
})

test('a build step must have the same items everywhere and valid Ops IDs', async () => {
  using screwShape = item(box(1, 1, 1), { id: 'screw-m2-t6-6mm', name: 'M2 x 6 mm' })
  using other = item(box(1, 1, 1), { id: 'screw-m2-t6-4mm', name: 'M2 x 4 mm' })
  using invalidItem = item(box(1, 1, 1), { id: 'screw:M2x4', name: 'M2 x 4 mm' })
  expect(() => buildStep(box(1, 1, 1), { id: 'x', name: 'X' })).toThrow('needs an assembly')
  const build = (second: typeof screwShape) => buildModel({ default() {
    using a = buildStep(assembly({ Screw: copy(screwShape) }), { id: 'v0-fan', name: 'Fan' })
    using b = buildStep(assembly({ Screw: placed(second, { position: [3, 0, 0], quaternion: [0, 0, 0, 1] }) }), { id: 'v0-fan', name: 'Fan' })
    return assembly({ A: a, B: b })
  } }, {}, 'fixture')
  const built = await build(other)
  try {
    expect(() => bomLevels(built.tree, { id: 'asius-v0', name: 'Asius v0' })).toThrow('different items in two places: v0-fan')
  } finally { disposeShapes(built.owned) }
  const invalid = await buildModel({ default: () => assembly({ Screw: copy(invalidItem) }) }, {}, 'fixture')
  try {
    const levels = bomLevels(invalid.tree, { id: 'asius-v0', name: 'Asius v0' })
    expect(levels.problems).toEqual(['fixture / Screw: invalid Ops part ID screw:M2x4'])
    expect(levels.steps).toEqual([{ id: 'asius-v0', name: 'Asius v0', lines: [] }])
    expect(() => bomLevels(invalid.tree, { id: 'asius:v0', name: 'Asius v0' })).toThrow('Invalid Ops part ID: asius:v0')
  } finally { disposeShapes(invalid.owned) }
})

test('nested parts lists are build steps with notes and per-unit quantities', () => {
  const wire: Definition = { id: 'UL1007-26AWG', name: 'Wire', unit: 'm', kind: 'component' }
  const pin: Definition = { id: '501648-1000', name: 'Pin' }
  const connector: Definition = { id: 'connector-x', name: 'Connector', components: [{ part: wire, quantity: .5, note: 'Black' }, { part: pin, quantity: 4 }] }
  const harness: Definition = { id: 'harness-x', name: 'Harness', kind: 'harness', components: [{ part: connector, quantity: 2 }, { part: wire, quantity: 1 }] }
  const { tree, bom } = documentProject(harness)
  expect(bom.map(row => [row.id, row.quantity])).toEqual([['501648-1000', 8], ['UL1007-26AWG', 2]])
  const levels = bomLevels(tree)
  expect(levels.root).toBe('harness-x')
  expect(levels.steps).toEqual([
    { id: 'connector-x', name: 'Connector', lines: [{ id: '501648-1000', quantity: 4 }, { id: 'UL1007-26AWG', quantity: 0.5, note: 'Black' }] },
    { id: 'harness-x', name: 'Harness', lines: [{ id: 'connector-x', quantity: 2 }, { id: 'UL1007-26AWG', quantity: 1 }] },
  ])
  expect(levels.parts).toEqual([
    { id: '501648-1000', name: 'Pin', unit: 'pcs', type: 'component' },
    { id: 'connector-x', name: 'Connector', unit: 'pcs', type: 'assembly' },
    { id: 'harness-x', name: 'Harness', unit: 'pcs', type: 'harness' },
    { id: 'UL1007-26AWG', name: 'Wire', unit: 'm', type: 'component' },
  ])
  expect(() => bomLevels(tree, { id: 'harness-y', name: 'Y' })).toThrow('The project root is harness-x')
})

test('preview keys invalidate geometry, viewer, and parameter changes', () => {
  const key = previewKey('cam/rev-a', 'one', 'viewer1', '?b=2&a=1')
  expect(key).toBe(previewKey('cam/rev-a', 'one', 'viewer1', '?a=1&b=2'))
  expect(key).not.toBe(previewKey('cam/rev-a', 'two', 'viewer1', '?a=1&b=2'))
  expect(key).not.toBe(previewKey('cam/rev-a', 'one', 'viewer2', '?a=1&b=2'))
  expect(key).not.toBe(previewKey('cam/rev-a', 'one', 'viewer1', '?a=2&b=2'))
})

test('mesh STL writes triangle positions and unit normals', () => {
  const result = meshSTL({ triangles: new Uint32Array([0, 1, 2]), vertices: new Float32Array([0,0,0, 1,0,0, 0,1,0]) })
  const view = new DataView(result)
  expect(result.byteLength).toBe(134)
  expect(view.getUint32(80, true)).toBe(1)
  expect(view.getFloat32(92, true)).toBe(1)
  expect(view.getFloat32(108, true)).toBe(1)
})
