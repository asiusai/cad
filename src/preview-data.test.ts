import { expect, test } from 'bun:test'
import { gzipSync } from 'node:zlib'
import { encodePreview, readCompressedPreview } from './preview-data.ts'

test('compressed previews preserve geometry arrays, colors, and component metadata', async () => {
  const data = { defs: {}, values: {}, tree: [{ id: 'main', name: 'Test' }], parts: [{
    id: 'main', color: [0.2, 0.4, 0.8, 1],
    mesh: { vertices: new Float32Array([0, 0, 0, 1.25, 0, 0, 0, 2.5, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), triangles: new Uint32Array([0, 1, 2]) },
    edges: new Float32Array([0, 0, 0, 1.25, 0, 0]),
  }] }
  expect(await readCompressedPreview(new Response(gzipSync(encodePreview(data))))).toEqual(data)
  await expect(readCompressedPreview(new Response('Missing', { status: 404 }))).rejects.toThrow('404')
})
