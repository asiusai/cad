import { expect, test } from 'bun:test'
import { init, box } from 'brepjs'
import { item, billOfMaterials, bomCSV } from './bom.ts'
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
