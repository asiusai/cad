import { test, expect } from 'bun:test'
import { gzipSync } from 'node:zlib'
import { encodePreview } from './preview-data.ts'
import { readPreviewParts } from './preview-loading.ts'

test('split previews preserve all bytes across arbitrary compressed boundaries', async () => {
  const data = { parts: [], tree: [{ id: 'main', name: 'Board' }], values: { fitted: true } }
  const compressed = gzipSync(encodePreview(data))
  const segments = [compressed.subarray(0, 3), compressed.subarray(3, 31), compressed.subarray(31)]
  expect(await readPreviewParts(segments.map(part => new Response(part)))).toEqual(data)
  await expect(readPreviewParts([new Response('Missing', { status: 404 })])).rejects.toThrow('404')
  await expect(readPreviewParts([])).rejects.toThrow('no segments')
})
