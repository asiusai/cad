import { expect, test } from 'bun:test'
import { init, box, isValid } from 'brepjs'
import { Variants } from './variants.ts'

await init()

test('visited builds retain export shapes and evict least recently used geometry', () => {
  const cache = new Variants<{ owned: ReturnType<typeof box>[]; bytes: number }>(2, 100)
  const releases = [0, 0, 0]
  const shapes = releases.map((_, index) => {
    const shape = box(index + 1, 2, 3), dispose = shape[Symbol.dispose].bind(shape)
    shape[Symbol.dispose] = () => { releases[index]++; dispose() }
    return shape
  })
  cache.set('off', { owned: [shapes[0]!], bytes: 30 })
  cache.set('on', { owned: [shapes[1]!], bytes: 30 })
  expect(isValid(cache.get('off')!.owned[0]!)).toBe(true)
  cache.set('third', { owned: [shapes[2]!], bytes: 30 })
  expect(cache.get('on')).toBeUndefined()
  expect(releases).toEqual([0, 1, 0])
  expect(isValid(cache.get('off')!.owned[0]!)).toBe(true)
  cache.clear()
  expect(releases).toEqual([1, 1, 1])
})

test('memory eviction preserves shared handles and always retains the current build', () => {
  const cache = new Variants<{ owned: ReturnType<typeof box>[]; bytes: number }>(3, 100)
  const shared = box(1, 2, 3)
  let releases = 0
  const dispose = shared[Symbol.dispose].bind(shared)
  shared[Symbol.dispose] = () => { releases++; dispose() }
  cache.set('one', { owned: [shared], bytes: 60 })
  cache.set('two', { owned: [shared], bytes: 60 })
  expect(cache.get('one')).toBeUndefined()
  expect(isValid(shared)).toBe(true)
  cache.set('two', { owned: [shared], bytes: 120 })
  expect(cache.get('two')).toBeDefined()
  expect(releases).toBe(0)
  cache.clear()
  expect(releases).toBe(1)
})
