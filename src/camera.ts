/** Keep thin PCB layers distinct without clipping the visible model. Distances are in model units. */
export function cameraClipping(centerDepth: number, radius: number) {
  const extent = Math.max(radius, .001)
  const near = Math.max(centerDepth - extent * 1.05, extent / 1000)
  // Include the surrounding grid as well as the model.
  const far = Math.max(centerDepth + extent * 4, near * 2)
  return { near, far }
}
