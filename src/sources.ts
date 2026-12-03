import { readFile } from 'node:fs/promises'
import { dirname, resolve, join } from 'node:path'

export async function sourceInfo(entry: string) {
  let bytes = 0
  const digest = new Bun.CryptoHasher('sha256')
  const dependencies = new Set<string>()
  const collect = async (source: string) => {
    if (dependencies.has(source)) return
    dependencies.add(source)
    const text = await readFile(source, 'utf8')
    bytes += Buffer.byteLength(text)
    digest.update(source)
    digest.update(text)
    for (const item of new Bun.Transpiler({ loader: 'ts' }).scanImports(text)) {
      if (!item.path.startsWith('.')) continue
      const base = resolve(dirname(source), item.path)
      const candidates = [base, base + '.ts', base + '.tsx', base + '.js', join(base, 'index.ts')]
      let found = false
      for (const candidate of candidates)
        if (await Bun.file(candidate).exists()) {
          await collect(candidate)
          found = true
          break
        }
      if (!found) throw Error(`Missing local import: ${item.path} in ${source}`)
    }
  }
  await collect(entry)
  digest.update(await readFile(join(dirname(import.meta.dir), 'bun.lock')))
  digest.update('bundled-model-v1')
  return { revision: digest.digest('hex'), bytes }
}

export async function sourceRevision(entry: string) {
  return (await sourceInfo(entry)).revision
}
