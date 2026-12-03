/** Export the CAD preview tree and face colors as glTF 2.0, in model millimeters. */
import { opticalFinish } from './materials.ts'

export function glb(data: any, source: { project: string; revision: string }): Uint8Array {
  const doc: any = { asset: { version: '2.0', generator: 'Asius brepjs CAD', extras: { ...source, units: 'mm' } }, scene: 0,
    scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] }
  const buffers: Uint8Array[] = []
  let length = 0
  const accessor = (array: Float32Array | Uint32Array, type: string, bounds = false) => {
    const view = doc.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: array.byteLength }) - 1
    buffers.push(new Uint8Array(array.buffer, array.byteOffset, array.byteLength)); length += array.byteLength
    const count = array.length / (type === 'VEC3' ? 3 : 1)
    const entry: any = { bufferView: view, componentType: array instanceof Float32Array ? 5126 : 5125, count, type }
    if (bounds) {
      entry.min = [Infinity, Infinity, Infinity]; entry.max = [-Infinity, -Infinity, -Infinity]
      for (let i = 0; i < array.length; i++) {
        entry.min[i % 3] = Math.min(entry.min[i % 3], array[i])
        entry.max[i % 3] = Math.max(entry.max[i % 3], array[i])
      }
    }
    return doc.accessors.push(entry) - 1
  }
  const palette = new Map<string, number>()
  const material = (color = [0.61, 0.68, 0.73, 1]) => {
    const key = JSON.stringify(color)
    if (palette.has(key)) return palette.get(key)!
    const rgb = color.slice(0, 3).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    const optical = opticalFinish(color)
    if (!optical && Math.max(...rgb) < .015) rgb.fill(.015)
    const extensions = optical?.clearcoat ? { KHR_materials_clearcoat: {
      clearcoatFactor: optical.clearcoat, clearcoatRoughnessFactor: optical.clearcoatRoughness,
    } } : undefined
    if (extensions) doc.extensionsUsed = ['KHR_materials_clearcoat']
    const index = doc.materials.push({ name: key, doubleSided: true,
      extensions,
      pbrMetallicRoughness: { baseColorFactor: [...rgb, 1], roughnessFactor: optical?.roughness ?? .5, metallicFactor: optical?.metalness ?? (color.some(c => c < .3) ? 0 : .12) } }) - 1
    palette.set(key, index); return index
  }
  const parts = new Map(data.parts.map((part: any) => [part.id, part]))
  const node = (component: any): number => {
    const entry: any = { name: component.name, extras: { cadId: component.id } }
    const index = doc.nodes.push(entry) - 1
    if (component.children) entry.children = component.children.map(node)
    const part: any = parts.get(component.id)
    if (part) {
      const { mesh } = part
      const attributes = { POSITION: accessor(mesh.vertices, 'VEC3', true), NORMAL: accessor(mesh.normals, 'VEC3') }
      const faces = new Map(part.faceInfos.map((face: any) => [face.faceId, face.color]))
      const batches = new Map<number, any[]>()
      for (const group of mesh.faceGroups) {
        const color = material(faces.get(group.faceId) as number[] | undefined)
        if (!batches.has(color)) batches.set(color, [])
        batches.get(color)!.push(group)
      }
      const primitives = [...batches].map(([material, groups]) => {
        const indices = new Uint32Array(groups.reduce((n, group) => n + group.count, 0))
        let offset = 0
        for (const group of groups) { indices.set(mesh.triangles.subarray(group.start, group.start + group.count), offset); offset += group.count }
        return { attributes, indices: accessor(indices, 'SCALAR'), material }
      })
      entry.mesh = doc.meshes.push({ name: component.name, primitives }) - 1
    }
    return index
  }
  // Inspection-only components are deliberately excluded from physical exports.
  doc.scenes[0].nodes = data.tree.filter((item: any) => item.id === 'main').map(node)
  doc.buffers.push({ byteLength: length })
  const json = new TextEncoder().encode(JSON.stringify(doc)), padded = Math.ceil(json.length / 4) * 4
  const output = new Uint8Array(12 + 8 + padded + 8 + length), view = new DataView(output.buffer)
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, output.length, true)
  view.setUint32(12, padded, true); view.setUint32(16, 0x4e4f534a, true)
  output.fill(32, 20, 20 + padded); output.set(json, 20)
  view.setUint32(20 + padded, length, true); view.setUint32(24 + padded, 0x004e4942, true)
  let offset = 28 + padded
  for (const buffer of buffers) { output.set(buffer, offset); offset += buffer.length }
  return output
}
