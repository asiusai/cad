import { test, expect } from 'bun:test'
import { glb } from './gltf.ts'

test('GLB preserves assembly IDs, colors and bounds, excluding inspection geometry', () => {
  const part = (id: string) => ({ id, mesh: { vertices: new Float32Array([0, 0, 0, 2, 0, 0, 0, 3, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), triangles: new Uint32Array([0, 1, 2]), faceGroups: [{ faceId: 7, start: 0, count: 3 }] }, faceInfos: [{ faceId: 7, color: [.5, 0, 0, 1] }] })
  const bytes = glb({ parts: [part('main/part'), part('/reference')], tree: [
    { id: 'main', name: 'fixture', children: [{ id: 'main/part', name: 'part' }] }, { id: '/reference', name: 'reference' },
  ] }, { project: 'fixture', revision: 'abc' })
  const view = new DataView(bytes.buffer)
  expect(view.getUint32(0, true)).toBe(0x46546c67)
  expect(view.getUint32(8, true)).toBe(bytes.length)
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + view.getUint32(12, true))))
  expect(doc.nodes.map((node: any) => node.extras.cadId)).toEqual(['main', 'main/part'])
  expect(doc.nodes[0].children).toEqual([1])
  expect(doc.meshes).toHaveLength(1)
  expect(doc.accessors[0].min).toEqual([0, 0, 0])
  expect(doc.accessors[0].max).toEqual([2, 3, 0])
  expect(doc.materials[0].pbrMetallicRoughness.baseColorFactor[0]).toBeCloseTo(.214041, 5)
  expect(doc.asset.extras.units).toBe('mm')
})
