/** Reusable model export for storefront and media builds. */
import { resolve, dirname } from 'node:path'
import { mkdir, mkdtemp, rm, rename } from 'node:fs/promises'
import { sourceRevision } from './sources.ts'
import { decodePreview } from './preview-data.ts'
import { glb } from './gltf.ts'

const [project, output, parameters] = Bun.argv.slice(2)
if (!project || !output) throw Error('Usage: bun src/export.ts <project> <output.glb>')
const root = dirname(import.meta.dir), model = resolve(root, project, 'model.ts')
if (!model.startsWith(root + '/') || !(await Bun.file(model).exists())) throw Error('Unknown CAD project')
const revision = await sourceRevision(model), exporter = await sourceRevision(resolve(import.meta.dir, 'preview.ts'))
const cache = resolve(root, 'build/preview-cache')
await mkdir(cache, { recursive: true })
const suffix = parameters ? '-' + new Bun.CryptoHasher('sha256').update(parameters).digest('hex') : ''
const preview = resolve(cache, `${revision}-${exporter}${suffix}.bin`)
if (!(await Bun.file(preview).exists())) {
  const work = await mkdtemp(resolve(cache, '.export-'))
  try {
    const run = Bun.spawn([Bun.which('bun')!, resolve(import.meta.dir, 'preview.ts'), model, project, resolve(work, 'preview.bin'), ...(parameters ? [parameters] : [])], { stdout: 'inherit', stderr: 'inherit' })
    if (await run.exited) throw Error('CAD preview export failed')
    await rename(resolve(work, 'preview.bin'), preview)
  } finally { await rm(work, { recursive: true, force: true }) }
}
await Bun.write(resolve(output), glb(decodePreview(await Bun.file(preview).arrayBuffer()), { project, revision }))
console.log(`Exported ${project} from CAD ${revision}`)
