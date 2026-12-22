import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { getFaceColor, getFaces, getHashCode, getSolids, getKernel, isValid, mesh } from 'brepjs'
import buildPCB from '../cam/rev-b/model.ts'
import { board } from '../cam/rev-b/geometry.ts'

test('PCB colors remain attached to valid faces after repeated mesh operations', () => {
  using shape = buildPCB()
  expect(isValid(shape)).toBe(true)
  expect(getSolids(shape).length).toBeGreaterThan(0)
  const faces = getFaces(shape)
  expect(faces.length).toBe(board.faces.length)
  faces.forEach((face, index) => expect([...getFaceColor(shape, face)!]).toEqual(board.colors[board.faces[index]!]))
  // Keep the bottom-side revision/Asius legends and the exposed ENIG lens-holder land.
  const whiteInk = faces.filter(face => {
    const color = getFaceColor(shape, face)!
    return color.slice(0, 3).every(channel => channel > .95)
  }).map(face => {
    expect(getFaceColor(shape, face)![3]).toBe(1)
    return getKernel().boundingBox(face.wrapped)
  })
  const mask = faces.filter(face => {
    const color = getFaceColor(shape, face)!
    const { min, max } = getKernel().boundingBox(face.wrapped)
    return max[0] - min[0] > 23 && max[1] - min[1] > 19 && max[2] - min[2] < .001 &&
      color.slice(0, 3).every(channel => channel < .3)
  })
  expect(mask).toHaveLength(2)
  expect(mask.every(face => getFaceColor(shape, face)![3] === 1)).toBe(true)
  for (const [left, right] of [[-8, -1], [2, 8]]) {
    expect(whiteInk.some(({ min, max }) => min[0] > left! && max[0] < right! &&
      min[1] > -10 && max[1] < -7 && min[2] > -.1 && max[2] < 0)).toBe(true)
  }
  const gold = faces.filter(face => {
    const color = getFaceColor(shape, face)!
    return Math.abs(color[0] - .83) < 1e-6 && Math.abs(color[1] - .68) < 1e-6 && Math.abs(color[2] - .21) < 1e-6
  })
  expect(gold.some(face => {
    const { min, max } = getKernel().boundingBox(face.wrapped)
    return Math.abs(min[0] + 11.6) < .001 && Math.abs(max[0] - 11.6) < .001 &&
      Math.abs(min[1] + 8.5) < .001 && Math.abs(max[1] - 8.5) < .001 && min[2] > 1.5 && max[2] < 1.6
  })).toBe(true)
  const colored = new Set(faces.map(getHashCode))
  for (let count = 0; count < 2; count++) {
    expect(mesh(shape).faceGroups.every((group) => colored.has(group.faceId))).toBe(true)
    expect([...getFaceColor(shape, getFaces(shape)[0]!)!]).toEqual(board.colors[board.faces[0]!])
  }
  // Full-board meshing needs more time on the shared Cloudflare build runner.
}, 120000)

test('dev discovers nested models, preserves the viewer, and retains a successful build after errors', async () => {
  const root = await mkdtemp(join(tmpdir(), 'asius-cad-test-'))
  const output = join(root, 'build/site')
  const source = join(root, 'fixture.ts')
  const directory = join(root, 'nested/fixture')
  const listener = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response() })
  const port = listener.port!
  await listener.stop(true)
  await mkdir(directory, { recursive: true })
  await writeFile(source, "import { box } from 'brepjs'; export default function build() { return box(15.9, 12, 4) }\n")
  await mkdir(join(root, 'src'))
  await mkdir(join(root, 'wiring'))
  await mkdir(join(root, 'components/wire'), { recursive: true })
  await writeFile(join(root, 'components/wire/part.ts'), "export default {id: 'wire', name: 'Wire', unit: 'm'}\n")
  await writeFile(join(root, 'wiring/project.ts'), "import wire from '../components/wire/part.ts'; export default { id: 'wiring', name: 'Wiring', kind: 'harness', wiringStatus: 'incomplete', components: [{quantity: 2.5, part: wire}] }\n")
  await writeFile(join(root, 'src/model.ts'), "throw Error('Shared source is not a project')\n")
  await writeFile(join(directory, 'model.ts'), "import {init} from 'brepjs'; await init(); export {default} from '../../fixture.ts'\n")
  const process = Bun.spawn(['bun', join(import.meta.dir, 'publish.ts'), root, '--dev', '--port', String(port)], { stdout: 'pipe', stderr: 'pipe' })
  const stdout = new Response(process.stdout).text()
  const stderr = new Response(process.stderr).text()
  const url = `http://127.0.0.1:${port}`
  const wait = async (condition: (status: any) => boolean) => {
    const deadline = Date.now() + 45000
    while (Date.now() < deadline) {
      try {
        const status = await (await fetch(url + '/__status')).json()
        if (condition(status)) return status
      } catch {
        /* Server startup. */
      }
      await Bun.sleep(100)
    }
    throw Error('Development build timed out')
  }
  let stream: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    const initial = await wait((state) => ['ready', 'error'].includes(state.phase))
    if (initial.phase === 'error') throw Error(initial.error)
    const catalog = await Bun.file(join(output, 'catalog.json')).json()
    expect(catalog.projects.map((project: any) => project.id)).toEqual(['nested/fixture', 'wiring'])
    expect(catalog.projects[0].entry).toEndWith(`?v=${catalog.projects[0].revision}`)
    expect(await readFile(join(output, '_headers'), 'utf8')).toContain('Cache-Control: no-cache, must-revalidate')
    expect(catalog.projects[1].document.bom[0].quantity).toBe(2.5)
    expect(catalog.projects[1].document.bom[0].unit).toBe('m')
    expect(catalog.projects[1].document.bom[0].project).toBeUndefined()
    expect((await fetch(url + '/components/wire')).status).toBe(404)
    expect(await (await fetch(url + catalog.projects[1].thumbnail)).text()).toContain('pin-to-pin wiring is not yet documented')
    const homeHtml = await (await fetch(url)).text()
    expect(homeHtml).toContain('data-dev="true"')
    expect(homeHtml).toContain('src="/home.js?v=')
    expect(homeHtml).not.toContain('src="/site.js?v=')
    expect(homeHtml).toContain('<meta property="og:image" content="https://cad.asius.ai/assets/og.png">')
    expect(homeHtml).toContain('<meta name="twitter:card" content="summary_large_image">')
    expect(homeHtml).toContain('<link rel="canonical" href="https://cad.asius.ai/">')
    expect(homeHtml).toContain('application/ld+json')
    expect(await (await fetch(url + '/robots.txt')).text()).toContain('Sitemap: https://cad.asius.ai/sitemap.xml')
    const sitemap = await (await fetch(url + '/sitemap.xml')).text()
    expect(sitemap).toContain('<loc>https://cad.asius.ai/</loc>')
    expect(sitemap).toContain('<loc>https://cad.asius.ai/nested/fixture</loc>')
    expect(sitemap).toContain('<loc>https://cad.asius.ai/wiring</loc>')
    expect((await fetch(url + '/home.js')).status).toBe(200)
    expect((await readFile(join(output, 'home.js'), 'utf8')).length).toBeLessThan(15000)
    expect(catalog.projects[0].thumbnail).toStartWith('/projects/nested/fixture/thumbnail.png?v=')
    const thumbnail = new Uint8Array(await (await fetch(url + catalog.projects[0].thumbnail)).arrayBuffer())
    expect([...thumbnail.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
    expect(thumbnail.byteLength).toBeGreaterThan(1000)
    const projectHtml = await (await fetch(url + '/nested/fixture')).text()
    expect(projectHtml).toContain('src="/site.js?v=')
    expect(projectHtml).toContain('<title>nested/fixture - Asius CAD</title>')
    expect(projectHtml).toContain('<link rel="canonical" href="https://cad.asius.ai/nested/fixture">')
    expect(projectHtml).toContain(`https://cad.asius.ai${catalog.projects[0].thumbnail}`)
    const harnessHtml = await (await fetch(url + '/wiring')).text()
    expect(harnessHtml).toContain('<meta property="og:image" content="https://cad.asius.ai/assets/og.png">')
    expect((await fetch(url + '/nested/fixture/')).status).toBe(200)
    expect((await fetch(url + '/missing-project')).status).toBe(404)
    expect((await fetch(url, { headers: { origin: 'https://unrelated.example' } })).status).toBe(403)
    const viewer = await readFile(join(output, 'site.js'), 'utf8')
    stream = (await fetch(url + '/__events')).body!.getReader()
    await stream.read()
    const original = await readFile(source, 'utf8')
    await writeFile(source, original.replace('15.9', '15.8'))
    await wait((state) => state.phase === 'ready' && state.version === 2)
    const changed = await Bun.file(join(output, 'catalog.json')).json()
    expect(changed.projects[0].revision).not.toBe(catalog.projects[0].revision)
    expect(changed.viewerRevision).toBe(catalog.viewerRevision)
    expect(await readFile(join(output, 'site.js'), 'utf8')).toBe(viewer)
    let events = ''
    while (!events.includes('event: models')) events += new TextDecoder().decode((await stream.read()).value)
    expect(events).not.toContain('event: reload')
    await writeFile(source, "import './missing-dependency'\n")
    await wait((state) => state.phase === 'error')
    expect(await Bun.file(join(output, 'catalog.json')).json()).toEqual(changed)
    await writeFile(source, original)
    await wait((state) => state.phase === 'ready' && state.version === 3)
  } finally {
    await stream?.cancel()
    process.kill()
    await process.exited
    await Promise.all([stdout, stderr])
    await rm(root, { recursive: true, force: true })
  }
}, 120000)
