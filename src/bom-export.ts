// Print the multi-level BOM of CAD projects as JSON on stdout. Ops imports it (the item IDs are Ops part IDs).
//
//   bun src/bom-export.ts harnesses/toyota-a v0-rev-b=asius-v0
//
// `project=root` names the root assembly of a model project whose main node is no build step.
// A parts-only project (project.ts) has its definition as the root. Progress goes to stderr.
import { init } from 'brepjs'
import { join, resolve } from 'node:path'
import { buildModel, disposeShapes } from './model.ts'
import { bomLevels, type BomLevels } from './bom.ts'
import { documentProject, type Definition } from './document.ts'

await init()
const root = resolve(import.meta.dir, '..')

export async function exportProject(project: string, rootId?: string): Promise<BomLevels & { project: string }> {
  if (!/^[a-z0-9][a-z0-9./-]*$/.test(project) || project.includes('..')) throw Error('Invalid project: ' + project)
  const top = rootId ? { id: rootId, name: rootId } : undefined
  if (await Bun.file(join(root, project, 'project.ts')).exists()) {
    const definition: Definition = (await import(join(root, project, 'project.ts'))).default
    return { project, ...bomLevels(documentProject(definition).tree, top) }
  }
  if (!(await Bun.file(join(root, project, 'model.ts')).exists())) throw Error('No project.ts or model.ts in ' + project)
  const module = await import(join(root, project, 'model.ts'))
  const built = await buildModel(module, module.params?.values, project)
  try { return { project, ...bomLevels(built.tree, top) } }
  finally { disposeShapes(built.owned) }
}

if (import.meta.main) {
  const projects = []
  for (const argument of Bun.argv.slice(2)) {
    const [project, rootId] = argument.split('=') as [string, string | undefined]
    const started = performance.now()
    projects.push(await exportProject(project, rootId))
    console.error(`${project}: ${Math.round(performance.now() - started)} ms`)
  }
  console.log(JSON.stringify({ projects }))
}
