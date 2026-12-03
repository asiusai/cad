/** Shared material color for all Asius 3D-printed parts. */
export const blackPlastic: [number, number, number, number] = [.08, .085, .09, 1]
export const blueThermalPad: [number, number, number, number] = [.18, .48, .82, 1]
export const greenDiffuser: [number, number, number, number] = [0, 1, 76 / 255, 1]
export const lensHousing: [number, number, number, number] = [.045, .045, .05, 1]
export const lensGlass: [number, number, number, number] = [.018, .026, .035, 1]

/** Named optical finishes follow the CAD face palette through copies and assemblies. */
export function opticalFinish(color?: number[]) {
  const matches = (palette: number[]) => !!color && palette.every((channel, i) => Math.abs(channel - color[i]!) < 1e-7)
  if (matches(lensGlass)) return { roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .04 }
  if (matches(lensHousing)) return { roughness: .55, metalness: 0, clearcoat: 0, clearcoatRoughness: 0 }
}
