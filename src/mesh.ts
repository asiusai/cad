/** Bound OCCT tessellation memory for large purchased assemblies. Preserve every face and color identifier. */
export function displayMesh(api: any, shape: any, settings: { tolerance?: number; angularTolerance?: number; edges?: boolean } = {}) {
  const options = { tolerance: settings.tolerance ?? .08, angularTolerance: settings.angularTolerance ?? .35, cache: false }
  const allFaces = api.getFaces(shape)
  const chunks: any[] = []
  const edgeChunks: Float32Array[] = []
  const add = (part: any) => {
    chunks.push(api.mesh(part, options))
    edgeChunks.push(settings.edges === false ? new Float32Array() : api.meshEdges(part, options).lines)
  }
  if (allFaces.length < 6000) add(shape)
  else {
    const solids = api.getSolids(shape)
    const owned = new Set(solids.flatMap((solid: any) => api.getFaces(solid).map(api.getHashCode)))
    const loose = allFaces.filter((face: any) => !owned.has(api.getHashCode(face)))
    for (const items of [solids, loose]) {
      for (let start = 0; start < items.length; start += 100) {
        using chunk = api.compound(items.slice(start, start + 100))
        add(chunk)
      }
    }
  }
  if (chunks.length === 1) return { mesh: chunks[0], edges: edgeChunks[0] }
  const join = (arrays: Float32Array[]) => {
    const output = new Float32Array(arrays.reduce((n, a) => n + a.length, 0))
    let offset = 0
    for (const a of arrays) { output.set(a, offset); offset += a.length }
    return output
  }
  const triangles = new Uint32Array(chunks.reduce((n, c) => n + c.triangles.length, 0))
  const faceGroups: any[] = []
  let indices = 0, vertices = 0
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.triangles.length; i++) triangles[indices + i] = chunk.triangles[i] + vertices
    faceGroups.push(...chunk.faceGroups.map((group: any) => ({ ...group, start: group.start + indices })))
    indices += chunk.triangles.length
    vertices += chunk.vertices.length / 3
  }
  return { mesh: { triangles, faceGroups, vertices: join(chunks.map(c => c.vertices)), normals: join(chunks.map(c => c.normals)) }, edges: join(edgeChunks) }
}

/** Binary STL from the same bounded tessellation used for large model exports. */
export function meshSTL(mesh: { triangles: Uint32Array; vertices: Float32Array }): ArrayBuffer {
  const count = mesh.triangles.length / 3
  const bytes = new ArrayBuffer(84 + count * 50), view = new DataView(bytes)
  view.setUint32(80, count, true)
  for (let triangle = 0; triangle < count; triangle++) {
    const points = [0, 1, 2].map(corner => {
      const start = mesh.triangles[triangle * 3 + corner]! * 3
      return [...mesh.vertices.subarray(start, start + 3)]
    })
    const u = points[1]!.map((n, i) => n - points[0]![i]!), v = points[2]!.map((n, i) => n - points[0]![i]!)
    const normal = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]
    const length = Math.hypot(...normal) || 1
    const values = [...normal.map(n => n / length), ...points.flat()]
    values.forEach((value, i) => view.setFloat32(84 + triangle * 50 + i * 4, value, true))
  }
  return bytes
}
