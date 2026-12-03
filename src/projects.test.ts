import { expect, test } from 'bun:test'
import { projectFolders, type Project } from './projects.ts'

test('project folders group revisions and keep projects as leaves during search', () => {
  const projects = ['cam/rev-a', 'cam/rev-b', 'v0', 'screw']
    .map(id => ({ id, name: id, path: id + '/model.ts', entry: '', revision: '' }) as Project)
  const folders = projectFolders(projects)
  expect(folders.map(folder => folder.name)).toEqual(['cam', 'screw', 'v0'])
  expect(folders[0]!.project).toBeUndefined()
  expect(folders[0]!.children.map(folder => folder.name)).toEqual(['rev-a', 'rev-b'])
  expect(folders[2]!.project?.id).toBe('v0')
  expect(folders[2]!.children).toHaveLength(0)
  expect(projectFolders(projects, 'rev-b')[0]!.children.map(folder => folder.id)).toEqual(['cam/rev-b'])
  expect(projectFolders(projects, 'cam')[0]!.children).toHaveLength(2)
  expect(projectFolders(projects, 'missing')).toEqual([])
})

test('a project cannot also contain projects, including during search', () => {
  for (const ids of [['v0', 'v0/case-top'], ['v0/case-top', 'v0']]) {
    const projects = ids.map(id => ({ id, name: id, path: id + '/model.ts', entry: '', revision: '' }) as Project)
    expect(() => projectFolders(projects)).toThrow('Project v0 cannot contain other projects')
    expect(() => projectFolders(projects, 'case-top')).toThrow('Project v0 cannot contain other projects')
  }
})
