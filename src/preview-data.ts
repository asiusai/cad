/** Portable binary mesh cache: UTF-8 metadata followed by aligned typed arrays. */
export function encodePreview(data: any): Uint8Array {
  const arrays: ArrayBufferView[] = []
  const save = (array: ArrayBufferView) => {
    const index = arrays.length; arrays.push(array)
    return { array: index, type: array.constructor.name, length: array.byteLength / 4 }
  }
  const meta = { ...data, parts: data.parts.map((part: any) => ({ ...part,
    mesh: { ...part.mesh, vertices: save(part.mesh.vertices), normals: save(part.mesh.normals), triangles: save(part.mesh.triangles) },
    edges: save(part.edges),
  })) }
  const header = new TextEncoder().encode(JSON.stringify(meta)), start = Math.ceil((header.length + 4) / 4) * 4
  const result = new Uint8Array(start + arrays.reduce((sum, array) => sum + array.byteLength, 0))
  new DataView(result.buffer).setUint32(0, header.length, true)
  result.set(header, 4)
  let offset = start
  for (const array of arrays) { result.set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), offset); offset += array.byteLength }
  return result
}

export function decodePreview(bytes: ArrayBuffer): any {
  const length = new DataView(bytes).getUint32(0, true)
  if (length > bytes.byteLength - 4) throw Error('Invalid preview header')
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length)))
  let offset = Math.ceil((length + 4) / 4) * 4
  const read = (spec: { length: number; type: string }) => {
    const Type = spec.type === 'Uint32Array' ? Uint32Array : Float32Array
    const array = new Type(bytes, offset, spec.length); offset += array.byteLength
    return array
  }
  for (const part of data.parts) {
    part.mesh.vertices = read(part.mesh.vertices)
    part.mesh.normals = read(part.mesh.normals)
    part.mesh.triangles = read(part.mesh.triangles)
    part.edges = read(part.edges)
  }
  if (offset !== bytes.byteLength) throw Error('Invalid preview length')
  return data
}

/** Preview files use gzip to stay within the static host's asset limit. */
export async function readCompressedPreview(response: Response) {
  if (!response.ok || !response.body) throw Error(`Preview unavailable (${response.status})`)
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return decodePreview(bytes)
}
