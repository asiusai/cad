import { disposeShapes } from './model.ts'
import type { AnyShape } from 'brepjs'

/** Keep only recently requested builds. Never generate unseen parameter combinations. */
export class Variants<T extends { owned: Iterable<AnyShape>; bytes: number }> {
  private entries = new Map<string, T>()
  constructor(private count = 3, private budget = 128 * 1024 * 1024) {}
  get(key: string) {
    const entry = this.entries.get(key)
    if (entry) { this.entries.delete(key); this.entries.set(key, entry) }
    return entry
  }
  shapes() { return new Set([...this.entries.values()].flatMap(entry => [...entry.owned])) }
  set(key: string, entry: T) {
    const previous = this.shapes()
    this.entries.delete(key)
    this.entries.set(key, entry)
    let bytes = [...this.entries.values()].reduce((total, item) => total + item.bytes, 0)
    while (this.entries.size > 1 && (this.entries.size > this.count || bytes > this.budget)) {
      const oldest = this.entries.keys().next().value!
      bytes -= this.entries.get(oldest)!.bytes
      this.entries.delete(oldest)
    }
    disposeShapes(previous, this.shapes())
  }
  clear() { disposeShapes(this.shapes()); this.entries.clear() }
}
