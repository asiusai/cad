import { readCompressedPreview } from './preview-data.ts'

/** Join compressed segments before decompression; each static asset fits the host limit. */
export async function readPreviewParts(responses: Response[]) {
  if (!responses.length) throw Error('Preview has no segments')
  for (const response of responses) {
    if (!response.ok || !response.body) {
      await Promise.all(responses.map(part => part.body?.cancel()))
      throw Error(`Preview unavailable (${response.status})`)
    }
  }
  const readers = responses.map(response => response.body!.getReader())
  let index = 0
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (index < readers.length) {
        const { done, value } = await readers[index]!.read()
        if (done) { index++; continue }
        controller.enqueue(value)
        return
      }
      controller.close()
    },
    async cancel(reason) { await Promise.all(readers.map(reader => reader.cancel(reason))) },
  })
  return readCompressedPreview(new Response(stream))
}
