import * as T from 'three'
import { displayMesh, meshSTL } from './mesh.ts'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { projectFolders, type Project, type ProjectFile, type ProjectFolder } from './projects.ts'
import { projectIcon } from './icons.ts'
import { buildModel, disposeShapes, value, type Component } from './model.ts'
import { billOfMaterials, bomCSV, type BomRow } from './bom.ts'
import { previewKey, readPreview, savePreview } from './preview-cache.ts'
import { readPreviewParts } from './preview-loading.ts'
import { Variants } from './variants.ts'
import { cameraClipping } from './camera.ts'
import { opticalFinish } from './materials.ts'

// One browser module also runs the geometry worker. TypeScript remains executable source.
if (typeof document === 'undefined') startGeometryWorker()
else startViewer()

function startGeometryWorker() {
  const context = globalThis as any
  let api: any,
    project: any,
    current: any,
    queue = Promise.resolve(),
    latest = 0
  const send = (data: any, transfer: Transferable[] = []) => context.postMessage(data, transfer)
  let colors = new Map<number, [number, number, number, number]>()
  const variants = new Variants<any>()
  let inspection = new Map<string, any>()
  async function handle(message: any) {
    if (message.type === 'init') {
      try {
        const response = await fetch(new URL('wasm/occt-wasm.js', message.base))
        if (!response.ok) throw Error(`Geometry runtime unavailable (${response.status})`)
        const script = URL.createObjectURL(new Blob([await response.text()], { type: 'application/javascript' }))
        const { default: initialize } = await import(/* @vite-ignore */ script)
        URL.revokeObjectURL(script)
        const { OcctKernel } = await import(/* @vite-ignore */ new URL('kernel/index.js', message.base).href)
        const kernel = await OcctKernel.init({ createModule: initialize, wasm: new URL('wasm/occt-wasm.wasm', message.base) })
        api = await import(/* @vite-ignore */ new URL('brepjs.js', message.base).href)
        api.registerKernel('occt-wasm', api.OcctWasmAdapter.fromKernel(kernel))
        const font = await fetch(new URL('fonts/Inter-Bold.ttf', message.base))
        if (font.ok) api.setFallbackFont?.(await font.arrayBuffer())
        project = await import(/* @vite-ignore */ new URL(message.entry, message.base).href)
        send({ type: 'ready', defs: project.params?.defs || {} })
      } catch (error) {
        send({ type: 'fatal', message: String(error instanceof Error ? error.message : error) })
      }
      return
    }
    if (!project) return
    if (message.type === 'build') {
      if (message.id !== latest) return
      let next: any[] = []
      try {
        const started = performance.now()
        const params = project.params ? value(api.resolveParams(project.params, message.input)) : undefined
        const key = JSON.stringify(Object.entries(params || {}).sort(([a], [b]) => a.localeCompare(b)))
        const previous = variants.get(key)
        if (previous) {
          current = previous.main
          inspection = previous.inspection
          colors = previous.colors
          send({ ...previous.result, id: message.id, milliseconds: performance.now() - started })
          return
        }
        const built = await buildModel(project, params, message.name, variants.shapes())
        next = [...built.owned]
        const parts = built.parts.map(({ shape, id, name }) => {
          if (!api.isValid(shape)) throw Error(`${name} contains invalid geometry`)
          const faces = api.getFaces(shape)
          const faceInfos = faces.map((face: any) => ({
            faceId: api.getHashCode(face),
            color: api.getFaceColor(shape, face) || api.getShapeColor(shape),
          }))
          return { id, name, ...displayMesh(api, shape), faceInfos }
        })
        const exportFaces = api.getFaces(built.main)
        const nextColors = new Map(exportFaces.map((face: any) => [api.getHashCode(face), api.getFaceColor(built.main, face) || api.getShapeColor(built.main)]).filter((entry: any) => entry[1]))
        const labelTree = (nodes: Component[]): Component[] => nodes.map(node => ({ ...node, name: project.labels?.[node.name] || node.name, ...(node.children ? { children: labelTree(node.children) } : {}) }))
        const result = { type: 'built', parts, tree: labelTree(built.tree), values: params || {} }
        const nextInspection = new Map(built.parts.map(part => [part.id, part.shape]))
        const bytes = parts.reduce((sum, part) => sum + part.mesh.vertices.byteLength + part.mesh.normals.byteLength + part.mesh.triangles.byteLength + part.edges.byteLength + part.faceInfos.length * 160, 0)
        variants.set(key, { owned: next, bytes, main: built.main, inspection: nextInspection, colors: nextColors, result })
        current = built.main
        inspection = nextInspection
        colors = nextColors as typeof colors
        send({ ...result, id: message.id, milliseconds: performance.now() - started })
      } catch (error) {
        disposeShapes(next, variants.shapes())
        send({ type: 'failed', id: message.id, message: error instanceof Error ? error.message : String(error) })
      }
    } else if (message.type === 'inspect') {
      try {
        const shape = inspection.get(message.part)
        const face = shape && api.getFaces(shape).find((face: any) => api.getHashCode(face) === message.face)
        if (!face) throw Error('Face is no longer available')
        send({ type: 'inspected', id: message.id, surface: value(api.getSurfaceType(face)), area: value(api.measureArea(face)) })
      } catch (error) { send({ type: 'inspect-failed', id: message.id, message: String(error) }) }
    } else if (message.type === 'export') {
      try {
        if (!current) throw Error('Build a model before exporting')
        let bytes: ArrayBuffer
        if (message.format === 'step') {
          const blob = value(api.exportSTEP(current))
          bytes = await blob.arrayBuffer()
        } else {
          const { mesh } = displayMesh(api, current, { tolerance: .01, angularTolerance: .1, edges: false })
          bytes = message.format === '3mf' ? api.exportThreeMF(mesh, { name: message.name, colors }) : meshSTL(mesh)
        }
        send({ type: 'exported', id: message.id, bytes, format: message.format }, [bytes])
      } catch (error) {
        send({ type: 'export-failed', id: message.id, message: error instanceof Error ? error.message : String(error) })
      }
    }
  }
  context.addEventListener('message', (event: MessageEvent) => {
    if (event.data.type === 'build') latest = event.data.id
    queue = queue.then(() => handle(event.data)).catch((error) => send({ type: 'fatal', message: String(error) }))
  })
}

type Param = { type: string; default: unknown; label?: string; description?: string; unit?: string; min?: number; max?: number; step?: number; options?: string[] }
type FaceInfo = { faceId: number; color?: number[] }

async function startViewer() {
  const style = document.createElement('style')
  style.textContent = `
:root { font: 12px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #cdd0d6; background: #1b1d21; color-scheme: dark; --line: #292c32; --muted: #959ba5; --panel: #14161a; --canvas: #1b1d21; }
* { box-sizing: border-box; }
body { margin: 0; }
button, input, select { font: inherit; }
button { cursor: pointer; border: 0; }
button:disabled { opacity: .35; cursor: default; }
button, input, select, summary { outline: none; }
button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible, canvas:focus-visible { outline: 1px solid #8a9ab8; outline-offset: 1px; }
button svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
#app { display: grid; grid-template-columns: 248px minmax(0, 1fr); height: 100dvh; overflow: hidden; }
#sidebar { display: flex; flex-direction: column; min-height: 0; background: var(--panel); border-right: 1px solid var(--line); z-index: 5; }
.project-section { display: flex; align-items: center; gap: 8px; padding: 12px 10px; }
.projects-home { display: flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 32px; color: #a4afbf; border-radius: 6px; }
.projects-home:hover { color: #e0e2e7; background: #ffffff06; }
.projects-home img { width: 20px; height: 20px; }
.projects-home:focus-visible { outline: 1px solid #8a9ab8; }
#project-control { position: relative; flex: 1; min-width: 0; }
#project-picker { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 32px; border: 1px solid #2e323a; border-radius: 7px; padding: 5px 9px; background: #1d2025; color: #e4e9f1; font-weight: 500; text-align: left; }
#project-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
#project-picker svg { flex: none; width: 13px; height: 13px; color: #8e98a8; }
#project-picker:hover { background: #ffffff06; }
#project-menu { position: absolute; left: 0; top: 39px; width: max(100%, 248px); max-width: 85vw; padding: 8px; background: #191c21; border: 1px solid #363b44; border-radius: 9px; box-shadow: 0 16px 40px #0006; z-index: 20; }
#project-search { width: 100%; height: 31px; padding: 5px 9px; background: #111317; color: #e0e3e8; border: 1px solid #353b45; border-radius: 5px; font-size: 11px; }
#project-search::placeholder { color: #818a9a; }
.project-folder-icon { display: inline-flex; align-items: center; flex: none; width: 22px; height: 22px; color: #8e98a8; text-align: center; }
.project-option[aria-expanded="true"] .project-folder-icon { color: #c3ccd9; }
.project-folder-icon svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linejoin: round; }
#project-options { max-height: min(320px, 55dvh); overflow: auto; margin-top: 5px; scrollbar-width: thin; }
.project-option { display: flex; align-items: center; width: 100%; background: transparent; text-align: left; gap: 3px; min-height: 29px; padding: 5px 7px; color: #bac3d1; font-size: 11px; border-radius: 5px; cursor: pointer; }
.project-option.active { background: #2b3038; color: #f0f2f5; }
.project-empty { padding: 10px 7px; color: #8d97a7; font-size: 11px; }
.sidebar-panel { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; scrollbar-color: #343941 transparent; padding: 14px 10px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; min-height: 26px; margin: 0 5px 8px; }
.section-heading h2 { margin: 0; color: #909cac; font-size: 9px; font-weight: 500; letter-spacing: .08em; text-transform: uppercase; }
.text-button { padding: 4px 6px; border-radius: 4px; background: none; color: #a8b7cb; font-size: 10px; }
.text-button:hover { color: #e4edfa; background: #ffffff08; }
.parameter { display: grid; grid-template-columns: minmax(0, 1fr) 72px; align-items: center; gap: 12px; min-height: 34px; padding: 2px 5px; }
.parameter label { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; min-width: 0; color: #c4c8d0; font-size: 11px; }
.parameter input, .parameter select { width: 100%; min-width: 0; height: 27px; padding: 3px 7px; background: #0e1013; border: 1px solid #333841; border-radius: 5px; color: #dfe7f3; text-align: right; font-size: 11px; font-variant-numeric: tabular-nums; }
.parameter input:hover, .parameter select:hover { background: #ffffff05; border-color: #3a3e47; }
.parameter input:focus, .parameter select:focus { background: #1c1e23; border-color: #59677e; }
.parameter input:invalid { border-color: #ba806e; }
.parameter input[type=checkbox] { width: 15px; height: 15px; justify-self: end; accent-color: #9ebce6; cursor: pointer; }
.sidebar-tabs { display: flex; gap: 0; padding: 0 8px; border-bottom: 1px solid var(--line); }
.sidebar-tabs button { position: relative; flex: 1; min-width: 0; padding: 10px 4px 11px; background: transparent; color: #949ba6; font-size: 9px; border-radius: 0; }
.sidebar-tabs button[aria-selected=true] { color: #f0f2f5; }
.sidebar-tabs button[aria-selected=true]:after { content: ""; position: absolute; left: 7px; right: 7px; bottom: -1px; height: 2px; border-radius: 2px; background: #9ab9e8; }
.sidebar-tabs button:hover { color: #dce6f6; }

.panel-empty { margin: 8px 5px; padding: 12px; color: #8d9aac; background: #ffffff03; border: 1px dashed #39424f; border-radius: 6px; font-size: 11px; line-height: 1.6; }
.file-row { display: flex; align-items: center; gap: 2px; }
.file-download { display: flex; flex: none; align-items: center; justify-content: center; width: 26px; height: 28px; color: #929ba9; border-radius: 5px; }
.file-download:hover { background: #ffffff08; color: #e6edf7; }
.file-download svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.4; }
.file-option { min-width: 0; display: flex; align-items: center; gap: 9px; width: 100%; padding: 9px 8px; text-align: left; border-radius: 5px; background: none; color: #bcc7d7; }
.file-option svg { flex: none; width: 15px; height: 15px; color: #8d9eb7; }
.file-option span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file-option:hover { background: #ffffff06; }
.file-option[aria-current=true] { color: #e3edfc; background: #354156; }
#file-view { position: relative; display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
#file-content { flex: 1; min-height: 0; overflow: auto; display: grid; place-items: center; padding: 16px; position: relative; }
#file-content.image-view { overflow: hidden; padding: 0; touch-action: none; cursor: grab; }
#file-content.image-view:active { cursor: grabbing; }
#file-content.image-view img { position: absolute; pointer-events: none; user-select: none; transform-origin: center; }
#file-content img { display: block; background: white; max-width: none; }
#file-content pre { margin: 0; width: 100%; align-self: start; color: #c9d2df; font: 12px/1.6 monospace; tab-size: 2; }
#file-content iframe { width: 100%; height: 100%; min-height: 75dvh; border: 0; }
#bom-rows { list-style: none; padding: 0; margin: 10px 0; }
.bom-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 5px 10px; padding: 9px 6px; border-bottom: 1px solid #ffffff06; border-radius: 4px; }
.bom-row:hover { background: #ffffff04; }
.bom-row>span { min-width: 22px; padding: 1px 5px; border-radius: 4px; background: #303844; color: #c9d5e7; text-align: center; font-size: 10px; font-variant-numeric: tabular-nums; }
.bom-row strong { font-size: 11px; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bom-row a { color: #bbcce7; text-decoration: none; }
.bom-row a:hover { color: #e1edff; text-decoration: underline; }
#bom-summary { color: #8998ae; margin: 5px 6px 12px; font-size: 10px; }
.component-row { display: flex; align-items: center; gap: 7px; min-height: 28px; padding: 4px 6px; border-radius: 5px; cursor: pointer; color: #c1c6ce; font-size: 11px; }
.component-row:hover { color: #eef4fd; background: #ffffff06; }
.component-row[data-visible=false] .component-name, .component-row[data-visible=false] .component-symbol { opacity: .4; }
.component-symbol { display: inline-flex; flex: none; color: #929ba9; }
.component-symbol svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.3; }
.component-name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.component-link { display: inline-flex; order: 1; flex: none; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 4px; color: #778aa6; }
.component-link:hover { color: #dbeaff; background: #aecbff12; }
.component-link svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.4; }
.component-row input { appearance: none; order: 2; flex: none; width: 20px; height: 20px; margin: 0; cursor: pointer; border: 0; border-radius: 0; opacity: .85; background: center/15px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%23a1a8b4' stroke-width='1.3'%3E%3Cpath d='M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5Z'/%3E%3Ccircle cx='10' cy='10' r='2.2'/%3E%3C/svg%3E"); }
.component-row input:not(:checked) { opacity: .25; }
.component-row input:indeterminate { opacity: .55; }
.component-group summary { display: flex; align-items: center; gap: 1px; list-style: none; cursor: pointer; border-radius: 5px; }
.component-group summary::-webkit-details-marker { display: none; }
.group-chevron { display: inline-flex; flex: none; color: #93a6bf; }
.group-chevron svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.3; }
.component-group summary > .group-chevron { margin-left: 2px; }
.component-group[open]>summary>.group-chevron, .project-option[aria-expanded=true] .group-chevron { transform: rotate(90deg); }
.component-group summary .component-row { flex: 1; min-width: 0; font-weight: 500; }
.component-group { margin: 3px 0; }
.component-children { padding-left: 3px; margin-left: 8px; border-left: 1px solid #2a2f37; }
#components>.component-row { padding-left: 6px; }
.sidebar-footer { padding: 11px 10px; border-top: 1px solid var(--line); background: #111317; }
.export-row { display: flex; gap: 5px; }
.export-row button { display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: 1; height: 30px; background: #1d2026; border: 1px solid #343a44; border-radius: 6px; color: #c5d1e4; font-size: 10px; font-weight: 500; }
.export-row button:disabled { opacity: .55; }
.export-row button svg { width: 12px; height: 12px; }
.export-row button:hover:not(:disabled) { background: #373c45; border-color: #687286; color: #eef0f5; }
.made-with { margin-top: 10px; text-align: center; color: #9299a5; font-size: 10px; }
.made-with a { color: #b7c2d3; text-decoration: none; }
.made-with a:hover { color: #edf1f7; text-decoration: underline; }
#main { display: flex; min-width: 0; min-height: 0; }
#model-view { position: relative; flex: 1; min-width: 0; min-height: 0; }
#viewport { position: absolute; inset: 0; }
canvas { display: block; width: 100%; height: 100%; touch-action: none; }
.viewport-tools { position: absolute; left: 16px; top: 14px; right: 152px; pointer-events: none; }
.tool-group { display: inline-flex; gap: 2px; padding: 4px; background: #242a33ed; border: 1px solid #3b4554; border-radius: 9px; box-shadow: 0 4px 16px #0002; pointer-events: auto; }
.tool-group button { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; background: transparent; color: #96a4b9; border-radius: 5px; font-size: 10px; }
.tool-group button:hover { color: #d6dce7; }
.tool-group button[aria-pressed=true] { color: #e2edff; background: #3a485e; }
.icon-button { display: inline-flex; justify-content: center; align-items: center; flex: none; width: 28px; height: 28px; padding: 0; background: transparent; color: #a7b6cc; border-radius: 6px; font-size: 17px; }
.icon-button:hover { color: #eef2fa; background: #ffffff09; }
#view-cube { position: absolute; right: 18px; top: 12px; width: 124px; height: 124px; }
#cube-canvas { width: 124px; height: 124px; cursor: grab; }
#cube-canvas:active { cursor: grabbing; }
#home { position: absolute; top: 0; left: -3px; z-index: 1; }
#home svg { width: 17px; height: 17px; stroke-width: 1.4; }
.viewport-bottom { position: absolute; bottom: 16px; left: 16px; right: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; pointer-events: none; }
.measurements { padding: 10px 12px; border: 1px solid #394352; border-radius: 8px; background: #232a34e8; box-shadow: 0 4px 16px #0002; }
.eyebrow { display: flex; justify-content: space-between; gap: 24px; color: #8993a3; font-size: 8px; letter-spacing: .07em; text-transform: uppercase; }
.dimension-values { display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 12px; font-variant-numeric: tabular-nums; color: #cbd4e2; }
.dimension-values span, #model-info { font-size: 9px; color: #818d9f; }
#model-info { margin-top: 4px; }
.view-hint { display: flex; gap: 8px; font-size: 9px; color: #626c7c; }
.loading { position: absolute; left: 16px; top: 62px; display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #14171df2; border: 1px solid #484f5b; border-radius: 8px; color: var(--muted); pointer-events: none; }
.spinner { width: 15px; height: 15px; border: 2px solid #465267; border-top-color: #a1afc5; border-radius: 50%; animation: spin 1s linear infinite; }
#build-state { position: absolute; left: 16px; top: 62px; display: flex; align-items: center; gap: 10px; padding: 10px 14px; max-width: calc(100% - 170px); border: 1px solid #484f5b; border-radius: 8px; background: #14171df2; box-shadow: 0 4px 16px #0004; color: #edf1f7; font-size: 12px; pointer-events: none; z-index: 3; }
#build-state.busy:before { content: ""; width: 16px; height: 16px; flex: none; border: 2px solid #3c4656; border-top-color: #afc9ed; border-radius: 50%; animation: spin .8s linear infinite; }
.error-banner { position: absolute; top: 116px; left: 16px; right: 154px; padding: 10px 12px; max-height: 160px; overflow: auto; background: #372b27; color: #dbb2a1; border: 1px solid #65493d; border-radius: 3px; z-index: 2; font-size: 11px; }
.face-info { position: absolute; right: 16px; bottom: 65px; padding: 12px 14px; border: 1px solid #404d60; border-radius: 8px; background: #252d39; box-shadow: 0 4px 20px #0003; }
.face-info button { float: right; margin: -5px -5px 0 12px; color: #8d97a8; background: transparent; }
.face-info strong { display: block; font-size: 12px; font-weight: 400; }
#face-area { margin-top: 3px; color: var(--muted); font-size: 10px; }
#toast { position: fixed; bottom: 45px; left: 50%; transform: translateX(-50%); padding: 9px 14px; border: 1px solid #4b5c75; border-radius: 8px; background: #303d51; color: #e0ebfc; font-size: 11px; box-shadow: 0 6px 24px #0003; z-index: 20; }
.mobile-only, .tool-group .mobile-only { display: none; }
[hidden] { display: none!important; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 1000px) { .view-hint { display: none; } }
@media (max-width: 720px) {
 #file-menu { position: absolute; top: 10px; left: 10px; z-index: 1; background: #20242bee; border: 1px solid var(--line); }
 #file-content:not(.image-view) { padding-top: 48px; }
 #app { grid-template-columns: minmax(0, 1fr); }
 #sidebar { display: none; position: fixed; inset: 0 auto 0 0; width: min(260px, 85vw); box-shadow: 0 0 0 100vw #0007; }
 .menu-open #sidebar { display: flex; }
 .mobile-only, .tool-group .mobile-only { display: inline-flex; align-items: center; justify-content: center; }
 .viewport-tools { left: 10px; top: 12px; right: 120px; }
 .loading, #build-state { left: 10px; top: 60px; max-width: calc(100% - 130px); font-size: 11px; }
 .tool-group button { padding: 0 7px; }
 #view-cube { width: 108px; height: 108px; right: 5px; }
 #cube-canvas { width: 108px; height: 108px; }
 .viewport-bottom { left: 10px; right: 10px; bottom: 12px; }
 .error-banner { left: 10px; right: 10px; top: 135px; }
}
`
  document.head.append(style)
  document.body.innerHTML = `<div id="app">
    <aside id="sidebar">
      <section class="project-section">
        <a class="projects-home" href="/" aria-label="All projects" title="All projects"><img src="/assets/asius-logo.svg" alt="Asius" width="20" height="20"></a>
        <div id="project-control">
          <button id="project-picker" aria-label="Choose project" aria-haspopup="tree" aria-expanded="false" aria-controls="project-menu"><span id="project-title"></span><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg></button>
          <div id="project-menu" hidden><input id="project-search" role="combobox" aria-label="Search projects" aria-autocomplete="list" aria-haspopup="tree" aria-controls="project-options" aria-expanded="false" placeholder="Search projects…" autocomplete="off"><div id="project-options" role="tree" aria-label="Projects"></div></div>
        </div>
        <button id="close-menu" class="icon-button mobile-only" aria-label="Close sidebar">×</button>
      </section>
      <nav class="sidebar-tabs" role="tablist" aria-label="Project details">
        <button id="tab-components" role="tab" aria-controls="component-section" aria-selected="true">Components</button>
        <button id="tab-parameters" role="tab" aria-controls="parameter-section" aria-selected="false" tabindex="-1">Parameters</button>
        <button id="tab-files" role="tab" aria-controls="file-section" aria-selected="false" tabindex="-1">Files</button>
        <button id="tab-bom" role="tab" aria-controls="bom-section" aria-selected="false" tabindex="-1">BOM</button>
      </nav>
      <section id="component-section" class="sidebar-panel" role="tabpanel" aria-labelledby="tab-components"><div class="section-heading"><h2>Components</h2><button id="show-all" class="text-button">Show all</button></div><div id="components"></div></section>
      <section id="parameter-section" class="sidebar-panel" role="tabpanel" aria-labelledby="tab-parameters" hidden>
        <div class="section-heading"><h2>Parameters</h2><button id="reset" class="text-button" title="Restore default values">Reset</button></div>
        <div id="parameters"></div><p id="parameters-empty" class="panel-empty" hidden>No editable parameters.</p>
      </section>
      <section id="file-section" class="sidebar-panel" role="tabpanel" aria-labelledby="tab-files" hidden><div id="files"></div></section>
      <section id="bom-section" class="sidebar-panel" role="tabpanel" aria-labelledby="tab-bom" hidden><div class="section-heading"><h2>Bill of materials</h2><button id="bom-csv" class="text-button" disabled>Download CSV</button></div><p id="bom-summary">Preparing parts…</p><ul id="bom-rows"></ul></section>
      <footer class="sidebar-footer">
<div class="export-row"><button id="step" class="export" data-format="step" disabled>STEP</button><button class="export" data-format="stl" disabled>STL</button><button class="export" data-format="3mf" disabled>3MF</button></div>
        <div class="made-with">Made with <a href="https://github.com/andymai/brepjs" target="_blank" rel="noopener noreferrer">brepjs</a></div>
      </footer>
    </aside>
    <main id="main">
      <section id="model-view">
        <div id="viewport" aria-label="Interactive model"><canvas aria-label="Rotate and zoom the model"></canvas></div>
        <div class="viewport-tools"><div class="tool-group"><button id="open-menu" class="mobile-only" aria-label="Open sidebar">☰</button><button id="edges" aria-pressed="true" title="Show edges">Edges</button><button id="grid" aria-pressed="true" title="Show grid">Grid</button><button id="xray" aria-pressed="false" title="X-ray view">X-ray</button></div></div>
        <div id="view-cube" hidden><button id="home" class="icon-button" aria-label="Home view" title="Home view"><svg viewBox="0 0 20 20"><path d="m3 8 7-5 7 5v8a1 1 0 0 1-1 1h-4v-6H8v6H4a1 1 0 0 1-1-1Z"/></svg></button><canvas id="cube-canvas" tabindex="0" aria-label="View cube: drag to rotate, click a face or corner to align"></canvas></div><span id="build-state" class="build-state" role="status" hidden></span><div id="loading" class="loading"><span class="spinner"></span><span>Opening geometry…</span></div>
        <div id="error" class="error-banner" role="alert" hidden></div>
        <div class="viewport-bottom"><div id="measurements" class="measurements" hidden><div class="eyebrow">Dimensions <span>mm</span></div><div id="dimensions" class="dimension-values"></div><div id="model-info"></div></div><div class="view-hint">Drag to orbit <span>·</span> Scroll to zoom <span>·</span> F to fit</div></div>
        <div id="face-info" class="face-info" hidden><button id="clear-face" aria-label="Clear face selection">×</button><div class="eyebrow">Selected face</div><strong id="face-type"></strong><div id="face-area"></div></div>
      </section>
      <section id="file-view" hidden aria-label="File preview"><button id="file-menu" class="icon-button mobile-only" aria-label="Open sidebar">☰</button><div id="file-content"></div></section>
    </main>
  </div>
  <div id="toast" role="status" hidden></div>`
  const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
  const canvas = document.querySelector('canvas')!,
    host = el('viewport'),
    picker = el<HTMLButtonElement>('project-picker')
  const errors = el('error'),
    loading = el('loading')
  let projects: Project[] = [],
    viewerRevision = '',
    selected: Project | undefined,
    worker: Worker | undefined,
    generation = 0,
    buildId = 0
  let defs: Record<string, Param> = {},
    values: Record<string, unknown> = {},
    fields = new Map<string, HTMLInputElement | HTMLSelectElement>()
  let debounce: ReturnType<typeof setTimeout>, toastTimer: ReturnType<typeof setTimeout>
  let built = false,
    busy = false,
    exportBusy = false,
    firstBuild = true
  let highlight: T.Mesh | undefined, grid: T.GridHelper | undefined
  const rendered = new Map<string, { model: T.Mesh; lines: T.LineSegments; faces: number }>()
  const visibility = new Map<string, boolean>()
  let componentTree: Component[] = []
  let bomRows: BomRow[] = []
  function showBOM() {
    const parts = bomRows.filter(row => row.role === 'Part')
    el('bom-summary').textContent = `${parts.length} unique parts`
    const body = el('bom-rows')
    body.replaceChildren()
    for (const row of bomRows) {
      const li = document.createElement('li'); li.className = 'bom-row'
      const name = document.createElement('strong'); name.textContent = row.name; name.title = row.instances.join('\n')
      const quantity = document.createElement('span'); quantity.textContent = String(Number(row.quantity.toPrecision(8))) + (row.unit && row.unit !== 'pcs' ? ` ${row.unit}` : '')
      if (row.project && projects.some(project => project.id === row.project)) {
        const link = document.createElement('a')
        link.href = '/' + row.project.split('/').map(encodeURIComponent).join('/')
        link.textContent = row.name
        name.replaceChildren(link)
      }
      li.append(name, quantity); body.append(li)
    }
    el<HTMLButtonElement>('bom-csv').disabled = !bomRows.length
  }
  el('bom-csv').onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([bomCSV(bomRows)], { type: 'text/csv;charset=utf-8' }))
    link.download = `${selected?.id.replaceAll('/', '-')}-bom.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(0x1b1d21)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = .9
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.01, 10000)
  camera.up.set(0, 0, 1)
  const controls = new OrbitControls(camera, canvas)
  const hemisphere = new T.HemisphereLight(0xffffff, 0xb9c2ce, .9)
  hemisphere.position.set(0, 0, 1)
  scene.add(hemisphere)
  for (const [position, power] of [
    [[70, -90, 150], 1.4],
    [[-100, -30, 70], .45],
    [[30, 110, 100], .65],
    [[-60, 50, -120], .8],
    [[80, -40, -90], .4],
  ] as [number[], number][]) {
    const light = new T.DirectionalLight(0xffffff, power)
    light.position.set(position[0], position[1], position[2])
    scene.add(light)
  }
  const cameraFill = new T.DirectionalLight(0xffffff, .55)
  scene.add(cameraFill, cameraFill.target)
  const bounds = new T.Box3(),
    center = new T.Vector3(),
    size = new T.Vector3()
  const viewDirection = new T.Vector3(), toCenter = new T.Vector3()
  const render = () => {
    if (!bounds.isEmpty()) {
      camera.getWorldDirection(viewDirection)
      const depth = toCenter.subVectors(center, camera.position).dot(viewDirection)
      const { near, far } = cameraClipping(depth, size.length() / 2)
      if (camera.near !== near || camera.far !== far) {
        camera.near = near
        camera.far = far
        camera.updateProjectionMatrix()
      }
    }
    cameraFill.position.copy(camera.position)
    cameraFill.target.position.copy(controls.target)
    renderer.render(scene, camera)
    drawCube()
  }
  controls.addEventListener('change', render)
  const resize = () => {
    if (!host.clientWidth || !host.clientHeight) return
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    const previousAspect = camera.aspect
    camera.aspect = host.clientWidth / host.clientHeight
    if (rendered.size)
      camera.position
        .sub(controls.target)
        .multiplyScalar(Math.min(previousAspect, 1) / Math.min(camera.aspect, 1))
        .add(controls.target)
    camera.updateProjectionMatrix()
    controls.update()
    render()
  }
  new ResizeObserver(resize).observe(host)
  const number = (n: number, precision = 2) => n.toLocaleString(undefined, { maximumFractionDigits: precision })
  function toast(message: string) {
    clearTimeout(toastTimer)
    el('toast').textContent = message
    el('toast').hidden = false
    toastTimer = setTimeout(() => (el('toast').hidden = true), 2500)
  }
  function menu(open: boolean) {
    document.body.classList.toggle('menu-open', open)
  }
  el('open-menu').onclick = () => menu(true)
  el('close-menu').onclick = () => menu(false)
  el('file-menu').onclick = () => menu(true)
  const tabs = { components: 'component-section', parameters: 'parameter-section', files: 'file-section', bom: 'bom-section' }
  type Tab = keyof typeof tabs
  let activeTab: Tab = 'components'
  try {
    const saved = localStorage.getItem('asius-cad-tab')
    if (saved && Object.hasOwn(tabs, saved)) activeTab = saved as Tab
  } catch { /* Optional browser preference. */ }
  let fileRequest = 0, fileScale = 1, fileImage: HTMLImageElement | undefined
  let filePan = { x: 0, y: 0 }
  const filePointers = new Map<number, { x: number; y: number }>()
  const savedFile = () => {
    try { return localStorage.getItem(`asius-cad-file:${selected?.id}`) } catch { return null }
  }
  function modelView() {
    if (selected?.document) {
      const drawing = selected.files?.find(file => file.name === 'schematic.svg')
      if (drawing) void openFile(drawing, false)
      return
    }
    fileRequest++
    el('file-view').hidden = true
    el('model-view').hidden = false
    resize()
  }
  function selectTab(tab: Tab, remember = true) {
    activeTab = tab
    for (const [name, panel] of Object.entries(tabs)) {
      el(panel).hidden = name !== tab
      el(`tab-${name}`).setAttribute('aria-selected', String(name === tab))
      el(`tab-${name}`).tabIndex = name === tab ? 0 : -1
    }
    if (remember) { try { localStorage.setItem('asius-cad-tab', tab) } catch { /* Optional browser preference. */ } }
    if (tab === 'files') {
      const file = selected?.files?.find(file => file.name === savedFile()) || selected?.files?.[0]
      if (file) void openFile(file)
      else {
        fileRequest++
        el('model-view').hidden = true
        el('file-view').hidden = false
        el('file-content').textContent = 'No project files.'
      }
    } else modelView()
  }
  for (const tab of Object.keys(tabs) as Tab[]) {
    el(`tab-${tab}`).onclick = () => selectTab(tab)
    el(`tab-${tab}`).onkeydown = event => {
      const names = (Object.keys(tabs) as Tab[]).filter(name => !el(`tab-${name}`).hidden), current = names.indexOf(tab)
      const index = event.key === 'ArrowRight' ? (current + 1) % names.length
        : event.key === 'ArrowLeft' ? (current + names.length - 1) % names.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? names.length - 1 : -1
      if (index >= 0) { event.preventDefault(); selectTab(names[index]!); el(`tab-${names[index]}`).focus() }
    }
  }
  function showFiles() {
    const list = el('files'); list.replaceChildren()
    for (const file of selected?.files || []) {
      const button = document.createElement('button')
      button.className = 'file-option'; button.title = file.name
      button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2h7l4 4v12H5Z M12 2v5h4 M8 11h5 M8 14h5"/></svg>'
      const name = document.createElement('span'); name.textContent = file.name; button.append(name)
      button.setAttribute('aria-current', String(file.name === savedFile()))
      button.onclick = () => { void openFile(file); menu(false) }
      const download = document.createElement('a')
      download.className = 'file-download'; download.href = file.url; download.download = file.name.split('/').at(-1)!
      download.title = `Download ${file.name}`; download.setAttribute('aria-label', download.title)
      download.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4"/></svg>'
      const row = document.createElement('div'); row.className = 'file-row'; row.append(button, download)
      list.append(row)
    }
    const source = selected?.document?.drawing?.source
    if (source) {
      const link = document.createElement('a')
      link.className = 'file-option'; link.href = source; link.target = '_blank'; link.rel = 'noopener noreferrer'
      link.textContent = 'Original wiring drawing ↗'
      list.append(link)
    }
    if (!list.childElementCount) list.textContent = 'No project files.'
  }
  function drawFile() {
    if (!fileImage?.naturalWidth) return
    const area = el('file-content')
    const fitScale = Math.min((area.clientWidth - 32) / fileImage.naturalWidth, (area.clientHeight - 32) / fileImage.naturalHeight)
    fileImage.style.width = `${fileImage.naturalWidth * Math.max(.001, fitScale)}px`
    fileImage.style.left = `${area.clientWidth / 2 + filePan.x}px`
    fileImage.style.top = `${area.clientHeight / 2 + filePan.y}px`
    fileImage.style.transform = `translate(-50%, -50%) scale(${fileScale})`
    area.dataset.zoom = String(fileScale)
    area.dataset.pan = `${filePan.x},${filePan.y}`
  }
  function zoomFileAt(scale: number, anchor = { x: 0, y: 0 }) {
    const next = Math.min(30, Math.max(.1, scale)), ratio = next / fileScale
    filePan = { x: anchor.x - (anchor.x - filePan.x) * ratio, y: anchor.y - (anchor.y - filePan.y) * ratio }
    fileScale = next; drawFile()
  }
  function fitFile() { fileScale = 1; filePan = { x: 0, y: 0 }; drawFile() }
  const fileArea = el('file-content')
  new ResizeObserver(drawFile).observe(fileArea)
  fileArea.addEventListener('wheel', event => {
    if (!fileImage) return
    event.preventDefault()
    const rect = fileArea.getBoundingClientRect()
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1)
    zoomFileAt(fileScale * Math.exp(-pixels * .0015), { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 })
  }, { passive: false })
  fileArea.oncontextmenu = event => { if (fileImage) event.preventDefault() }
  fileArea.ondblclick = () => { if (fileImage) fitFile() }
  fileArea.onpointerdown = event => {
    if (!fileImage) return
    event.preventDefault(); filePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    fileArea.setPointerCapture(event.pointerId)
  }
  fileArea.onpointermove = event => {
    if (!fileImage || !filePointers.has(event.pointerId)) return
    const gesture = () => {
      const points = [...filePointers.values()], a = points[0]!, b = points[1] || a
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
    }
    const before = gesture()
    filePointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const after = gesture()
    filePan.x += after.x - before.x; filePan.y += after.y - before.y
    if (before.distance > 0 && after.distance > 0) {
      const rect = fileArea.getBoundingClientRect()
      zoomFileAt(fileScale * after.distance / before.distance, { x: after.x - rect.left - rect.width / 2, y: after.y - rect.top - rect.height / 2 })
    } else drawFile()
  }
  const endFilePointer = (event: PointerEvent) => {
    filePointers.delete(event.pointerId)
    if (fileArea.hasPointerCapture(event.pointerId)) fileArea.releasePointerCapture(event.pointerId)
  }
  fileArea.onpointerup = endFilePointer
  fileArea.onpointercancel = endFilePointer
  fileArea.onlostpointercapture = event => filePointers.delete(event.pointerId)
  async function openFile(file: ProjectFile, remember = true) {
    if (remember) { try { localStorage.setItem(`asius-cad-file:${selected?.id}`, file.name) } catch { /* Optional browser preference. */ } }
    if (!el('file-view').hidden && fileImage?.src === new URL(file.url, location.href).href) return
    const token = ++fileRequest
    showFiles()
    el('model-view').hidden = true
    el('file-view').hidden = false
    const content = el('file-content'); content.replaceChildren(); fileImage = undefined
    const picture = /\.(svg|png|jpe?g|webp|gif)$/i.test(file.name)
    filePointers.clear(); content.classList.toggle('image-view', picture)
    if (picture) {
      fileImage = new Image(); fileImage.alt = file.name
      fileImage.draggable = false
      fileImage.onload = () => { if (token === fileRequest) fitFile() }
      fileImage.onerror = () => { if (token === fileRequest) content.textContent = 'Cannot load this image. Use Download to open the file.' }
      fileImage.src = file.url; content.append(fileImage); fitFile()
    } else if (/\.pdf$/i.test(file.name)) {
      const frame = document.createElement('iframe'); frame.title = file.name; frame.src = file.url; content.append(frame)
    } else if (/\.(ts|tsx|js|py|md|txt|csv|json|toml|kicad_(pcb|sch|pro))$/i.test(file.name) && file.size <= 2_000_000) {
      content.textContent = 'Opening file…'
      try {
        const response = await fetch(file.url)
        if (!response.ok) throw Error(`File unavailable (${response.status})`)
        const text = await response.text()
        if (token !== fileRequest) return
        const pre = document.createElement('pre'); pre.textContent = text; content.replaceChildren(pre)
      } catch (error) { if (token === fileRequest) content.textContent = String(error) }
    } else content.textContent = 'Download this file to open it.'
  }
  document.addEventListener('pointerdown', (event) => {
    if (!el('project-control').contains(event.target as Node)) projectMenu(false)
    if (document.body.classList.contains('menu-open') && !el('sidebar').contains(event.target as Node) && !el('open-menu').contains(event.target as Node)) menu(false)
  })
  function setState(label: string, state = '') {
    el('build-state').textContent = label
    el('build-state').className = 'build-state ' + state
    el('build-state').hidden = !state || !loading.hidden
  }
  function exportAvailability() {
    document.querySelectorAll<HTMLButtonElement>('.export').forEach((button) => (button.disabled = !built || busy || exportBusy || !errors.hidden))
  }
  function fail(message: string) {
    busy = false
    loading.hidden = true
    errors.textContent = `${message}${built ? ' The last valid model remains visible.' : ''}`
    errors.hidden = false
    setState('Build failed', 'failed')
    exportAvailability()
  }
  function fit(direction = new T.Vector3(1, -1.5, 0.95)) {
    if (!rendered.size) return
    const distance = (Math.max(size.length(), 1) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) / Math.min(camera.aspect, 1)) * 1.12
    controls.target.copy(center)
    camera.position.copy(center).add(direction.clone().normalize().multiplyScalar(distance))
    controls.update()
    render()
  }
  el('home').onclick = () => fit()
  const cubeCanvas = el<HTMLCanvasElement>('cube-canvas')
  const cubeRenderer = new T.WebGLRenderer({ canvas: cubeCanvas, antialias: true, alpha: true })
  cubeRenderer.setPixelRatio(Math.max(devicePixelRatio, 2))
  cubeRenderer.setSize(124, 124, false)
  const cubeScene = new T.Scene(),
    cubeCamera = new T.PerspectiveCamera(32, 1, 0.1, 10)
  cubeCamera.up.set(0, 0, 1)
  const cubeMaterials = ['RIGHT', 'LEFT', 'BACK', 'FRONT', 'TOP', 'BOTTOM'].map((name, face) => {
    const surface = document.createElement('canvas')
    surface.width = surface.height = 1024
    const scale = surface.width / 256
    const paint = surface.getContext('2d')!
    paint.scale(scale, scale)
    paint.fillStyle = '#373b43'
    paint.fillRect(0, 0, 256, 256)
    paint.strokeStyle = '#68717f'
    paint.lineWidth = 5
    paint.strokeRect(2.5, 2.5, 251, 251)
    paint.translate(128, 128)
    // Orient side labels toward +Z; the underside reads from the front edge.
    if (face === 2 || face === 5) paint.rotate(Math.PI)
    if (face < 2) paint.rotate(face === 0 ? -Math.PI / 2 : Math.PI / 2)
    paint.fillStyle = '#d1d7e0'
    paint.font = '600 38px sans-serif'
    paint.textAlign = 'center'
    paint.textBaseline = 'middle'
    paint.fillText(name, 0, 0)
    const texture = new T.CanvasTexture(surface)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = cubeRenderer.capabilities.getMaxAnisotropy()
    return new T.MeshBasicMaterial({ map: texture })
  })
  const cube = new T.Mesh(new T.BoxGeometry(1.3, 1.3, 1.3), cubeMaterials)
  cubeScene.add(cube)
  function drawCube() {
    cubeCamera.position.copy(camera.position).sub(controls.target).normalize().multiplyScalar(4.6)
    cubeCamera.lookAt(0, 0, 0)
    cubeRenderer.render(cubeScene, cubeCamera)
    cubeCanvas.dataset.direction = camera.position
      .clone()
      .sub(controls.target)
      .normalize()
      .toArray()
      .map((n) => n.toFixed(3))
      .join(',')
  }
  const cubeRay = new T.Raycaster()
  const cubeHit = (event: PointerEvent) => {
    const rect = cubeCanvas.getBoundingClientRect()
    cubeRay.setFromCamera(new T.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, (-(event.clientY - rect.top) / rect.height) * 2 + 1), cubeCamera)
    return cubeRay.intersectObject(cube)[0]
  }
  let cubeDrag: { x: number; y: number; moved: number } | undefined
  const turn = (dx: number, dy: number) => {
    const up = new T.Quaternion().setFromUnitVectors(camera.up, new T.Vector3(0, 1, 0))
    const orbit = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target).applyQuaternion(up))
    orbit.theta -= dx * 0.012
    orbit.phi -= dy * 0.012
    orbit.makeSafe()
    camera.position.copy(new T.Vector3().setFromSpherical(orbit).applyQuaternion(up.invert())).add(controls.target)
    controls.update()
    render()
  }
  cubeCanvas.onpointerdown = (event) => {
    if (event.button !== 0) return
    cubeDrag = { x: event.clientX, y: event.clientY, moved: 0 }
    cubeCanvas.setPointerCapture(event.pointerId)
  }
  cubeCanvas.onpointermove = (event) => {
    if (cubeDrag) {
      const dx = event.clientX - cubeDrag.x,
        dy = event.clientY - cubeDrag.y
      cubeDrag.moved += Math.hypot(dx, dy)
      cubeDrag.x = event.clientX
      cubeDrag.y = event.clientY
      if (cubeDrag.moved > 3) turn(dx, dy)
    } else {
      const hit = cubeHit(event)
      cubeMaterials.forEach((material, index) => material.color.set(index === hit?.face?.materialIndex ? '#bed2f5' : '#ffffff'))
      drawCube()
    }
  }
  cubeCanvas.onpointerup = (event) => {
    if (cubeDrag && cubeDrag.moved < 4) {
      const hit = cubeHit(event)
      if (hit) fit(new T.Vector3(...(hit.point.toArray().map((n) => (Math.abs(n) > 0.38 ? Math.sign(n) : 0)) as [number, number, number])))
    }
    cubeDrag = undefined
    if (cubeCanvas.hasPointerCapture(event.pointerId)) cubeCanvas.releasePointerCapture(event.pointerId)
  }
  cubeCanvas.onpointercancel = () => {
    cubeDrag = undefined
  }
  cubeCanvas.onpointerleave = () => {
    cubeMaterials.forEach((material) => material.color.set('#ffffff'))
    drawCube()
  }
  cubeCanvas.onkeydown = (event) => {
    const movement = ({ ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] } as Record<string, number[]>)[event.key]
    if (movement) {
      event.preventDefault()
      turn(movement[0]!, movement[1]!)
    }
    if (event.key === 'Home') {
      event.preventDefault()
      fit()
    }
  }
  const displayOptions = ['edges', 'grid', 'xray'] as const
  const displayStorageKey = 'asius-cad-display'
  try {
    const saved = JSON.parse(localStorage.getItem(displayStorageKey) || '{}')
    for (const id of displayOptions) {
      if (typeof saved?.[id] === 'boolean') el(id).ariaPressed = String(saved[id])
    }
  } catch { /* Storage can be unavailable or contain an invalid saved value. */ }
  function pressed(id: string) {
    const button = el<HTMLButtonElement>(id)
    button.ariaPressed = String(button.ariaPressed !== 'true')
    try {
      localStorage.setItem(displayStorageKey, JSON.stringify(Object.fromEntries(
        displayOptions.map(key => [key, el(key).ariaPressed === 'true']),
      )))
    } catch { /* Display controls also work when storage is disabled. */ }
    return button.ariaPressed === 'true'
  }
  el('edges').onclick = () => {
    pressed('edges')
    applyVisibility()
  }
  el('grid').onclick = () => {
    const show = pressed('grid')
    if (grid) grid.visible = show
    render()
  }
  el('xray').onclick = () => {
    pressed('xray')
    applyXray()
    render()
  }
  function applyXray() {
    const active = el('xray').ariaPressed === 'true'
    for (const { model } of rendered.values())
      for (const material of Array.isArray(model.material) ? model.material : [model.material]) {
        const m = material as T.MeshStandardMaterial
        m.transparent = active || (m.userData.alpha ?? 1) < 1
        m.opacity = active ? 0.3 : (m.userData.alpha ?? 1)
        m.depthWrite = !active && m.opacity === 1
        m.needsUpdate = true
      }
  }
  let inspectionId = 0
  function clearSelection() {
    inspectionId++
    if (highlight) {
      highlight.geometry.dispose()
      ;(highlight.material as T.Material).dispose()
      highlight.removeFromParent()
      highlight = undefined
    }
    el('face-info').hidden = true
  }
  el('clear-face').onclick = () => {
    clearSelection()
    render()
  }
  let down = { x: 0, y: 0 }
  canvas.addEventListener('pointerdown', (event) => (down = { x: event.clientX, y: event.clientY }))
  canvas.addEventListener('pointerup', (event) => {
    if (!rendered.size || event.button !== 0 || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4) return
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, (-(event.clientY - rect.top) / rect.height) * 2 + 1), camera)
    const hit = ray.intersectObjects([...rendered.values()].map((part) => part.model).filter((model) => model.visible))[0]
    clearSelection()
    if (hit?.faceIndex !== undefined) {
      const model = hit.object as T.Mesh
      const faceGroups = model.userData.faceGroups as { start: number; count: number; faceId: number }[]
      const faceInfos = model.userData.faceInfos as Map<number, FaceInfo>
      const group = faceGroups.find((group) => hit.faceIndex! * 3 >= group.start && hit.faceIndex! * 3 < group.start + group.count)
      const info = group && faceInfos.get(group.faceId)
      if (group && info && !busy) {
        const geometry = model.geometry.clone()
        geometry.clearGroups()
        geometry.setDrawRange(group.start, group.count)
        highlight = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: 0x61bca0, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
        scene.add(highlight)
        el('face-type').textContent = 'Inspecting face…'
        el('face-area').textContent = ''
        worker?.postMessage({ type: 'inspect', id: inspectionId, part: model.userData.partId, face: group.faceId })
        el('face-info').hidden = false
      }
    }
    render()
  })
  function release() {
    clearSelection()
    for (const { model, lines } of rendered.values()) {
      model.geometry.dispose()
      for (const material of Array.isArray(model.material) ? model.material : [model.material]) material.dispose()
      model.removeFromParent()
      lines.geometry.dispose()
      ;(lines.material as T.Material).dispose()
      lines.removeFromParent()
    }
    rendered.clear()
    if (grid) {
      grid.geometry.dispose()
      ;(grid.material as T.Material).dispose()
      grid.removeFromParent()
      grid = undefined
    }
  }
  function showGeometry(data: any) {
    release()
    el('view-cube').hidden = false
    const allColors = new Set<string>()
    for (const part of data.parts) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(part.mesh.vertices, 3))
      geometry.setAttribute('normal', new T.BufferAttribute(part.mesh.normals, 3))
      const faceInfos = new Map<number, FaceInfo>(part.faceInfos.map((face: FaceInfo) => [face.faceId, face]))
      const palette = new Map<string, number>(),
        materials: T.MeshStandardMaterial[] = []
      const batches = new Map<number, any[]>()
      for (const group of part.mesh.faceGroups) {
        const color = faceInfos.get(group.faceId)?.color,
          key = JSON.stringify(color || null)
        allColors.add(key)
        let index = palette.get(key)
        if (index === undefined) {
          index = materials.length
          palette.set(key, index)
          const rgb = color ? new T.Color().setRGB(color[0], color[1], color[2], T.SRGBColorSpace) : new T.Color(0x9caeb9)
          // A zero-reflectance display color hides every unlit detail. Keep black surfaces readable from all views.
          const optical = opticalFinish(color)
          if (!optical && Math.max(rgb.r, rgb.g, rgb.b) < .012) rgb.setRGB(.012, .012, .012)
          const material = new T.MeshPhysicalMaterial({
            color: rgb, roughness: 0.5, metalness: color?.some((x) => x < 0.3) ? 0 : 0.12, side: T.DoubleSide,
            ...optical,
            // Bias steep triangle edges away from the camera. MSAA can otherwise
            // expose thin copper sidewalls through the soldermask above them.
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
          })
          material.userData.alpha = color?.[3] ?? 1
          materials.push(material)
        }
        if (!batches.has(index)) batches.set(index, [])
        batches.get(index)!.push(group)
      }
      const triangles = new Uint32Array(part.mesh.triangles.length)
      const faceGroups: any[] = []
      let offset = 0
      for (const [material, groups] of batches) {
        const start = offset
        for (const group of groups) {
          triangles.set(part.mesh.triangles.subarray(group.start, group.start + group.count), offset)
          faceGroups.push({ ...group, start: offset })
          offset += group.count
        }
        geometry.addGroup(start, offset - start, material)
      }
      geometry.setIndex(new T.BufferAttribute(triangles, 1))
      const model = new T.Mesh(geometry, materials)
      model.userData = { partId: part.id, faceInfos, faceGroups }
      const edgeGeometry = new T.BufferGeometry()
      edgeGeometry.setAttribute('position', new T.BufferAttribute(part.edges, 3))
      const lines = new T.LineSegments(edgeGeometry, new T.LineBasicMaterial({ color: 0x394751, transparent: true, opacity: 0.6, depthWrite: false }))
      scene.add(model, lines)
      rendered.set(part.id, { model, lines, faces: part.faceInfos.length })
    }
    componentTree = data.tree
    bomRows = billOfMaterials(componentTree, selected!.id)
    showBOM()
    showComponents()
    applyVisibility()
    const extent = Math.max(size.x, size.y, size.z, 1),
      step = 10 ** Math.floor(Math.log10(extent / 5)),
      width = Math.ceil((extent * 2.7) / step) * step
    grid = new T.GridHelper(width, Math.round(width / step), 0x92a4ae, 0xa7b5bd)
    grid.rotation.x = Math.PI / 2
    grid.position.set(center.x, center.y, bounds.min.z - 0.05)
    ;(grid.material as T.LineBasicMaterial).transparent = true
    grid.visible = el('grid').ariaPressed === 'true'
    scene.add(grid)
    applyXray()
    if (grid) (grid.material as T.LineBasicMaterial).opacity = 0.15
    if (firstBuild) {
      firstBuild = false
      fit()
    } else render()
    host.dataset.state = 'ready'
    host.dataset.project = selected?.id || ''
    host.dataset.colors = String(allColors.size)
  }
  function applyVisibility() {
    clearSelection()
    bounds.makeEmpty()
    let faces = 0,
      visible = 0
    for (const [id, part] of rendered) {
      part.model.visible = visibility.get(id) !== false
      part.lines.visible = part.model.visible && el('edges').ariaPressed === 'true'
      if (!part.model.visible) continue
      bounds.expandByObject(part.model)
      faces += part.faces
      visible++
    }
    host.dataset.visible = String(visible)
    el('measurements').hidden = !visible
    if (visible) {
      bounds.getCenter(center)
      bounds.getSize(size)
      el('dimensions').innerHTML = `${number(size.x)}<span>×</span>${number(size.y)}<span>×</span>${number(size.z)}`
      el('model-info').textContent = `${faces.toLocaleString()} faces`
    }
    render()
  }
  const leaves = (item: Component): string[] => (item.children ? item.children.flatMap(leaves) : [item.id])
  function showComponents() {
    const container = el('components')
    const expanded = new Map([...container.querySelectorAll<HTMLDetailsElement>('details')].map((group) => [group.dataset.id, group.open]))
    container.replaceChildren()

    function append(parent: HTMLElement, item: Component) {
      while (item.children?.length === 1) item = { ...item.children[0]!, name: item.name, item: item.children[0]!.item || item.item }
      const row = document.createElement(item.children ? 'div' : 'label')
      row.className = 'component-row'
      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.ariaLabel = `Show ${item.name}`
      const ids = leaves(item),
        count = ids.filter((id) => visibility.get(id) !== false).length
      row.dataset.visible = String(count > 0)
      checkbox.onclick = event => event.stopPropagation()
      checkbox.checked = count === ids.length
      checkbox.indeterminate = count > 0 && count < ids.length
      checkbox.onchange = () => {
        ids.forEach((id) => visibility.set(id, checkbox.checked))
        showComponents()
        applyVisibility()
      }
      const name = document.createElement('span'); name.className = 'component-name'; name.textContent = item.name; name.title = item.note || item.name
      if (!selected?.document) row.append(checkbox)
      const source = item.item?.project || item.project
      if (!item.children) {
        const symbol = document.createElement('span')
        symbol.className = 'component-symbol'
        symbol.innerHTML = projectIcon(projects.find(project => project.id === source)?.kind || 'part')
        row.append(symbol)
      }
      row.append(name)
      if (selected?.document && item.quantity !== undefined) {
        const quantity = document.createElement('span')
        quantity.textContent = `${Number(item.quantity.toPrecision(8))}${item.item?.unit && item.item.unit !== 'pcs' ? ' ' + item.item.unit : ''}`
        row.append(quantity)
      }
      if (source && source !== selected?.id && projects.some(project => project.id === source)) {
        const link = document.createElement('a')
        link.className = 'component-link'
        link.href = '/' + source.split('/').map(encodeURIComponent).join('/')
        link.target = '_blank'; link.rel = 'noopener noreferrer'
        link.title = `Open ${source}`; link.setAttribute('aria-label', `Open ${source} project`)
        link.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9 2h5v5M14 2 7 9M6 3H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-3"/></svg>'
        link.onclick = event => event.stopPropagation()
        row.append(link)
      }
      row.onclick = (event) => event.stopPropagation()
      if (item.children) {
        const details = document.createElement('details'),
          summary = document.createElement('summary'),
          children = document.createElement('div')
        details.className = 'component-group'
        details.dataset.id = item.id
        details.open = expanded.get(item.id) ?? true
        children.className = 'component-children'
        row.onclick = event => { event.preventDefault(); event.stopPropagation(); details.open = !details.open }
        const chevron = document.createElement('span')
        chevron.className = 'group-chevron'
        chevron.innerHTML = projectIcon('chevron')
        summary.append(chevron, row)
        details.append(summary, children)
        item.children.forEach((child) => append(children, child))
        parent.append(details)
      } else parent.append(row)
    }
    componentTree.forEach((item) => {
      if (item.id === 'main' && item.children) item.children.forEach(child => append(container, child))
      else append(container, item)
    })
  }
  el('show-all').onclick = () => {
    visibility.clear()
    showComponents()
    applyVisibility()
  }
  function populateProjects() {
    el('project-title').textContent = selected?.name || 'Choose project'
    renderProjects()
  }
  const search = el<HTMLInputElement>('project-search')
  const expandedFolders = new Set<string>()
  const knownFolders = new Set<string>()
  let activeProject = 0
  let matches: { folder: ProjectFolder; depth: number }[] = []
  function toggleFolder(folder: ProjectFolder) {
    if (expandedFolders.has(folder.id)) expandedFolders.delete(folder.id)
    else expandedFolders.add(folder.id)
    renderProjects()
  }
  function renderProjects() {
    matches = []
    const query = search.value.trim()
    const flatten = (folders: ProjectFolder[], depth = 1) => {
      for (const folder of folders) {
        if (!knownFolders.has(folder.id)) { knownFolders.add(folder.id); expandedFolders.add(folder.id) }
        matches.push({ folder, depth })
        if (query || expandedFolders.has(folder.id)) flatten(folder.children, depth + 1)
      }
    }
    flatten(projectFolders(projects, query))
    activeProject = Math.max(0, Math.min(activeProject, matches.length - 1))
    const list = el('project-options')
    list.replaceChildren()
    search.setAttribute('aria-activedescendant', matches.length ? `project-option-${activeProject}` : '')
    matches.forEach(({ folder, depth }, index) => {
      const button = document.createElement('button')
      button.id = `project-option-${index}`
      button.className = 'project-option' + (index === activeProject ? ' active' : '')
      button.setAttribute('role', 'treeitem')
      button.setAttribute('aria-level', String(depth))
      button.setAttribute('aria-selected', String(folder.project?.id === selected?.id))
      button.setAttribute('aria-label', folder.name)
      button.style.paddingLeft = `${6 + (depth - 1) * 16}px`
      button.title = folder.id
      const icon = document.createElement('span')
      icon.className = 'project-folder-icon'
      const kind = folder.children.length ? 'chevron' : folder.project?.kind || 'part'
      icon.innerHTML = projectIcon(kind)
      if (folder.children.length) {
        const open = !!query || expandedFolders.has(folder.id)
        icon.firstElementChild!.classList.add('group-chevron')
        button.setAttribute('aria-expanded', String(open))
        icon.title = open ? 'Collapse folder' : 'Expand folder'
        icon.onclick = event => { event.stopPropagation(); activeProject = index; toggleFolder(folder) }
      }
      const label = document.createElement('span')
      label.textContent = folder.name
      button.append(icon, label)
      button.onmouseenter = () => {
        activeProject = index
        list.querySelector('.active')?.classList.remove('active')
        button.classList.add('active')
        search.setAttribute('aria-activedescendant', button.id)
      }
      button.onmousedown = event => event.preventDefault()
      button.onclick = () => folder.project ? chooseProject(folder.project) : toggleFolder(folder)
      list.append(button)
    })
    if (!matches.length) {
      const empty = document.createElement('div')
      empty.className = 'project-empty'
      empty.textContent = 'No projects found'
      list.append(empty)
    }
  }
  function projectMenu(open: boolean) {
    el('project-menu').hidden = !open
    picker.ariaExpanded = String(open)
    search.ariaExpanded = String(open)
    if (open) {
      search.value = ''
      const ancestors = selected?.id.split('/') || []
      for (let i = 1; i < ancestors.length; i++) expandedFolders.add(ancestors.slice(0, i).join('/'))
      renderProjects()
      activeProject = Math.max(0, matches.findIndex(row => row.folder.id === selected?.id))
      renderProjects()
      search.focus()
      el(`project-option-${activeProject}`)?.scrollIntoView({ block: 'nearest' })
    }
  }
  function chooseProject(project: Project) {
    const url = new URL(location.href)
    url.search = ''
    url.pathname = '/' + project.id.split('/').map(encodeURIComponent).join('/')
    history.pushState(null, '', url)
    projectMenu(false)
    picker.focus()
    menu(false)
    void openProject(project.id)
  }
  picker.onclick = () => projectMenu(el('project-menu').hidden)
  picker.onkeydown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      projectMenu(true)
    }
  }
  search.oninput = () => {
    activeProject = 0
    renderProjects()
  }
  search.onkeydown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      activeProject = (activeProject + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % (matches.length || 1)
      renderProjects()
      el(`project-option-${activeProject}`)?.scrollIntoView({ block: 'nearest' })
    } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && matches[activeProject] && !search.value) {
      event.preventDefault()
      const folder = matches[activeProject]!.folder
      if (event.key === 'ArrowRight' && folder.children.length) {
        if (expandedFolders.has(folder.id)) activeProject++
        else expandedFolders.add(folder.id)
      } else if (event.key === 'ArrowLeft') {
        if (expandedFolders.has(folder.id)) expandedFolders.delete(folder.id)
        else {
          const parent = folder.id.slice(0, folder.id.lastIndexOf('/'))
          const index = matches.findIndex(row => row.folder.id === parent)
          if (index >= 0) activeProject = index
        }
      }
      renderProjects()
    } else if (event.key === 'Enter' && matches[activeProject]) {
      event.preventDefault()
      const folder = matches[activeProject]!.folder
      if (folder.project) chooseProject(folder.project)
      else toggleFolder(folder)
    } else if (event.key === 'Escape') {
      event.stopPropagation()
      projectMenu(false)
      picker.focus()
    } else if (event.key === 'Tab') projectMenu(false)
  }
  function createParameters(input: Record<string, unknown>) {
    const container = el('parameters')
    container.replaceChildren()
    fields.clear()
    values = {}
    for (const [name, def] of Object.entries(defs)) {
      values[name] = input[name] ?? def.default
      const row = document.createElement('div')
      row.className = 'parameter'
      const label = document.createElement('label')
      label.htmlFor = `param-${name}`
      label.textContent = def.label || name
      if (def.unit) label.textContent += ` (${def.unit})`
      label.title = def.description || label.textContent
      const field = def.type === 'choice' ? document.createElement('select') : document.createElement('input')
      field.id = `param-${name}`
      field.name = name
      if (field instanceof HTMLSelectElement) {
        for (const choice of def.options || []) {
          const option = document.createElement('option')
          option.value = choice
          option.textContent = choice
          field.append(option)
        }
      } else {
        field.type = def.type === 'boolean' ? 'checkbox' : def.type === 'number' ? 'number' : 'text'
        if (def.type === 'number') {
          field.step = String(def.step ?? 'any')
          if (def.min !== undefined) field.min = String(def.min)
          if (def.max !== undefined) field.max = String(def.max)
        }
        if (def.type === 'boolean') field.checked = Boolean(values[name])
      }
      field.value = typeof values[name] === 'number' ? String(Number(Number(values[name]).toPrecision(10))) : String(values[name])
      field.addEventListener('input', () => {
        if (field instanceof HTMLInputElement && !field.checkValidity()) return
        if (def.type === 'number' && field.value === '') return
        values[name] = def.type === 'number' ? Number(field.value) : def.type === 'boolean' ? (field as HTMLInputElement).checked : field.value
        scheduleBuild(def.type === 'boolean' || def.type === 'choice')
      })
      fields.set(name, field)
      row.append(label, field)
      container.append(row)
    }
    el('parameters-empty').hidden = !!fields.size
    el<HTMLButtonElement>('reset').disabled = !fields.size
  }
  function saveURL() {
    if (!selected) return
    const url = new URL(location.href)
    url.search = ''
    url.pathname = '/' + selected.id.split('/').map(encodeURIComponent).join('/')
    for (const [name, value] of Object.entries(values)) if (value !== defs[name]?.default) url.searchParams.set(name, String(value))
    history.replaceState(null, '', url)
  }
  function scheduleBuild(immediate = false) {
    clearTimeout(debounce)
    const id = ++buildId
    busy = true
    errors.hidden = true
    setState('Updating geometry…', 'busy')
    exportAvailability()
    debounce = setTimeout(
      () => {
        if (worker) worker.postMessage({ type: 'build', id, input: { ...values }, name: selected?.name })
      },
      immediate ? 0 : 250,
    )
  }
  el('reset').onclick = () => {
    createParameters({})
    scheduleBuild(true)
  }
  const exports = new Map<number, { format: string; name: string }>()
  let exportId = 0
  document.querySelectorAll<HTMLButtonElement>('.export').forEach(
    (button) =>
      (button.onclick = () => {
        if (!worker || !selected || busy || exportBusy) return
        const id = ++exportId,
          format = button.dataset.format!
        exports.set(id, { format, name: selected.name.replaceAll(' / ', '-').replaceAll(' ', '-').toLowerCase() })
        exportBusy = true
        exportAvailability()
        toast(`Preparing ${format.toUpperCase()}…`)
        worker.postMessage({ type: 'export', id, format, name: selected.name })
      }),
  )
  async function openProject(id: string) {
    const token = ++generation
    worker?.terminate()
    worker = undefined
    clearTimeout(debounce)
    exports.clear()
    exportBusy = false
    buildId = 0
    if (selected?.id !== id) visibility.clear()
    selected = projects.find((project) => project.id === id)
    busy = true
    built = false
    firstBuild = true
    bomRows = []
    el('bom-rows').replaceChildren()
    el('bom-summary').textContent = 'Preparing parts…'
    el<HTMLButtonElement>('bom-csv').disabled = true
    release()
    render()
    errors.hidden = true
    loading.hidden = false
    el('measurements').hidden = true
    el('face-info').hidden = true
    host.dataset.state = 'loading'
    el('view-cube').hidden = true
    exportAvailability()
    setState('Opening', 'busy')
    populateProjects()
    if (!selected) {
      fail('Project not found. Choose a project from the sidebar.')
      return
    }
    const project = selected
    document.title = `${project.name} · Asius CAD`
    el('tab-parameters').hidden = !!project.document
    el('show-all').hidden = !!project.document
    document.querySelectorAll<HTMLElement>('.export-row, .export').forEach(button => button.hidden = !!project.document)
    el('parameters').replaceChildren()
    el('components').textContent = 'Preparing components…'
    showFiles()
    selectTab(project.document && activeTab === 'parameters' ? 'components' : activeTab, false)
    document.querySelectorAll<HTMLButtonElement>('.export').forEach((button) => (button.title = `${project.name} · ${button.dataset.format?.toUpperCase()}`))
    try {
      if (project.document) {
        componentTree = project.document.tree
        bomRows = project.document.bom
        defs = {}; createParameters({})
        showComponents(); showBOM()
        busy = false; loading.hidden = true
        setState('Ready')
        host.dataset.state = 'ready'
        host.dataset.project = project.id
        return
      }
      const key = previewKey(project.id, project.revision, viewerRevision, location.search)
      let cached = await readPreview(key)
      if (!cached && project.preview && !location.search) {
        try {
          const responses = await Promise.all(project.preview.map(path => fetch(new URL(path, new URL('./runtime/', import.meta.url)))))
          cached = await readPreviewParts(responses)
        } catch { /* The live build remains available if a preview cannot be read. */ }
      }
      if (token !== generation) return
      if (cached) {
        defs = cached.defs
        createParameters(cached.values)
        showGeometry(cached)
        loading.hidden = true
        setState('Preparing precise geometry…', 'busy')
      }
      worker = new Worker(new URL(import.meta.url), { type: 'module' })
      worker.onerror = (event) => {
        if (token === generation) fail(event.message || 'The geometry worker stopped')
      }
      worker.onmessage = (event) => {
        if (token !== generation) return
        const data = event.data
        if (data.type === 'ready') {
          defs = data.defs
          const input: Record<string, unknown> = {}
          const params = new URLSearchParams(location.search)
          for (const [name, def] of Object.entries(defs)) {
            if (params.has(name)) input[name] = def.type === 'number' ? Number(params.get(name)) : def.type === 'boolean' ? params.get(name) === 'true' : params.get(name)
          }
          createParameters(cached ? { ...input, ...values } : input)
          scheduleBuild(true)
        } else if (data.type === 'built' && data.id === buildId) {
          busy = false
          built = true
          errors.hidden = true
          loading.hidden = true
          showGeometry(data)
          setState('Ready')
          saveURL()
          void savePreview(previewKey(project.id, project.revision, viewerRevision, location.search), project.id, { ...data, defs })
          exportAvailability()
        } else if (data.type === 'failed' && data.id === buildId) fail(data.message)
        else if (data.type === 'fatal') fail(data.message)
        else if (data.type === 'inspected' && data.id === inspectionId) {
          el('face-type').textContent = data.surface.toLowerCase().replaceAll('_', ' ')
          el('face-area').textContent = `Area ${number(data.area)} mm²`
        } else if (data.type === 'inspect-failed' && data.id === inspectionId) {
          el('face-type').textContent = 'Face inspection failed'
          el('face-area').textContent = data.message
        } else if (data.type === 'exported') {
          const item = exports.get(data.id)
          if (!item) return
          exports.delete(data.id)
          const url = URL.createObjectURL(new Blob([data.bytes], { type: ({ step: 'application/step', stl: 'model/stl', '3mf': 'model/3mf' } as Record<string, string>)[item.format] }))
          const link = document.createElement('a')
          link.href = url
          link.download = `${item.name}.${item.format}`
          document.body.append(link)
          link.click()
          link.remove()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          exportBusy = false
          exportAvailability()
          toast(`${item.format.toUpperCase()} downloaded`)
        } else if (data.type === 'export-failed') {
          exports.delete(data.id)
          exportBusy = false
          exportAvailability()
          toast(data.message)
        }
      }
      worker.postMessage({ type: 'init', base: new URL('./runtime/', import.meta.url).href, entry: project.entry })
    } catch (error) {
      if (token === generation) fail(error instanceof Error ? error.message : String(error))
    }
  }
  window.addEventListener('popstate', () => void openProject(decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '') || projects[0]?.id))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      menu(false)
      clearSelection()
      render()
    }
    if ((event.target as HTMLElement).matches('input,select,textarea')) return
    if (event.key.toLowerCase() === 'f') {
      event.preventDefault()
      if (!el('file-view').hidden && fileImage) fitFile()
      else fit()
    }
  })
  resize()
  try {
    const response = await fetch(new URL('./catalog.json', import.meta.url), { cache: 'no-store' })
    if (!response.ok) throw Error(`Catalog unavailable (${response.status})`)
    const catalog = await response.json()
    projects = catalog.projects
    viewerRevision = catalog.viewerRevision

    await openProject(decodeURIComponent(location.pathname).replace(/^\/+|\/+$/g, '') || projects[0]?.id)
  } catch (error) {
    fail(String(error))
  }
  if (document.documentElement.dataset.dev) {
    const events = new EventSource(new URL('./__events', import.meta.url))
    events.addEventListener('reload', () => location.reload())
    events.addEventListener('building', () => setState('Rebuilding', 'busy'))
    events.addEventListener('build-error', (event) => fail(JSON.parse((event as MessageEvent).data).message))
    events.addEventListener('models', (event) => {
      const next = JSON.parse((event as MessageEvent).data)
      const previousRevision = selected?.revision,
        selectedId = selected?.id
      projects = next.projects

      populateProjects()
      const project = projects.find((project) => project.id === selectedId)
      if (!project || project.revision !== previousRevision) void openProject(project?.id || projects[0]?.id)
      else {
        selected = project
        showFiles()
        if (activeTab === 'files') selectTab(activeTab, false)
        errors.hidden = true
        setState('Ready')
        exportAvailability()
      }
    })
    window.addEventListener('pagehide', () => events.close())
  }
}
