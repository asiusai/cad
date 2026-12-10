import { expect, test } from 'bun:test'
import { exportProject } from './bom-export.ts'

test('a harness exports its multi-level BOM with Ops part IDs', async () => {
  const exported = await exportProject('harnesses/toyota-a')
  expect(exported.root).toBe('harness-toyota-a')
  expect(exported.steps.map(step => [step.id, step.lines.length])).toEqual([['connector-toyota-a', 8], ['harness-toyota-a', 3]])
  expect(exported.steps[0]!.lines.find(line => line.id === 'UL1007-26AWG')?.note).toStartWith('Colors:')
  expect(exported.parts.find(part => part.id === 'UL1007-26AWG')?.unit).toBe('m')
  expect(exported.problems).toEqual([])
  await expect(exportProject('../ops')).rejects.toThrow('Invalid project')
  await expect(exportProject('harnesses/toyota-a', 'asius-v0')).rejects.toThrow('The project root is harness-toyota-a')
})
