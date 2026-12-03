export const iconPaths: Record<string, string> = {
  harness: 'M2 5h4v4H2Z M14 11h4v4h-4Z M6 7h3v6h5 M3 3v2 M5 3v2 M15 15v2 M17 15v2',
  chevron: 'm7 4 6 6-6 6',
  pcb: 'M3 4h14v12H3Z M7 7h6v6H7Z M1 7h2 M1 13h2 M17 7h2 M17 13h2 M7 2v2 M13 2v2 M7 16v2 M13 16v2',
  assembly: 'm10 2 7 4-7 4-7-4Z M3 10l7 4 7-4 M3 14l7 4 7-4',
  part: 'm10 2 7 4v8l-7 4-7-4V6Z M3 6l7 4 7-4 M10 10v8',
  component: 'M6 3h8v4h3v7h-3v3H6v-3H3V7h3Z M7 7h6v6H7Z',
}

export function projectIcon(kind: string) {
  return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${iconPaths[kind] || iconPaths.part}"/></svg>`
}
