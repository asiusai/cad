import { projectFolders, type Project, type ProjectFolder } from './projects.ts'
import { projectIcon } from './icons.ts'

const style = document.createElement('style')
style.textContent = `
:root { color-scheme: dark; font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #cdd0d6; background: #1b1d21; }
* { box-sizing: border-box; }
body { margin: 0; }
main { max-width: 1280px; margin: auto; padding: 32px 24px; }
header { display: flex; align-items: center; flex-wrap: wrap; gap: 20px; margin-bottom: 24px; }
h1 { margin: 0; font-size: 20px; font-weight: 500; }
.heading { display: flex; align-items: baseline; gap: 12px; }
.brand { display: flex; align-self: center; margin-right: 2px; }
.brand img { width: 28px; height: 28px; }
#count { color: #929aa7; font-size: 12px; }
#search { margin-left: auto; width: 280px; max-width: 100%; padding: 9px 12px; font: inherit; color: #e0e5ed; background: #24262b; border: 1px solid #3d424c; border-radius: 5px; }
a { color: inherit; text-decoration: none; }
a:focus-visible, input:focus-visible { outline: 2px solid #8a9ab8; outline-offset: 3px; }
svg { width: 17px; height: 17px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linejoin: round; color: #9daec6; }
#projects { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 10px; }
.project-card { display: block; min-width: 0; overflow: hidden; background: #202328; border: 1px solid #343840; border-radius: 6px; }
.project-card:hover { border-color: #68778c; color: #eef2f8; background: #292e36; }
.project-card img { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: contain; background: #1b1d21; }
.project-caption { display: flex; align-items: center; gap: 7px; min-height: 36px; padding: 8px; border-top: 1px solid #30343c; }
.project-name { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px; }
.project-path { color: #8e98a8; }
#message { color: #929aa7; }
[hidden] { display: none !important; }
@media (max-width: 540px) { main { padding: 20px 12px; } header { gap: 14px; } #search { width: 100%; } #projects { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .project-caption { padding: 9px 7px; gap: 6px; } .project-name { font-size: 11px; } }
`
document.head.append(style)
document.body.innerHTML = `<main><header><div class="heading"><a class="brand" href="/" aria-label="Asius CAD"><img src="/assets/asius-logo.svg" alt="" width="28" height="28"></a><h1>Projects</h1><span id="count" role="status"></span></div><input id="search" type="search" placeholder="Search projects…" aria-label="Search projects" autocomplete="off"></header><div id="projects" aria-label="All projects"></div><p id="message" role="status">Loading projects…</p></main>`
const search = document.querySelector<HTMLInputElement>('#search')!
const container = document.querySelector<HTMLDivElement>('#projects')!
const count = document.querySelector<HTMLSpanElement>('#count')!
const message = document.querySelector<HTMLParagraphElement>('#message')!
let projects: Project[] = []

function render() {
  container.replaceChildren()
  let visible = 0
  function append(node: ProjectFolder) {
    if (!node.project) { node.children.forEach(append); return }
    const project = node.project
    visible++
    const link = document.createElement('a')
    link.className = 'project-card'
    link.href = '/' + node.id.split('/').map(encodeURIComponent).join('/')
    link.title = node.id
    link.setAttribute('aria-label', node.id)
    link.dataset.project = node.id
    const image = document.createElement('img')
    image.src = project.thumbnail!
    image.alt = ''
    image.width = 640; image.height = 480
    image.loading = 'lazy'; image.decoding = 'async'
    const caption = document.createElement('div')
    caption.className = 'project-caption'
    caption.innerHTML = projectIcon(project.kind || 'part')
    const name = document.createElement('span')
    name.className = 'project-name'
    const parent = node.id.split('/').slice(0, -1)
    if (parent.length) {
      const path = document.createElement('span')
      path.className = 'project-path'
      path.textContent = parent.join(' / ') + ' / '
      name.append(path)
    }
    name.append(document.createTextNode(node.name))
    caption.append(name)
    link.append(image, caption)
    container.append(link)
  }
  for (const group of [projects.filter(project => !project.document), projects.filter(project => project.document)]) {
    projectFolders(group, search.value).forEach(append)
  }
  count.textContent = search.value.trim() ? `${visible} / ${projects.length}` : String(projects.length)
  message.hidden = visible > 0
  message.textContent = projects.length ? 'No matching projects.' : 'No projects yet.'
}
search.addEventListener('input', render)

async function load() {
  try {
    const response = await fetch('/catalog.json', { cache: 'no-store' })
    if (!response.ok) throw Error(`HTTP ${response.status}`)
    projects = (await response.json()).projects
    render()
  } catch {
    message.hidden = false
    message.textContent = 'Could not load projects. Reload to try again.'
  }
}
void load()
if (document.documentElement.dataset.dev === 'true') {
  let events: EventSource
  function connect() {
    events = new EventSource('/__events')
    events.addEventListener('models', () => void load())
    events.addEventListener('reload', () => location.reload())
  }
  connect()
  window.addEventListener('pagehide', () => events.close())
  window.addEventListener('pageshow', event => { if (event.persisted) { connect(); void load() } })
}
