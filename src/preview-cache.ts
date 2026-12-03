/** Local previews are keyed by both source and viewer revisions. Exact exports always use live CAD geometry. */
export function previewKey(project: string, revision: string, viewer: string, search: string) {
  const params = new URLSearchParams(search)
  params.sort()
  return JSON.stringify([project, revision, viewer, params.toString()])
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('asius-cad-previews', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('previews')
      request.result.createObjectStore('metadata')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

export async function readPreview(key: string): Promise<any | undefined> {
  let db: IDBDatabase | undefined
  try {
    db = await open()
    return await new Promise((resolve, reject) => {
      const request = db!.transaction('previews').objectStore('previews').get(key)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } catch { return undefined } finally { db?.close() }
}

export async function savePreview(key: string, project: string, data: any) {
  let db: IDBDatabase | undefined
  try {
    const size = data.parts.reduce((n: number, part: any) => n + part.mesh.vertices.byteLength + part.mesh.normals.byteLength +
      part.mesh.triangles.byteLength + part.edges.byteLength + part.faceInfos.length * 160, 0)
    const limit = 128 * 1024 * 1024
    if (size > limit) return
    db = await open()
    await new Promise<void>((resolve, reject) => {
      const transaction = db!.transaction(['previews', 'metadata'], 'readwrite')
      const previews = transaction.objectStore('previews'), metadata = transaction.objectStore('metadata')
      const request = metadata.getAll()
      request.onsuccess = () => {
        const entries = request.result.sort((a, b) => b.time - a.time)
        let total = size, count = 1
        for (const entry of entries) {
          if (entry.project === project || count >= 8 || total + entry.size > limit) {
            previews.delete(entry.key); metadata.delete(entry.key)
          } else { count++; total += entry.size }
        }
        previews.put(data, key)
        metadata.put({ key, project, time: Date.now(), size }, key)
      }
      transaction.oncomplete = () => resolve()
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
  } catch { /* Cache storage is optional; quota failures must not break CAD. */ } finally { db?.close() }
}
