import { expect, test } from 'bun:test'
import { init, box, shape, ok, getSolids, isValid, colorShape, getFaces, getFaceColor, getKernel } from 'brepjs'
import { buildModel, disposeShapes } from './model.ts'
import { assembly } from './assembly.ts'
import { placed, prism, round } from './geometry.ts'

await init()

test('named assemblies export all parts and keep per-part visibility and colors', async () => {
  const project = { default() {
    using left = colorShape(box(1, 2, 3), '#ff0000')
    using right = placed(left, { position: [5, 0, 0], quaternion: [0, 0, 1, 0] })
    return assembly({ Case: { Left: left, Right: right } })
  }, components() { return { Reference: box(1, 1, 1) } } }
  const built = await buildModel(project, {}, 'Assembly')
  try {
    expect(isValid(built.main)).toBe(true)
    expect(getSolids(built.main)).toHaveLength(2)
    expect(built.parts).toHaveLength(3)
    expect(built.tree[0]!.children![0]!.children).toHaveLength(2)
    expect(getFaces(built.main).every(f => getFaceColor(built.main, f)?.[0] === 1)).toBe(true)
    expect(getKernel().volume(built.main.wrapped)).toBeCloseTo(12, 8)
  } finally { disposeShapes(built.owned) }
})

test('component failures release later siblings and preserve the previous model', async () => {
  using previous = box(1, 1, 1)
  const later = box(2, 2, 2)
  let releases = 0
  const dispose = later[Symbol.dispose].bind(later)
  later[Symbol.dispose] = () => { releases++; dispose() }
  await expect(buildModel({ default: () => previous, components: () => ({ Bad: null, Later: later }) as any }, {}, 'Test', [previous]))
    .rejects.toThrow('components/Bad')
  expect(releases).toBe(1)
  expect(isValid(previous)).toBe(true)
  const invalidGroup = box(1, 1, 1)
  let groupReleases = 0
  const releaseGroup = invalidGroup[Symbol.dispose].bind(invalidGroup)
  invalidGroup[Symbol.dispose] = () => { groupReleases++; releaseGroup() }
  await expect(buildModel({ default: () => box(1, 1, 1), components: () => invalidGroup as any }, {}, 'Test'))
    .rejects.toThrow('expected a named object')
  expect(groupReleases).toBe(1)
})

test('fluent results, duplicate references, encoded labels, and cycles follow the API contract', async () => {
  const reference = box(1, 1, 1)
  let releases = 0
  const dispose = reference[Symbol.dispose].bind(reference)
  reference[Symbol.dispose] = () => { releases++; dispose() }
  const built = await buildModel({ default: () => ok(reference), components: async () => ({ 'A/B': shape(reference), Alias: reference }) }, {}, 'Test')
  expect(built.parts[1]!.id).toBe('/A%2FB')
  disposeShapes(built.owned)
  expect(releases).toBe(1)
  const group: any = {}; group.Self = group
  await expect(buildModel({ default: () => box(1, 1, 1), components: () => group }, {}, 'Test')).rejects.toThrow('cyclic group')
})

test('exact sketch extrusion preserves holes', () => {
  using result = prism([[ [{ circle: [[0, 0, 0], [0, 0, 1], 3] }], [{ circle: [[0, 0, 0], [0, 0, 1], 1] }] ]], [0, 0, 4])
  expect(isValid(result)).toBe(true)
  expect(getKernel().volume(result.wrapped)).toBeCloseTo(Math.PI * 32, 7)
})
