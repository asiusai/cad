/** Generate a default browser preview without replacing editable source or exact export geometry. */
import { resolve } from 'node:path'
import { init, isValid, getFaces, getHashCode, getFaceColor, getShapeColor } from 'brepjs'
import * as api from 'brepjs'
import { buildModel, disposeShapes, type Component } from './model.ts'
import { displayMesh } from './mesh.ts'
import { encodePreview } from './preview-data.ts'

const [entry, name, output, parameters] = Bun.argv.slice(2)
if (!entry || !name || !output) throw Error('Usage: bun src/preview.ts <model.ts> <project> <preview.bin>')
await init()
const project = await import(resolve(entry)), values = { ...project.params?.values, ...JSON.parse(parameters || "{}") }
const built = await buildModel(project, values, name)
try {
  const parts = built.parts.map(({ shape, id, name }) => {
    if (!isValid(shape)) throw Error('Invalid preview geometry: ' + name)
    const faceInfos = getFaces(shape).map(face => ({ faceId: getHashCode(face), color: getFaceColor(shape, face) || getShapeColor(shape) }))
    return { id, name, ...displayMesh(api, shape), faceInfos }
  })
  const labels = (nodes: Component[]): Component[] => nodes.map(node => ({ ...node, name: project.labels?.[node.name] || node.name,
    ...(node.children ? { children: labels(node.children) } : {}) }))
  await Bun.write(output, encodePreview({ parts, tree: labels(built.tree), values, defs: project.params?.defs || {} }))
} finally { disposeShapes(built.owned) }
