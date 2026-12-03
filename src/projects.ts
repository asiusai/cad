export type ProjectFile = { name: string; url: string; size: number }
export type Project = { revision: string; id: string; name: string; path: string; entry: string; preview?: string[]; thumbnail?: string; files?: ProjectFile[]; kind?: 'pcb' | 'assembly' | 'part' | 'component' | 'harness'; document?: ReturnType<typeof import('./document.ts').documentProject> }
export type ProjectFolder = { id: string; name: string; project?: Project; children: ProjectFolder[] }

/** Projects are leaves. A containing folder cannot also be a project. */
export function projectFolders(projects: Project[], query = ''): ProjectFolder[] {
  const roots: ProjectFolder[] = []
  for (const project of projects) {
    let children = roots, path = ''
    for (const name of project.id.split('/')) {
      path = path ? path + '/' + name : name
      let folder = children.find(node => node.id === path)
      if (!folder) { folder = { id: path, name, children: [] }; children.push(folder) }
      if (path === project.id) folder.project = project
      children = folder.children
    }
  }
  const validate = (nodes: ProjectFolder[]) => {
    for (const node of nodes) {
      if (node.project && node.children.length) throw Error(`Project ${node.id} cannot contain other projects`)
      validate(node.children)
    }
  }
  validate(roots)
  const needle = query.trim().toLowerCase()
  const prune = (nodes: ProjectFolder[]): ProjectFolder[] => nodes
    .map(node => ({ ...node, children: prune(node.children) }))
    .filter(node => node.children.length || (node.project && node.id.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name))
  return prune(roots)
}
