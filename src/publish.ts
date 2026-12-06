/** Publish geometry and document projects into one static CAD workspace. */
import { copyFile, cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { watch } from 'node:fs'
import { sourceInfo, sourceRevision } from './sources.ts'
import { gzipSync } from 'node:zlib'
import { glb } from './gltf.ts'
import { decodePreview } from './preview-data.ts'
import { projectFolders, type Project } from './projects.ts'
import { thumbnails } from './thumbnails.ts'
import { documentProject, documentSVG, type Definition } from './document.ts'

const here = dirname(import.meta.dir)
const args = process.argv.slice(2)
const option = (name: string) => {
  const i = args.indexOf(name)
  if (i < 0) return
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error(`${name} requires a path`)
  return args.splice(i, 2)[1]
}
const development = args.includes('--dev')
if (development) args.splice(args.indexOf('--dev'), 1)
const port = Number(option('--port') || 8890)
// Repeat --origin to allow several private addresses, for example two Tailscale ports.
const origins: string[] = []
for (let origin = option('--origin'); origin; origin = option('--origin')) origins.push(origin)
const destination = option('--out')
if (args.length > 1 || args.some((arg) => arg.startsWith('--'))) throw Error('Usage: bun run publish [folder] [--out folder]')
const root = resolve(args[0] || here),
  out = destination ? resolve(destination) : join(root, 'build/site')
if (out === root || root.startsWith(out + '/')) throw Error('Output must not contain the source folder')
const encoded = (id: string) => id.split('/').map(encodeURIComponent).join('/')
async function discover(directory: string, filename: string): Promise<string[]> {
  const found: string[] = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['build', 'dist', 'node_modules', '__pycache__', 'vendor', 'outputs', 'src'].includes(entry.name) || entry.isSymbolicLink()) continue
    const path = join(directory, entry.name)
    if (path === out) continue
    if (entry.isDirectory()) found.push(...(await discover(path, filename)))
    else if (entry.name === filename) found.push(path)
  }
  return found.sort()
}
if (development) await develop()
else await publish()


async function publish() {
  const models = [...await discover(root, 'model.ts'), ...await discover(root, 'project.ts')].sort()
  if (new Set(models.map(dirname)).size !== models.length) throw Error('A project must have one entry: model.ts or project.ts')
  if (!models.length) throw Error(`No projects found under ${root}`)
  if (models.some(path => dirname(path) === root) && models.length > 1) throw Error('A project cannot contain other projects')
  projectFolders(models.map(path => {
    const id = relative(root, dirname(path)) || basename(root)
    return { id, name: id, path, entry: '', revision: '' }
  }))
  if (models.some((path) => path.startsWith(out + '/'))) throw Error('Output cannot contain model source files')
  try {
    if ((await readdir(out)).length && !(await Bun.file(join(out, 'catalog.json')).exists())) throw Error('Output contains files from outside this publisher')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  await mkdir(dirname(out), { recursive: true })
  const pending = await mkdtemp(join(dirname(out), '.publish-'))
  const projects: Project[] = []
  const previewRevision = await sourceRevision(join(import.meta.dir, 'preview.ts'))
  try {
    const bundled = await Bun.build({
      entrypoints: models, root, outdir: join(pending, 'projects'),
      target: 'browser', format: 'esm', minify: true, splitting: true,
      naming: { entry: '[dir]/[name].js', chunk: 'chunks/[hash].js' },
      plugins: [{ name: 'shared-kernel', setup(build) {
        build.onResolve({ filter: /^brepjs$/ }, () => ({ path: '/runtime/brepjs.js', external: true }))
      } }],
    })
    if (!bundled.success) throw Error(bundled.logs.join('\n'))
    for (const path of models) {
      const source = await readFile(path, 'utf8')
      const id = relative(root, dirname(path)) || basename(root),
        name = id,
        target = join(pending, 'projects', id)
      const { revision, bytes } = await sourceInfo(path)
      await mkdir(target, { recursive: true })
      const definition: Definition | undefined = basename(path) === 'project.ts' ? (await import(join(target, 'project.js'))).default : undefined
      const document = definition ? documentProject(definition) : undefined
      let preview: string[] | undefined
      if (!document && (bytes > 10_000_000 || /export const preview\s*=\s*true\b/.test(source))) {
        const previewRoot = join(root, 'build/preview-cache')
        await mkdir(previewRoot, { recursive: true })
        const file = join(previewRoot, `${revision}-${previewRevision}.bin`)
        if (!(await Bun.file(file).exists())) {
          console.log(`Preparing preview: ${id}`)
          const stage = await mkdtemp(join(previewRoot, '.pending-'))
          try {
            const process = Bun.spawn([Bun.which('bun')!, join(import.meta.dir, 'preview.ts'), path, id, join(stage, 'preview.bin')], { stdout: 'pipe', stderr: 'pipe' })
            const [code, output, error] = await Promise.all([process.exited, new Response(process.stdout).text(), new Response(process.stderr).text()])
            if (code !== 0) throw Error(`${id} preview: ${error || output}`)
            await rename(join(stage, 'preview.bin'), file)
          } finally { await rm(stage, { recursive: true, force: true }) }
        }
        const compressed = file + '.gz'
        if (!(await Bun.file(compressed).exists())) {
          const stage = compressed + '.' + crypto.randomUUID()
          try {
            await writeFile(stage, gzipSync(await readFile(file)))
            await rename(stage, compressed)
          } finally { await rm(stage, { force: true }) }
        }
        const packed = await readFile(compressed)
        preview = []
        const limit = 24 * 1024 * 1024
        for (let offset = 0; offset < packed.length; offset += limit) {
          const name = `preview-${preview.length}.bin.gz.part`
          await writeFile(join(target, name), packed.subarray(offset, offset + limit))
          preview.push(`../projects/${encoded(id)}/${name}?v=${revision}`)
        }
        if (id === 'v0') {
          const bytes = glb(decodePreview(await Bun.file(file).arrayBuffer()), { project: id, revision })
          await writeFile(join(target, 'model.glb.gz'), gzipSync(bytes))
        }
      }
      const kind = definition?.kind || (source.match(/export const kind\s*=\s*['"](pcb|assembly|part|component)['"]/)?.[1] || 'part') as Project['kind']
      const files: { name: string; url: string; size: number }[] = []
      async function copyFiles(folder: string) {
        for (const entry of await readdir(folder, { withFileTypes: true })) {
          if (entry.name.startsWith('.') || ['build', 'node_modules', '__pycache__', 'outputs'].includes(entry.name) || entry.isSymbolicLink()) continue
          const file = join(folder, entry.name)
          if (entry.isDirectory()) { await copyFiles(file); continue }
          const name = relative(dirname(path), file)
          const destination = join(target, 'files', name)
          await mkdir(dirname(destination), { recursive: true })
          await copyFile(file, destination)
          files.push({ name, url: `/projects/${encoded(id)}/files/${encoded(name)}?v=${revision}`, size: Bun.file(file).size })
        }
      }
      await copyFiles(dirname(path))
      files.sort((a, b) => Number(!a.name.endsWith('.svg')) - Number(!b.name.endsWith('.svg')) || a.name.localeCompare(b.name))
      if (definition?.drawing && !files.some(file => file.name === 'schematic.svg')) throw Error(`${id}: source drawing is missing`)
      if (definition && !files.some(file => file.name === 'schematic.svg')) {
        const svg = documentSVG(definition)
        await writeFile(join(target, 'files/schematic.svg'), svg)
        files.unshift({ name: 'schematic.svg', url: `/projects/${encoded(id)}/files/schematic.svg?v=${revision}`, size: Buffer.byteLength(svg) })
      }
      projects.push({ id, revision, name, kind, path: `${id}/${basename(path)}`, entry: `../projects/${encoded(id)}/${basename(path, '.ts')}.js?v=${revision}`, preview, document,
        thumbnail: `/projects/${encoded(id)}/${document ? 'files/schematic.svg' : 'thumbnail.png'}?v=${revision}`, files })
      console.log(`Published ${id}`)
    }
    const runtime = join(pending, 'runtime')
    const packageRoot = join(here, 'node_modules/brepjs-cad')
    await mkdir(runtime, { recursive: true })
    await copyFile(join(packageRoot, 'viewer/dist/publish/brepjs.js'), join(runtime, 'brepjs.js'))
    await cp(join(packageRoot, 'viewer/dist/wasm'), join(runtime, 'wasm'), { recursive: true })
    await cp(join(packageRoot, 'assets/fonts'), join(runtime, 'fonts'), { recursive: true })
    await copyFile(join(packageRoot, 'LICENSE'), join(runtime, 'LICENSE'))
    await mkdir(join(runtime, 'kernel'))
    for (const file of await readdir(join(here, 'node_modules/occt-wasm/dist'))) {
      if (file.endsWith('.js') && file !== 'occt-wasm.js')
        await copyFile(join(here, 'node_modules/occt-wasm/dist', file), join(runtime, 'kernel', file))
    }
    const viewerRevision = await sourceRevision(join(import.meta.dir, 'site.ts'))
    const viewerCache = join(root, 'build/publish-cache', `viewer-${viewerRevision}.js`)
    if (!(await Bun.file(viewerCache).exists())) {
      await mkdir(dirname(viewerCache), { recursive: true })
      const result = await Bun.build({ entrypoints: [join(import.meta.dir, 'site.ts')], target: 'browser', format: 'esm', minify: true })
      if (!result.success) throw Error(result.logs.join('\n'))
      await writeFile(viewerCache, await result.outputs[0].text())
    }
    await copyFile(viewerCache, join(pending, 'site.js'))
    await cp(join(import.meta.dir, 'assets'), join(pending, 'assets'), { recursive: true })
    const homeRevision = await sourceRevision(join(import.meta.dir, 'home.ts'))
    const home = await Bun.build({ entrypoints: [join(import.meta.dir, 'home.ts')], target: 'browser', format: 'esm', minify: true })
    if (!home.success) throw Error(home.logs.join('\n'))
    await writeFile(join(pending, 'home.js'), await home.outputs[0].text())
    const html = (entry: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Asius CAD</title><link rel="icon" type="image/svg+xml" href="/assets/favicon.svg"></head><body><script type="module" src="/${entry}.js?v=${entry === 'home' ? homeRevision : viewerRevision}"></script></body></html>`
    await writeFile(join(pending, '_headers'), '/*\n  Cache-Control: no-cache, must-revalidate\n  X-Content-Type-Options: nosniff\n')
    await writeFile(join(pending, 'index.html'), html('home'))
    await writeFile(join(pending, '404.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><title>Project not found · Asius CAD</title><body><h1>Project not found</h1><a href="/">All projects</a></body></html>')
    await writeFile(join(pending, 'catalog.json'), JSON.stringify({ generated: new Date().toISOString(), viewerRevision, homeRevision, projects }))
    for (const project of projects) {
      const folder = join(pending, String(project.id))
      await mkdir(folder, { recursive: true })
      await writeFile(join(folder, 'index.html'), html('site'))
    }
    await thumbnails(root, pending, projects.filter(project => !project.document), viewerRevision)
    async function checkAssets(folder: string) {
      for (const entry of await readdir(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name)
        if (entry.isDirectory()) await checkAssets(path)
        else if (Bun.file(path).size > 25 * 1024 * 1024) throw Error(`Asset exceeds the Pages 25 MiB limit: ${relative(pending, path)}`)
      }
    }
    await checkAssets(pending)
    // Failed model builds never replace a complete published site.
    const previous = out + '.previous'
    if (await Bun.file(join(out, 'index.html')).exists()) {
      await rm(previous, { recursive: true, force: true })
      await rename(out, previous)
    }
    try {
      await rename(pending, out)
    } catch (error) {
      if (await Bun.file(join(previous, 'index.html')).exists()) await rename(previous, out)
      throw error
    }
    await rm(previous, { recursive: true, force: true })
    console.log(`Published ${models.length} projects to ${out}`)
  } catch (error) {
    await rm(pending, { recursive: true, force: true })
    throw error
  }
}

async function develop() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid development port')
  const allowed = new Set([`127.0.0.1:${port}`, `localhost:${port}`])
  for (const origin of origins) allowed.add(new URL(origin).host)
  const clients = new Set<ReadableStreamDefaultController<Uint8Array>>()
  const encode = new TextEncoder()
  let state = { phase: 'building', error: '', version: 0 },
    running = false,
    queued = false
  let catalog: any
  const broadcast = (event: string, value: unknown) => {
    for (const client of clients)
      try {
        client.enqueue(encode.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`))
      } catch {
        clients.delete(client)
      }
  }
  Bun.serve({
    hostname: '127.0.0.1',
    port,
    idleTimeout: 0,
    async fetch(request) {
      const url = new URL(request.url)
      const requestOrigin = request.headers.get('origin')
      if (!allowed.has(request.headers.get('host') || '') || (requestOrigin && !allowed.has(new URL(requestOrigin).host))) return new Response('Use the configured private address', { status: 403 })
      if (url.pathname === '/__status') return Response.json(state, { headers: { 'cache-control': 'no-store' } })
      if (url.pathname === '/__events') {
        let client: ReadableStreamDefaultController<Uint8Array>
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            client = controller
            clients.add(controller)
            controller.enqueue(encode.encode(': connected\n\n'))
          },
          cancel() {
            clients.delete(client)
          },
        })
        return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' } })
      }
      let path: string
      try {
        const pathname = decodeURIComponent(url.pathname)
        if (pathname.split('/').some((part) => part === '..' || part.startsWith('.'))) return new Response('Not found', { status: 404 })
        path = resolve(out, '.' + (pathname === '/' ? '/index.html' : pathname))
        if (!path.startsWith(out + '/')) return new Response('Not found', { status: 404 })
      } catch {
        return new Response('Bad path', { status: 400 })
      }
      if (await Bun.file(join(path, 'index.html')).exists()) path = join(path, 'index.html')
      const file = Bun.file(path)
      if (!(await file.exists())) return new Response(state.phase === 'building' ? 'Preparing CAD preview…' : 'Not found', { status: state.phase === 'building' ? 503 : 404 })
      const headers = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' }
      if (path.endsWith('/index.html')) return new Response((await file.text()).replace('<html ', '<html data-dev="true" '), { headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } })
      return new Response(file, { headers })
    },
  })
  async function rebuild() {
    if (running) {
      queued = true
      return
    }
    running = true
    state = { ...state, phase: 'building', error: '' }
    broadcast('building', {})
    const proc = Bun.spawn(['bun', import.meta.path, root, '--out', out], { cwd: here, stdout: 'pipe', stderr: 'pipe' })
    const [stdout, stderr, status] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited])
    if (status) {
      state = { ...state, phase: 'error', error: stderr || stdout }
      console.error(state.error)
      broadcast('build-error', { message: state.error })
    } else {
      state = { phase: 'ready', error: '', version: state.version + 1 }
      console.log(stdout.trim())
      const next = JSON.parse(await readFile(join(out, 'catalog.json'), 'utf8'))
      if (catalog && catalog.viewerRevision === next.viewerRevision && catalog.homeRevision === next.homeRevision) broadcast('models', next)
      else broadcast('reload', { version: state.version })
      catalog = next
    }
    running = false
    if (queued) {
      queued = false
      void rebuild()
    }
  }
  let timer: ReturnType<typeof setTimeout>
  const ignored = new Set(['build', 'dist', 'node_modules', 'outputs', '__pycache__'])
  watch(root, { recursive: true }, (_, filename) => {
    if (
      !filename ||
      filename
        .toString()
        .split(/[\\/]/)
        .some((part) => part.startsWith('.') || ignored.has(part))
    )
      return
    clearTimeout(timer)
    timer = setTimeout(() => void rebuild(), 250)
  })
  setInterval(() => {
    for (const client of clients)
      try {
        client.enqueue(encode.encode(': heartbeat\n\n'))
      } catch {
        clients.delete(client)
      }
  }, 15000)
  console.log(`CAD dev: http://127.0.0.1:${port}`)
  console.log('Watching model folders. Model changes refresh geometry; viewer changes reload the page.')
  await rebuild()
}
