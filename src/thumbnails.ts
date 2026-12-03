/** Render cached project images with the same materials and camera as the viewer. */
import { chromium } from 'playwright'
import { copyFile, mkdir, rename, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { sourceRevision } from './sources.ts'
import type { Project } from './projects.ts'

export async function thumbnails(root: string, site: string, projects: Project[], viewerRevision: string) {
  const cache = join(root, 'build/thumbnail-cache')
  await mkdir(cache, { recursive: true })
  const rendererRevision = await sourceRevision(import.meta.path)
  const images = projects.map(project => ({ project, file: join(cache, `${project.revision}-${viewerRevision}-${rendererRevision}.png`) }))
  const missing = []
  for (const image of images) if (!(await Bun.file(image.file).exists())) missing.push(image)
  if (missing.length) {
    const server = Bun.serve({
      hostname: '127.0.0.1', port: 0,
      async fetch(request) {
        const url = new URL(request.url)
        let path: string
        try { path = resolve(site, '.' + decodeURIComponent(url.pathname)) }
        catch { return new Response('Bad path', { status: 400 }) }
        if (!path.startsWith(site + '/')) return new Response('Not found', { status: 404 })
        if (await Bun.file(join(path, 'index.html')).exists()) path = join(path, 'index.html')
        const file = Bun.file(path)
        if (!(await file.exists())) return new Response('Not found', { status: 404 })
        if (path.endsWith('/index.html')) {
          const css = '<style>#app{grid-template-columns:1fr!important}#sidebar,.viewport-tools,#view-cube,.viewport-bottom,.face-info,.build-state{display:none!important}</style>'
          return new Response((await file.text()).replace('</head>', css + '</head>'), { headers: { 'content-type': 'text/html' } })
        }
        return new Response(file)
      },
    })
    let browser
    try {
      browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
      const context = await browser.newContext({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 })
      await context.addInitScript(() => localStorage.setItem('asius-cad-display', JSON.stringify({ edges: false, grid: false, xray: false })))
      for (const { project, file } of missing) {
        console.log(`Rendering image: ${project.id}`)
        const page = await context.newPage()
        const pending = file + '.' + crypto.randomUUID() + '.pending'
        try {
          await page.goto(`http://127.0.0.1:${server.port}/${project.id.split('/').map(encodeURIComponent).join('/')}`)
          await page.waitForFunction(() => {
            const error = document.getElementById('error')
            if (error && !error.hidden) throw Error(error.textContent || 'Model failed')
            return document.getElementById('measurements')?.hidden === false
          }, { }, { timeout: 180000 })
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          await page.locator('#viewport canvas').screenshot({ path: pending, type: 'png' })
          await rename(pending, file)
        } finally {
          await page.close()
          await rm(pending, { force: true })
        }
      }
    } finally { await browser?.close(); await server.stop(true) }
  }
  for (const { project, file } of images) {
    await copyFile(file, join(site, 'projects', project.id, 'thumbnail.png'))
  }
}
